import React, { useCallback, MutableRefObject } from 'react';
import { StoreState } from './types';
import { AppNotification, User } from '../../types';

export const useBaseActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  currentUser: User | null
) => {
  const addAuditLog = useCallback((action: string, entity: string, details: string) => {
    setState(prev => ({
      ...prev,
      auditLogs: [
        {
          id: `log${Date.now()}`,
          timestamp: new Date().toISOString(),
          userId: currentUser?.id || 'system',
          userEmail: currentUser?.email || 'system',
          action,
          entity,
          details
        },
        ...prev.auditLogs
      ]
    }));
  }, [currentUser, setState]);

  const addNotification = useCallback((notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif${Date.now()}`,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    setState(prev => ({ ...prev, notifications: [newNotif, ...prev.notifications] }));
  }, [setState]);

  const markNotificationsRead = useCallback((userId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => (n.userId === userId || n.userId === 'all') ? { ...n, isRead: true } : n)
    }));
  }, [setState]);

  const markNotificationRead = useCallback((notificationId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    }));
  }, [setState]);

  return {
    addAuditLog,
    addNotification,
    markNotificationsRead,
    markNotificationRead
  };
};
