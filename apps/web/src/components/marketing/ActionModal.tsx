'use client';

import React from 'react';
import { X, Mail, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';

interface ActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'internship' | 'founder-circle';
}

export function ActionModal({ isOpen, onClose, type }: ActionModalProps) {
  if (!isOpen) return null;

  const isInternship = type === 'internship';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(3, 19, 32, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-elevated)',
          padding: '32px 28px',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          color: 'var(--color-cream)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'none',
            border: 'none',
            color: 'var(--color-muted)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: isInternship
                ? 'rgba(255, 132, 41, 0.15)'
                : 'rgba(217, 144, 69, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isInternship ? 'var(--color-orange)' : 'var(--color-gold)',
            }}
          >
            {isInternship ? <AlertCircle size={22} /> : <Sparkles size={22} />}
          </div>
          <div>
            <h3 className="font-heading" style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
              {isInternship ? 'Internship Application Form' : 'SOFE Founder Circle'}
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              Configuration & Destination Notice
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            fontSize: '14px',
            color: 'var(--color-cream-muted)',
            lineHeight: 1.6,
          }}
        >
          {isInternship ? (
            <>
              <p>
                The official <strong>Google Form registration link</strong> for the upcoming
                internship cohort is awaiting the final URL from the admissions coordinator.
              </p>
              <div
                style={{
                  backgroundColor: 'var(--color-navy)',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: 'var(--color-orange)',
                }}
              >
                Config variable: NEXT_PUBLIC_INTERNSHIP_FORM_URL
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                If you are an applicant, you can register your interest or submit your portfolio
                directly to our admissions team:
              </p>
            </>
          ) : (
            <>
              <p>
                The <strong>SOFE Founder Circle</strong> community onboarding destination is
                currently in private preview for our active cohorts.
              </p>
              <div
                style={{
                  backgroundColor: 'var(--color-navy)',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: 'var(--color-gold)',
                }}
              >
                Config variable: NEXT_PUBLIC_FOUNDER_CIRCLE_URL
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                To request an invitation or join the waitlist, please connect with our community
                lead:
              </p>
            </>
          )}
        </div>

        {/* Modal Actions */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            style={{ color: 'var(--color-muted)' }}
          >
            Close
          </Button>
          <a
            href={
              isInternship
                ? 'mailto:admissions@sofe.education?subject=SOFE%20Internship%20Application%20Inquiry'
                : 'mailto:circle@sofe.education?subject=SOFE%20Founder%20Circle%20Invitation%20Request'
            }
          >
            <Button
              variant="primary"
              size="sm"
              iconLeft={<Mail size={15} />}
              style={{
                backgroundColor: isInternship ? 'var(--color-orange)' : 'var(--color-gold)',
                color: '#fff',
              }}
            >
              Email Admissions
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
