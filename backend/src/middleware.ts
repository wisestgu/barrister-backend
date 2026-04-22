import { Request, Response, NextFunction } from 'express';
import { config } from './config.js';
import { ErrorResponse } from './types.js';

/**
 * Middleware to validate X-Internal-Secret header
 */
export function validateInternalSecret(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const secret = req.headers['x-internal-secret'] as string;

  if (!secret || secret !== config.internalSecret) {
    const error: ErrorResponse = {
      error: 'Unauthorized: Invalid or missing X-Internal-Secret header',
      code: 'INVALID_SECRET',
    };
    res.status(401).json(error);
    return;
  }

  next();
}

/**
 * Middleware to handle errors
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  const statusCode = (err as any).statusCode || 500;
  const error: ErrorResponse = {
    error: err.message || 'Internal Server Error',
    code: (err as any).code || 'INTERNAL_ERROR',
  };

  res.status(statusCode).json(error);
}
