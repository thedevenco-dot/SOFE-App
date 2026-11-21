import { learnApi } from './learn-api';
import { api } from './api-client';

jest.mock('./api-client', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    put: jest.fn(),
    del: jest.fn(),
  },
}));

describe('learnApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPlaybackToken', () => {
    it('calls POST /lessons/:id/playback-token and returns token and playbackId', async () => {
      const mockResponse = {
        token: 'signed-mux-token-abc',
        playbackId: 'mux-playback-123',
      };
      (api.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await learnApi.getPlaybackToken('lesson-456');

      expect(api.post).toHaveBeenCalledWith('/lessons/lesson-456/playback-token');
      expect(result).toEqual(mockResponse);
      expect(result.token).toBe('signed-mux-token-abc');
      expect(result.playbackId).toBe('mux-playback-123');
    });
  });

  describe('updateLessonProgress', () => {
    it('calls POST /lessons/:id/progress with progress payload', async () => {
      const mockResult = {
        data: {
          progress: { watchedSec: 120, percent: 50 },
        },
      };
      (api.post as jest.Mock).mockResolvedValueOnce(mockResult);

      const payload = { watchedSec: 120, percent: 50, completed: false };
      await learnApi.updateLessonProgress('lesson-456', payload);

      expect(api.post).toHaveBeenCalledWith('/lessons/lesson-456/progress', payload);
    });
  });
});
