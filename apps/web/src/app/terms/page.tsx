import type { Metadata } from 'next';
import { LegalPageLayout, type LegalSection } from '../../components/legal/LegalPageLayout';
import { SITE_CONFIG } from '../../config/site-config';

export const metadata: Metadata = {
  title: 'Terms and Conditions | SOFE — School of Founder Education',
  description:
    'Terms governing SOFE account eligibility, course access, intellectual property, acceptable use, and account suspension.',
};

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'registration-eligibility',
    heading: '1. Account Registration and Eligibility',
    paragraphs: [
      'By accessing or using SOFE — School of Founder Education, you agree to provide accurate registration details and maintain the security of your login credentials.',
      'Accounts are personal to the individual learner and may not be shared, transferred, or operated on behalf of unauthorized third parties.',
    ],
  },
  {
    id: 'invite-cohort-access',
    heading: '2. Invite-Only and Program Access',
    paragraphs: [
      'Certain SOFE initiatives—including internships, Founder Circle community channels, or closed cohorts—may operate on an invite-only or application-reviewed basis.',
      'Admission to one program or public content area does not guarantee admission to invite-only cohorts.',
    ],
  },
  {
    id: 'course-enrollment-paid',
    heading: '3. Course Enrollment, Access Rules, and Paid Offerings',
    paragraphs: [
      'Free preview lessons may be viewed where marked publicly available. Full course access, progress tracking, and in-course quizzes require enrollment under an active learner account.',
      'Where paid courses or cohorts are offered now or in the future, access, pricing, and applicable billing conditions are governed by the specific program terms disclosed at the time of enrollment.',
    ],
  },
  {
    id: 'intellectual-property',
    heading: '4. Intellectual Property and Content Restrictions',
    paragraphs: [
      'All SOFE curriculum materials—including video lessons, playback streams, reading playbooks, executive book summaries, quiz questions, graphics, and brand marks—remain the intellectual property of SOFE or its respective licensors.',
      'You are granted a limited, non-exclusive, non-transferable license to access content strictly for personal, non-commercial educational study.',
    ],
    bullets: [
      'Do not record, download, redistribute, resell, or publicly repost protected lesson videos or course materials.',
      'Do not share signed playback URLs or bypass content access checks.',
    ],
  },
  {
    id: 'acceptable-use',
    heading: '5. User Responsibilities and Acceptable Use',
    paragraphs: [
      'You agree not to misuse the platform or interfere with its availability or integrity.',
    ],
    bullets: [
      'Do not attempt unauthorized access to learner, instructor, or administrative endpoints.',
      'Do not automate bulk scraping, spam quiz submissions, or circumvent rate-limiting controls.',
      'Do not impersonate other founders, instructors, or SOFE personnel.',
    ],
  },
  {
    id: 'suspension-termination',
    heading: '6. Account Suspension and Termination',
    paragraphs: [
      'SOFE reserves the right to restrict, suspend, or terminate accounts that violate these terms or compromise platform security.',
      'When an account is suspended, write actions (such as new enrollments, quiz submissions, and profile updates) are disabled while limited read-only access may remain available during review.',
    ],
  },
  {
    id: 'availability-limitations',
    heading: '7. Service Availability and Educational Disclaimer',
    paragraphs: [
      'SOFE provides educational materials on an as-available basis and may update, reschedule, or retire curriculum modules without prior notice.',
      'Course playbooks, frameworks, and case discussions are strictly educational and do not constitute legal, tax, financial, or investment advice.',
    ],
  },
  {
    id: 'contact-disputes',
    heading: '8. Contact and Governing Provisions',
    paragraphs: [
      `If you have questions regarding these terms or wish to raise a dispute or support inquiry, please contact ${SITE_CONFIG.contactEmail} or use the Contact page.`,
      'Registered legal entity details and governing jurisdiction will be published here upon final organizational confirmation prior to broad commercial launch.',
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPageLayout
      eyebrow="Institutional Policies"
      title="Terms and Conditions"
      subtitle="Rules and expectations governing learner accounts, curriculum access, intellectual property, and acceptable platform use on SOFE."
      lastUpdatedNote="Launch Governance Notice — Registered corporate entity name and governing law jurisdiction are pending final legal confirmation."
      sections={TERMS_SECTIONS}
      footerNote={`For terms or account inquiries, reach out via ${SITE_CONFIG.contactEmail}.`}
    />
  );
}
