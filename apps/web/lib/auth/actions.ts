'use server';

import { redirect } from 'next/navigation';
import {
  forgotPasswordSchema,
  loginSchema,
  newPasswordSchema,
  onboardingSchema,
  profileSchema,
  signUpSchema,
} from '@booyah/shared';
import { appUrl, errorUrl, safeNext } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';

function fieldsFrom(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === 'string') out[key] = value;
  });
  return out;
}

export async function signIn(formData: FormData) {
  const next = safeNext(formData.get('next'));
  const parsed = loginSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/login', parsed.error.issues[0]?.message ?? 'Check your details.'));

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    redirect(errorUrl('/login', 'Email or password is incorrect, or your email is not verified yet.'));
  }
  redirect(next);
}

export async function signUp(formData: FormData) {
  const parsed = signUpSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/register', parsed.error.issues[0]?.message ?? 'Check the form.'));
  const { username, fullName, dateOfBirth, email, password } = parsed.data;

  const supabase = createClient();
  const { data: taken } = await supabase
    .from('public_player_cards')
    .select('id')
    .eq('username', username)
    .maybeSingle();
  if (taken) redirect(errorUrl('/register', 'That username is taken. Choose another.'));

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${appUrl()}/auth/callback?next=/dashboard`,
      data: { username, full_name: fullName, date_of_birth: dateOfBirth, country: 'IN' },
    },
  });
  if (error) {
    redirect(
      errorUrl(
        '/register',
        error.message.toLowerCase().includes('already') ? 'An account with this email already exists.' : error.message,
      ),
    );
  }
  redirect('/login?message=' + encodeURIComponent('Check your email and open the verification link, then sign in.'));
}

export async function signInWithGoogle() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${appUrl()}/auth/callback?next=/dashboard`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error || !data.url) redirect(errorUrl('/login', 'Google sign-in is not available right now.'));
  redirect(data.url);
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login?message=' + encodeURIComponent('You have been signed out.'));
}

export async function requestPasswordReset(formData: FormData) {
  const parsed = forgotPasswordSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/forgot-password', 'Enter a valid email address.'));
  const supabase = createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl()}/auth/callback?next=/reset-password`,
  });
  // Same message whether or not the account exists, so the form cannot be used to find accounts.
  redirect(
    '/forgot-password?message=' +
      encodeURIComponent('If an account exists for that email, a reset link is on its way.'),
  );
}

export async function updatePassword(formData: FormData) {
  const parsed = newPasswordSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/reset-password', parsed.error.issues[0]?.message ?? 'Check the form.'));
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) redirect(errorUrl('/reset-password', 'Could not update the password. Request a new link.'));
  redirect('/dashboard?message=' + encodeURIComponent('Your password has been updated.'));
}

export async function completeOnboarding(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/onboarding');

  const parsed = onboardingSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/onboarding', parsed.error.issues[0]?.message ?? 'Check the form.'));
  const { username, fullName, dateOfBirth, state, phone } = parsed.data;

  const { error } = await supabase.from('profiles').insert({
    id: user.id,
    username,
    full_name: fullName,
    date_of_birth: dateOfBirth,
    state: state ?? null,
    phone,
    country: 'IN',
  });
  if (error) {
    redirect(
      errorUrl('/onboarding', error.code === '23505' ? 'That username is taken.' : 'Could not save your profile. Try again.'),
    );
  }
  redirect('/dashboard?message=' + encodeURIComponent('Your profile is ready.'));
}

export async function updateProfile(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/profile');

  const parsed = profileSchema.safeParse(fieldsFrom(formData));
  if (!parsed.success) redirect(errorUrl('/profile', parsed.error.issues[0]?.message ?? 'Check the form.'));
  const v = parsed.data;

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: v.fullName,
      username: v.username,
      phone: v.phone,
      state: v.state ?? null,
      preferred_game: v.preferredGame,
      ff_ign: v.ffIgn ?? null,
      ff_uid: v.ffUid ?? null,
    })
    .eq('id', user.id);
  if (error) {
    redirect(errorUrl('/profile', error.code === '23505' ? 'That username is taken.' : 'Could not save changes.'));
  }
  redirect('/profile?message=' + encodeURIComponent('Profile saved.'));
}
