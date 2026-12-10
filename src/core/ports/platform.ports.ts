export interface SecureStoragePort {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  deleteItem(key: string): Promise<void>;
}

export interface AuthLockPort {
  hasPinConfigured(): Promise<boolean>;
  setPin(pin: string): Promise<void>;
  verifyPin(pin: string): Promise<boolean>;
  clearPin(): Promise<void>;
  isBiometricAvailable(): Promise<boolean>;
  authenticateBiometric(promptMessage: string): Promise<boolean>;
}

export type LogLevel = 'info' | 'warn' | 'error';

export interface LogMetadata {
  moduleName: string;
  errorCode?: string;
  [key: string]: unknown;
}

export interface LoggerPort {
  info(message: string, meta: LogMetadata): void;
  warn(message: string, meta: LogMetadata): void;
  error(error: unknown, meta: LogMetadata): void;
}

export interface FilePortabilityPort {
  exportTextFile(filename: string, content: string, mimeType: string): Promise<void>;
  pickTextFile(allowedMimeTypes: string[]): Promise<string | null>;
}
