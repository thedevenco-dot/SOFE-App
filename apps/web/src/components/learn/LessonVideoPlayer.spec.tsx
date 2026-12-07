import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Hls from 'hls.js';
import { LessonVideoPlayer, buildMuxStreamUrl } from './LessonVideoPlayer';
import { apiClient, ApiClientError } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

const mockLoadSource = jest.fn();
const mockAttachMedia = jest.fn();
const mockDestroy = jest.fn();
const mockRecoverMediaError = jest.fn();
const mockHlsListeners: Record<string, ((...args: unknown[]) => void)[]> = {};

jest.mock('hls.js', () => {
  const MockHls = jest.fn().mockImplementation(() => ({
    loadSource: mockLoadSource,
    attachMedia: mockAttachMedia,
    destroy: mockDestroy,
    recoverMediaError: mockRecoverMediaError,
    on: jest.fn((event: string, cb: (...args: unknown[]) => void) => {
      mockHlsListeners[event] = mockHlsListeners[event] || [];
      mockHlsListeners[event].push(cb);
    }),
  })) as unknown as jest.Mock & {
    isSupported: jest.Mock;
    Events: { MANIFEST_PARSED: string; ERROR: string };
    ErrorTypes: { NETWORK_ERROR: string; MEDIA_ERROR: string };
  };
  MockHls.isSupported = jest.fn(() => true);
  MockHls.Events = { MANIFEST_PARSED: 'hlsManifestParsed', ERROR: 'hlsError' };
  MockHls.ErrorTypes = { NETWORK_ERROR: 'networkError', MEDIA_ERROR: 'mediaError' };
  return {
    __esModule: true,
    default: MockHls,
  };
});

