/**
 * Policy and rules content. DRAFT: every page built from this file must be reviewed by
 * qualified Indian counsel before launch. Placeholders are written in [square brackets].
 */

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}

export interface PolicyDoc {
  title: string;
  updated: string;
  intro?: string;
  sections: PolicySection[];
}

export const UPDATED = '10 December 2026';

export const POLICIES = {
  about: {
    title: 'About BOOYAH LEAGUE',
    updated: UPDATED,
    intro: 'PLAY. COMPETE. CONQUER.',
    sections: [
      {
        heading: 'Who we are',
        paragraphs: [
          'BOOYAH LEAGUE organizes competitive Free Fire and Free Fire MAX esports tournaments for solo, duo and squad players. We run the events, publish the rules and scoring, record match results, and rank players and teams.',
          'Our competitions are decided by gameplay: placement, kills, teamwork, and strategy.',
        ],
      },
      {
        heading: 'What we do not do',
        paragraphs: [
          'BOOYAH LEAGUE is not a gambling, betting, wagering or prediction platform. We do not offer odds, stakes, random rewards, or player-versus-player money contests. Free tournaments need no payment.',
        ],
      },
      {
        heading: 'Independence',
        paragraphs: [
          'Free Fire and Free Fire MAX are trademarks of their respective owners. BOOYAH LEAGUE is an independent organizer and is not affiliated with or endorsed by the game publisher unless a partnership is stated publicly.',
        ],
      },
    ],
  },

  rules: {
    title: 'Rules and Regulations',
    updated: UPDATED,
    intro: 'These rules apply to every BOOYAH LEAGUE tournament, match and account. Each tournament may add its own rules, which must not conflict with these.',
    sections: [
      {
        heading: 'A. Player eligibility',
        items: [
          'Provide accurate registration details.',
          'Play only with your own valid Free Fire UID.',
          'Use an appropriate in-game name.',
          'Meet the minimum age published for each tournament.',
          'Accept the tournament rules before registering.',
          'Never use another person’s account.',
        ],
      },
      {
        heading: 'B. Fair play',
        paragraphs: ['The following are strictly prohibited. Violations may lead to disqualification, suspension, or permanent ban after review.'],
        items: [
          'Hacking, aimbots, wallhacks, and any cheating software or script.',
          'Unauthorized modifications of the game or its files.',
          'Exploiting game bugs for advantage.',
          'Teaming with opposing teams or any collusion.',
          'Match fixing and deliberately manipulating results.',
          'Impersonating another player or team.',
          'Any unauthorized third-party software.',
        ],
      },
      {
        heading: 'C. Tournament rules',
        items: [
          'Each tournament publishes its game mode and format.',
          'Match schedules are published in advance.',
          'Room IDs and passwords are shared only with confirmed participants, during the published window.',
          'Join within the announced time. Late arrivals may forfeit their place.',
          'Follow organizer instructions during matches.',
          'Squad tournaments follow the published team-size requirements.',
          'Substitutions require organizer approval.',
          'Results are recorded transparently and published.',
        ],
      },
      {
        heading: 'D. Scoring',
        items: [
          'Placement and kill points are published before each tournament.',
          'Total points equal placement points plus kill points, calculated the same way for every entrant.',
          'Tiebreak criteria are disclosed in advance. The default order is total points, then wins, then kills.',
          'Organizers keep match-result records.',
          'Players can report incorrect results through the dispute process.',
        ],
      },
      {
        heading: 'E. Disputes and complaints',
        items: [
          'Players may file a dispute on a published match result.',
          'Include screenshots or recordings where available.',
          'Organizers review every complaint fairly and document the decision.',
          'Players may appeal. See the Dispute Resolution Policy.',
          'Abuse of the complaint system may lead to moderation action.',
        ],
      },
      {
        heading: 'F. Cancellation',
        items: [
          'Organizers publish cancellation notices.',
          'Participants receive a clear explanation.',
          'Any refund obligation is met under the Refund and Cancellation Policy.',
          'Rescheduled matches are announced in advance.',
        ],
      },
      {
        heading: 'G. Player conduct',
        items: [
          'No abusive language, harassment, threats, or discrimination.',
          'Do not accuse others of cheating without reasonable evidence.',
          'Respect other players, teams, and organizers.',
        ],
      },
      {
        heading: 'H. Account security',
        items: [
          'Protect your login credentials and never share your account.',
          'Suspicious activity may trigger account verification.',
          'Report compromised accounts as soon as you notice them.',
          'Organizers and staff will never ask for your password or one-time codes.',
        ],
      },
      {
        heading: 'I. Privacy',
        paragraphs: ['Personal information is handled under the Privacy Policy. Player UIDs and contact details are never shown publicly.'],
      },
      {
        heading: 'J. Payments and prizes',
        items: [
          'No betting, wagering, or deposits made to place bets.',
          'No random or gambling-based rewards and no player-versus-player stakes.',
          'No misleading prize advertisements.',
          'No paid entry is offered at this time. Any future fee requires legal approval before it is introduced.',
          'Prizes, if offered, are awarded according to published results and applicable law. See the Prize Policy.',
        ],
      },
      {
        heading: 'K. Organizer responsibilities',
        items: [
          'Publish accurate tournament information.',
          'Keep competition fair and do not manipulate results.',
          'Log all administrative actions.',
          'Handle complaints professionally.',
          'Document the reason for any disciplinary action.',
        ],
      },
    ],
  },

  'fair-play': {
    title: 'Fair Play Policy',
    updated: UPDATED,
    intro: 'Fair competition is the foundation of every BOOYAH LEAGUE event.',
    sections: [
      {
        heading: 'What fair play means',
        paragraphs: ['Every entrant plays by the same rules, on their own account, with their own skill. Results must reflect what happened in the match.'],
      },
      {
        heading: 'Prohibited conduct',
        items: [
          'Hacking, cheat software, aimbots, wallhacks, or scripts.',
          'Modifying the game, its files, or its network traffic.',
          'Exploiting bugs or glitches for an advantage.',
          'Collusion, including sharing information with opposing teams.',
          'Match fixing or any attempt to influence results for money or favours.',
          'Account sharing, boosting, or playing on someone else’s account.',
        ],
      },
      {
        heading: 'How violations are handled',
        paragraphs: [
          'Reports are reviewed by an organizer who checks the available evidence, such as match records, recordings, and the account history. Penalties follow a documented ladder: warning, disqualification from the event, suspension, or permanent ban. The reason for each action is recorded.',
        ],
      },
    ],
  },

  'anti-cheating': {
    title: 'Anti-Cheating Policy',
    updated: UPDATED,
    sections: [
      {
        heading: 'Our position',
        paragraphs: ['We do not tolerate cheating of any kind. This policy explains how we prevent it, how to report it, and what happens next.'],
      },
      {
        heading: 'Prevention',
        items: [
          'Entrants must register with their own Free Fire UID.',
          'Organizers may request match recordings or screenshots from any entrant.',
          'Results are entered from verified match data and logged with a reason for each change.',
          'Suspicious patterns may trigger additional review or account verification.',
        ],
      },
      {
        heading: 'Reporting',
        paragraphs: [
          'Report suspected cheating through a dispute on the match page, or contact support. Include the match, the players involved, and any evidence you have. Please do not post accusations publicly without evidence.',
        ],
      },
      {
        heading: 'Review and penalties',
        paragraphs: [
          'An organizer reviews each report. Penalties can include disqualification from an event, suspension, or a permanent ban. Players can appeal under the Dispute Resolution Policy.',
          'Accusations made in bad faith may lead to moderation action against the person making them.',
        ],
      },
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    updated: UPDATED,
    intro: 'This policy explains what personal data we collect, why, and how you can control it. It is a draft pending legal review, including against the Digital Personal Data Protection Act, 2023 and its rules.',
    sections: [
      {
        heading: 'Information we collect',
        items: [
          'Account details: email, username, full name, date of birth, phone (optional), state and country.',
          'Gaming details: in-game name, Free Fire UID, preferred game.',
          'Team and registration records, match participation, results, and disputes.',
          'Technical data needed to keep your account secure, such as sign-in times.',
        ],
      },
      {
        heading: 'How we use it',
        items: [
          'To create and secure your account.',
          'To register you for tournaments and prevent duplicate entries.',
          'To verify eligibility, including age and game version.',
          'To publish results and rankings, showing your username or team name only.',
          'To send notices about your registrations, room details, and results.',
        ],
      },
      {
        heading: 'What we never publish',
        paragraphs: ['We never show your email, phone number, date of birth, or Free Fire UID publicly. Your UID is visible only to your own team and to staff who verify registrations.'],
      },
      {
        heading: 'Service providers',
        paragraphs: [
          'We use Supabase for the database and authentication, and Vercel for hosting. These providers process data on our behalf. We do not sell personal data.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'You can ask to access, correct, or delete your personal data, and to withdraw consent where it applies. Send requests to the address on the Contact page. We will respond within the timeframe set by applicable law.',
          'Account deletion is handled through a support request until a self-service option is available. [Confirm the timeframe with counsel.]',
        ],
      },
      {
        heading: 'Children',
        paragraphs: [
          'Players who are under 18 must follow the age rules for each tournament. [Counsel must confirm the minimum account age and whether verifiable parental consent is required before launch.]',
        ],
      },
      {
        heading: 'Retention and security',
        paragraphs: [
          'We keep data only as long as needed for the purposes above, or as required by law. [Insert retention periods after review.] We use access controls, row-level security, encryption for room credentials, and audit logs for administrative actions.',
        ],
      },
    ],
  },

  terms: {
    title: 'Terms and Conditions',
    updated: UPDATED,
    sections: [
      {
        heading: 'Acceptance',
        paragraphs: ['By creating an account or using BOOYAH LEAGUE, you agree to these terms, the Rules and Regulations, and the policies linked from our footer.'],
      },
      {
        heading: 'Eligibility and accounts',
        items: [
          'You must meet the minimum age for the service and each tournament.',
          'Keep your login details secure. You are responsible for activity on your account.',
          'Provide accurate information and keep it up to date.',
        ],
      },
      {
        heading: 'Free competition',
        paragraphs: [
          'Tournaments are free to enter. BOOYAH LEAGUE does not operate betting, wagering, or gambling services. Nothing on this site is an offer to gamble.',
        ],
      },
      {
        heading: 'Conduct and enforcement',
        paragraphs: [
          'You agree to the Rules and Regulations and the Fair Play Policy. We may warn, suspend, or ban accounts that break these terms, after a documented review.',
        ],
      },
      {
        heading: 'Content',
        paragraphs: [
          'You keep rights to content you upload, such as team logos and evidence. You grant us permission to display it on the platform for tournament purposes. Do not upload content you do not have the right to use.',
        ],
      },
      {
        heading: 'Disclaimers and liability',
        paragraphs: [
          'The service is provided as is. We work to keep it available and accurate, but we do not guarantee uninterrupted service. To the extent permitted by law, our liability is limited. [Counsel to confirm liability caps and warranty wording.]',
        ],
      },
      {
        heading: 'Governing law',
        paragraphs: ['These terms are governed by the laws of India. Disputes fall under the courts at [city, state]. [Counsel to confirm.]'],
      },
      {
        heading: 'Changes',
        paragraphs: ['We may update these terms. Material changes will be announced in the app and on this page before they take effect.'],
      },
    ],
  },

  'refund-policy': {
    title: 'Refund and Cancellation Policy',
    updated: UPDATED,
    sections: [
      {
        heading: 'Free tournaments',
        paragraphs: ['No entry fee is charged for free tournaments, so no refund applies. Withdrawing from a tournament is handled through your registration page.'],
      },
      {
        heading: 'Cancelled tournaments',
        items: [
          'Organizers publish a cancellation notice on the tournament page and in notifications.',
          'The notice explains the reason and any next steps, such as a reschedule.',
          'Any future fee would be refunded in full if an event is cancelled by the organizer.',
        ],
      },
      {
        heading: 'Future paid entries',
        paragraphs: [
          'Paid entry is not offered. If it is introduced after legal approval, this section will be updated with the refund timing and method before any fee is taken.',
        ],
      },
    ],
  },

  'prize-policy': {
    title: 'Prize Distribution Policy',
    updated: UPDATED,
    sections: [
      {
        heading: 'Current position',
        paragraphs: [
          'BOOYAH LEAGUE does not currently offer cash prizes. Any prize announced in future will be published before the tournament with its eligibility rules, and must be approved under applicable law before it is offered.',
        ],
      },
      {
        heading: 'Eligibility for prizes',
        items: [
          'Prizes are awarded only according to published results, after verification.',
          'Winners may be asked to verify identity, Free Fire UID, and match records.',
          'Winners may need to provide details required for tax or legal reporting.',
          'Organizers may withhold a prize while a dispute or investigation is open.',
        ],
      },
      {
        heading: 'Announcement',
        paragraphs: ['Winners are announced on the tournament standings page and through notifications. Prize timelines will be stated in each tournament’s rules.'],
      },
    ],
  },

  'dispute-policy': {
    title: 'Dispute Resolution Policy',
    updated: UPDATED,
    sections: [
      {
        heading: 'Filing a dispute',
        items: [
          'Disputes may be filed on a match that has published results, by a player on the confirmed roster.',
          'File within [48] hours of results being published, unless the organizer allows more time.',
          'Describe the issue clearly and attach evidence such as screenshots or recordings.',
        ],
      },
      {
        heading: 'Review',
        items: [
          'An organizer reviews the match record and the evidence.',
          'Organizers may ask the involved players for more information.',
          'Every decision is documented with a reason and recorded in the audit log.',
        ],
      },
      {
        heading: 'Appeals',
        paragraphs: [
          'You may appeal once within [7] days of a decision. An appeal is reviewed by a staff member who did not make the original decision.',
        ],
      },
      {
        heading: 'Misuse',
        paragraphs: ['Filing false, repeated, or abusive disputes may lead to moderation action, including restrictions on filing disputes or account suspension.'],
      },
    ],
  },

  'responsible-gaming': {
    title: 'Responsible Gaming and Player Safety',
    updated: UPDATED,
    intro: 'BOOYAH LEAGUE is built for healthy competition. We want every player to enjoy the game safely.',
    sections: [
      {
        heading: 'Play in balance',
        items: [
          'Take regular breaks, especially during long tournament days.',
          'Keep sleep, school or work, and time with others a priority.',
          'Stop if gaming makes you feel anxious, angry, or unable to rest.',
        ],
      },
      {
        heading: 'Age and parental involvement',
        paragraphs: [
          'Players under 18 should involve a parent or guardian in registration and in any team or tournament commitments. [Counsel to confirm the approach before launch.]',
        ],
      },
      {
        heading: 'Respectful community',
        items: [
          'Harassment, threats, and discrimination are not tolerated.',
          'Report abusive behaviour through support or the dispute process.',
          'Never share personal information, such as your address or school, in team chats or public posts.',
        ],
      },
      {
        heading: 'Protect your account',
        items: [
          'Never share your password or one-time codes. Staff will never ask for them.',
          'Be wary of offers of money, coaching, or account help from strangers.',
        ],
      },
      {
        heading: 'Need help?',
        paragraphs: [
          'If you or someone you know is struggling with wellbeing, reach out to a trusted person or local support service. In an emergency, contact local emergency services immediately.',
        ],
      },
    ],
  },
} satisfies Record<string, PolicyDoc>;

export type PolicySlug = keyof typeof POLICIES;

export const FAQ: { q: string; a: string }[] = [
  {
    q: 'Is it free to join a tournament?',
    a: 'Yes. Current tournaments are free to enter. We do not offer betting, wagering, or prediction features.',
  },
  {
    q: 'Do you offer cash prizes?',
    a: 'Not at this time. Any future prize will be announced in advance with its rules. See the Prize Distribution Policy.',
  },
  {
    q: 'How do I register?',
    a: 'Create an account, add your Free Fire UID and in-game name to your profile, then open a tournament and register. Duo and squad teams are registered by the team leader.',
  },
  {
    q: 'Why do you need my Free Fire UID?',
    a: 'We use it to verify your entry and prevent duplicate registrations in the same tournament. Your UID is never shown publicly.',
  },
  {
    q: 'Where do room details appear?',
    a: 'On your match page, once you are a confirmed participant and the organizer has opened the room window. You will also get a notification.',
  },
  {
    q: 'What if I think a result is wrong?',
    a: 'File a dispute from the match page within the time window in the Dispute Resolution Policy. Attach screenshots or a recording if you have them.',
  },
  {
    q: 'Which games are supported?',
    a: 'Free Fire and Free Fire MAX, in solo, duo and squad modes. Each tournament states its game version.',
  },
  {
    q: 'How do I delete my account or request my data?',
    a: 'Contact support from the Contact page. Self-service deletion is planned. See the Privacy Policy.',
  },
];
