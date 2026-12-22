import express from "express";
import {
  login,
  register,
  refreshToken,
  logout,
  profile,
} from "../controller/auth.controller.js";
import { authJwt } from "../middleware/authJwt.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refreshToken);
router.post("/logout", logout);
router.get("/profile", authJwt, profile);

export default router;
