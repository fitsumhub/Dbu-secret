function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  DATABASE_URL: required('DATABASE_URL'),
  JWT_SECRET: required('JWT_SECRET'),
  ADMIN_ORIGIN: process.env.ADMIN_ORIGIN ?? 'http://localhost:5173',
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ?? '',
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET ?? '',
  CHANNEL_ID: process.env.CHANNEL_ID ?? '',
  DISCUSSION_GROUP_ID: process.env.DISCUSSION_GROUP_ID ?? '',
};
