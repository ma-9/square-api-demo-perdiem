/** Unit tests for Square webhook signature verification. */

import { describe, expect, it } from 'vitest';
import {
  computeSquareSignature,
  isValidSquareSignature,
} from '../../src/webhooks/webhook-signature.util';

const KEY = 'test-signature-key';
const URL = 'https://example.test/api/webhooks/square';
const BODY = '{"type":"catalog.version.updated","event_id":"abc"}';

describe('computeSquareSignature', () => {
  it('is deterministic for the same inputs', () => {
    expect(computeSquareSignature(KEY, URL, BODY)).toBe(computeSquareSignature(KEY, URL, BODY));
  });

  it('produces a base64 SHA-256 digest', () => {
    const signature = computeSquareSignature(KEY, URL, BODY);
    // 32 raw bytes → 44 base64 characters with padding.
    expect(signature).toMatch(/^[A-Za-z0-9+/]{43}=$/);
  });

  it('changes when the body changes', () => {
    expect(computeSquareSignature(KEY, URL, BODY)).not.toBe(
      computeSquareSignature(KEY, URL, `${BODY} `),
    );
  });

  it('changes when the notification URL changes', () => {
    // The URL is part of the signed string, which is why it must match the
    // dashboard configuration exactly.
    expect(computeSquareSignature(KEY, URL, BODY)).not.toBe(
      computeSquareSignature(KEY, `${URL}/`, BODY),
    );
  });

  it('changes when the key changes', () => {
    expect(computeSquareSignature(KEY, URL, BODY)).not.toBe(
      computeSquareSignature('other-key', URL, BODY),
    );
  });
});

describe('isValidSquareSignature', () => {
  const valid = computeSquareSignature(KEY, URL, BODY);

  it('accepts a correct signature', () => {
    expect(
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: BODY,
        providedSignature: valid,
      }),
    ).toBe(true);
  });

  it('rejects a signature made with the wrong key', () => {
    expect(
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: BODY,
        providedSignature: computeSquareSignature('wrong-key', URL, BODY),
      }),
    ).toBe(false);
  });

  it('rejects a tampered body', () => {
    expect(
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: '{"type":"catalog.version.updated","event_id":"tampered"}',
        providedSignature: valid,
      }),
    ).toBe(false);
  });

  it('rejects a missing signature', () => {
    expect(
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: BODY,
        providedSignature: undefined,
      }),
    ).toBe(false);
  });

  it('rejects a signature of the wrong length without throwing', () => {
    // timingSafeEqual throws on length mismatch, so this guards the guard.
    expect(() =>
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: BODY,
        providedSignature: 'too-short',
      }),
    ).not.toThrow();

    expect(
      isValidSquareSignature({
        signatureKey: KEY,
        notificationUrl: URL,
        rawBody: BODY,
        providedSignature: 'too-short',
      }),
    ).toBe(false);
  });
});
