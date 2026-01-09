import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notificationApi, Notification, NotificationType } from '../api/notification';

export function NotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications, isLoading, error, refetch } = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.getNotifications(),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.EXPIRY_WARNING:
        return '⚠️';
      case NotificationType.VALIDATION_APPROVED:
        return '✅';
      case NotificationType.VALIDATION_REJECTED:
        return '❌';
      case NotificationType.VALIDATION_REQUEST:
        return '📋';
      case NotificationType.EVIDENCE_SUBMITTED:
        return '📄';
      case NotificationType.SYSTEM_ALERT:
        return '🔔';
      default:
        return '📌';
    }
  };

  const getNotificationClass = (type: NotificationType) => {
    switch (type) {
      case NotificationType.EXPIRY_WARNING:
        return 'notification-warning';
      case NotificationType.VALIDATION_APPROVED:
        return 'notification-success';
      case NotificationType.VALIDATION_REJECTED:
        return 'notification-error';
      default:
        return 'notification-info';
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }

    // Navigate based on notification type
    if (notification.data.definitionId) {
      navigate('/competences');
    }
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  if (isLoading) {
    return <div className="loading">Loading notifications...</div>;
  }

  if (error) {
    return (
      <div className="error-page">
        <p>Error loading notifications. Please try again.</p>
        <button onClick={() => refetch()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="notifications-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>Notifications</h2>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsReadMutation.mutate()}
                className="btn btn-small"
                disabled={markAllAsReadMutation.isPending}
              >
                Mark All as Read ({unreadCount})
              </button>
            )}
          </div>

          {notifications && notifications.length === 0 ? (
            <div className="empty-state-large">
              <h3>No Notifications</h3>
              <p>You don't have any notifications yet.</p>
            </div>
          ) : (
            <div className="notification-list">
              {notifications?.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${getNotificationClass(notification.type)} ${!notification.isRead ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="notification-content">
                    <div className="notification-header">
                      <h4>{notification.title}</h4>
                      <span className="notification-time">
                        {new Date(notification.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p>{notification.message}</p>
                  </div>
                  {!notification.isRead && (
                    <div className="notification-unread-indicator" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default NotificationsPage;
