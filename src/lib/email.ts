import { formatDurationText } from './constants';
import { recordEmailOutbox } from './db';
import type { AdminOwner } from './types';

export async function sendReplacedOwnerEmail(replaced: AdminOwner, appBaseUrl: string) {
  const durationBn = formatDurationText(replaced.duration_seconds, 'bn');
  const durationEn = formatDurationText(replaced.duration_seconds, 'en');
  const subject = `BangladeshiValoManush: আপনার সেরা ভালো মানুষের পালা শেষ (${durationBn}) | Title Passed On`;
  const body = [
    `হ্যালো ${replaced.display_name},`,
    ``,
    `আরেকজন বাংলাদেশী ভালো মানুষ বিলবোর্ডের পদবিটি নিয়ে নিয়েছেন!`,
    `সনদ নং: #${replaced.case_number}`,
    `আপনি সেরা ভালো মানুষ ছিলেন: ${durationBn} (${durationEn})`,
    ``,
    `পদবি ফিরিয়ে নিতে ভিজিট করুন: ${appBaseUrl}/takeover`,
    ``,
    `— বাংলাদেশী ভালো মানুষ (BangladeshiValoManush)`,
  ].join('\n');

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || 'no-reply@bangladeshivalomanush.online';

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [replaced.email_private],
          subject,
          text: body,
        }),
      });
      if (res.ok) {
        recordEmailOutbox({
          to_email: replaced.email_private,
          subject,
          body,
          sent_via: 'resend',
        });
        return;
      }
    } catch {
      // Fall back to outbox log
    }
  }

  recordEmailOutbox({
    to_email: replaced.email_private,
    subject,
    body,
    sent_via: 'local_log',
  });
}

export async function sendApprovedEmail(owner: AdminOwner, appBaseUrl: string) {
  const subject = `BangladeshiValoManush: আপনার ভালো মানুষের সনদ এখন লাইভ! (#${owner.case_number})`;
  const body = [
    `হ্যালো ${owner.display_name},`,
    ``,
    `আপনার বিলবোর্ড ছবি রিভিউ শেষে এখন লাইভ হয়ে গেছে!`,
    `দেখুন: ${appBaseUrl}`,
    ``,
    `— বাংলাদেশী ভালো মানুষ (BangladeshiValoManush)`,
  ].join('\n');

  recordEmailOutbox({
    to_email: owner.email_private,
    subject,
    body,
    sent_via: process.env.RESEND_API_KEY ? 'resend_queued' : 'local_log',
  });
}
