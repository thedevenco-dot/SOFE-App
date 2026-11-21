'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  CheckCircle2,
  Circle,
  BookOpen,
  HelpCircle,
  FileText,
  Sparkles,
  Download,
  Menu,
} from 'lucide-react';
import { MOCK_COURSES, Lesson } from '../../../../data/mock-data';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';

export default function ClassroomPage() {
  const params = useParams();
  const router = useRouter();
  const courseSlug = params?.courseSlug as string;
  const lessonId = params?.lessonId as string;

  const course = MOCK_COURSES.find((c) => c.slug === courseSlug);

  // Flatten lessons for sequence
  const allLessons: { lesson: Lesson; moduleTitle: string }[] = [];
  course?.curriculum.forEach((mod) => {
    mod.lessons.forEach((les) => {
      allLessons.push({ lesson: les, moduleTitle: mod.title });
    });
  });

  const currentIndex = allLessons.findIndex((item) => item.lesson.id === lessonId);
  const currentItem = allLessons[currentIndex];
  const currentLesson = currentItem?.lesson;

  const [isCompleted, setIsCompleted] = useState<boolean>(currentLesson?.completed ?? false);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'quiz' | 'resources'>('overview');

  if (!course || !currentLesson) {
    return (
      <div className="container" style={{ padding: '80px 16px', textAlign: 'center' }}>
        <Card variant="elevated" style={{ maxWidth: '480px', margin: '0 auto', padding: '40px' }}>
          <h1 className="font-heading" style={{ fontSize: '24px', color: 'var(--color-cream)' }}>
            Lesson Not Found
          </h1>
          <p
            style={{
              color: 'var(--color-muted)',
              marginTop: '8px',
              marginBottom: '24px',
              fontSize: '14px',
            }}
          >
            This session is not available in the active syllabus.
          </p>
          <Link href="/dashboard">
            <Button variant="primary">Return to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1].lesson : null;
  const nextLesson =
    currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1].lesson : null;

  const handleToggleComplete = () => {
    setIsCompleted(!isCompleted);
  };

  const handleNextLesson = () => {
    if (nextLesson) {
      router.push(`/learn/${course.slug}/${nextLesson.id}`);
    }
  };

  const handlePrevLesson = () => {
    if (prevLesson) {
      router.push(`/learn/${course.slug}/${prevLesson.id}`);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - var(--header-height))',
        backgroundColor: 'var(--color-navy)',
      }}
    >
      {/* Top Classroom Navigation Bar */}
      <div
        style={{
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-slate-card)',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <Link
            href={`/courses/${course.slug}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              color: 'var(--color-muted)',
              transition: 'color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-orange)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
          >
            <ArrowLeft size={14} />
            <span className="desktop-back-text">Course Syllabus</span>
          </Link>
          <span style={{ color: 'var(--color-border-subtle)' }}>|</span>
          <span
            className="font-heading"
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: 'var(--color-cream)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {course.title}
          </span>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={handleToggleComplete}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: isCompleted
                ? 'rgba(61, 214, 140, 0.15)'
                : 'var(--color-slate-raised)',
              border: isCompleted
                ? '1px solid var(--color-success)'
                : '1px solid var(--color-border)',
              color: isCompleted ? 'var(--color-success)' : 'var(--color-cream)',
              fontSize: '13px',
              fontWeight: 600,
              transition: 'all 0.18s ease',
            }}
          >
            {isCompleted ? <CheckCircle2 size={16} /> : <Circle size={16} />}
            <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
          </button>

          {/* Mobile Curriculum Toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-slate-raised)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-cream)',
              fontSize: '13px',
            }}
            className="mobile-curriculum-btn"
          >
            <Menu size={16} />
            <span>Curriculum</span>
          </button>
        </div>
      </div>

      {/* Main Classroom Workspace (Left Player + Right Curriculum) */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Left Viewport: Player & Content */}
        <div
          style={{
            flex: 1,
            padding: '24px clamp(16px, 3vw, 40px)',
            maxWidth: '1080px',
            margin: '0 auto',
            width: '100%',
            overflowY: 'auto',
          }}
        >
          {/* Cinema-Grade Video Player Container */}
          <div
            style={{
              width: '100%',
              aspectRatio: '16/9',
              backgroundColor: '#020b13',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--color-border-raised)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              boxShadow: 'var(--shadow-elevated)',
              marginBottom: '24px',
            }}
          >
            {/* Top Player Overlay */}
            <div
              style={{
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, transparent 100%)',
                zIndex: 2,
              }}
            >
              <Badge variant="orange" size="sm">
                SOFE Cinema Player
              </Badge>
              <span
                style={{ fontSize: '12px', color: 'var(--color-cream-muted)', fontWeight: 500 }}
              >
                {currentLesson.duration} · High Definition
              </span>
            </div>

            {/* Center Play Graphic */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                zIndex: 2,
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-orange)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#031320',
                  boxShadow: '0 4px 24px rgba(255, 132, 41, 0.5)',
                  transition: 'transform 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                <Play size={24} fill="#031320" style={{ marginLeft: '3px' }} />
              </div>
              <span style={{ fontSize: '13px', color: 'var(--color-cream)', fontWeight: 500 }}>
                Click to Start Masterclass Stream
              </span>
            </div>

            {/* Bottom Scrubber Bar */}
            <div
              style={{
                padding: '16px 20px',
                background: 'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, transparent 100%)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                zIndex: 2,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '4px',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: '2px',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    width: '32%',
                    height: '100%',
                    backgroundColor: 'var(--color-orange)',
                    borderRadius: '2px',
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  color: 'var(--color-muted)',
                }}
              >
                <span>04:15 / {currentLesson.duration}</span>
                <span>1080p 60fps · 1.0x</span>
              </div>
            </div>
          </div>

          {/* Lesson Header Title */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <div>
              <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
                {currentItem.moduleTitle}
              </span>
              <h1
                className="font-heading"
                style={{
                  fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                }}
              >
                {currentLesson.title}
              </h1>
            </div>

            {/* Prev / Next Shortcut Buttons */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePrevLesson}
                disabled={!prevLesson}
                iconLeft={<ArrowLeft size={14} />}
              >
                Previous
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleNextLesson}
                disabled={!nextLesson}
                iconRight={<ArrowRight size={14} />}
              >
                Next Session
              </Button>
            </div>
          </div>

          {/* Workspace Tabs: Overview, Quiz, Resources */}
          <div
            style={{
              display: 'flex',
              gap: '16px',
              borderBottom: '1px solid var(--color-border)',
              marginBottom: '24px',
            }}
          >
            <button
              onClick={() => setActiveTab('overview')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 0',
                fontSize: '14px',
                fontWeight: activeTab === 'overview' ? 600 : 500,
                color: activeTab === 'overview' ? 'var(--color-orange)' : 'var(--color-muted)',
                borderBottom:
                  activeTab === 'overview'
                    ? '2px solid var(--color-orange)'
                    : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              <BookOpen size={16} />
              <span>Overview & Notes</span>
            </button>

            <button
              onClick={() => setActiveTab('quiz')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 0',
                fontSize: '14px',
                fontWeight: activeTab === 'quiz' ? 600 : 500,
                color: activeTab === 'quiz' ? 'var(--color-orange)' : 'var(--color-muted)',
                borderBottom:
                  activeTab === 'quiz' ? '2px solid var(--color-orange)' : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              <HelpCircle size={16} />
              <span>Diagnostic Assessment</span>
            </button>

            <button
              onClick={() => setActiveTab('resources')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 0',
                fontSize: '14px',
                fontWeight: activeTab === 'resources' ? 600 : 500,
                color: activeTab === 'resources' ? 'var(--color-orange)' : 'var(--color-muted)',
                borderBottom:
                  activeTab === 'resources'
                    ? '2px solid var(--color-orange)'
                    : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              <FileText size={16} />
              <span>Templates & Worksheets</span>
            </button>
          </div>

          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <p style={{ fontSize: '15px', color: 'var(--color-cream-muted)', lineHeight: 1.65 }}>
                {currentLesson.description}
              </p>

              <Card
                variant="default"
                style={{
                  padding: '20px',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '12px',
                  }}
                >
                  <Sparkles size={16} color="var(--color-gold)" />
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--color-cream)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    Core Takeaways for Founders
                  </span>
                </div>
                <ul
                  style={{
                    paddingLeft: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  <li>
                    Validate customer willingness-to-pay before writing a single line of backend
                    production code.
                  </li>
                  <li>
                    Hamilton Helmer’s Counter-Positioning is only defensible when copying damages
                    the incumbent’s core cash engine.
                  </li>
                  <li>
                    Unit economics must scale with negative customer acquisition cost through viral
                    expansion or high retention loops.
                  </li>
                </ul>
              </Card>
            </div>
          )}

          {/* Tab 2: Quiz */}
          {activeTab === 'quiz' && (
            <Card
              variant="default"
              style={{
                padding: '24px',
                backgroundColor: 'var(--color-slate-card)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}
              >
                <Badge variant="gold" size="sm">
                  Executive Checkpoint
                </Badge>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  Question 1 of {currentLesson.quizQuestionsCount || 5}
                </span>
              </div>

              <h2
                className="font-heading"
                style={{
                  fontSize: '18px',
                  color: 'var(--color-cream)',
                  marginBottom: '16px',
                  lineHeight: 1.35,
                }}
              >
                Under what condition does Counter-Positioning protect a seed-stage startup against
                an incumbent with 100x more engineering resources?
              </h2>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginBottom: '20px',
                }}
              >
                {[
                  'When the startup files patent litigation against the incumbent’s research division.',
                  'When adopting the startup’s business model would cannibalize the incumbent’s existing high-margin core revenue.',
                  'When the startup spends more on outbound paid Google advertising than the incumbent.',
                  'When the incumbent agrees to a mutual non-compete distribution pact.',
                ].map((option, idx) => {
                  const isSelected = selectedQuizOption === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedQuizOption(idx)}
                      style={{
                        padding: '12px 16px',
                        borderRadius: 'var(--radius-md)',
                        textAlign: 'left',
                        backgroundColor: isSelected
                          ? 'rgba(255, 132, 41, 0.12)'
                          : 'var(--color-navy-deep)',
                        border: isSelected
                          ? '1px solid var(--color-orange)'
                          : '1px solid var(--color-border)',
                        color: isSelected ? 'var(--color-cream)' : 'var(--color-muted)',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          border: isSelected
                            ? '2px solid var(--color-orange)'
                            : '2px solid var(--color-border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: isSelected ? 'var(--color-orange)' : 'var(--color-muted)',
                        }}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>

              {quizSubmitted ? (
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(61, 214, 140, 0.12)',
                    border: '1px solid var(--color-success)',
                    color: 'var(--color-success)',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  ✓ Correct! Incumbent economic disincentive is the structural core of Hamilton
                  Helmer’s Counter-Positioning power.
                </div>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => setQuizSubmitted(true)}
                  disabled={selectedQuizOption === null}
                >
                  Submit Answer →
                </Button>
              )}
            </Card>
          )}

          {/* Tab 3: Resources */}
          {activeTab === 'resources' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                {
                  title: ' Hamilton Helmer 7 Powers Framework Matrix',
                  type: 'PDF Worksheet',
                  size: '2.4 MB',
                },
                {
                  title: ' Cap Table Economics & Dilution Model',
                  type: 'Excel Spreadsheet',
                  size: '1.1 MB',
                },
                {
                  title: ' Founder Customer Discovery Interview Script',
                  type: 'Notion Doc',
                  size: '850 KB',
                },
              ].map((res, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 18px',
                    backgroundColor: 'var(--color-slate-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Download size={16} color="var(--color-orange)" />
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                        {res.title}
                      </p>
                      <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                        {res.type} · {res.size}
                      </span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    Download
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Viewport: Curriculum Syllabus Sidebar */}
        <aside
          style={{
            width: '340px',
            backgroundColor: 'var(--color-slate-card)',
            borderLeft: '1px solid var(--color-border)',
            padding: '24px 20px',
            overflowY: 'auto',
            flexShrink: 0,
          }}
          className={`classroom-curriculum-panel ${sidebarOpen ? 'open' : ''}`}
        >
          <div style={{ marginBottom: '20px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
              Syllabus Navigation
            </span>
            <h3
              className="font-heading"
              style={{ fontSize: '17px', color: 'var(--color-cream)', fontWeight: 700 }}
            >
              Curriculum Lessons
            </h3>
            <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '2px' }}>
              {allLessons.length} sessions across {course.curriculum.length} modules
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {course.curriculum.map((module) => (
              <div key={module.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--color-gold)',
                    fontWeight: 700,
                  }}
                >
                  {module.title}
                </span>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {module.lessons.map((les) => {
                    const isCurrent = les.id === lessonId;
                    return (
                      <Link
                        key={les.id}
                        href={`/learn/${course.slug}/${les.id}`}
                        onClick={() => setSidebarOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: isCurrent ? 'rgba(255, 132, 41, 0.12)' : 'transparent',
                          border: isCurrent
                            ? '1px solid rgba(255, 132, 41, 0.3)'
                            : '1px solid transparent',
                          color: isCurrent ? 'var(--color-orange)' : 'var(--color-cream)',
                          fontSize: '13px',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}
                        >
                          <span
                            style={{
                              color: isCurrent ? 'var(--color-orange)' : 'var(--color-muted)',
                            }}
                          >
                            {les.type === 'video' ? (
                              <Play size={12} fill="currentColor" />
                            ) : les.type === 'quiz' ? (
                              <HelpCircle size={12} />
                            ) : (
                              <FileText size={12} />
                            )}
                          </span>
                          <span
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              fontSize: '12px',
                              fontWeight: isCurrent ? 600 : 400,
                            }}
                          >
                            {les.title}
                          </span>
                        </div>
                        <span
                          style={{ fontSize: '10px', color: 'var(--color-muted)', flexShrink: 0 }}
                        >
                          {les.duration}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <style jsx global>{`
        @media (max-width: 1024px) {
          .mobile-curriculum-btn {
            display: inline-flex !important;
          }
          .classroom-curriculum-panel {
            position: fixed;
            top: var(--header-height);
            right: -360px;
            bottom: 0;
            z-index: 50;
            width: 320px !important;
            transition: right 0.25s cubic-bezier(0.16, 1, 0.3, 1);
            box-shadow: var(--shadow-elevated);
          }
          .classroom-curriculum-panel.open {
            right: 0 !important;
          }
        }
        @media (max-width: 640px) {
          .desktop-back-text {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
