import jwt from "jsonwebtoken";

export const createAccessToken = (
  userId: string,
  role: "user" | "admin",
  tokenVersion: number,
) => {
  const payload = { sub: userId, role, tokenVersion };
  const accsesToken = jwt.sign(payload, process.env.JWT_SECRET_KEY!, {
    expiresIn: "30m",
  });

  return accsesToken;
};

export const createRefreshToken = (userId: string, tokenVersion: number) => {
  const payload = { sub: userId, tokenVersion };

  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_KEY!, {
    expiresIn: "7d",
  });

  return refreshToken;
};

export const verifyAccessToken = (token: string) => {
  const payload = jwt.verify(token, process.env.JWT_SECRET_KEY!) as {
    sub: string;
    role: string;
    tokenVersion: number;
  };

  return payload;
};
export const verifyRefreshToken = (refereshToken: string) => {
  const payload = jwt.verify(refereshToken, process.env.JWT_REFRESH_KEY!) as {
    sub: string;
    tokenVersion: number;
  };
  return payload;
};
