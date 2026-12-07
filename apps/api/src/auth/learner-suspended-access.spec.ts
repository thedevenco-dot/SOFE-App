import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES, USER_STATUSES } from '@sofe/shared';
import { Model } from 'mongoose';
import { LearnerAuthGuard } from '../common/guards/learner-auth.guard';
import { UserDocument } from '../database/schemas/user.schema';
import { FirebaseService } from './firebase/firebase.service';

describe('Learner Suspended Account Access Policy (PERMISSIONS.md & Guard)', () => {
  let guard: LearnerAuthGuard;
  let reflector: Reflector;
  let mockFirebaseService: { verifyIdToken: jest.Mock };
  let mockUserModel: { findOne: jest.Mock };

  beforeEach(() => {
    reflector = new Reflector();
    mockFirebaseService = {
      verifyIdToken: jest.fn(),
    };
    mockUserModel = {
      findOne: jest.fn(),
    };
    guard = new LearnerAuthGuard(
      reflector,
      mockFirebaseService as unknown as FirebaseService,
      mockUserModel as unknown as Model<UserDocument>,
    );
  });

  function createMockContext(request: Record<string, unknown>): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => () => {},
      getClass: () => class {},
    } as unknown as ExecutionContext;
  }

  it('preserves public route access without requiring authentication', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce(true);
    const canActivate = await guard.canActivate(createMockContext({ method: 'GET', headers: {} }));
    expect(canActivate).toBe(true);
    expect(mockFirebaseService.verifyIdToken).not.toHaveBeenCalled();
  });

  it('preserves 401 UNAUTHENTICATED when Bearer header is missing or malformed', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    try {
      await guard.canActivate(createMockContext({ method: 'GET', headers: {} }));
      fail('Expected UnauthorizedException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      expect((err as UnauthorizedException).getResponse()).toMatchObject({
        code: ERROR_CODES.UNAUTHENTICATED,
      });
    }
  });

  it('allows GET read requests for suspended learners per PERMISSIONS.md', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce(false);
    const suspendedUser = {
      firebaseUid: 'suspended-learner-1',
      status: USER_STATUSES.SUSPENDED,
    };
    mockFirebaseService.verifyIdToken.mockResolvedValueOnce({ uid: 'suspended-learner-1' });
    mockUserModel.findOne.mockResolvedValueOnce(suspendedUser);

    const request: Record<string, unknown> = {
      method: 'GET',
      headers: { authorization: 'Bearer valid-token' },
    };

    const allowed = await guard.canActivate(createMockContext(request));
    expect(allowed).toBe(true);
    expect(request['user']).toBe(suspendedUser);
  });

  it.each(['POST', 'PATCH', 'PUT', 'DELETE', 'post'])(
    'blocks suspended learner %s write requests with 403 ACCOUNT_SUSPENDED',
    async (method) => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce(false);
      mockFirebaseService.verifyIdToken.mockResolvedValueOnce({ uid: 'suspended-learner-1' });
      mockUserModel.findOne.mockResolvedValueOnce({
        firebaseUid: 'suspended-learner-1',
        status: USER_STATUSES.SUSPENDED,
      });

      const context = createMockContext({
        method,
        headers: { authorization: 'Bearer valid-token' },
      });

      try {
        await guard.canActivate(context);
        fail(`Expected ForbiddenException for method ${method}`);
      } catch (err) {
        expect(err).toBeInstanceOf(ForbiddenException);
        expect((err as ForbiddenException).getResponse()).toEqual({
          code: ERROR_CODES.ACCOUNT_SUSPENDED,
          message: 'Your account is suspended. All write actions are disabled.',
        });
      }
    },
  );
});