describe('LessonVideoPlayer (Phase 3.4)', () => {
  const MockHlsCtor = Hls as unknown as jest.Mock & {
    isSupported: jest.Mock;
    Events: { MANIFEST_PARSED: string; ERROR: string };
    ErrorTypes: { NETWORK_ERROR: string; MEDIA_ERROR: string };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    for (const k of Object.keys(mockHlsListeners)) {
      delete mockHlsListeners[k];
    }
    MockHlsCtor.isSupported.mockReturnValue(true);
    (useAuth as jest.Mock).mockReturnValue({ isSuspended: false });
    jest.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation(() => '');
    jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('requests signed playback token and initializes hls.js fallback with clean unmount destroy', async () => {
    const tokenSpy = jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'signed-jwt-123', playbackId: 'mux-pb-123' },
    });

    const { unmount } = render(
      <LessonVideoPlayer
        lessonId="les-vid-1"
        title="Unit Economics Video"
        playbackId="mux-pb-123"
        muxStatus="ready"
      />,
    );

    await waitFor(() => {
      expect(tokenSpy).toHaveBeenCalledWith('les-vid-1');
      expect(mockLoadSource).toHaveBeenCalledWith(
        buildMuxStreamUrl('mux-pb-123', 'signed-jwt-123'),
      );
      expect(mockAttachMedia).toHaveBeenCalled();
    });

    const videoEl = screen.getByLabelText('Unit Economics Video');
    expect(videoEl).toBeInTheDocument();

    unmount();
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it('uses native HLS playback when browser supports application/vnd.apple.mpegurl without hls.js', async () => {
    jest
      .spyOn(HTMLMediaElement.prototype, 'canPlayType')
      .mockImplementation((type) => (type === 'application/vnd.apple.mpegurl' ? 'probably' : ''));
    jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'safari-jwt', playbackId: 'mux-safari' },
    });

    render(
      <LessonVideoPlayer
        lessonId="les-vid-native"
        title="Safari Native Video"
        playbackId="mux-safari"
        muxStatus="ready"
      />,
    );

    const videoEl = (await screen.findByLabelText('Safari Native Video')) as HTMLVideoElement;
    await waitFor(() => {
      expect(videoEl.getAttribute('src')).toBe(buildMuxStreamUrl('mux-safari', 'safari-jwt'));
    });
    expect(MockHlsCtor).not.toHaveBeenCalled();
  });

  it('handles fatal HLS network error cleanly, destroys instance, and retries', async () => {
    const tokenSpy = jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'jwt-err', playbackId: 'mux-pb-err' },
    });

    render(
      <LessonVideoPlayer
        lessonId="les-vid-err"
        title="Network Error Video"
        playbackId="mux-pb-err"
        muxStatus="ready"
      />,
    );

    await waitFor(() => {
      expect(mockHlsListeners['hlsError']).toBeDefined();
    });

    act(() => {
      mockHlsListeners['hlsError'][0](null, {
        fatal: true,
        type: 'networkError',
      });
    });

    expect(screen.getByText(/network error while loading the video stream/i)).toBeInTheDocument();
    expect(mockDestroy).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /retry stream/i }));
    await waitFor(() => {
      expect(tokenSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('displays unsupported error when neither native HLS nor hls.js is supported', async () => {
    MockHlsCtor.isSupported.mockReturnValue(false);
    jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'jwt-unsup', playbackId: 'mux-pb-unsup' },
    });

    render(
      <LessonVideoPlayer
        lessonId="les-unsup"
        title="Unsupported Browser"
        playbackId="mux-pb-unsup"
        muxStatus="ready"
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/your browser does not support hls video streaming/i),
      ).toBeInTheDocument();
    });
  });

  it('shows unavailable state without token call when playbackId is missing or asset processing', () => {
    const tokenSpy = jest.spyOn(apiClient, 'getLessonPlaybackToken');

    render(
      <LessonVideoPlayer
        lessonId="les-proc"
        title="Processing Lesson"
        playbackId="mux-proc"
        muxStatus="processing"
      />,
    );

    expect(screen.getByText(/still processing/i)).toBeInTheDocument();
    expect(tokenSpy).not.toHaveBeenCalled();
  });

  it('shows read-only notice without calling playback-token when learner account is suspended', () => {
    (useAuth as jest.Mock).mockReturnValue({ isSuspended: true });
    const tokenSpy = jest.spyOn(apiClient, 'getLessonPlaybackToken');

    render(
      <LessonVideoPlayer
        lessonId="les-susp"
        title="Suspended Video"
        playbackId="mux-1"
        muxStatus="ready"
      />,
    );

    expect(screen.getByText(/read-only restriction/i)).toBeInTheDocument();
    expect(tokenSpy).not.toHaveBeenCalled();
  });

  it('shows Enrollment Required message if playback-token returns 403 ENROLLMENT_REQUIRED', async () => {
    jest.spyOn(apiClient, 'getLessonPlaybackToken').mockRejectedValue(
      new ApiClientError({
        statusCode: 403,
        code: 'ENROLLMENT_REQUIRED',
        message: 'Enrollment required to generate playback token',
      }),
    );

    render(
      <LessonVideoPlayer
        lessonId="les-locked"
        title="Locked Video"
        playbackId="mux-locked"
        muxStatus="ready"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Enrollment Required')).toBeInTheDocument();
      expect(
        screen.getByText('Enrollment required to generate playback token'),
      ).toBeInTheDocument();
    });
  });

  it('restores saved watched position, throttles timeupdate checkpoints, and completes on ended', async () => {
    jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'jwt-prog', playbackId: 'mux-prog' },
    });
    const onProgressCheckpoint = jest.fn();

    render(
      <LessonVideoPlayer
        lessonId="les-vid-prog"
        title="Video With Progress"
        playbackId="mux-prog"
        muxStatus="ready"
        initialWatchedSec={45}
        initialPercent={38}
        initialCompleted={false}
        throttleMs={15000}
        onProgressCheckpoint={onProgressCheckpoint}
      />,
    );

    const videoEl = (await screen.findByLabelText('Video With Progress')) as HTMLVideoElement;
    await waitFor(() => {
      expect(mockAttachMedia).toHaveBeenCalled();
    });

    Object.defineProperty(videoEl, 'duration', { value: 120, configurable: true });
    let timeVal = 0;
    Object.defineProperty(videoEl, 'currentTime', {
      get: () => timeVal,
      set: (v: number) => {
        timeVal = v;
      },
      configurable: true,
    });

    act(() => {
      fireEvent(videoEl, new Event('loadedmetadata'));
    });
    expect(timeVal).toBe(45);

    // Rapid 1-second updates below throttle window should emit once on first eligible jump
    timeVal = 50;
    act(() => {
      fireEvent(videoEl, new Event('timeupdate'));
    });
    expect(onProgressCheckpoint).toHaveBeenCalledTimes(1);
    expect(onProgressCheckpoint).toHaveBeenLastCalledWith({
      watchedSec: 50,
      percent: 42,
      completed: false,
    });

    timeVal = 52;
    act(() => {
      fireEvent(videoEl, new Event('timeupdate'));
    });
    expect(onProgressCheckpoint).toHaveBeenCalledTimes(1);

    // Advancing >= 15s bypasses timer throttle as meaningful checkpoint
    timeVal = 68;
    act(() => {
      fireEvent(videoEl, new Event('timeupdate'));
    });
    expect(onProgressCheckpoint).toHaveBeenCalledTimes(2);
    expect(onProgressCheckpoint).toHaveBeenLastCalledWith({
      watchedSec: 68,
      percent: 57,
      completed: false,
    });

    timeVal = 120;
    act(() => {
      fireEvent(videoEl, new Event('ended'));
    });
    expect(onProgressCheckpoint).toHaveBeenCalledTimes(3);
    expect(onProgressCheckpoint).toHaveBeenLastCalledWith({
      watchedSec: 120,
      percent: 100,
      completed: true,
    });
  });

  it('never emits progress checkpoints when saveDisabled is true', async () => {
    jest.spyOn(apiClient, 'getLessonPlaybackToken').mockResolvedValue({
      data: { token: 'jwt-readonly', playbackId: 'mux-ro' },
    });
    const onProgressCheckpoint = jest.fn();

    render(
      <LessonVideoPlayer
        lessonId="les-vid-ro"
        title="Readonly Video"
        playbackId="mux-ro"
        muxStatus="ready"
        saveDisabled
        onProgressCheckpoint={onProgressCheckpoint}
      />,
    );

    const videoEl = (await screen.findByLabelText('Readonly Video')) as HTMLVideoElement;
    await waitFor(() => {
      expect(mockAttachMedia).toHaveBeenCalled();
    });
    Object.defineProperty(videoEl, 'duration', { value: 100, configurable: true });
    Object.defineProperty(videoEl, 'currentTime', { value: 100, configurable: true });

    act(() => {
      fireEvent(videoEl, new Event('ended'));
    });
    expect(onProgressCheckpoint).not.toHaveBeenCalled();
  });
});
