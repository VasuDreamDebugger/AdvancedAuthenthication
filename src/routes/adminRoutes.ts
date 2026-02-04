import { Router } from "express";
import requireAuth from "../middleware/requireAuth";
import requireRole from "../middleware/requireRole";

const router = Router();

router.get("/users", requireAuth, requireRole("admin"), (req, res) => {
  res.send("All uses found");
  return;
});

export default router;
