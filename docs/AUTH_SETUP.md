# Authentication setup (browser only)

Do these steps in the Supabase and Vercel dashboards. No terminal is needed.

## 1. Run the new migration
Supabase → SQL Editor → New query → paste `supabase/migrations/0002_auth_profiles.sql` → Run.

## 2. Set URLs
Supabase → Authentication → URL Configuration:
- Site URL: your Vercel address, for example `https://booyah-league.vercel.app`
- Redirect URLs: add both of these
  - `https://YOUR-VERCEL-ADDRESS/auth/callback`
  - `http://localhost:3000/auth/callback`

## 3. Email sign-up
Supabase → Authentication → Providers → Email: keep it enabled and keep "Confirm email" on.
Players must click the verification link before they can sign in.

## 4. Google sign-in (optional)
1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (type: Web application).
2. Under Authorized redirect URIs, paste the callback URL shown in Supabase → Authentication → Providers → Google.
3. Copy the Client ID and Client secret into Supabase → Authentication → Providers → Google, then enable it.

## 5. Vercel environment variables
Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key only), and `NEXT_PUBLIC_APP_URL`.
Redeploy after changing them.

## Notes
- The minimum sign-up age is set in `packages/shared/src/validation/auth.ts`. It is a policy choice, so confirm it with counsel.
- Only the publishable key goes in Vercel. Never use the secret key in the website.
