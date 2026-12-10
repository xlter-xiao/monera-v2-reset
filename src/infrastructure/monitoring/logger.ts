import { DomainError } from '../../core/errors/domain.errors';
import { LogMetadata, LoggerPort } from '../../core/ports/platform.ports';

const SENSITIVE_KEYS = new Set([
  'amount',
  'amountminor',
  'amount_minor',
  'balance',
  'cachedbalanceminor',
  'note',
  'description',
  'walletname',
  'assetname',
  'personname',
  'email',
  'ip',
  'ip_address',
  'token',
  'accesstoken',
  'refreshtoken',
  'pin',
  'pinhash',
  'password',
  'authorization',
]);

/**
 * Redacts financial data & PII recursively before local logging or Sentry beforeSend (DEC-028).
 */
export function scrubSensitiveData<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') {
    // Scrub email-like strings or Bearer tokens
    return input
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]') as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => scrubSensitiveData(item)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = scrubSensitiveData(v);
      }
    }
    return out as T;
  }
  return input;
}

export class StructuredLocalLogger implements LoggerPort {
  info(message: string, meta: LogMetadata): void {
    if (__DEV__) {
      console.info('[MONERA]', scrubSensitiveData({ message, ...meta }));
    }
  }

  warn(message: string, meta: LogMetadata): void {
    console.warn('[MONERA:WARN]', scrubSensitiveData({ message, ...meta }));
  }

  error(error: unknown, meta: LogMetadata): void {
    const safeErrorCode =
      error instanceof DomainError
        ? error.code
        : error instanceof Error
          ? error.name
          : 'UNKNOWN_ERROR';

    console.error(
      '[MONERA:ERROR]',
      scrubSensitiveData({
        errorCode: meta.errorCode ?? safeErrorCode,
        moduleName: meta.moduleName,
      })
    );
  }
}

export const logger = new StructuredLocalLogger();
