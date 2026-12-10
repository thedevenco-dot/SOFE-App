'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Sparkles,
  ChevronDown,
  CheckCircle2,
  Users,
  Zap,
  Target,
  Compass,
  Lightbulb,
  Cpu,
  FileText,
  Check,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { MarketingHeader } from '../components/marketing/MarketingHeader';
import { MarketingFooter } from '../components/marketing/MarketingFooter';
import { ActionModal } from '../components/marketing/ActionModal';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG, INTERNSHIP_FORM_URL, FOUNDER_CIRCLE_URL } from '../config/site-config';
import { useAuth } from '../lib/auth-context';

export default function MarketingLandingPage() {
  const { isAuthenticated, isSuspended, sofeUser } = useAuth();

  // Modal state for configurable external CTAs
  const [modalType, setModalType] = useState<'internship' | 'founder-circle' | null>(null);

  // Ecosystem active tab state
  const [activeEcosystemTab, setActiveEcosystemTab] = useState<number>(0);

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const learnerDestination = isAuthenticated
    ? !isSuspended && sofeUser && !sofeUser.onboardingCompletedAt
      ? '/onboarding'
      : '/dashboard'
    : '/login?next=%2Fdashboard';

  const getEcosystemCta = (tabId: string): { label: string; href: string } => {
    switch (tabId) {
      case 'home':
        return { label: 'Open Learner OS', href: learnerDestination };
      case 'learn':
        return { label: 'Explore Courses', href: '/courses' };
      case 'practise':
        return { label: 'Open Quizzes', href: '/quizzes' };
      case 'startup-world':
        return { label: 'Read Articles', href: '/articles' };
      case 'profile':
        return {
          label: isAuthenticated ? 'Open Profile' : 'Open App',
          href: isAuthenticated ? '/profile' : '/login?next=%2Fprofile',
        };
      default:
        return { label: 'Explore Courses', href: '/courses' };
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  // 6 Ecosystem Areas from the application reference
  const ecosystemItems = [
    {
      id: 'home',
      letter: 'A',
      title: 'Home',
      tagline: 'Personalized Learning Dashboard',
      status: 'Available in OS',
      isUpcoming: false,
      desc: 'Your central founder cockpit. Track daily learning streaks, monitor curriculum progress, view recommended masterclasses, and manage your personalized action plan.',
      features: [
        'Daily founder habit & streak tracker',
        'Personalized course recommendation feed',
        'Next lesson quick-resume widget',
        'Venture milestones checklist',
      ],
      image:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'learn',
      letter: 'B',
      title: 'Learn',
      tagline: 'Courses, Masterclasses, Books & Articles',
      status: 'Available in OS',
      isUpcoming: false,
      desc: 'A comprehensive multimedia curriculum. Cinema-grade video masterclasses, synthesized executive books (Grove, Thiel, Helmer), and deep strategic reading rooms.',
      features: [
        'HD video player with synced transcripts',
        'Executive summaries of foundational books',
        'Tactical strategy essays & tear-downs',
        'Downloadable financial models & PRD templates',
      ],
      image:
        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'practise',
      letter: 'C',
      title: 'Practise',
      tagline: 'Quizzes, Brain Games & Practical Scenarios',
      status: 'Active in OS',
      isUpcoming: false,
      desc: 'Test your instincts under uncertainty. Work through high-stakes founder dilemmas, cap table quizzes, unit economics calculations, and earn founder judgment points.',
      features: [
        'Interactive founder dilemma simulations',
        'Diagnostic unit economics & cap table quizzes',
        'Decision-making speed & accuracy metrics',
        'Milestone-based knowledge badges',
      ],
      image:
        'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'startup-world',
      letter: 'D',
      title: 'Startup World',
      tagline: 'Teardowns, Articles & Business Insights',
      status: 'Available in OS',
      isUpcoming: false,
      desc: 'Real-time analysis of market inflection points. Deconstruct how iconic startups found early defensibility, scaled customer acquisition, and structured term sheets.',
      features: [
        'Forensic startup case studies (Stripe, Figma, Notion)',
        'Market timing & AI shift analyses',
        '0-to-1 customer discovery frameworks',
        'Founder interviews & teardowns',
      ],
      image:
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'network',
      letter: 'E',
      title: 'Network',
      tagline: 'Connect, Collaborate & Share Ideas',
      status: 'Upcoming in 2026',
      isUpcoming: true,
      desc: 'A high-agency directory of future founders, technical builders, and operators. Connect with peers based on complementary skills, share project updates, and discover co-founders.',
      features: [
        'Founder skill & stage matching directory',
        'Co-founder discovery & project collaboration',
        'Intimate peer study cohorts',
        'Asynchronous feedback on pitch decks',
      ],
      image:
        'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1000&q=80',
    },
    {
      id: 'profile',
      letter: 'F',
      title: 'Profile',
      tagline: 'Progress, Achievements & Portfolio',
      status: 'Available in OS',
      isUpcoming: false,
      desc: 'Your living founder portfolio. Showcase completed cap table models, validated customer interview syntheses, earned certificates, and verified learning milestones.',
      features: [
        'Verified founder certificates & credentials',
        'Portfolio of built venture artifacts',
        'Learning analytics & hours invested',
        'Public founder profile link',
      ],
      image:
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
    },
  ];

  // 9 FAQ Questions
  const faqData = [
    {
      q: 'What is SOFE?',
      a: 'SOFE stands for the School of Founder Education. We are an ecosystem for aspiring founders, creators, and future business leaders designed to bridge the gap between academic business theory and real-world execution. Our guiding philosophy is LEARN · CREATE · LEAD.',
    },
    {
      q: 'Who can join SOFE?',
      a: 'SOFE is built for ambitious individuals with high agency: aspiring founders with new ideas, university students looking for real startup exposure, software engineers and designers building products, and early operators seeking to master 0-to-1 venture mechanics.',
    },
    {
      q: 'What does SOFE teach?',
      a: 'Our curriculum focuses on practical founder skills: non-consensus problem formulation, customer discovery (The Mom Test), cap table and dilution mathematics, unit economics and CAC payback modeling, product-led distribution flywheels, and executive resilience.',
    },
    {
      q: 'How does the learning experience work?',
      a: 'SOFE operates as a multi-format digital operating system. Learners watch structured video masterclasses, read tactical essays and executive book summaries, solve scenario-based dilemmas in Practise, and construct actual venture assets such as cap tables and financial models.',
    },
    {
      q: 'What internship opportunities are available at SOFE?',
      a: 'We offer cohort-based internships across four primary domains: Curriculum & Venture Research, Community & Growth, Product & Engineering, and Content & Storytelling. Interns work directly on core initiatives, collaborate closely with team leads, and gain firsthand venture building experience.',
    },
    {
      q: 'How do I apply for an internship?',
      a: 'Click the "Apply for an Internship" button on this website to complete our official Google Form application. The form collects your background, domain interests, and examples of past projects. Shortlisted candidates are invited for a short practical exercise and a conversational interview.',
    },
    {
      q: 'What is SOFE Founder Circle?',
      a: 'SOFE Founder Circle is our curated community for curious minds, aspiring founders, and proactive builders. Members participate in weekly founder teardowns, peer mastermind circles, operator AMAs, and collaborative feedback sessions.',
    },
    {
      q: 'How can I join Founder Circle?',
      a: 'You can register your interest by clicking "Join Founder Circle" on this page. We review applications to ensure every member shares our culture of intellectual curiosity, mutual support, and high agency.',
    },
    {
      q: 'Is SOFE an online learning platform?',
      a: 'SOFE includes a digital learning operating system, but it is far more than a video platform. It is an end-to-end founder ecosystem combining self-paced instruction, live tools, interactive practice, internship opportunities, and an active founder community.',
    },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
      }}
    >
      {/* 0. MARKETING NAVIGATION HEADER */}
      <MarketingHeader />

      {/* ========================================================================= */}
      {/* 01. HERO SECTION: "Don't Just Learn Business. Learn to Build One."        */}
      {/* ========================================================================= */}
      <section
        id="hero"
        style={{
          position: 'relative',
          paddingTop: '64px',
          paddingBottom: '96px',
          overflow: 'hidden',
          background: 'radial-gradient(ellipse at 50% 0%, #16324a 0%, #061e30 75%)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        {/* Subtle grid texture overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.03,
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            pointerEvents: 'none',
          }}
        />

        <div
          className="container"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '32px',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {/* Eyebrow Pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 18px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 132, 41, 0.12)',
              border: '1px solid rgba(255, 132, 41, 0.3)',
              boxShadow: '0 0 20px rgba(255, 132, 41, 0.15)',
            }}
          >
            <div style={{ position: 'relative', width: '22px', height: '22px' }}>
              <Image
                src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
                alt="SOFE"
                fill
                style={{ objectFit: 'contain' }}
                priority
              />
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--color-orange)',
              }}
            >
              School of Founder Education &bull; {SITE_CONFIG.brandLine}
            </span>
          </div>

          {/* Main Headline */}
          <div style={{ maxWidth: '960px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h1
              className="font-heading"
              style={{
                fontSize: 'clamp(2.75rem, 6vw, 5.25rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
                lineHeight: 1.1,
                letterSpacing: '-0.025em',
                margin: 0,
              }}
            >
              Don't Just Learn Business.{' '}
              <span
                style={{
                  color: 'var(--color-orange)',
                  fontStyle: 'italic',
                  textShadow: '0 0 35px rgba(255, 132, 41, 0.35)',
                }}
              >
                Learn to Build One.
              </span>
            </h1>
            <p
              style={{
                fontSize: 'clamp(1.1rem, 2vw, 1.45rem)',
                fontWeight: 500,
                color: 'var(--color-cream-muted)',
                lineHeight: 1.5,
                maxWidth: '820px',
                margin: '0 auto',
              }}
            >
              {SITE_CONFIG.description}
            </p>
          </div>

          {/* Dual Primary Platform CTAs */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginTop: '8px',
            }}
          >
            <Link href={learnerDestination}>
              <Button
                variant="primary"
                size="lg"
                iconRight={<ArrowRight size={18} />}
                style={{
                  backgroundColor: 'var(--color-orange)',
                  color: '#fff',
                  fontWeight: 600,
                  boxShadow: '0 4px 24px rgba(255, 132, 41, 0.45)',
                  padding: '14px 28px',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                Start Learning
              </Button>
            </Link>

            <Link href="/courses">
              <Button
                variant="secondary"
                size="lg"
                iconLeft={<BookOpen size={18} color="var(--color-orange)" />}
                style={{
                  backgroundColor: 'var(--color-slate-card)',
                  borderColor: 'var(--color-border-raised)',
                  color: 'var(--color-cream)',
                  padding: '14px 28px',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                Explore Courses
              </Button>
            </Link>
          </div>

          {/* Micro-Indicator & Cohort Links */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '20px',
              fontSize: '12px',
              color: 'var(--color-muted)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} style={{ color: 'var(--color-success)' }} /> 2026 Internship Cohort
              Open
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} style={{ color: 'var(--color-success)' }} /> High-Agency Peer
              Community
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} style={{ color: 'var(--color-success)' }} /> Practitioner-Led
              Curriculum
            </span>
            <a
              href={INTERNSHIP_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--color-orange)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Apply for Internship <ArrowUpRight size={13} />
            </a>
            <a
              href={FOUNDER_CIRCLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--color-gold)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Join Founder Circle <ArrowUpRight size={13} />
            </a>
          </div>

          {/* Asymmetric Editorial Photo Collage */}
          <div
            style={{
              width: '100%',
              maxWidth: '1120px',
              marginTop: '36px',
              display: 'grid',
              gridTemplateColumns: 'repeat(12, 1fr)',
              gap: '16px',
            }}
          >
            {/* Big Main Image: Young team brainstorming */}
            <div
              style={{
                gridColumn: 'span 7',
                position: 'relative',
                height: '380px',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid var(--color-border-raised)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="hero-col-main"
            >
              <Image
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80"
                alt="Young founders collaborating in modern workspace"
                fill
                style={{ objectFit: 'cover' }}
                priority
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(6,30,48,0.85) 0%, transparent 60%)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: '24px',
                }}
              >
                <div>
                  <Badge variant="orange" size="sm">
                    THE BUILDER SPIRIT
                  </Badge>
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: '15px',
                      fontWeight: 600,
                      color: 'var(--color-cream)',
                    }}
                  >
                    Turning theoretical concepts into working prototypes, financial models, and live
                    ventures.
                  </p>
                </div>
              </div>
            </div>

            {/* Side Image 1: Whiteboard session */}
            <div
              style={{
                gridColumn: 'span 5',
                position: 'relative',
                height: '182px',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid var(--color-border-raised)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="hero-col-side1"
            >
              <Image
                src="https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=800&q=80"
                alt="Students wireframing product flows"
                fill
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(6,30,48,0.8) 0%, transparent 50%)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: '16px',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Rapid Experimentation & Discovery
                </span>
              </div>
            </div>

            {/* Side Image 2: Pitching & feedback */}
            <div
              style={{
                gridColumn: 'span 5',
                position: 'relative',
                height: '182px',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid var(--color-border-raised)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="hero-col-side2"
            >
              <Image
                src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80"
                alt="Founder pitching to mentors"
                fill
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(6,30,48,0.8) 0%, transparent 50%)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: '16px',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Practitioner Mentorship & Candid Teardowns
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Responsive CSS for Hero Collage */}
        <style jsx>{`
          @media (max-width: 768px) {
            .hero-col-main {
              grid-column: span 12 !important;
              height: 260px !important;
            }
            .hero-col-side1,
            .hero-col-side2 {
              grid-column: span 6 !important;
              height: 140px !important;
            }
          }
        `}</style>
      </section>

      {/* ========================================================================= */}
      {/* 02. THE PROBLEM — WHY SOFE EXISTS                                         */}
      {/* ========================================================================= */}
      <section
        id="problem"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          backgroundColor: 'var(--color-navy-deep)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}
        >
          <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
              The Problem We Solve
            </span>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.4rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
                lineHeight: 1.15,
              }}
            >
              Knowing Business Concepts Is Not the Same as Building a Business.
            </h2>
            <p
              style={{
                fontSize: '16px',
                color: 'var(--color-muted)',
                marginTop: '16px',
                lineHeight: 1.65,
              }}
            >
              Most people learn entrepreneurship through passive lectures, 40-year-old case studies,
              and multiple-choice exams. But when it’s time to validate a hypothesis, talk to actual
              customers, or negotiate a cap table, textbook theory breaks down.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '24px',
            }}
          >
            {/* Gap 1 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 92, 92, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-error)',
                }}
              >
                <BookOpen size={22} />
              </div>
              <h3
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, color: 'var(--color-cream)' }}
              >
                The Theory Trap
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                Reading about market sizing is easy. Conducting forensic customer interviews without
                asking leading questions is hard. Traditional learning rewards tidy memorization
                over dirty experimentation.
              </p>
            </div>

            {/* Gap 2 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 132, 41, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-orange)',
                }}
              >
                <Target size={22} />
              </div>
              <h3
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, color: 'var(--color-cream)' }}
              >
                The Need for Practical Exposure
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                Building an enduring company requires operating reps. You need to model dilution,
                calculate customer acquisition costs, draft PRDs, and handle difficult trade-offs
                before real capital is on the line.
              </p>
            </div>

            {/* Gap 3 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(217, 144, 69, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-gold)',
                }}
              >
                <Zap size={22} />
              </div>
              <h3
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, color: 'var(--color-cream)' }}
              >
                Experimentation Over Memorization
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                In the real world, the best ideas initially look like bad ideas. Founders need the
                conviction and analytical frameworks to test non-consensus bets and iterate based on
                true market signals.
              </p>
            </div>

            {/* Gap 4 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(61, 214, 140, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-success)',
                }}
              >
                <Users size={22} />
              </div>
              <h3
                className="font-heading"
                style={{ fontSize: '20px', fontWeight: 700, color: 'var(--color-cream)' }}
              >
                Think, Create, Collaborate & Lead
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                Venture creation is not a solitary academic exercise. It demands high agency,
                persuasive storytelling, empathetic collaboration with co-founders, and the
                emotional resilience to navigate setbacks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 03. WHAT IS SOFE? — IDENTITY & PURPOSE                                    */}
      {/* ========================================================================= */}
      <section
        id="about"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '48px',
              alignItems: 'center',
            }}
          >
            {/* Left Narrative */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
                  What is SOFE?
                </span>
                <h2
                  className="font-heading"
                  style={{
                    fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    lineHeight: 1.15,
                  }}
                >
                  An Operating System for Future Builders.
                </h2>
              </div>

              <p style={{ fontSize: '16px', color: 'var(--color-muted)', lineHeight: 1.7 }}>
                <strong>SOFE</strong> stands for the <strong>School of Founder Education</strong>.
                We are a specialized learning institution, digital operating system, and peer
                network created to empower the next generation of builders to take ideas from zero
                to one.
              </p>

              <div
                style={{
                  padding: '20px 24px',
                  backgroundColor: 'var(--color-slate-card)',
                  borderLeft: '4px solid var(--color-orange)',
                  borderRadius: '0 12px 12px 0',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: 'var(--color-orange)',
                    textTransform: 'uppercase',
                  }}
                >
                  OUR CORE PHILOSOPHY
                </div>
                <div
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    marginTop: '4px',
                  }}
                >
                  LEARN &bull; CREATE &bull; LEAD
                </div>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    marginTop: '6px',
                    lineHeight: 1.5,
                  }}
                >
                  Learn the foundational mechanics. Create tangible systems, models, and prototypes.
                  Lead with high agency and clarity.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '14px',
                    color: 'var(--color-cream-muted)',
                  }}
                >
                  <CheckCircle2 size={16} color="var(--color-success)" />
                  <span>
                    <strong>Who it is for:</strong> Aspiring entrepreneurs, technical creators,
                    operators, and students.
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '14px',
                    color: 'var(--color-cream-muted)',
                  }}
                >
                  <CheckCircle2 size={16} color="var(--color-success)" />
                  <span>
                    <strong>What makes it different:</strong> 100% practitioner insights, zero
                    academic fluff, live tools.
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '14px',
                    color: 'var(--color-cream-muted)',
                  }}
                >
                  <CheckCircle2 size={16} color="var(--color-success)" />
                  <span>
                    <strong>The outcome:</strong> Tangible founder deliverables (cap tables,
                    validation data, pitch blueprints).
                  </span>
                </div>
              </div>
            </div>

            {/* Right Visual Image Card */}
            <div
              style={{
                position: 'relative',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid var(--color-border-raised)',
                boxShadow: 'var(--shadow-elevated)',
                height: '460px',
              }}
            >
              <Image
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80"
                alt="Students collaborating on startup projects"
                fill
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(to top, rgba(6,30,48,0.92) 0%, rgba(6,30,48,0.2) 60%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: '32px',
                  gap: '8px',
                }}
              >
                <Badge variant="gold" size="sm">
                  PRACTITIONER-LED EDUCATION
                </Badge>
                <h4
                  style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  Built by Operators, for Future Operators
                </h4>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-cream-muted)',
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  Every playbook, model, and lesson inside SOFE reflects the real-world experiences
                  of founders who navigated early uncertainty.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 04. THE SOFE ECOSYSTEM — 6 CORE AREAS                                     */}
      {/* ========================================================================= */}
      <section
        id="ecosystem"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          backgroundColor: 'var(--color-navy-deep)',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}
        >
          <div style={{ maxWidth: '780px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
              The Application Reference
            </span>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
              }}
            >
              The SOFE Product Ecosystem
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: 'var(--color-muted)',
                marginTop: '12px',
                lineHeight: 1.65,
              }}
            >
              The SOFE Learner Operating System encompasses six core areas designed to take a
              learner from foundational knowledge to validated execution and network building.
            </p>
          </div>

          {/* Interactive 6-Tab Cockpit Experience */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: 'var(--color-slate-card)',
              borderRadius: '20px',
              border: '1px solid var(--color-border-raised)',
              boxShadow: 'var(--shadow-elevated)',
              overflow: 'hidden',
            }}
          >
            {/* Tab Selection Header */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                borderBottom: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-navy)',
              }}
            >
              {ecosystemItems.map((item, idx) => {
                const isActive = activeEcosystemTab === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveEcosystemTab(idx)}
                    style={{
                      flex: '1 1 140px',
                      padding: '16px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: isActive ? 'var(--color-orange)' : 'var(--color-cream-muted)',
                      backgroundColor: isActive ? 'rgba(255, 132, 41, 0.08)' : 'transparent',
                      borderBottom: isActive
                        ? '2px solid var(--color-orange)'
                        : '2px solid transparent',
                      transition: 'all 0.15s ease',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.7 }}>
                      {item.letter}.
                    </span>
                    <span>{item.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Tab Content Display */}
            {(() => {
              const current = ecosystemItems[activeEcosystemTab];
              return (
                <div
                  style={{
                    padding: '36px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: '40px',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 800,
                          color: 'var(--color-orange)',
                          fontFamily: 'monospace',
                        }}
                      >
                        AREA {current.letter}
                      </span>
                      <Badge variant={current.isUpcoming ? 'gold' : 'slate'} size="sm">
                        {current.status}
                      </Badge>
                    </div>

                    <h3
                      className="font-heading"
                      style={{
                        fontSize: '28px',
                        fontWeight: 700,
                        color: 'var(--color-cream)',
                        margin: 0,
                      }}
                    >
                      {current.title} &mdash;{' '}
                      <span
                        style={{
                          color: 'var(--color-cream-muted)',
                          fontSize: '20px',
                          fontWeight: 400,
                        }}
                      >
                        {current.tagline}
                      </span>
                    </h3>

                    <p style={{ fontSize: '15px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                      {current.desc}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        paddingTop: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          color: 'var(--color-cream-muted)',
                          textTransform: 'uppercase',
                        }}
                      >
                        Key Capabilities:
                      </span>
                      {current.features.map((feat, i) => (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '13px',
                            color: 'var(--color-cream)',
                          }}
                        >
                          <CheckCircle2 size={15} color="var(--color-success)" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '12px' }}
                    >
                      <Link href={getEcosystemCta(current.id).href}>
                        <Button
                          variant="primary"
                          size="sm"
                          iconRight={<ArrowRight size={14} />}
                          style={{
                            backgroundColor: 'var(--color-orange)',
                            color: '#fff',
                            fontWeight: 600,
                          }}
                        >
                          {getEcosystemCta(current.id).label}
                        </Button>
                      </Link>
                      <a
                        href={INTERNSHIP_FORM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Apply for Internship (opens in a new tab)"
                      >
                        <Button
                          variant="secondary"
                          size="sm"
                          iconRight={<ArrowUpRight size={14} />}
                        >
                          Apply for Internship
                        </Button>
                      </a>
                      <a
                        href={FOUNDER_CIRCLE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Join SOFE Founder Circle on WhatsApp (opens in a new tab)"
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          iconLeft={<WhatsAppIcon size={14} color="#25D366" />}
                          style={{ border: '1px solid var(--color-border)' }}
                        >
                          Join Founder Circle
                        </Button>
                      </a>
                    </div>
                  </div>

                  {/* Visual Preview Device Frame */}
                  <div
                    style={{
                      position: 'relative',
                      height: '320px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      border: '1px solid var(--color-border-raised)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <Image
                      src={current.image}
                      alt={current.title}
                      fill
                      style={{ objectFit: 'cover' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(to top, rgba(6,30,48,0.85) 0%, transparent 60%)',
                        display: 'flex',
                        alignItems: 'flex-end',
                        padding: '20px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-cream-muted)',
                          fontFamily: 'monospace',
                        }}
                      >
                        SOFE OS Reference &bull; {current.title} module
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 05. HOW SOFE WORKS — LEARNING METHODOLOGY                                 */}
      {/* ========================================================================= */}
      <section
        id="methodology"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}
        >
          <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
              Our 5-Stage Framework
            </span>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.4rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
              }}
            >
              How SOFE Works
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: 'var(--color-muted)',
                marginTop: '12px',
                lineHeight: 1.65,
              }}
            >
              A progressive journey designed to transition you from understanding core business
              principles to actively leading high-impact initiatives.
            </p>
          </div>

          {/* 5 Connected Stages Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '20px',
            }}
          >
            {[
              {
                step: '01',
                title: 'LEARN',
                subtitle: 'First Principles',
                desc: 'Understand business, entrepreneurship, marketing, finance, products and startup fundamentals through modular masterclasses.',
                icon: <BookOpen size={20} />,
                color: 'var(--color-orange)',
              },
              {
                step: '02',
                title: 'PRACTISE',
                subtitle: 'Test Knowledge',
                desc: 'Stress-test your understanding through scenario dilemmas, interactive quizzes, brain challenges, and live calculations.',
                icon: <Target size={20} />,
                color: 'var(--color-gold)',
              },
              {
                step: '03',
                title: 'BUILD',
                subtitle: 'Apply & Execute',
                desc: 'Apply knowledge to tangible projects: build multi-stage cap tables, formulate PRDs, draft customer discovery scripts, and run experiments.',
                icon: <Zap size={20} />,
                color: 'var(--color-info)',
              },
              {
                step: '04',
                title: 'CONNECT',
                subtitle: 'Peer Learning',
                desc: 'Learn alongside others in mastermind groups, share venture teardowns, provide candid feedback, and forge lasting relationships.',
                icon: <Users size={20} />,
                color: 'var(--color-success)',
              },
              {
                step: '05',
                title: 'LEAD',
                subtitle: 'Ownership & Agency',
                desc: 'Develop the executive presence, communication velocity, and high-agency mindset required to take ownership and lead teams.',
                icon: <Compass size={20} />,
                color: 'var(--color-cream)',
              },
            ].map((stage) => (
              <div
                key={stage.step}
                className="surface-card"
                style={{
                  padding: '30px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      color: stage.color,
                    }}
                  >
                    STAGE {stage.step}
                  </span>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: stage.color,
                    }}
                  >
                    {stage.icon}
                  </div>
                </div>

                <h3
                  className="font-heading"
                  style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  {stage.title}
                </h3>
                <span style={{ fontSize: '12px', fontWeight: 600, color: stage.color }}>
                  {stage.subtitle}
                </span>

                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {stage.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 06. INTERNSHIP OPPORTUNITIES AT SOFE (MAJOR CONVERSION SECTION)           */}
      {/* ========================================================================= */}
      <section
        id="internships"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          backgroundColor: 'var(--color-navy-deep)',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}
        >
          {/* Section Header */}
          <div style={{ maxWidth: '820px' }}>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}
            >
              <span className="eyebrow">Recruitment 2026</span>
              <Badge variant="orange" size="sm">
                Applications Open
              </Badge>
            </div>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.4rem, 4.2vw, 3.6rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
                lineHeight: 1.15,
              }}
            >
              Build the Future of Founder Education. Intern at SOFE.
            </h2>
            <p
              style={{
                fontSize: '16px',
                color: 'var(--color-muted)',
                marginTop: '14px',
                lineHeight: 1.65,
              }}
            >
              We are looking for proactive, high-agency interns who want to learn startup mechanics
              from the inside. At SOFE, you don't do busywork—you contribute directly to core
              curriculum, community operations, digital tools, and editorial storytelling.
            </p>
          </div>

          {/* 4 Confirmed Internship Domains */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
              gap: '24px',
            }}
          >
            {/* Domain 1 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Badge variant="orange" size="sm">
                  RESEARCH & CURRICULUM
                </Badge>
                <FileText size={18} color="var(--color-orange)" />
              </div>
              <h3
                className="font-heading"
                style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  margin: 0,
                }}
              >
                Curriculum & Venture Research
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                Forensic teardowns of iconic venture business models, cap table modeling, research
                into 0-to-1 startup frameworks, and synthesis of executive business books.
              </p>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-cream-muted)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--color-border-subtle)',
                }}
              >
                <strong>Key Focus:</strong> Financial spreadsheets, case study briefs, curriculum
                QA.
              </div>
            </div>

            {/* Domain 2 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Badge variant="gold" size="sm">
                  COMMUNITY & GROWTH
                </Badge>
                <Users size={18} color="var(--color-gold)" />
              </div>
              <h3
                className="font-heading"
                style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  margin: 0,
                }}
              >
                Community & Founder Circle
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                Organizing weekly founder teardowns, managing Founder Circle discussions,
                facilitating peer learning groups, and building relationships with campus clubs.
              </p>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-cream-muted)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--color-border-subtle)',
                }}
              >
                <strong>Key Focus:</strong> Community operations, event hosting, member onboarding.
              </div>
            </div>

            {/* Domain 3 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Badge variant="slate" size="sm">
                  PRODUCT & TECH
                </Badge>
                <Cpu size={18} color="var(--color-info)" />
              </div>
              <h3
                className="font-heading"
                style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  margin: 0,
                }}
              >
                Product & Web Engineering
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                Collaborating on the Next.js web application, optimizing interactive tools (e.g. cap
                table calculators, quiz modules), and improving UX responsiveness.
              </p>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-cream-muted)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--color-border-subtle)',
                }}
              >
                <strong>Key Focus:</strong> Frontend development, performance testing, feature
                polish.
              </div>
            </div>

            {/* Domain 4 */}
            <div
              className="surface-card"
              style={{
                padding: '32px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Badge variant="emerald" size="sm">
                  EDITORIAL & MEDIA
                </Badge>
                <Sparkles size={18} color="var(--color-success)" />
              </div>
              <h3
                className="font-heading"
                style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  margin: 0,
                }}
              >
                Content & Visual Storytelling
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                Writing strategic essays for the Startup World repository, crafting compelling
                visual narratives for social channels, and creating multimedia summaries.
              </p>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-cream-muted)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--color-border-subtle)',
                }}
              >
                <strong>Key Focus:</strong> Editorial writing, infographic design, distribution.
              </div>
            </div>
          </div>

          {/* Application Process Timeline */}
          <div
            style={{
              backgroundColor: 'var(--color-slate-card)',
              borderRadius: '20px',
              border: '1px solid var(--color-border-raised)',
              padding: '40px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '28px',
            }}
          >
            <div>
              <span className="eyebrow" style={{ display: 'block', marginBottom: '6px' }}>
                How It Works
              </span>
              <h3
                className="font-heading"
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  margin: 0,
                }}
              >
                The 4-Step Application & Selection Process
              </h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '24px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--color-orange)',
                    fontFamily: 'monospace',
                  }}
                >
                  STEP 01
                </div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Submit Google Form
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Fill out our official Google Form application with your background, domain
                  interests, and why you want to learn with SOFE. (Takes ~10 mins)
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--color-gold)',
                    fontFamily: 'monospace',
                  }}
                >
                  STEP 02
                </div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Portfolio / Short Task
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Shortlisted candidates complete a lightweight, practical exercise based on their
                  selected domain (e.g. mini research teardown or design task).
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--color-info)',
                    fontFamily: 'monospace',
                  }}
                >
                  STEP 03
                </div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Conversation & Fit
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  A casual 25-minute video conversation with the SOFE team to discuss your goals,
                  mutual expectations, and timeline.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--color-success)',
                    fontFamily: 'monospace',
                  }}
                >
                  STEP 04
                </div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Cohort Onboarding
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Welcome to the SOFE team! Access our internal tools, masterclass curriculum,
                  mentorship sessions, and kick off your projects.
                </p>
              </div>
            </div>

            {/* Dedicated Google Form CTA Callout */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '24px',
                borderTop: '1px solid var(--color-border)',
                gap: '20px',
              }}
            >
              <div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-cream)' }}>
                  Ready to submit your application?
                </div>
                <div style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  Applications are reviewed on a rolling basis. All questions and data are handled
                  securely via Google Forms.
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                <a
                  href={INTERNSHIP_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Apply Now for SOFE Internship (opens in a new tab)"
                >
                  <Button
                    variant="primary"
                    size="lg"
                    iconRight={<ArrowUpRight size={18} />}
                    style={{
                      backgroundColor: 'var(--color-orange)',
                      color: '#fff',
                      fontWeight: 600,
                      boxShadow: '0 4px 20px rgba(255, 132, 41, 0.4)',
                      padding: '14px 32px',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    Apply Now
                  </Button>
                </a>

                <a
                  href={FOUNDER_CIRCLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Join SOFE Founder Circle on WhatsApp (opens in a new tab)"
                >
                  <Button
                    variant="secondary"
                    size="lg"
                    iconLeft={<WhatsAppIcon size={18} color="#25D366" />}
                    style={{
                      backgroundColor: 'var(--color-slate-card)',
                      borderColor: 'var(--color-border-raised)',
                      color: 'var(--color-cream)',
                      padding: '14px 28px',
                    }}
                  >
                    Join Founder Circle
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 07. JOIN SOFE FOUNDER CIRCLE (DISTINCT IDENTITY SECTION)                  */}
      {/* ========================================================================= */}
      <section
        id="founder-circle"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
          background: 'radial-gradient(ellipse at 50% 30%, #16324a 0%, #061e30 75%)',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '48px', maxWidth: '1040px' }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-slate-card)',
              border: '2px solid rgba(217, 144, 69, 0.3)',
              borderRadius: '24px',
              padding: '48px 40px',
              display: 'flex',
              flexDirection: 'column',
              gap: '32px',
              boxShadow: '0 16px 48px -8px rgba(0,0,0,0.6), 0 0 32px -4px rgba(217,144,69,0.15)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Background accent badge */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: '320px',
                height: '320px',
                background: 'radial-gradient(circle, rgba(217,144,69,0.12) 0%, transparent 70%)',
                pointerEvents: 'none',
              }}
            />

            {/* Header info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.14em',
                    color: 'var(--color-gold)',
                    textTransform: 'uppercase',
                  }}
                >
                  PEER COMMUNITY &bull; INVITATION & WAITLIST
                </span>
                <Badge variant="gold" size="sm">
                  Founder Circle
                </Badge>
              </div>

              <h2
                className="font-heading"
                style={{
                  fontSize: 'clamp(2.2rem, 4vw, 3.4rem)',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  lineHeight: 1.15,
                  margin: 0,
                }}
              >
                Your Next Big Idea Needs the Right Circle.
              </h2>

              <p
                style={{
                  fontSize: 'clamp(1.05rem, 1.8vw, 1.25rem)',
                  color: 'var(--color-cream-muted)',
                  lineHeight: 1.6,
                  maxWidth: '780px',
                  margin: 0,
                }}
              >
                Connect with curious minds, aspiring founders and people who want to learn, create
                and build.
              </p>
            </div>

            {/* What Happens in Founder Circle */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '24px',
              }}
            >
              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ color: 'var(--color-gold)', flexShrink: 0, marginTop: '2px' }}>
                  <Users size={20} />
                </div>
                <div>
                  <h4
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-cream)',
                      margin: '0 0 4px',
                    }}
                  >
                    Founder Conversations & AMAs
                  </h4>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    Unfiltered discussions with founders and operators on the messy reality of
                    0-to-1 execution.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ color: 'var(--color-gold)', flexShrink: 0, marginTop: '2px' }}>
                  <Lightbulb size={20} />
                </div>
                <div>
                  <h4
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-cream)',
                      margin: '0 0 4px',
                    }}
                  >
                    Venture Idea Teardowns
                  </h4>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    Bring your startup ideas, pitch decks, or problem spaces for constructive,
                    high-agency peer critique.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ color: 'var(--color-gold)', flexShrink: 0, marginTop: '2px' }}>
                  <Target size={20} />
                </div>
                <div>
                  <h4
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-cream)',
                      margin: '0 0 4px',
                    }}
                  >
                    Accountability Sprints
                  </h4>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    Small groups of builders sharing weekly goals, tracking progress, and holding
                    each other accountable.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ color: 'var(--color-gold)', flexShrink: 0, marginTop: '2px' }}>
                  <Sparkles size={20} />
                </div>
                <div>
                  <h4
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-cream)',
                      margin: '0 0 4px',
                    }}
                  >
                    Knowledge & Asset Sharing
                  </h4>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    Exclusive founder templates, curated reading lists, software perks, and
                    co-founder matchmaking.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Row */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '20px',
                borderTop: '1px solid var(--color-border)',
                gap: '16px',
              }}
            >
              <div style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                Admission by invitation or application &bull; No membership fees for active builders
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                <a
                  href={INTERNSHIP_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Apply for SOFE Internship (opens in a new tab)"
                >
                  <Button
                    variant="secondary"
                    size="lg"
                    iconRight={<ArrowUpRight size={18} />}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      borderColor: 'var(--color-border-raised)',
                      color: 'var(--color-cream)',
                      padding: '14px 28px',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    Apply for Internship
                  </Button>
                </a>

                <a
                  href={FOUNDER_CIRCLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Join SOFE Founder Circle community on WhatsApp (opens in a new tab)"
                >
                  <Button
                    variant="primary"
                    size="lg"
                    iconLeft={<WhatsAppIcon size={19} color="#031320" />}
                    iconRight={<ArrowRight size={18} />}
                    style={{
                      backgroundColor: 'var(--color-gold)',
                      color: '#031320',
                      fontWeight: 700,
                      boxShadow: '0 4px 20px rgba(217, 144, 69, 0.4)',
                      padding: '14px 32px',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    Join the Community
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 08. THE SOFE EXPERIENCE (CULTURE & EDITORIAL PHOTOGRAPHY)                 */}
      {/* ========================================================================= */}
      <section
        id="experience"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          backgroundColor: 'var(--color-navy-deep)',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}
        >
          <div style={{ maxWidth: '780px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
              Culture & Atmosphere
            </span>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
              }}
            >
              The SOFE Experience
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: 'var(--color-muted)',
                marginTop: '12px',
                lineHeight: 1.65,
              }}
            >
              What does it feel like to learn and build at SOFE? An atmosphere of intellectual
              rigor, mutual encouragement, intense curiosity, and the urgency to bring ideas into
              the physical world.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '24px',
            }}
          >
            {/* Experience Card 1 */}
            <div
              className="surface-card"
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ position: 'relative', height: '220px', width: '100%' }}>
                <Image
                  src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80"
                  alt="Deep focus and practical workshops"
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <h4
                  className="font-heading"
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  Practical Experimentation
                </h4>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  We replace passive note-taking with hands-on labs: draft real landing pages, build
                  pricing models, and test customer willingness to pay before writing production
                  code.
                </p>
              </div>
            </div>

            {/* Experience Card 2 */}
            <div
              className="surface-card"
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ position: 'relative', height: '220px', width: '100%' }}>
                <Image
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
                  alt="High-agency collaboration and discussion"
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <h4
                  className="font-heading"
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  Collaborative Peer Reviews
                </h4>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  Surround yourself with ambitious peers who critique your thinking with kindness
                  and rigor. Iron sharpens iron when building zero-to-one ventures.
                </p>
              </div>
            </div>

            {/* Experience Card 3 */}
            <div
              className="surface-card"
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ position: 'relative', height: '220px', width: '100%' }}>
                <Image
                  src="https://images.unsplash.com/photo-1573497620053-ea53fe539446?auto=format&fit=crop&w=800&q=80"
                  alt="Practitioner guidance and mentorship"
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <h4
                  className="font-heading"
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  Mentorship from the Trenches
                </h4>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  Learn from operators who have raised seed capital, scaled distribution flywheels,
                  negotiated down-rounds, and solved real governance disputes.
                </p>
              </div>
            </div>

            {/* Experience Card 4 */}
            <div
              className="surface-card"
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ position: 'relative', height: '220px', width: '100%' }}>
                <Image
                  src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80"
                  alt="Personal growth, leadership and confidence"
                  fill
                  style={{ objectFit: 'cover' }}
                />
              </div>
              <div
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <h4
                  className="font-heading"
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    margin: 0,
                  }}
                >
                  Leadership & Agency
                </h4>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  Develop the psychological stamina, decision velocity, and moral courage needed to
                  navigate ambiguity and inspire others to build alongside you.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 09. FAQ — FREQUENTLY ASKED QUESTIONS (FUNCTIONAL ACCORDION)               */}
      {/* ========================================================================= */}
      <section
        id="faq"
        style={{
          paddingTop: '96px',
          paddingBottom: '96px',
          borderBottom: '1px solid var(--color-border)',
          scrollMarginTop: '80px',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '48px', maxWidth: '860px' }}
        >
          <div style={{ textAlign: 'center' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
              Clear Answers
            </span>
            <h2
              className="font-heading"
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
              }}
            >
              Frequently Asked Questions
            </h2>
            <p style={{ fontSize: '15px', color: 'var(--color-muted)', marginTop: '12px' }}>
              Everything you need to know about SOFE, our internship recruitment program, and
              Founder Circle.
            </p>
          </div>

          {/* Accordion Component */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {faqData.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'var(--color-slate-card)',
                    border: `1px solid ${isOpen ? 'rgba(255, 132, 41, 0.4)' : 'var(--color-border)'}`,
                    borderRadius: '12px',
                    overflow: 'hidden',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                    style={{
                      width: '100%',
                      padding: '22px 24px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      textAlign: 'left',
                      color: isOpen ? 'var(--color-orange)' : 'var(--color-cream)',
                      fontWeight: 600,
                      fontSize: '16px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        padding: '0 24px 22px 24px',
                        fontSize: '14px',
                        color: 'var(--color-cream-muted)',
                        lineHeight: 1.65,
                        borderTop: '1px solid var(--color-border-subtle)',
                        paddingTop: '16px',
                      }}
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 10. FINAL CTA — "Learn to Think Like a Founder. Build Like One."           */}
      {/* ========================================================================= */}
      <section
        id="final-cta"
        style={{
          paddingTop: '108px',
          paddingBottom: '108px',
          position: 'relative',
          overflow: 'hidden',
          background: 'radial-gradient(ellipse at 50% 50%, #16324a 0%, #031320 85%)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '28px',
            position: 'relative',
            zIndex: 1,
            maxWidth: '860px',
          }}
        >
          <div style={{ position: 'relative', width: '60px', height: '60px' }}>
            <Image
              src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
              alt="SOFE Crest"
              fill
              style={{ objectFit: 'contain' }}
            />
          </div>

          <h2
            className="font-heading"
            style={{
              fontSize: 'clamp(2.5rem, 5.2vw, 4.2rem)',
              fontWeight: 700,
              color: 'var(--color-cream)',
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              margin: 0,
            }}
          >
            Learn to Think Like a Founder.{' '}
            <span style={{ color: 'var(--color-orange)', fontStyle: 'italic' }}>
              Build Like One.
            </span>
          </h2>

          <p
            style={{
              fontSize: 'clamp(1.05rem, 1.8vw, 1.3rem)',
              color: 'var(--color-cream-muted)',
              lineHeight: 1.6,
              maxWidth: '720px',
            }}
          >
            Whether you want to learn startup mechanics through our 2026 Internship Program, join
            high-agency builders in the Founder Circle, or explore our curriculum — your journey
            starts here.
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginTop: '12px',
            }}
          >
            <Link href={learnerDestination}>
              <Button
                variant="primary"
                size="lg"
                iconRight={<ArrowRight size={18} />}
                style={{
                  backgroundColor: 'var(--color-orange)',
                  color: '#fff',
                  fontWeight: 600,
                  boxShadow: '0 4px 24px rgba(255, 132, 41, 0.45)',
                  padding: '16px 36px',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
              </Button>
            </Link>

            <Link href="/courses">
              <Button
                variant="secondary"
                size="lg"
                iconLeft={<BookOpen size={18} color="var(--color-orange)" />}
                style={{
                  backgroundColor: 'var(--color-slate-card)',
                  borderColor: 'var(--color-border-raised)',
                  color: 'var(--color-cream)',
                  padding: '16px 36px',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                Explore Courses
              </Button>
            </Link>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '20px',
              fontSize: '13px',
              marginTop: '4px',
            }}
          >
            <a
              href={INTERNSHIP_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Start Your Application (opens in a new tab)"
              style={{
                color: 'var(--color-orange)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Apply for Internship <ArrowUpRight size={14} />
            </a>
            <a
              href={FOUNDER_CIRCLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become part of the SOFE Founder Circle on WhatsApp (opens in a new tab)"
              style={{
                color: 'var(--color-gold)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <WhatsAppIcon size={14} color="#25D366" />
              <span>Join Founder Circle</span>
            </a>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              fontSize: '12px',
              color: 'var(--color-muted)',
              marginTop: '12px',
            }}
          >
            <span>&bull; Rolling Application Review</span>
            <span>&bull; Direct Team Mentorship</span>
            <span>&bull; High-Agency Peer Community</span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 11. FOOTER                                                                */}
      {/* ========================================================================= */}
      <MarketingFooter />

      {/* Action modal for pending URL configurations */}
      <ActionModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType || 'internship'}
      />
    </div>
  );
}
