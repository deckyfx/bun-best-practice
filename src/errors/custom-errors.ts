/**
 * Base application error
 */
export class AppError extends Error {
  constructor(message?: string) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Validation error for invalid input
 */
export class ValidationError extends AppError {
  field?: string;

  constructor(message?: string) {
    super(message);
    this.name = "ValidationError";
  }

  /**
   * Create and throw validation error
   */
  static throw(message: string, field?: string): never {
    const error = new ValidationError(message);
    if (field) error.field = field;
    throw error;
  }

  /**
   * Create validation error without throwing
   */
  static create(message: string, field?: string): ValidationError {
    const error = new ValidationError(message);
    if (field) error.field = field;
    return error;
  }
}

/**
 * Network error for HTTP failures
 */
export class NetworkError extends AppError {
  statusCode?: number;

  constructor(message?: string) {
    super(message);
    this.name = "NetworkError";
  }

  /**
   * Create and throw network error
   */
  static throw(message: string, statusCode: number): never {
    const error = new NetworkError(message);
    error.statusCode = statusCode;
    throw error;
  }

  /**
   * Create network error without throwing
   */
  static create(message: string, statusCode: number): NetworkError {
    const error = new NetworkError(message);
    error.statusCode = statusCode;
    return error;
  }
}

/**
 * Database error for DB operations
 */
export class DatabaseError extends AppError {
  query?: string;

  constructor(message?: string) {
    super(message);
    this.name = "DatabaseError";
  }

  /**
   * Create and throw database error
   */
  static throw(message: string, query?: string): never {
    const error = new DatabaseError(message);
    if (query) error.query = query;
    throw error;
  }

  /**
   * Create database error without throwing
   */
  static create(message: string, query?: string): DatabaseError {
    const error = new DatabaseError(message);
    if (query) error.query = query;
    return error;
  }
}

/**
 * Authentication error
 */
export class AuthError extends AppError {
  constructor(message: string = "Unauthorized") {
    super(message);
    this.name = "AuthError";
  }

  /**
   * Create and throw auth error
   */
  static throw(message: string = "Unauthorized"): never {
    throw new AuthError(message);
  }
}

/**
 * Not found error
 */
export class NotFoundError extends AppError {
  resource?: string;

  constructor(message?: string) {
    super(message);
    this.name = "NotFoundError";
  }

  /**
   * Create and throw not found error
   */
  static throw(resource: string): never {
    const error = new NotFoundError(`${resource} not found`);
    error.resource = resource;
    throw error;
  }

  /**
   * Create not found error without throwing
   */
  static create(resource: string): NotFoundError {
    const error = new NotFoundError(`${resource} not found`);
    error.resource = resource;
    return error;
  }
}

/**
 * Parse error for data parsing failures
 */
export class ParseError extends AppError {
  data?: unknown;

  constructor(message?: string) {
    super(message);
    this.name = "ParseError";
  }

  /**
   * Create and throw parse error
   */
  static throw(message: string, data?: unknown): never {
    const error = new ParseError(message);
    if (data !== undefined) error.data = data;
    throw error;
  }

  /**
   * Create parse error without throwing
   */
  static create(message: string, data?: unknown): ParseError {
    const error = new ParseError(message);
    if (data !== undefined) error.data = data;
    return error;
  }
}
