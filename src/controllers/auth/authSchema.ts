import z from "zod";

export const verifyRegisterSchema = z.object({
  email: z.email(),
  password: z.string().min(4),
  name: z.string().min(4),
  role: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(4),
  twoFactorCode: z.string().optional(),
});
