import { redirect } from 'next/navigation';

export default function RegisterPage() {
  redirect('/login?message=' + encodeURIComponent('Sign up with Google. Your account is created the first time you sign in.'));
}