import express, { Request, Response, NextFunction } from "express";
import authRouter from "./routes/authRoutes";
import errorHandler from "./middleware/errorHandler";
import userRoutes from "./routes/userRoutes";
import adminRoutes from "./routes/adminRoutes";

const app = express();

app.use(express.json());

app.get("/check", (req: Request, res: Response) => {
  res.status(200).json({
    message: "working",
  });
});

// Mount routers
app.use("/api/auth", authRouter);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);

// Centralized error handler (must be after routes)
app.use(errorHandler);

export default app;
