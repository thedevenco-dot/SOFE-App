import type { Metadata } from 'next';
import { LegalPageLayout, type LegalSection } from '../../components/legal/LegalPageLayout';
import { SITE_CONFIG } from '../../config/site-config';

export const metadata: Metadata = {
  title: 'Privacy Policy | SOFE — School of Founder Education',
  description:
    'How SOFE handles learner account data, course enrollments, quiz activity, third-party infrastructure, and deletion requests.',
};

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'account-profile',
    heading: '1. Account and Profile Information',
    paragraphs: [
      'When you create or sign in to a SOFE learner account, we receive authentication identifiers from Firebase Authentication (such as your Firebase UID, email address, and/or phone number depending on your sign-in method).',
      'During onboarding and profile updates, you may also provide profile details including your display name, headline, biography, timezone, learning interests, and founder goals.',
    ],
  },
  {
    id: 'enrollments-progress',
    heading: '2. Course Enrollment and Learning Progress',
    paragraphs: [
      'To operate your curriculum workspace and resume-learning experience, SOFE records course enrollments and lesson-level progress.',
    ],
    bullets: [
      'Enrolled courses, enrollment status, and enrollment source.',
      'Lesson completion status, watched video duration checkpoints, percentage progress, and last accessed timestamps.',
      'Bookmarked articles and followed topics saved to your account.',
    ],
  },
  {
    id: 'quiz-activity',
    heading: '3. Quiz Attempts and Learning Activity',
    paragraphs: [
      'When you submit an in-lesson quiz or daily diagnostic practice assessment, SOFE stores your submitted answers, server-evaluated score, pass/fail result, and associated learning activity records.',
      'This activity also powers your daily practice schedule, active learning streak tracking, points ledger balance, achievements, and in-app notifications.',
    ],
  },
  {
    id: 'payment-processing',
    heading: '4. Payment Processing',
    paragraphs: [
      'Paid checkout is not active inside this web application MVP. Should SOFE introduce paid courses or cohorts in the future, billing and payment instrument handling would be delegated to an external payment processor rather than stored directly on SOFE application servers.',
    ],
  },
  {
    id: 'cookies-third-parties',
    heading: '5. Authentication Storage, Third-Party Services, and Diagnostics',
    paragraphs: [
      'SOFE uses browser authentication state and essential third-party infrastructure strictly to deliver sign-in, protected video streaming, and application reliability:',
    ],
    bullets: [
      'Firebase Authentication: verifies learner identity tokens and maintains your active session.',
      'Mux Video: delivers protected HLS video playback using time-limited signed playback tokens for authorized lessons.',
      'Sentry (when configured in runtime): captures unexpected technical errors to help diagnose service reliability issues.',
      'Standard API request and security logging (such as rate-limiting and audit records) to protect accounts and prevent abuse. SOFE does not run third-party advertising trackers.',
    ],
  },
  {
    id: 'retention-deletion',
    heading: '6. Data Retention, Deletion, and Contact Requests',
    paragraphs: [
      'Learning records are retained while your account remains active so your curriculum progress, quiz history, and achievements remain available across sessions. In-app notification records expire automatically after 90 days.',
      `To request corrections to your account information, ask questions about your data, or request account deletion, please contact us at ${SITE_CONFIG.contactEmail} or visit the Contact page.`,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      eyebrow="Institutional Policies"
      title="Privacy Policy"
      subtitle="An accurate overview of the learner account, curriculum progress, and operational data processed by SOFE — School of Founder Education."
      lastUpdatedNote="Launch Governance Notice — Legal entity name, registered address, and dedicated privacy contact are pending final legal confirmation."
      sections={PRIVACY_SECTIONS}
      footerNote={`Questions or deletion requests can be sent to ${SITE_CONFIG.contactEmail}.`}
    />
  );
}
