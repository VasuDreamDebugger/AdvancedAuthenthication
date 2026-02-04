import { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";

export default function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const statusCode = err.statusCode || err.status || 500;
  const isOperational = err.isOperational || false;

  // Log full error for diagnostics
  // In production, you might log to an external service
  console.error(err);

  if (process.env.NODE_ENV === "development") {
    return res.status(statusCode).json({
      success: false,
      status: err.status || (statusCode >= 500 ? "error" : "fail"),
      message: err.message,
      stack: err.stack,
      error: err,
    });
  }

  // Production: hide details for unexpected errors
  if (isOperational) {
    return res.status(statusCode).json({
      success: false,
      status: err.status || (statusCode >= 500 ? "error" : "fail"),
      message: err.message,
    });
  }

  // Unknown or programming error
  return res.status(500).json({
    success: false,
    status: "error",
    message: "Internal Server Error",
  });
}
