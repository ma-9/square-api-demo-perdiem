import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheService } from '../cache/cache.service';
import { CACHE_KEYS } from '../common/constants';
import { ApiError } from '../common/errors/api-error';
import type { AppConfig } from '../config/configuration';
import { isValidSquareSignature } from './webhook-signature.util';

const CATALOG_UPDATED = 'catalog.version.updated';

export interface SquareWebhookEvent {
  type?: string;
  event_id?: string;
  merchant_id?: string;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly cache: CacheService,
  ) {}

  async handle(rawBody: string, providedSignature: string | undefined, event: SquareWebhookEvent): Promise<void> {
    const { signatureKey, notificationUrl } = this.config.get('webhook', { infer: true });

    // Without a key we can't verify anything, and an unverified endpoint that
    // clears caches on demand is a free denial-of-service lever.
    if (!signatureKey || !notificationUrl) {
      throw new ApiError(
        503,
        'INTERNAL_ERROR',
        'Webhooks are not configured.',
        'set SQUARE_WEBHOOK_SIGNATURE_KEY and SQUARE_WEBHOOK_NOTIFICATION_URL to enable',
      );
    }

    if (!isValidSquareSignature({ signatureKey, notificationUrl, rawBody, providedSignature })) {
      throw new ApiError(
        401,
        'UNAUTHORIZED',
        'Invalid webhook signature.',
        'square webhook signature mismatch — check the signature key and notification URL',
      );
    }

    if (event.type === CATALOG_UPDATED) {
      // The catalog changed, so every location's cached menu is suspect;
      // locations are unaffected, so that cache is left alone.
      await this.cache.invalidateByPrefix(CACHE_KEYS.catalogPrefix);
      this.logger.log(`Webhook ${CATALOG_UPDATED} — catalog cache invalidated`);
    } else {
      this.logger.debug(`Webhook ignored: ${event.type ?? '(no type)'}`);
    }
  }
}
