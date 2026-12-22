import { redirect } from 'next/navigation';

export default function MockPayRedirectPage() {
  redirect('/takeover');
}
