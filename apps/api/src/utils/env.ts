import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente obrigatória não definida: ${name}`);
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

function optionalNumber(name: string, fallback: number): number {
  const value = process.env[name];
  return value ? Number(value) : fallback;
}

export const env = {
  NODE_ENV: optional('NODE_ENV', 'development'),
  PORT: optionalNumber('PORT', 3333),
  DATABASE_URL: required('DATABASE_URL'),
  JWT_SECRET: required('JWT_SECRET'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET'),
  CORS_ORIGIN: optional('CORS_ORIGIN', 'http://localhost:3000'),
  GOOGLE_PLACES_API_KEY: optional('GOOGLE_PLACES_API_KEY', ''),
  INSTAGRAM_APP_ID: optional('INSTAGRAM_APP_ID', ''),
  INSTAGRAM_APP_SECRET: optional('INSTAGRAM_APP_SECRET', ''),
  INSTAGRAM_REDIRECT_URI: optional('INSTAGRAM_REDIRECT_URI', ''),
  EMAIL_HOST: optional('EMAIL_HOST', ''),
  EMAIL_PORT: optionalNumber('EMAIL_PORT', 587),
  EMAIL_USER: optional('EMAIL_USER', ''),
  EMAIL_PASS: optional('EMAIL_PASS', ''),
  EMAIL_FROM: optional('EMAIL_FROM', 'Seeker Sites <noreply@seekersites.app>'),
  FRONTEND_URL: optional('FRONTEND_URL', 'http://localhost:3000'),
  SITE_BASE_DOMAIN: optional('SITE_BASE_DOMAIN', 'seekersites.app'),
  USE_MOCKS: optional('USE_MOCKS', 'true') === 'true',
};