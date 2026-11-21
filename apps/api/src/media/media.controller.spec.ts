import { MediaController } from './media.controller';

describe('MediaController', () => {
  let controller: MediaController;

  const mockCloudinaryService = {
    signUpload: jest.fn().mockReturnValue({
      signature: 'test-sig',
      timestamp: 1234567890,
      apiKey: 'api-key',
      cloudName: 'cloud-name',
      folder: 'sofe/dev/avatar',
      uploadUrl: 'https://api.cloudinary.com/v1_1/cloud-name/auto/upload',
    }),
  };

  const mockMuxService = {
    createDirectUploadUrl: jest.fn().mockResolvedValue({
      uploadUrl: 'https://mux.com/upload-url',
      uploadId: 'upload-id-123',
    }),
    generatePlaybackToken: jest.fn().mockReturnValue('mock.playback.jwt.token'),
  };

  beforeEach(() => {
    controller = new MediaController(
      mockCloudinaryService as unknown as ConstructorParameters<typeof MediaController>[0],
      mockMuxService as unknown as ConstructorParameters<typeof MediaController>[1],
    );
    jest.clearAllMocks();
  });

  describe('signUpload', () => {
    it('should return signed payload for avatars and vision board', () => {
      const response = controller.signUpload({ purpose: 'avatar' });
      expect(response.data.signature).toBe('test-sig');
      expect(mockCloudinaryService.signUpload).toHaveBeenCalledWith('avatar');
    });
  });

  describe('createVideoUpload', () => {
    it('should return direct upload URL from Mux', async () => {
      const response = await controller.createVideoUpload({});
      expect(response.data.uploadId).toBe('upload-id-123');
      expect(mockMuxService.createDirectUploadUrl).toHaveBeenCalled();
    });
  });
});
