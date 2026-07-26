export const SQUARE_BASE_URLS = {
  sandbox: 'https://connect.squareupsandbox.com',
  production: 'https://connect.squareup.com',
} as const;

export type SquareEnvironment = keyof typeof SQUARE_BASE_URLS;
export type LogLevel = 'debug' | 'info' | 'silent';
export type NodeEnv = 'development' | 'test' | 'production';

export interface AppConfig {
  nodeEnv: NodeEnv;
  port: number;
  logLevel: LogLevel;
  cacheTtlSeconds: number;
  webDistDir?: string;
  square: {
    accessToken: string;
    environment: SquareEnvironment;
    baseUrl: string;
  };
  webhook: {
    signatureKey?: string;
    notificationUrl?: string;
  };
}

/** Builds the typed config from the already-validated environment. */
export function configuration(): AppConfig {
  const environment = (process.env.SQUARE_ENVIRONMENT as SquareEnvironment) ?? 'sandbox';

  return {
    nodeEnv: (process.env.NODE_ENV as NodeEnv) ?? 'development',
    port: Number(process.env.PORT ?? 3000),
    logLevel: (process.env.LOG_LEVEL as LogLevel) ?? 'info',
    cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 300),
    webDistDir: process.env.WEB_DIST_DIR || undefined,
    square: {
      accessToken: process.env.SQUARE_ACCESS_TOKEN as string,
      environment,
      baseUrl: process.env.SQUARE_BASE_URL || SQUARE_BASE_URLS[environment],
    },
    webhook: {
      signatureKey: process.env.SQUARE_WEBHOOK_SIGNATURE_KEY || undefined,
      notificationUrl: process.env.SQUARE_WEBHOOK_NOTIFICATION_URL || undefined,
    },
  };
}
