import { Request, Response, NextFunction } from "express";
import { verifyRegisterSchema, loginSchema } from "./authSchema";
import { User } from "../../models/user.model";
import { hashPassword } from "../../lib/hashPassword";
import { sendEmail } from "../../lib/emails";
import { createAccessToken, createRefreshToken } from "../../lib/tokens";
import AppError from "../../utils/AppError";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { verify } from "otplib";

const getAppUrl = () => {
  return process.env.APPURL || `http://localhost:${process.env.PORT}`;
};

export const registerHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = verifyRegisterSchema.safeParse(req.body);

    //validation
    if (!result.success) {
      return res.status(400).json({
        message: "Invalid Data",
        error: result.error,
      });
    }

    const { email, password, name, role } = result.data;
    const normalizemail = email.toLowerCase().trim();

    //check existing User

    const existingUser = await User.findOne({ email: normalizemail });
    if (existingUser) {
      return res.status(400).json({
        message: "this email already register.. please login",
      });
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role,
    });

    //verify token
    const verifyToken = jwt.sign(
      {
        sub: newUser.id,
      },
      process.env.JWT_SECRET_KEY!,
      {
        expiresIn: "1d",
      },
    );

    const verifyUrl = `${getAppUrl()}/api/auth/verify-email?token=${verifyToken}`;

    // await sendEmail(
    //   newUser.email,
    //   "verify email",
    //   `<p>Please verify email<P>
    //   <p><a href="${verifyUrl}">verify</a> <p>
    // `,
    // );

    return res.json({
      message: "Registered Successfully",
      user: newUser,
      verifyMail: verifyUrl,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyEmailHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.query.token as string | undefined;

    if (!token) {
      console.log("Token not provided");
      return res.status(400).json({ message: "No token" });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET_KEY!) as {
      sub: string;
    };
    console.log("payload", payload);
    const { sub } = payload;
    const user = await User.findById(sub);

    if (!user) return res.json({ message: "User not found" });

    if (user.isEmailVerified) {
      return res.status(200).json({
        message: "Email already Verified",
      });
    }

    user.isEmailVerified = true;

    await user.save();

    return res.status(200).json({
      message: "Email verified,Login to continue..",
    });
  } catch (error) {
    return next(error);
  }
};

export const loginHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = loginSchema.safeParse(req.body);

    if (result.error) {
      return res.status(400).json({
        message: "Credentials Invalid",
      });
    }

    const { email, password, twoFactorCode } = result.data;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: "unAthuriazed Access",
      });
    }

    const verifyPassword = await bcrypt.compare(password, user.password);
    if (!verifyPassword) {
      return res.status(401).json({
        message: "unAthuriazed Access",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: "Verify Email before logging in..",
      });
    }
    if (user.twoFactorEnabled) {
      if (!twoFactorCode) {
        return res.status(400).json({
          message: "Two factor key Required",
        });
      }
      if (!user.twoFactorSecret) {
        return res.status(400).json({
          message: "Secret Key Missing",
        });
      }

      //verify code using otplib
      const isValid = await verify({
        secret: user.twoFactorSecret,
        token: String(twoFactorCode),
      });

      if (!isValid) {
        return res.status(400).json({
          message: "Invalid 2FA code",
        });
      }
    }

    const token = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      process.env.JWT_SECRET_KEY!,
      {
        expiresIn: "1d",
      },
    );

    const refreshToken = jwt.sign(
      {
        sub: user.id,
        tokenVersion: user.tokenVersion,
      },
      process.env.JWT_SECRET_KEY!,
      {
        expiresIn: "7d",
      },
    );

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      message: "Login Successfull",
      accessToken: token,
      user: {
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        role: user.role,
        isTwoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyRefreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken)
      return res.status(401).json({ Message: "Referesh Token Missing" });

    const verify = jwt.verify(refreshToken, process.env.JWT_REFRESH_KEY!) as {
      sub: string;
      tokenVersion: number;
    };

    if (!verify)
      return res
        .status(401)
        .json({ message: "Invalid Refereh Token,please Login" });

    const { sub } = verify;
    const user = await User.findById(sub);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.tokenVersion != verify.tokenVersion)
      return res.status(401).json({ message: "Token version expired" });

    const newAccessToken = createAccessToken(
      user.id,
      user.role,
      user.tokenVersion,
    );

    const newRefreshToken = createRefreshToken(user.id, user.tokenVersion);

    res.status(200).json({
      message: " new token generated",
      user: user,
      accsesToken: newAccessToken,
    });

    res.cookie("refereshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  } catch (error) {
    return next(error);
  }
};

export const LogoutHandler = (req: Request, res: Response) => {
  res.clearCookie("refereshToken", { path: "/" });

  return res.status(200).json({
    message: "Logged Out Successfully",
  });
};

export const forgotPasswordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email } = req.body;

    if (!email) throw new AppError("Email required", 400);

    const normalizedemail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedemail });
    if (!user) {
      return res.json({
        message: "You will get verify Link,If its yours else ignore",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.resetPasswordToken = tokenHash;
    user.resertPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);

    await user.save();

    const resetUrl = `${getAppUrl()}/api/auth/reset-password?token=${rawToken}`;

    // await sendEmail(
    //   user.email,
    //   "Reset Password",
    //   `<h3> Reset your password </h3>
    //    <p> Click this link to reset <a herf='${resetUrl}'> Reset link </a> </p>
    //   `,
    // );

    return res.json({
      message: "You will get verify Link,If its yours else ignore",
      email: user.email,
      resetLink: resetUrl,
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPasswordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { token, password } = req.body as {
      token?: string;
      password?: string;
    };

    if (!token) throw new AppError("Reset key Missing", 400);
    if (!password) throw new AppError("New Password requires", 400);

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resertPasswordExpires: { $gt: new Date() }, //expiry should in future
    });
    if (!user) throw new AppError("reset token expired", 400);

    const newHashedPassword = await bcrypt.hash(password, 10);
    user.password = newHashedPassword;

    user.resetPasswordToken = undefined;
    user.resertPasswordExpires = undefined;

    user.tokenVersion = user.tokenVersion + 1;

    user.save();

    return res.status(201).json({
      message: "Password reset success",
    });
  } catch (error) {
    return next(error);
  }
};
