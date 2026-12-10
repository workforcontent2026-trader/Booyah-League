export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

/** Support address shown on the Contact page. Set NEXT_PUBLIC_SUPPORT_EMAIL in Vercel before launch. */
export function supportEmail(): string | null {
  return process.env.NEXT_PUBLIC_SUPPORT_EMAIL || null;
}

/** Only allow same-site relative redirects, to prevent open redirects. */
export function safeNext(value: unknown, fallback = '/dashboard'): string {
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) return value;
  return fallback;
}

export function errorUrl(path: string, message: string): string {
  return `${path}?error=${encodeURIComponent(message)}`;
}
