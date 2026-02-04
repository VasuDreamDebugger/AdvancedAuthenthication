import { Router, Request, Response } from "express";
import requireAuth from "../middleware/requireAuth";

const router = Router();

router.get("/me", requireAuth, (req: Request, res: Response) => {
  return res.status(200).json({
    user: req.user,
  });
});

export default router;
