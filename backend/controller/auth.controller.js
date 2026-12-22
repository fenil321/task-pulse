import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import "dotenv/config";
import { z } from "zod";
import User from "../models/user.model.js";
import crypto from "crypto";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function signAccessToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_ACCESS_SECRET,
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_ACCESS_EXPIRATION,
    },
  );
}

function signRefreshToken(user) {
  return jwt.sign({ type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
    subject: user._id.toString(),
    expiresIn: process.env.JWT_REFRESH_EXPIRATION,
  });
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function setRefreshTokenCookie(res, token) {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie("refreshToken", token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

export const register = async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const { name, email, password } = parsed.data;

    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });
    const accessToken = signAccessToken(newUser);
    const refreshToken = signRefreshToken(newUser);

    newUser.refreshTokenHash = hashToken(refreshToken);
    await newUser.save();
    setRefreshTokenCookie(res, refreshToken);
    return res.status(201).json({
      accessToken,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        avatar: newUser.avatar,
      },
      message: "User registered successfully",
    });
  } catch (error) {
    console.error("REGISTER_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export async function login(req, res) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    // console.log("Password match:", password);
    // console.log("User password:", user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();
    setRefreshTokenCookie(res, refreshToken);
    return res.status(200).json({
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("LOGIN_ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function refreshToken(req, res) {
  try {
    // console.log("COOKIES:", req.cookies);
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res
        .status(401)
        .json({ message: "Unauthorized || No refresh token provided" });
    }

    const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.sub).select("+refreshTokenHash");
    if (
      !user ||
      !user.refreshTokenHash ||
      user.refreshTokenHash !== hashToken(token)
    ) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const nextAccessToken = signAccessToken(user);
    const nextRefreshToken = signRefreshToken(user);
    user.refreshTokenHash = hashToken(nextRefreshToken);
    await user.save();

    setRefreshTokenCookie(res, nextRefreshToken);
    return res.status(200).json({ accessToken: nextAccessToken });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res
        .status(401)
        .json({ message: "Invalid or expired refresh token" });
    }
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function logout(req, res) {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        await User.findByIdAndUpdate(payload.sub, {
          $set: { refreshTokenHash: null },
        });
      } catch {}
    }
    res.clearCookie("refreshToken", {
      path: "/api/auth/refresh-token",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function profile(req, res) {
  try {
    const user = await User.findById(req.user.id).select(
      "name email avatar role createdAt",
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json({ user });
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
}
