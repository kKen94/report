/** A complete, valid set of the variables the api reads in production, but for the token's file, which has to exist. */
export const ENVIRONMENT = {
  NODE_ENV: 'production',
  PORT: '8080',
  LOG_LEVEL: 'warn',
  APP_VERSION: '1.4.0',
  REPORT_DATABASE_URL: 'postgres://report@db:5432/report',
  REPORT_CLIENT_DIR: '/app/client',
  REPORT_PUBLIC_URL: 'https://report.example.com',
} as const;
