import { Body, Controller, Headers, HttpCode, Post, Req, type RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { SQUARE_SIGNATURE_HEADER } from '../common/constants';
import { WebhooksService, type SquareWebhookEvent } from './webhooks.service';

@Controller('api/webhooks')
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post('square')
  @HttpCode(200)
  async receive(
    @Req() req: RawBodyRequest<Request>,
    @Headers(SQUARE_SIGNATURE_HEADER) signature: string | undefined,
    @Body() body: SquareWebhookEvent,
  ): Promise<{ received: true }> {
    await this.webhooks.handle(req.rawBody?.toString('utf8') ?? '', signature, body ?? {});
    // Acknowledge promptly; Square retries on non-2xx.
    return { received: true };
  }
}
