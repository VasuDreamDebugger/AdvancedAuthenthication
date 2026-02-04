import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/tokens";
import { User } from "../models/user.model";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        name: string;
        isEmailVerified: boolean;
      };
    }
  }
}

export default async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    console.log("authheader :", authHeader);

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Not Bearer token" });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(400).json({ message: "Access token missing" });
    }

    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub);

    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    if (user.tokenVersion != payload.tokenVersion) {
      return res
        .status(400)
        .json({ message: "Token expired,please login again" });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      isEmailVerified: user.isEmailVerified,
    };

    next();
  } catch (error) {
    return next(error);
  }
};
