import { Request, Response, NextFunction } from "express";

function requireRole(role: string) {
  return function (req: Request, res: Response, next: NextFunction) {
    const authUser = req as any;
    if (!authUser)
      return res.status(400).json({
        message: "please login to access",
      });
    const user = authUser.user;
    console.log("userRole", user);
    if (user.role !== role) {
      return res.status(403).json({ message: "Unauthorized Access" });
    }
    next();
  };
}

export default requireRole;
