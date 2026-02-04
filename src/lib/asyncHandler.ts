import { Request, Response, NextFunction, RequestHandler } from "express";

// Wrap async route handlers so thrown/rejected errors go to next()
export const asyncHandler = (fn: RequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
