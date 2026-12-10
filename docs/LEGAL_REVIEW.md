# Legal review checklist for counsel

Every policy page is a draft. Counsel should confirm the items below before launch.

1. **Gaming law.** Confirm that free, skill-based tournaments with no entry fee and no cash prizes fall outside
   restrictions under the Promotion and Regulation of Online Gaming Act, 2025 and its Rules, and that the
   rules page does not describe any prohibited activity.
2. **Minimum age and children’s data.** The product currently sets a 13+ sign-up age in
   `packages/shared/src/validation/auth.ts`. Under India’s Digital Personal Data Protection Act, 2023, a child
   is a person under 18, and verifiable parental consent may be required. Decide between raising the minimum to 18,
   or implementing parental consent, before launch.
3. **Privacy notice and rights.** Confirm wording, retention periods, grievance contact details, and the process
   for access, correction, and erasure requests.
4. **Prize policy.** Before any prize is offered, confirm eligibility, tax treatment, and any sponsor or KYC requirements.
5. **Terms.** Confirm governing law and jurisdiction placeholders, liability limits, and warranty wording.
6. **Dispute timing.** Confirm the filing window ([48] hours) and appeal window ([7] days).
7. **Trademarks.** Confirm the disclaimer on Free Fire and Free Fire MAX trademarks, and that no publisher logos
   or artwork are used without permission.
8. **Supported contact.** Set `NEXT_PUBLIC_SUPPORT_EMAIL` in Vercel once a monitored address exists.
