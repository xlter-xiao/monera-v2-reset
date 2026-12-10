import { scrubSensitiveData } from './logger';

export interface SentryLikeEvent {
  user?: { email?: string; ip_address?: string; id?: string };
  breadcrumbs?: Array<{ category?: string; message?: string; data?: Record<string, unknown> }>;
  extra?: Record<string, unknown>;
  message?: string;
  [key: string]: unknown;
}

/**
 * Mandatory Sentry beforeSend scrubber (DEC-028, SPEC-007).
 * Strips PII, emails, IP addresses, form breadcrumbs, and financial values.
 */
export function sentryBeforeSendScrubber<T extends SentryLikeEvent>(event: T): T {
  const scrubbed = scrubSensitiveData({ ...event });

  if (scrubbed.user) {
    delete scrubbed.user.email;
    delete scrubbed.user.ip_address;
  }

  if (Array.isArray(scrubbed.breadcrumbs)) {
    scrubbed.breadcrumbs = scrubbed.breadcrumbs.map((b) => ({
      category: b.category,
      message: b.category === 'ui.input' ? '[REDACTED_INPUT]' : scrubSensitiveData(b.message),
      data: b.data ? scrubSensitiveData(b.data) : undefined,
    }));
  }

  return scrubbed;
}
