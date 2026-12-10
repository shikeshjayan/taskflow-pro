/**
 * Error type that carries the HTTP status code the client should receive.
 * Services throw AppError; the controller forwards it to Express via next(error);
 * the central error handler in index.ts reads `status`.
 */
export class AppError extends Error {
  public readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}
