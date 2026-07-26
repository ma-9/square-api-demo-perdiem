import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Square signs each notification with HMAC-SHA256 over the notification URL
 * concatenated with the *raw* request body, keyed by the webhook signature key,
 * base64-encoded. The body must be the exact bytes Square sent — a re-serialized
 * object reorders/reformats and breaks the hash.
 */
export function computeSquareSignature(
  signatureKey: string,
  notificationUrl: string,
  rawBody: string,
): string {
  return createHmac('sha256', signatureKey)
    .update(notificationUrl + rawBody, 'utf8')
    .digest('base64');
}

export interface VerifyOptions {
  signatureKey: string;
  notificationUrl: string;
  rawBody: string;
  providedSignature: string | undefined;
}

/** Constant-time verification, so the check can't be probed byte-by-byte. */
export function isValidSquareSignature({
  signatureKey,
  notificationUrl,
  rawBody,
  providedSignature,
}: VerifyOptions): boolean {
  if (!providedSignature) return false;

  const expected = Buffer.from(computeSquareSignature(signatureKey, notificationUrl, rawBody), 'utf8');
  const provided = Buffer.from(providedSignature, 'utf8');

  // timingSafeEqual throws on length mismatch; a base64 SHA-256 digest is a
  // fixed length, so comparing lengths first leaks nothing useful.
  if (expected.length !== provided.length) return false;

  return timingSafeEqual(expected, provided);
}
