import Joi from 'joi';

/**
 * The literal placeholder shipped in .env.example. Left in place it produces a
 * confusing upstream 401, so it's rejected at boot with an actionable message.
 */
export const PLACEHOLDER_TOKEN = 'EAAAExampleSandboxTokenReplaceMe';

export const validationSchema = Joi.object({
  SQUARE_ACCESS_TOKEN: Joi.string()
    .required()
    .invalid(PLACEHOLDER_TOKEN)
    .messages({
      'any.required': 'SQUARE_ACCESS_TOKEN is required — get one from your Square Developer Dashboard',
      'any.invalid':
        'SQUARE_ACCESS_TOKEN is still the placeholder from .env.example. Replace it with your real Square Sandbox access token.',
    }),
  SQUARE_ENVIRONMENT: Joi.string().valid('sandbox', 'production').default('sandbox'),
  SQUARE_BASE_URL: Joi.string().uri().optional(),
  PORT: Joi.number().integer().positive().max(65535).default(3000),
  CACHE_TTL_SECONDS: Joi.number().integer().min(0).default(300),
  LOG_LEVEL: Joi.string().valid('debug', 'info', 'silent').default('info'),
  WEB_DIST_DIR: Joi.string().optional(),
  SQUARE_WEBHOOK_SIGNATURE_KEY: Joi.string().optional(),
  SQUARE_WEBHOOK_NOTIFICATION_URL: Joi.string().uri().optional(),
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
}).unknown(true);
