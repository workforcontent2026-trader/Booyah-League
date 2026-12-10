import { z } from 'zod';

/** Shared validation for web and, later, the Android app. Server code must re-validate. */

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
export const FF_UID_PATTERN = /^[0-9]{6,20}$/;
export const INDIAN_MOBILE_PATTERN = /^[6-9][0-9]{9}$/;
/** Minimum age to create an account. Policy choice: confirm with counsel before launch. */
export const MIN_SIGNUP_AGE = 13;
export const PREFERRED_GAMES = ['free_fire', 'free_fire_max'] as const;

/** Accepts +91, spaces, and dashes. Returns the 10-digit number only. */
export function normalizeIndianMobile(raw: string): string {
  return raw.replace(/[\s-]/g, '').replace(/^\+?91(?=[6-9][0-9]{9}$)/, '');
}

export function isAtLeastAge(dateOfBirth: string, minAge: number, today: Date = new Date()): boolean {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return false;
  const cutoff = new Date(Date.UTC(today.getUTCFullYear() - minAge, today.getUTCMonth(), today.getUTCDate()));
  return dob.getTime() <= cutoff.getTime();
}

const optionalText = (schema: z.ZodTypeAny) =>
  z.union([z.literal(''), schema]).optional().transform((v) => (v ? v : undefined));

const usernameField = z
  .string()
  .trim()
  .regex(USERNAME_PATTERN, 'Use 3 to 20 letters, numbers or underscores.');
const fullNameField = z.string().trim().min(2, 'Enter your full name.').max(80, 'Name is too long.');
const passwordField = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.');
const emailField = z.string().trim().toLowerCase().email('Enter a valid email address.');
const dateOfBirthField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date of birth.')
  .refine((v) => isAtLeastAge(v, MIN_SIGNUP_AGE), `You must be at least ${MIN_SIGNUP_AGE} years old.`);
const phoneField = z
  .string({ required_error: 'Enter your phone number.' })
  .trim()
  .min(1, 'Phone number is required.')
  .transform(normalizeIndianMobile)
  .refine((v) => INDIAN_MOBILE_PATTERN.test(v), 'Enter a valid 10-digit Indian mobile number.');

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

export const signUpSchema = z.object({
  username: usernameField,
  fullName: fullNameField,
  dateOfBirth: dateOfBirthField,
  phone: phoneField,
  email: emailField,
  password: passwordField,
});

export const onboardingSchema = z.object({
  username: usernameField,
  fullName: fullNameField,
  dateOfBirth: dateOfBirthField,
  phone: phoneField,
  state: optionalText(z.string().trim().max(60)),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const newPasswordSchema = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match.', path: ['confirm'] });

export const profileSchema = z.object({
  fullName: fullNameField,
  username: usernameField,
  phone: phoneField,
  state: optionalText(z.string().trim().max(60)),
  preferredGame: z.enum(PREFERRED_GAMES, { errorMap: () => ({ message: 'Choose a game.' }) }),
  ffIgn: optionalText(z.string().trim().min(2, 'In-game name is too short.').max(20, 'In-game name is too long.')),
  ffUid: optionalText(z.string().trim().regex(FF_UID_PATTERN, 'Free Fire UIDs are 6 to 20 digits.')),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;