import jwt from "jsonwebtoken";
import "dotenv/config";

export const authJwt = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized || Invalid token" });
  }

  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    console.error("AUTH_MIDDLEWARE_ERROR:", error);
    return res.status(401).json({ message: "Unauthorized || Invalid token" });
  }
};
