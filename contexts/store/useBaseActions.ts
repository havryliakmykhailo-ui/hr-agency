import React, { useCallback, MutableRefObject } from 'react';
import { StoreState } from './types';
import { AppNotification, User } from '../../types';
import { supabase } from '../../src/lib/supabase';
import { toast } from 'sonner';

export const useBaseActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  currentUser: User | null
) => {
  const addAuditLog = useCallback((action: string, entity: string, details: string) => {
    const id = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const role = currentUser?.role || 'ADMIN';
    const newLog = {
      id,
      timestamp,
      userId: currentUser?.id || null,
      userEmail: currentUser?.email || 'system',
      role,
      action,
      entity,
      entityId: null,
      details,
      diffJson: null,
      visibilityScope: null,
    } as any;

    setState(prev => ({ ...prev, auditLogs: [newLog, ...prev.auditLogs] }));

    // Best-effort persistence (only OWNER/COORD are allowed by RLS)
    void (async () => {
      if (!currentUser || currentUser.role === 'WORKER') return;
      const { error } = await supabase.from('audit_logs').insert(newLog);
      if (error) console.warn('[supabase] insert audit_logs failed:', error.message);
    })();
  }, [currentUser, setState]);

  const addNotification = useCallback((notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const newNotif: AppNotification = {
      ...notif,
      id,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    setState(prev => ({ ...prev, notifications: [newNotif, ...prev.notifications] }));

    // Best-effort persistence (RLS allows OWNER/COORD to write; WORKER usually can't create notifications)
    void (async () => {
      if (!currentUser || currentUser.role === 'WORKER') return;
      const { error } = await supabase.from('app_notifications').insert(newNotif as any);
      if (error) console.warn('[supabase] insert app_notifications failed:', error.message);
    })();
  }, [setState]);

  const markNotificationsRead = useCallback((userId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => (n.userId === userId || n.userId === 'all') ? { ...n, isRead: true } : n)
    }));

    void (async () => {
      const { error } = await supabase
        .from('app_notifications')
        .update({ isRead: true })
        .in('userId', [userId, 'all']);
      if (error) console.warn('[supabase] update app_notifications failed:', error.message);
    })();
  }, [setState]);

  const markNotificationRead = useCallback((notificationId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    }));

    void (async () => {
      const { error } = await supabase.from('app_notifications').update({ isRead: true }).eq('id', notificationId);
      if (error) console.warn('[supabase] update app_notifications failed:', error.message);
    })();
  }, [setState]);

  return {
    addAuditLog,
    addNotification,
    markNotificationsRead,
    markNotificationRead
  };
};
