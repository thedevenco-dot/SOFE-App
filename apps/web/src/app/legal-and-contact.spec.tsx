import React from 'react';
import { render, screen } from '@testing-library/react';
import PrivacyPage from './privacy/page';
import TermsPage from './terms/page';
import ContactPage from './contact/page';
import { Footer } from '../components/layout/Footer';
import { MarketingFooter } from '../components/marketing/MarketingFooter';

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt || '')} />
  ),
}));

describe('Legal Pages, Contact Page, and Footer Navigation', () => {
  it('renders /privacy with accurate collection, quiz, payment, third-party, and contact disclosures', () => {
    render(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 1, name: /Privacy Policy/i })).toBeInTheDocument();
    expect(screen.getByText(/Account and Profile Information/i)).toBeInTheDocument();
    expect(screen.getByText(/Course Enrollment and Learning Progress/i)).toBeInTheDocument();
    expect(screen.getByText(/Quiz Attempts and Learning Activity/i)).toBeInTheDocument();
    expect(screen.getByText(/Paid checkout is not active/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Firebase Authentication/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Mux Video/i)).toBeInTheDocument();
    expect(screen.getAllByText(/admissions@sofe\.education/i).length).toBeGreaterThan(0);
  });

  it('renders /terms with registration, access, IP, suspension, and disclaimer provisions', () => {
    render(<TermsPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Terms and Conditions/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Account Registration and Eligibility/i)).toBeInTheDocument();
    expect(screen.getByText(/Invite-Only and Program Access/i)).toBeInTheDocument();
    expect(screen.getByText(/Intellectual Property and Content Restrictions/i)).toBeInTheDocument();
    expect(screen.getByText(/Account Suspension and Termination/i)).toBeInTheDocument();
    expect(screen.getAllByText(/admissions@sofe\.education/i).length).toBeGreaterThan(0);
  });

  it('renders /contact with verified mailto links and official external channels without fake form state', () => {
    render(<ContactPage />);

    expect(screen.getByRole('heading', { level: 1, name: /Contact SOFE/i })).toBeInTheDocument();
    const admissionsLink = screen.getByRole('link', { name: /admissions@sofe\.education/i });
    expect(admissionsLink).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:admissions@sofe.education'),
    );
    const circleLink = screen.getByRole('link', { name: /circle@sofe\.education/i });
    expect(circleLink).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:circle@sofe.education'),
    );
    expect(screen.queryByRole('button', { name: /Send Message/i })).not.toBeInTheDocument();
  });

  it('links MarketingFooter and Footer cleanly with no broken hardcoded course slugs', () => {
    const { container } = render(
      <>
        <MarketingFooter />
        <Footer />
      </>,
    );

    const links = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(links).toContain('/privacy');
    expect(links).toContain('/terms');
    expect(links).toContain('/contact');
    expect(links).toContain('/quizzes');
    expect(links).toContain('/courses');

    // Broken mock slugs must never appear anywhere
    expect(links).not.toContain('/courses/venture-finance');
    expect(links).not.toContain('/courses/product-market-fit');
    expect(links).not.toContain('/courses/leadership');
  });
});
