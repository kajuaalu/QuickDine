import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User, { IUser } from "../models/User.js";
import { AuthRequest } from "../middlewares/auth.js";

const ALLOWED_REGISTER_ROLES = new Set(["user", "owner"]);

function signToken(id: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign({ id }, secret, { expiresIn: "30d" });
}

function sanitizeUser(user: IUser) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/auth/register
export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const phone = String(req.body?.phone || "").trim();
    const requestedRole = String(req.body?.role || "user").trim().toLowerCase();

    if (!name || !email || !password || !phone) {
      res.status(400).json({ message: "Name, email, password, and phone are required" });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ message: "Please provide a valid email address" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ message: "Password must be at least 6 characters" });
      return;
    }
    if (phone.length < 7) {
      res.status(400).json({ message: "Please provide a valid phone number" });
      return;
    }
    if (!ALLOWED_REGISTER_ROLES.has(requestedRole)) {
      res.status(400).json({ message: "Invalid account type" });
      return;
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      res.status(409).json({ message: "An account with this email already exists" });
      return;
    }
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      res.status(409).json({ message: "An account with this phone number already exists" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: requestedRole as "user" | "owner",
    });

    res.status(201).json({
      token: signToken(user._id.toString()),
      user: sanitizeUser(user),
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || "field";
      res.status(409).json({ message: `An account with this ${field} already exists` });
      return;
    }
    console.error("registerUser error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/login
export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    res.json({
      token: signToken(user._id.toString()),
      user: sanitizeUser(user),
    });
  } catch (error: any) {
    console.error("loginUser error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/auth/me
export const getUserProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    res.json({ user: sanitizeUser(req.user) });
  } catch (error: any) {
    console.error("getUserProfile error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
