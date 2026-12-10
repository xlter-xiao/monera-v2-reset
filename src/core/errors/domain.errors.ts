export class DomainError extends Error {
  public readonly code: string;
  public readonly moduleName: string;

  constructor(code: string, message: string, moduleName = 'core') {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.moduleName = moduleName;
  }
}

export class ValidationError extends DomainError {
  constructor(code: string, message: string, moduleName = 'core') {
    super(code, message, moduleName);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends DomainError {
  constructor(code: string, message: string, moduleName = 'core') {
    super(code, message, moduleName);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends DomainError {
  constructor(code: string, message: string, moduleName = 'core') {
    super(code, message, moduleName);
    this.name = 'ConflictError';
  }
}

export class SecurityLockoutError extends DomainError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super('PIN_LOCKOUT_ACTIVE', 'Terlalu banyak percobaan PIN salah.', 'security');
    this.name = 'SecurityLockoutError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
