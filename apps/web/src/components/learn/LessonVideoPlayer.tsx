'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { AlertCircle, Film, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiClient, isApiClientError, type MuxAssetStatus } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';

export interface LessonVideoProgressEvent {
  watchedSec: number;
  percent: number;
  completed: boolean;
}

export interface LessonVideoPlayerProps {
  lessonId: string;
  title: string;
  playbackId?: string;
  muxStatus?: MuxAssetStatus;
  posterUrl?: string;
  initialWatchedSec?: number;
  initialPercent?: number;
  initialCompleted?: boolean;
  saveDisabled?: boolean;
  throttleMs?: number;
  onProgressCheckpoint?: (event: LessonVideoProgressEvent) => void | Promise<void>;
}

const DEFAULT_PROGRESS_THROTTLE_MS = 15000;
const MIN_PAUSE_DELTA_SEC = 2;

export function buildMuxStreamUrl(playbackId: string, token: string): string {
  return `https://stream.mux.com/${encodeURIComponent(playbackId)}.m3u8?token=${encodeURIComponent(token)}`;
}

export function LessonVideoPlayer({
  lessonId,
  title,
  playbackId,
  muxStatus,
  posterUrl,
  initialWatchedSec = 0,
  initialPercent = 0,
  initialCompleted = false,
  saveDisabled = false,
  throttleMs = DEFAULT_PROGRESS_THROTTLE_MS,
  onProgressCheckpoint,
}: LessonVideoPlayerProps) {
  const { isSuspended } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const onProgressRef = useRef(onProgressCheckpoint);
  onProgressRef.current = onProgressCheckpoint;
  const saveDisabledRef = useRef(saveDisabled || isSuspended);
  saveDisabledRef.current = saveDisabled || isSuspended;
  const completedRef = useRef(initialCompleted);
  completedRef.current = initialCompleted;
  const initialWatchedRef = useRef(initialWatchedSec);
  const initialPercentRef = useRef(initialPercent);

  const restoredPositionRef = useRef(false);
  const lastSavedAtMsRef = useRef<number>(0);
  const lastSavedSecRef = useRef<number>(-1);
  const throttleMsRef = useRef(throttleMs);
  throttleMsRef.current = throttleMs;

  useEffect(() => {
    initialWatchedRef.current = initialWatchedSec;
    initialPercentRef.current = initialPercent;
  }, [initialWatchedSec, initialPercent]);

  useEffect(() => {
    restoredPositionRef.current = false;
    lastSavedAtMsRef.current = 0;
    lastSavedSecRef.current = -1;
  }, [lessonId]);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [tokenLoading, setTokenLoading] = useState<boolean>(false);
  const [streamReady, setStreamReady] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<
    'none' | 'unavailable' | 'suspended' | 'enrollment' | 'unsupported' | 'network' | 'playback'
  >('none');
  const [attempt, setAttempt] = useState<number>(0);

  const cleanupPlayer = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.removeAttribute('src');
      if (typeof videoEl.load === 'function') {
        videoEl.load();
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    setStreamUrl(null);
    setStreamReady(false);
    setErrorMessage(null);
    setErrorKind('none');

    if (
      !playbackId ||
      muxStatus === 'uploading' ||
      muxStatus === 'processing' ||
      muxStatus === 'errored'
    ) {
      setErrorKind('unavailable');
      setErrorMessage(
        muxStatus === 'uploading' || muxStatus === 'processing'
          ? 'This video is still processing and will be available shortly.'
          : muxStatus === 'errored'
            ? 'The video source reported a processing error and cannot be played.'
            : 'No playable video stream is configured for this lesson.',
      );
      return;
    }

    if (isSuspended) {
      setErrorKind('suspended');
      setErrorMessage(
        'Signed video playback tokens cannot be issued while your account is suspended (read-only mode).',
      );
      return;
    }

    setTokenLoading(true);
    apiClient
      .getLessonPlaybackToken(lessonId)
      .then((res) => {
        if (!active) return;
        const { token, playbackId: resolvedPlaybackId } = res.data;
        if (!token || !resolvedPlaybackId) {
          setErrorKind('unavailable');
          setErrorMessage('Video playback credentials were incomplete.');
          return;
        }
        setStreamUrl(buildMuxStreamUrl(resolvedPlaybackId, token));
      })
      .catch((err) => {
        if (!active) return;
        if (isApiClientError(err)) {
          if (err.isSuspended) {
            setErrorKind('suspended');
            setErrorMessage(err.message);
            return;
          }
          if (err.isEnrollmentRequired) {
            setErrorKind('enrollment');
            setErrorMessage(err.message);
            return;
          }
          setErrorKind('network');
          setErrorMessage(err.message);
          return;
        }
        setErrorKind('network');
        setErrorMessage('Failed to initialize signed video playback.');
      })
      .finally(() => {
        if (active) setTokenLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lessonId, playbackId, muxStatus, isSuspended, attempt]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!streamUrl || !videoEl) {
      return cleanupPlayer;
    }

    let mediaRecoveryAttempted = false;
    const emitProgress = (watchedSec: number, percent: number, completed: boolean) => {
      if (saveDisabledRef.current || !onProgressRef.current) return;
      const safeWatched = Math.max(0, Math.round(watchedSec));
      const nextCompleted = completed || completedRef.current;
      const safePercent = nextCompleted
        ? Math.max(initialPercentRef.current, completed ? 100 : percent)
        : Math.min(100, Math.max(0, Math.round(percent)));
      lastSavedAtMsRef.current = Date.now();
      lastSavedSecRef.current = safeWatched;
      void onProgressRef.current({
        watchedSec: safeWatched,
        percent: Math.min(100, Math.max(0, Math.round(safePercent))),
        completed: nextCompleted,
      });
    };

    const handleNativeError = () => {
      setErrorKind('playback');
      setErrorMessage('Unable to play the video stream. Please retry or check your connection.');
    };
    const handleLoaded = () => {
      setStreamReady(true);
      if (
        !restoredPositionRef.current &&
        initialWatchedRef.current > 0 &&
        !completedRef.current &&
        Number.isFinite(videoEl.duration) &&
        videoEl.duration > 0 &&
        initialWatchedRef.current < videoEl.duration - 2
      ) {
        try {
          videoEl.currentTime = initialWatchedRef.current;
          lastSavedSecRef.current = Math.round(initialWatchedRef.current);
        } catch {
          // Ignore seek errors before buffer readiness
        }
      }
      restoredPositionRef.current = true;
    };

    const handleTimeUpdate = () => {
      if (saveDisabledRef.current || !onProgressRef.current) return;
      if (!Number.isFinite(videoEl.duration) || videoEl.duration <= 0) return;
      const currentSec = Math.max(0, Math.round(videoEl.currentTime));
      if (currentSec <= 0 || currentSec === lastSavedSecRef.current) return;

      const now = Date.now();
      const elapsedMs = now - lastSavedAtMsRef.current;
      const deltaSec = Math.abs(currentSec - Math.max(0, lastSavedSecRef.current));
      if (lastSavedAtMsRef.current > 0 && elapsedMs < throttleMsRef.current && deltaSec < 15) {
        return;
      }

      const computedPercent = Math.min(
        100,
        Math.max(0, Math.round((videoEl.currentTime / videoEl.duration) * 100)),
      );
      emitProgress(currentSec, computedPercent, false);
    };

    const handlePause = () => {
      if (saveDisabledRef.current || !onProgressRef.current) return;
      if (videoEl.ended) return;
      if (!Number.isFinite(videoEl.duration) || videoEl.duration <= 0) return;
      const currentSec = Math.max(0, Math.round(videoEl.currentTime));
      if (currentSec <= 0) return;
      if (
        lastSavedSecRef.current >= 0 &&
        Math.abs(currentSec - lastSavedSecRef.current) < MIN_PAUSE_DELTA_SEC
      ) {
        return;
      }
      const computedPercent = Math.min(
        100,
        Math.max(0, Math.round((videoEl.currentTime / videoEl.duration) * 100)),
      );
      emitProgress(currentSec, computedPercent, false);
    };

    const handleEnded = () => {
      if (saveDisabledRef.current || !onProgressRef.current) return;
      const durationSec =
        Number.isFinite(videoEl.duration) && videoEl.duration > 0
          ? videoEl.duration
          : videoEl.currentTime;
      emitProgress(Math.max(0, Math.round(durationSec)), 100, true);
    };

    videoEl.addEventListener('loadedmetadata', handleLoaded);
    videoEl.addEventListener('timeupdate', handleTimeUpdate);
    videoEl.addEventListener('pause', handlePause);
    videoEl.addEventListener('ended', handleEnded);

    const canPlayNativeHls =
      typeof videoEl.canPlayType === 'function' &&
      Boolean(videoEl.canPlayType('application/vnd.apple.mpegurl'));

    if (canPlayNativeHls) {
      videoEl.addEventListener('error', handleNativeError);
      videoEl.src = streamUrl;
      return () => {
        videoEl.removeEventListener('loadedmetadata', handleLoaded);
        videoEl.removeEventListener('timeupdate', handleTimeUpdate);
        videoEl.removeEventListener('pause', handlePause);
        videoEl.removeEventListener('ended', handleEnded);
        videoEl.removeEventListener('error', handleNativeError);
        cleanupPlayer();
      };
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
      });
      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setStreamReady(true);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls.destroy();
          hlsRef.current = null;
          setErrorKind('network');
          setErrorMessage('Network error while loading the video stream. Please retry.');
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecoveryAttempted) {
          mediaRecoveryAttempted = true;
          hls.recoverMediaError();
          return;
        }
        hls.destroy();
        hlsRef.current = null;
        setErrorKind('playback');
        setErrorMessage('Video playback encountered a fatal stream error.');
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(videoEl);

      return () => {
        videoEl.removeEventListener('loadedmetadata', handleLoaded);
        videoEl.removeEventListener('timeupdate', handleTimeUpdate);
        videoEl.removeEventListener('pause', handlePause);
        videoEl.removeEventListener('ended', handleEnded);
        cleanupPlayer();
      };
    }

    videoEl.removeEventListener('loadedmetadata', handleLoaded);
    videoEl.removeEventListener('timeupdate', handleTimeUpdate);
    videoEl.removeEventListener('pause', handlePause);
    videoEl.removeEventListener('ended', handleEnded);
    setErrorKind('unsupported');
    setErrorMessage('Your browser does not support HLS video streaming.');
    return cleanupPlayer;
  }, [streamUrl, cleanupPlayer]);

  if (tokenLoading) {
    return (
      <div
        role="status"
        aria-label="Preparing signed video stream"
        style={{
          width: '100%',
          aspectRatio: '16 / 9',
          backgroundColor: '#020b13',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-raised)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          marginBottom: '24px',
        }}
      >
        <Skeleton width="180px" height="22px" />
        <div
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}
        >
          <Skeleton width="56px" height="56px" borderRadius="50%" />
          <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            Authorizing encrypted video stream...
          </span>
        </div>
        <Skeleton width="100%" height="10px" />
      </div>
    );
  }

  if (errorMessage) {
    const isRestricted = errorKind === 'suspended' || errorKind === 'enrollment';
    return (
      <div
        role={isRestricted ? 'status' : 'alert'}
        style={{
          width: '100%',
          aspectRatio: '16 / 9',
          minHeight: '260px',
          backgroundColor: '#020b13',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-raised)',
          padding: '28px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        {errorKind === 'suspended' ? (
          <ShieldAlert size={28} color="var(--color-orange)" />
        ) : errorKind === 'enrollment' ? (
          <Lock size={28} color="var(--color-gold)" />
        ) : errorKind === 'unavailable' || errorKind === 'unsupported' ? (
          <Film size={28} color="var(--color-muted)" />
        ) : (
          <AlertCircle size={28} color="var(--color-error)" />
        )}
        <Badge variant={isRestricted ? 'orange' : 'slate'} size="sm">
          {errorKind === 'suspended'
            ? 'Read-Only Restriction'
            : errorKind === 'enrollment'
              ? 'Enrollment Required'
              : errorKind === 'unavailable'
                ? 'Stream Unavailable'
                : 'Video Playback Error'}
        </Badge>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-cream)',
            maxWidth: '480px',
            lineHeight: 1.55,
          }}
        >
          {errorMessage}
        </p>
        {(errorKind === 'network' || errorKind === 'playback') && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            iconLeft={<RefreshCw size={14} />}
            onClick={() => setAttempt((prev) => prev + 1)}
          >
            Retry Stream
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        aspectRatio: '16 / 9',
        backgroundColor: '#020b13',
        borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--color-border-raised)',
        overflow: 'hidden',
        position: 'relative',
        marginBottom: '24px',
      }}
    >
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={posterUrl}
        aria-label={title}
        data-stream-ready={streamReady ? 'true' : 'false'}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          backgroundColor: '#020b13',
        }}
      />
    </div>
  );
}
