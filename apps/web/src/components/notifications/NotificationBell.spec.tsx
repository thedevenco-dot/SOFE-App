import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '../../lib/auth-context';
import { apiClient } from '../../lib/api-client';
import { useRouter } from 'next/navigation';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

describe('NotificationBell', () => {
  const pushMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: pushMock });
    (useAuth as jest.Mock).mockReturnValue({ isAuthenticated: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('displays API unread count, loads notifications on click, and updates read state', async () => {
    jest.spyOn(apiClient, 'getUnreadNotificationCount').mockResolvedValue({ data: { count: 2 } });
    jest.spyOn(apiClient, 'getNotifications').mockResolvedValue({
      data: [
        {
          id: 'n1',
          userId: 'u1',
          type: 'streak_reminder',
          title: 'Keep your streak going',
          body: 'Complete one lesson today.',
          data: {},
          readAt: null,
        },
        {
          id: 'n2',
          userId: 'u1',
          type: 'new_course',
          title: 'New Track Live',
          body: 'Check out Seed Fundraising.',
          data: {},
          readAt: '2026-12-01T08:00:00.000Z',
        },
      ],
      meta: { total: 2, unreadCount: 1, page: 1, limit: 8, hasMore: false },
    });
    const markReadSpy = jest
      .spyOn(apiClient, 'markNotificationsRead')
      .mockResolvedValue({ success: true, count: 1 });

    render(<NotificationBell />);

    await waitFor(() => {
      expect(screen.getByTestId('unread-badge')).toHaveTextContent('2');
    });

    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));

    await waitFor(() => {
      expect(screen.getByText('Keep your streak going')).toBeInTheDocument();
      expect(screen.getByTestId('unread-badge')).toHaveTextContent('1');
    });

    fireEvent.click(screen.getByRole('button', { name: /mark keep your streak going as read/i }));

    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith({ ids: ['n1'] });
      expect(screen.queryByTestId('unread-badge')).not.toBeInTheDocument();
    });
  });

  it('hides unread badge when API count is unavailable', async () => {
    jest.spyOn(apiClient, 'getUnreadNotificationCount').mockRejectedValue(new Error('offline'));

    render(<NotificationBell />);

    await waitFor(() => {
      expect(screen.queryByTestId('unread-badge')).not.toBeInTheDocument();
    });
  });
});
