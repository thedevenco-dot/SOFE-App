/**
 * SOFE Public Website & Recruitment Configuration
 *
 * Centralized configuration for public marketing, internship recruitment, and community destinations.
 */

export const INTERNSHIP_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSdOphyk1pInkYBbpZ3NuxkGvK96Vrk_-fFVAtQ6Nlya0LhsXA/viewform?usp=publish-editor';

export const FOUNDER_CIRCLE_URL = 'https://chat.whatsapp.com/GTjsni7dQrR77tWYN6nSEq';

export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  brandLine: string;
  description: string;
  internshipFormUrl: string;
  founderCircleUrl: string;
  contactEmail: string;
}

export const SITE_CONFIG: SiteConfig = {
  name: 'SOFE — School of Founder Education',
  shortName: 'SOFE',
  tagline: "Don't Just Learn Business. Learn to Build One.",
  brandLine: 'LEARN · CREATE · LEAD',
  description:
    'An ecosystem for aspiring founders, creators and future business leaders to learn, experiment, develop practical skills and turn ideas into action.',
  internshipFormUrl: process.env.NEXT_PUBLIC_INTERNSHIP_FORM_URL || INTERNSHIP_FORM_URL,
  founderCircleUrl: process.env.NEXT_PUBLIC_FOUNDER_CIRCLE_URL || FOUNDER_CIRCLE_URL,
  contactEmail: 'admissions@sofe.education',
};
