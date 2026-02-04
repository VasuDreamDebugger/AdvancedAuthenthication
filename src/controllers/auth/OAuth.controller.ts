import { OAuth2Client } from "google-auth-library";
import { Response, Request } from "express";
import { User } from "../../models/user.model";
import { createAccessToken, createRefreshToken } from "../../lib/tokens";
import crypto from "crypto";
import { generateSecret, generateURI, verify } from "otplib";

const getGoogleClient = () => {
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;
  const redirectUri = process.env.REDIRECT_URI;

  if (!clientId || !clientSecret) throw new Error("ClinetId required");

  return new OAuth2Client({
    clientId,
    clientSecret,
    redirectUri,
  });
};

export function googleAuthStartHandler(req: Request, res: Response) {
  try {
    const client = getGoogleClient();

    const url = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["openid", "email", "profile"],
    });

    return res.redirect(url);
  } catch (err) {
    console.error(err);
  }
}

export async function googleAuthCallbackHandler(req: Request, res: Response) {
  try {
    const code = req.query.code as string | undefined;

    if (!code) return res.status(400).json({ message: "Auth failed,No code" });

    const client = getGoogleClient();

    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) return res.json({ message: "No google Id provided" });

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.CLIENT_ID as string,
    });

    const payload = ticket.getPayload();
    const email = payload?.email;
    const isEmailverified = payload?.email_verified;

    if (!email || !isEmailverified) {
      return res.status(400).json({
        message: "your acc not verified",
      });
    }

    const normalizemail = email.toLowerCase().trim();

    let user = await User.findOne({ email: normalizemail });

    if (!user) {
      const randomPassword = crypto.randomBytes(16).toString("hex");
      user = new User({
        name: payload.name,
        email: normalizemail,
        password: randomPassword,
        role: "user",
        isEmailVerified: true,
        twoFactorEnabled: false,
      });

      await user.save();
    } else {
      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        await user.save();
      }
    }

    const accessToken = createAccessToken(
      user.id,
      user.role,
      user.tokenVersion,
    );

    const refreshToken = createRefreshToken(user.id, user.tokenVersion);

    const isProduction = process.env.NODE_ENV == "Production" ? true : false;

    res.cookie("refereshToken", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: 7 * 24 * 60 * 1000,
    });

    return res.json({
      message: "Login Successfull",
      accessToken,
      user: {
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        role: user.role,
        isTwoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json("server error");
  }
}

export async function twoFactorSetupHandler(req: Request, res: Response) {
  try {
    const reqAuth = req as any;
    const authUser = reqAuth.user;
    if (!authUser) {
      return res.status(401).json({
        message: "UnAthunticated User",
      });
    }

    const user = await User.findById(authUser.id);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const secret = generateSecret();
    const issuer = "VasuAuthApp";
    const otpAuthUri = generateURI({ secret, label: user.email, issuer });

    user.twoFactorSecret = secret;

    await user.save();

    return res.status(200).json({
      message: "2FA setup Done!",
      otpAuthUri,
      secret,
    });
  } catch (err) {
    console.error("2FA Setup Error:", err);
    return res.status(500).json({
      message: "server error",
    });
  }
}

export async function twoFactorVerifyHandler(req: Request, res: Response) {
  try {
    const reqAuth = req as any;
    const authUser = reqAuth.user;
    if (!authUser) {
      return res.status(401).json({
        message: "UnAthunticated User",
      });
    }

    const user = await User.findById(authUser.id);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        message: "2FA SetUp not done yet 🧑‍⚕️",
      });
    }

    // accept code from req.body.code or reqAuth.code
    const tokenCode = (req.body && (req.body as any).code) || reqAuth.code;
    if (!tokenCode)
      return res.status(400).json({
        message: "secret code required",
      });

    const result = await verify({
      secret: user.twoFactorSecret,
      token: String(tokenCode),
    });

    if (!result.valid) {
      return res.status(400).json({
        message: "Secret code invalid",
      });
    }

    user.twoFactorEnabled = true;

    await user.save();

    return res.status(200).json({
      message: "2FA setup Done!",
    });
  } catch (err) {
    console.error("2FA Setup Error:", err);
    return res.status(500).json({
      message: "server error",
    });
  }
}
