import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Mail, ShieldCheck, Users } from 'lucide-react';
import { FOUNDER_CIRCLE_URL, INTERNSHIP_FORM_URL, SITE_CONFIG } from '../../config/site-config';

export const metadata: Metadata = {
  title: 'Contact | SOFE — School of Founder Education',
  description:
    'Verified contact email channels and official community links for SOFE admissions, learner support, and privacy inquiries.',
};

export default function ContactPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
        color: 'var(--color-cream)',
        padding: '36px 24px 80px',
      }}
    >
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <nav aria-label="Breadcrumb" style={{ marginBottom: '24px' }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-muted)',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to SOFE Home</span>
          </Link>
        </nav>

        <header
          style={{
            paddingBottom: '28px',
            marginBottom: '32px',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <p
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--color-orange)',
              marginBottom: '10px',
            }}
          >
            Official Channels
          </p>
          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(28px, 4vw, 40px)',
              fontWeight: 700,
              lineHeight: 1.2,
              color: 'var(--color-cream)',
              marginBottom: '12px',
            }}
          >
            Contact SOFE
          </h1>
          <p style={{ fontSize: '15px', lineHeight: 1.65, color: 'var(--color-muted)' }}>
            Reach the School of Founder Education team directly through our verified email addresses
            and official program links below.
          </p>
        </header>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
            marginBottom: '28px',
          }}
        >
          {/* Admissions & General Support */}
          <section
            aria-labelledby="contact-admissions"
            style={{
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 132, 41, 0.14)',
                  color: 'var(--color-orange)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '14px',
                }}
              >
                <Mail size={20} />
              </div>
              <h2
                id="contact-admissions"
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}
              >
                Admissions & Learner Support
              </h2>
              <p style={{ fontSize: '14px', lineHeight: 1.65, color: 'var(--color-cream-muted)' }}>
                For admissions questions, curriculum inquiries, account assistance, or privacy and
                deletion requests.
              </p>
            </div>

            <a
              href={`mailto:${SITE_CONFIG.contactEmail}?subject=SOFE%20Admissions%20%26%20Learner%20Inquiry`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '10px',
                backgroundColor: 'var(--color-orange)',
                color: '#061E30',
                fontWeight: 700,
                fontSize: '14px',
                width: 'fit-content',
              }}
            >
              <span>{SITE_CONFIG.contactEmail}</span>
              <ArrowUpRight size={15} />
            </a>
          </section>

          {/* Founder Circle */}
          <section
            aria-labelledby="contact-circle"
            style={{
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(217, 144, 69, 0.14)',
                  color: 'var(--color-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '14px',
                }}
              >
                <Users size={20} />
              </div>
              <h2
                id="contact-circle"
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}
              >
                SOFE Founder Circle
              </h2>
              <p style={{ fontSize: '14px', lineHeight: 1.65, color: 'var(--color-cream-muted)' }}>
                Connect regarding Founder Circle membership, community teardowns, or peer
                masterminds.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <a
                href="mailto:circle@sofe.education?subject=SOFE%20Founder%20Circle%20Inquiry"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border-raised)',
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  color: 'var(--color-cream)',
                  fontWeight: 600,
                  fontSize: '14px',
                  width: 'fit-content',
                }}
              >
                <span>circle@sofe.education</span>
                <ArrowUpRight size={15} />
              </a>

              <a
                href={FOUNDER_CIRCLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '13px',
                  color: 'var(--color-gold)',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>Join Founder Circle on WhatsApp (opens external link)</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </section>
        </div>

        <section
          aria-labelledby="contact-programs"
          style={{
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <ShieldCheck size={18} color="var(--color-orange)" />
            <h2
              id="contact-programs"
              className="font-heading"
              style={{ fontSize: '18px', fontWeight: 700 }}
            >
              Internship Applications & Legal Requests
            </h2>
          </div>
          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.65,
              color: 'var(--color-cream-muted)',
              marginBottom: '14px',
            }}
          >
            Internship applications are accepted through our official external application form.
            Please use email above for support, privacy, or account inquiries—direct web form
            submissions are intentionally disabled until a dedicated support inbox backend is
            connected.
          </p>
          <a
            href={INTERNSHIP_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--color-orange)',
            }}
          >
            <span>Open 2026 Internship Application Form</span>
            <ArrowUpRight size={15} />
          </a>
        </section>

        <footer
          style={{
            paddingTop: '24px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '20px',
            fontSize: '13px',
          }}
        >
          <Link href="/privacy" style={{ color: 'var(--color-muted)' }}>
            Privacy Policy
          </Link>
          <Link href="/terms" style={{ color: 'var(--color-muted)' }}>
            Terms and Conditions
          </Link>
          <Link href="/courses" style={{ color: 'var(--color-orange)', fontWeight: 600 }}>
            Explore Courses
          </Link>
        </footer>
      </div>
    </div>
  );
}
