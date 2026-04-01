import React, { useCallback, MutableRefObject } from 'react';
import { toast } from 'sonner';
import { StoreState } from './types';
import { User, RegistrationLink, Factory, AppNotification } from '../../types';
import { supabase } from '../../src/lib/supabase';

export const useUserActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void,
  currentUser: User | null,
  setAppCurrentUser?: React.Dispatch<React.SetStateAction<User | null>>
) => {
  const regenerateGlobalLink = useCallback(async () => {
    const current = stateRef.current;
    const globalLink = current.registrationLinks.find(l => l.isGlobal);
    if (!globalLink) return;
    
    const newToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    try {
      const { error } = await supabase.from('registration_links').update({ token: newToken }).eq('id', globalLink.id);
      if (error) {
        console.error('Error regenerating global link:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error regenerating global link:', err);
      return;
    }

    addAuditLog('EDIT', 'Доступи', `Global Worker Link Regenerated\nNew Token: ${newToken}`);
    setState(prev => ({
      ...prev,
      registrationLinks: prev.registrationLinks.map(l => l.id === globalLink.id ? { ...l, token: newToken } : l)
    }));
  }, [setState, stateRef, addAuditLog]);

  const toggleGlobalLinkStatus = useCallback(async () => {
    const current = stateRef.current;
    const globalLink = current.registrationLinks.find(l => l.isGlobal);
    if (!globalLink) return;
    
    const newStatus = globalLink.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    
    try {
      const { error } = await supabase.from('registration_links').update({ status: newStatus }).eq('id', globalLink.id);
      if (error) {
        console.error('Error toggling global link status:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error toggling global link status:', err);
      return;
    }

    addAuditLog('STATUS CHANGE', 'Доступи', `Global Worker Link ${newStatus === 'ACTIVE' ? 'Enabled' : 'Disabled'}`);
    setState(prev => ({
      ...prev,
      registrationLinks: prev.registrationLinks.map(l => l.id === globalLink.id ? { ...l, status: newStatus } : l)
    }));
  }, [setState, stateRef, addAuditLog]);

  const updateGlobalLinkBindings = useCallback(async (factoryId?: string, housingId?: string) => {
    const current = stateRef.current;
    const globalLink = current.registrationLinks.find(l => l.isGlobal);
    if (!globalLink) return;

    const newFactoryId = factoryId !== undefined ? factoryId : globalLink.factoryId;
    const newHousingId = housingId !== undefined ? housingId : globalLink.housingId;

    try {
      const { error } = await supabase.from('registration_links').update({ 
        factoryId: newFactoryId, 
        housingId: newHousingId 
      }).eq('id', globalLink.id);
      
      if (error) {
        console.error('Error updating global link bindings:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error updating global link bindings:', err);
      return;
    }

    const details = [];
    if (factoryId !== undefined) details.push(`Завод: ${factoryId || 'Очищено'}`);
    if (housingId !== undefined) details.push(`Житло: ${housingId || 'Очищено'}`);
    
    addAuditLog('EDIT', 'Доступи', `Global Worker Link Bindings Updated\n${details.join('\n')}`);
    
    setState(prev => ({
      ...prev,
      registrationLinks: prev.registrationLinks.map(l => l.id === globalLink.id ? { 
        ...l, 
        factoryId: newFactoryId, 
        housingId: newHousingId 
      } : l)
    }));
  }, [setState, stateRef, addAuditLog]);

  const generateInviteLink = useCallback(async (data: Omit<RegistrationLink, 'id' | 'token' | 'createdAt' | 'currentUses' | 'status'>): Promise<boolean> => {
    const newToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const newLinkData = {
      ...data,
      token: newToken,
      createdAt: new Date().toISOString(),
      currentUses: 0,
      status: 'ACTIVE' as const
    };

    const createdBy = newLinkData.createdBy ?? currentUser?.id;
    if (!createdBy) {
      console.error('generateInviteLink: немає createdBy і currentUser');
      return false;
    }

    try {
      const row = {
        token: newLinkData.token,
        factoryId: newLinkData.factoryId,
        housingId: newLinkData.housingId,
        expiresAt: newLinkData.expiresAt,
        maxUses: newLinkData.maxUses,
        currentUses: newLinkData.currentUses,
        createdBy,
        status: newLinkData.status,
        createdAt: newLinkData.createdAt,
        isGlobal: newLinkData.isGlobal,
        role: newLinkData.role
      };

      // Prefer RPC for COORDINATOR: some projects restrict direct INSERT into registration_links.
      let insertedData: any = null;
      const rpc = await supabase.rpc('api_insert_registration_link', { p_row: row });
      if (!rpc.error && rpc.data) {
        const raw = rpc.data as any[] | any;
        insertedData = Array.isArray(raw) ? raw[0] : raw;
      } else if (rpc.error) {
        const msg = String(rpc.error.message || '');
        const missingRpc =
          /api_insert_registration_link|function .* does not exist|Could not find the function|PGRST202/i.test(msg);
        if (!missingRpc) console.error('api_insert_registration_link error:', rpc.error);
      }

      if (!insertedData) {
        const ins = await supabase.from('registration_links').insert([row]).select().single();
        if (ins.error) {
          console.error('Error saving registration link:', ins.error);
          throw ins.error;
        }
        insertedData = ins.data;
      }

      const newLink: RegistrationLink = {
        ...newLinkData,
        id: insertedData.id,
        createdBy
      };

      addAuditLog('CREATE', 'Доступи', `Згенеровано запрошення\nРоль: ${data.role}`);
      setState(prev => ({ ...prev, registrationLinks: [newLink, ...prev.registrationLinks] }));
      return true;
    } catch (err) {
      console.error('Unexpected error saving registration link:', err);
      const e = err as { message?: string; code?: string };
      const msg = e?.message || 'Не вдалося створити посилання';
      const rls =
        e?.code === '42501' ||
        /row-level security|violates row-level security|permission denied/i.test(msg);
      toast.error(
        rls
          ? 'RLS блокує INSERT у registration_links. Додай RPC public.api_insert_registration_link або розшир політику для координатора.'
          : msg
      );
      return false;
    }
  }, [setState, addAuditLog, currentUser?.id]);

  const updateInviteLinkStatus = useCallback(async (id: string, status: RegistrationLink['status']) => {
    try {
      const { error } = await supabase.from('registration_links').update({ status }).eq('id', id);
      if (error) {
        console.error('Error updating registration link status:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error updating link status:', err);
      return;
    }

    addAuditLog('STATUS CHANGE', 'Доступи', `Змінено статус посилання\nID: ${id} -> ${status}`);
    setState(prev => ({
      ...prev,
      registrationLinks: prev.registrationLinks.map(l => l.id === id ? { ...l, status } : l)
    }));
  }, [setState, addAuditLog]);

  const toggleWorkerAccess = useCallback(async (workerId: string) => {
    const current = stateRef.current;
    const worker = current.users.find(u => u.id === workerId);
    if (!worker) return;
    
    const newStatus = worker.accessStatus === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED';

    try {
      const { error } = await supabase.from('users').update({ accessStatus: newStatus }).eq('id', workerId);
      if (error) {
        console.error('Error updating worker access status:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error updating worker access status:', err);
      return;
    }

    addAuditLog('STATUS CHANGE', 'Доступи', `Worker ${newStatus === 'BLOCKED' ? 'Blocked' : 'Unblocked'}\nEmail: ${worker.email}`);
    
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === workerId ? { ...u, accessStatus: newStatus } : u)
    }));
  }, [setState, stateRef, addAuditLog]);

  const resetWorkerPassword = useCallback(async (workerId: string) => {
    const current = stateRef.current;
    const worker = current.users.find(u => u.id === workerId);
    if (!worker) return;
    
    try {
      const { error } = await supabase.from('users').update({ hasPassword: false }).eq('id', workerId);
      if (error) {
        console.error('Error resetting worker password:', error);
        return;
      }
    } catch (err) {
      console.error('Unexpected error resetting worker password:', err);
      return;
    }

    addAuditLog('EDIT', 'Доступи', `Password Reset\nEmail: ${worker.email}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === workerId ? { ...u, hasPassword: false } : u)
    }));
  }, [setState, stateRef, addAuditLog]);

  const registerWorkerViaLink = useCallback(async (token: string, email: string, password?: string): Promise<string | true> => {
    let authUserId = undefined;

    // #region agent log
    fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
      body: JSON.stringify({
        sessionId: 'e03451',
        location: 'useUserActions.ts:registerWorkerViaLink:entry',
        message: 'invite register start',
        data: { tokenLen: token?.length ?? 0, runId: 'post-fix', hypothesisId: 'H5' },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    // #region agent log
    {
      const { data: s0 } = await supabase.auth.getSession();
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'useUserActions.ts:registerWorkerViaLink:sessionBefore',
          message: 'getSession before invite flow',
          data: {
            hasPassword: !!password,
            sessionUserId: s0.session?.user?.id ?? null,
            runId: 'post-fix',
            hypothesisId: 'H3',
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
    }
    // #endregion

    if (password) {
      // Invite registration must not run while another account session is active:
      // register_user_via_link rejects when auth.uid() is set and differs from the new user id.
      await supabase.auth.signOut();
      // #region agent log
      {
        const { data: sAfterOut } = await supabase.auth.getSession();
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
          body: JSON.stringify({
            sessionId: 'e03451',
            location: 'useUserActions.ts:registerWorkerViaLink:afterSignOut',
            message: 'getSession after signOut (invite flow)',
            data: {
              sessionCleared: !sAfterOut.session,
              runId: 'post-fix',
              hypothesisId: 'H3',
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
      }
      // #endregion

      // If Supabase Auth requires confirmations, signup may create an unconfirmed user.
      // Prefer Edge Function flow that creates a confirmed user via service_role.
      try {
        const baseUrl = (import.meta as any)?.env?.VITE_SUPABASE_URL as string | undefined;
        if (baseUrl) {
          const url = `${baseUrl.replace(/\/$/, '')}/functions/v1/invite-register-confirm`;
          const r = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, email, password }),
          });
          // #region agent log
          fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
            body: JSON.stringify({
              sessionId: 'e03451',
              location: 'useUserActions.ts:registerWorkerViaLink:edge',
              message: 'edge response',
              data: { status: r.status, ok: r.ok, runId: 'post-fix', hypothesisId: 'H1' },
              timestamp: Date.now(),
            }),
          }).catch(() => {});
          // #endregion
          if (r.ok) {
            const data = await r.json().catch(() => ({}));
            const session = (data as any)?.session;
            const hasTokens = !!(session?.access_token && session?.refresh_token);
            // #region agent log
            fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
              body: JSON.stringify({
                sessionId: 'e03451',
                location: 'useUserActions.ts:registerWorkerViaLink:edgeBody',
                message: 'edge ok parsed',
                data: {
                  hasTokens,
                  bodyKeys: Object.keys(data || {}),
                  runId: 'post-fix',
                  hypothesisId: 'H2',
                },
                timestamp: Date.now(),
              }),
            }).catch(() => {});
            // #endregion
            if (hasTokens) {
              await supabase.auth.setSession({
                access_token: session.access_token,
                refresh_token: session.refresh_token,
              });

              // After setting session we STILL must create the profile row in public.users.
              // Edge function only provisions Auth user; profile creation/registration link consumption
              // is handled by register_user_via_link RPC below.
              try {
                const { data: u } = await supabase.auth.getUser();
                authUserId = u.user?.id;
              } catch {
                // fall through; RPC can resolve by email if needed
                authUserId = authUserId ?? undefined;
              }
            }
            // #region agent log
            fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
              body: JSON.stringify({
                sessionId: 'e03451',
                location: 'useUserActions.ts:registerWorkerViaLink:edgeOkNoSession',
                message: 'edge 200 but no session; will fall through to signUp+rpc',
                data: { runId: 'post-fix', hypothesisId: 'H2' },
                timestamp: Date.now(),
              }),
            }).catch(() => {});
            // #endregion
          } else {
            const snippet = (await r.text().catch(() => '')).slice(0, 200);
            // #region agent log
            fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
              body: JSON.stringify({
                sessionId: 'e03451',
                location: 'useUserActions.ts:registerWorkerViaLink:edgeNotOk',
                message: 'edge error body snippet',
                data: { snippet, runId: 'post-fix', hypothesisId: 'H1' },
                timestamp: Date.now(),
              }),
            }).catch(() => {});
            // #endregion
          }
        }
      } catch (e) {
        // #region agent log
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
          body: JSON.stringify({
            sessionId: 'e03451',
            location: 'useUserActions.ts:registerWorkerViaLink:edgeCatch',
            message: 'edge fetch threw',
            data: { errName: (e as Error)?.name, runId: 'post-fix', hypothesisId: 'H1' },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        // Fall back to regular signup + DB RPC.
        console.warn('invite-register-confirm fallback:', e);
      }

      // #region agent log
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'useUserActions.ts:registerWorkerViaLink:fallbackSignup',
          message: 'attempting signUp then rpc',
          data: { runId: 'post-fix', hypothesisId: 'H3' },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // If email confirmation is enabled on the project, make sure the confirmation link
          // returns to the CURRENT deployed origin (not localhost).
          emailRedirectTo: window.location.origin,
          data: {
            invite_token: token,
            name: email.split('@')[0],
          },
        },
      });

      if (authError) {
        const msg = authError.message || 'Registration failed';
        const normalized = msg.toLowerCase();
        const canFallbackToRpcByEmail =
          normalized.includes('already registered') ||
          normalized.includes('user already exists') ||
          normalized.includes('duplicate') ||
          normalized.includes('email rate limit exceeded');

        // #region agent log
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
          body: JSON.stringify({
            sessionId: 'e03451',
            location: 'useUserActions.ts:registerWorkerViaLink:signUpError',
            message: 'signUp error',
            data: {
              canFallbackToRpcByEmail,
              code: (authError as { code?: string }).code,
              runId: 'post-fix',
              hypothesisId: 'H4',
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion

        if (!canFallbackToRpcByEmail) {
          console.error('Supabase Auth error:', authError);
          return msg;
        }

        // Continue with RPC flow; DB function will resolve auth user id by email.
        authUserId = undefined;
      } else {
        authUserId = authData.user?.id;
      }
    }

    // #region agent log
    {
      const { data: sRpc } = await supabase.auth.getSession();
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'useUserActions.ts:registerWorkerViaLink:beforeRpc',
          message: 'session vs p_new_user_id',
          data: {
            sessionUserId: sRpc.session?.user?.id ?? null,
            pNewUserId: authUserId ?? null,
            match: (sRpc.session?.user?.id ?? null) === (authUserId ?? null),
            runId: 'post-fix',
            hypothesisId: 'H3',
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
    }
    // #endregion

    // Create user profile + consume invite link atomically in DB (SECURITY DEFINER RPC).
    // Primary flow is now DB trigger on auth.users insert.
    // RPC is kept as fallback for already-created auth users / rate-limit retries.
    const { data: registration, error: registrationError } = await supabase.rpc('register_user_via_link', {
      p_token: token,
      // Important: keep the argument in the RPC payload even when unknown.
      // If we pass `undefined`, supabase-js can omit the field and the SDK then
      // tries to resolve an overload without `p_new_user_id`, which leads to
      // "Could not find the function ... in the schema cache".
      p_new_user_id: authUserId ?? null,
      p_email: email,
      p_name: email.split('@')[0],
      p_has_password: !!password
    });

    if (registrationError) {
      // #region agent log
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'useUserActions.ts:registerWorkerViaLink:rpcError',
          message: 'register_user_via_link failed',
          data: {
            errMsg: (registrationError.message || '').slice(0, 200),
            code: (registrationError as { code?: string }).code,
            runId: 'post-fix',
            hypothesisId: 'H3',
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      const msg = (registrationError.message || '').toLowerCase();
      if (msg.includes('email already exists')) return 'Цей email вже зареєстрований';
      if (msg.includes('registration link')) return 'Посилання недійсне або вже вичерпане';
      // If Auth user was created but profile insert was retried, treat as success and let user login.
      if (msg.includes('profile already exists') || msg.includes('user profile already exists')) return true;
      console.error('register_user_via_link error:', registrationError);
      return registrationError.message || 'Помилка при збереженні користувача в базу даних';
    }

    try {
      const reg = registration as any;
      const savedUser = reg?.user as any;
      const savedLink = reg?.link as any;
      if (!savedUser) return 'Помилка при збереженні користувача в базу даних';

      // #region agent log
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'useUserActions.ts:registerWorkerViaLink:rpcSuccess',
          message: 'profile saved via rpc',
          data: {
            role: savedUser?.role,
            runId: 'post-fix',
            hypothesisId: 'H3',
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      const finalWorker: User = savedUser as User;

      if (savedLink?.role === 'WORKER') {
        addAuditLog('CREATE', 'Доступи', `User Registered (Global Link)\nEmail: ${email}`);
      } else {
        addAuditLog('CREATE', 'Доступи', `Registration Link Used\nToken: ${token}`);
        addAuditLog('CREATE', 'Доступи', `User Registered\nEmail: ${email}`);
      }

      setState(prev => ({
        ...prev,
        users: [finalWorker, ...prev.users],
        registrationLinks: prev.registrationLinks.map(l =>
          l.token === token
            ? { ...l, status: savedLink?.status || l.status, currentUses: savedLink?.currentUses ?? l.currentUses }
            : l
        )
      }));

      return true;
    } catch (err) {
      console.error('Unexpected error adding user:', err);
      return "Неочікувана помилка при реєстрації";
    }
  }, [setState, stateRef, addAuditLog]);

  const deleteUser = useCallback(async (id: string) => {
    const current = stateRef.current;
    const user = current.users.find(u => u.id === id);
    if (!user) return;
    
    try {
      if (id.length > 10) {
        const { error } = await supabase.from('users').delete().eq('id', id);
        if (error) {
          console.error('Supabase delete error:', error);
        }
      }
    } catch (err) {
      console.error('Unexpected error deleting user from Supabase:', err);
    }

    addAuditLog('DELETE', 'Доступи', `User Deleted\nEmail: ${user.email}`);
    setState(prev => ({
      ...prev,
      users: prev.users.filter(u => u.id !== id)
    }));
  }, [setState, stateRef, addAuditLog]);

  const updateUser = useCallback(async (id: string, data: Partial<User>): Promise<boolean> => {
    const current = stateRef.current;
    const user =
      (currentUser?.id === id ? currentUser : undefined) ??
      current.users.find(u => u.id === id);

    if (!user) {
      toast.error('Не вдалося зберегти: профіль не завантажено. Оновіть сторінку.');
      return false;
    }

    let newCoordinatorId = user.coordinatorId;
    if (data.factoryId && data.factoryId !== user.factoryId) {
      const factory = current.factories.find(f => f.id === data.factoryId);
      if (factory && factory.coordinatorId) {
        newCoordinatorId = factory.coordinatorId;
      }
    }

    let newAccessStatus = user.accessStatus;
    let newBedId = user.bedId;
    let newHousingId = user.housingId;

    if (data.status === 'TERMINATED' || (data.terminationDate && !user.terminationDate)) {
      newAccessStatus = 'BLOCKED';
    }

    if ((data.status === 'TERMINATED' || data.terminationDate) && user.bedId) {
      newBedId = undefined;
      newHousingId = undefined;
    }

    const allowedKeys = [
      'email', 'name', 'phone', 'role', 'theme', 'language', 'status', 'avatar', 'iban',
      'factoryId', 'housingId', 'roomId', 'bedId', 'coordinatorId', 'ownerId',
      'joinedAt', 'terminationDate', 'shiftCode', 'position', 'paymentModel',
      'passportNumber', 'passportExpiry', 'visaType', 'visaExpiry', 'pesel',
      'insuranceName', 'insuranceExpiry', 'birthPlace', 'hourlyRate', 'housingType', 'accessStatus',
      'gender', 'avgHours', 'dob', 'housingAmount', 'viber', 'telegram', 'whatsapp',
      'hasPassword', 'registeredViaLinkId', 'verificationStatus',
      'addressUA', 'addressCZ', 'rodneCislo', 'maritalStatus', 'childrenCount', 'childrenAges',
      'isLeaving', 'leaveDate', 'leaveStatus', 'leaveReason', 'leaveRequestDate',
      'calculationConditions', 'calculationLogic', 'importTemplate'
    ];

    const dbUpdate: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (key in data) {
        dbUpdate[key] = (data as Record<string, unknown>)[key];
      }
    }

    if (newCoordinatorId !== user.coordinatorId) dbUpdate.coordinatorId = newCoordinatorId;
    if (newAccessStatus !== user.accessStatus) dbUpdate.accessStatus = newAccessStatus;

    let newBeds = current.beds;
    if ((data.status === 'TERMINATED' || data.terminationDate) && user.bedId) {
      newBeds = current.beds.map(b => (b.id === user.bedId ? { ...b, workerId: undefined } : b));
    }

    if (newBedId !== user.bedId) dbUpdate.bedId = newBedId;
    if (newHousingId !== user.housingId) dbUpdate.housingId = newHousingId;

    const patch: Partial<User> = {
      ...data,
      coordinatorId: newCoordinatorId,
      accessStatus: newAccessStatus,
      bedId: newBedId,
      housingId: newHousingId
    };

    let updatedRow: User | null = null;

    if (Object.keys(dbUpdate).length > 0) {
      if (id.length <= 10) {
        toast.error('Некоректний профіль користувача для збереження.');
        return false;
      }
      try {
        const { data: row, error } = await supabase
          .from('users')
          .update(dbUpdate)
          .eq('id', id)
          .select()
          .single();

        if (error) {
          console.error('Supabase update error:', error);
          toast.error(error.message || 'Не вдалося зберегти дані в базі');
          return false;
        }
        if (!row) {
          toast.error('Оновлення не застосовано (немає рядка). Перевірте права доступу.');
          return false;
        }
        updatedRow = row as User;
        setAppCurrentUser?.((prev) => (prev?.id === id ? (row as User) : prev));
      } catch (err) {
        console.error('Unexpected error updating user in Supabase:', err);
        toast.error('Не вдалося зберегти дані');
        return false;
      }
    }

    if (data.factoryId && data.factoryId !== user.factoryId) {
      const factory = current.factories.find(f => f.id === data.factoryId);
      if (factory && factory.coordinatorId) {
        addNotification({
          userId: factory.coordinatorId,
          title: 'Новий працівник',
          message: `${user.name} був призначений на ваш завод ${factory.name}`,
          type: 'INFO',
          linkTo: 'WORKERS'
        });
      }
    }

    if (data.status === 'TERMINATED' || (data.terminationDate && !user.terminationDate)) {
      addAuditLog('STATUS CHANGE', 'Працівники', `Працівник звільнений (Auto-Cleanup)\n${user.name}`);
    }

    if (data.status && data.status !== user.status) {
      addNotification({
        userId: user.id,
        title: 'Зміна статусу',
        message: `Ваш статус змінено на: ${data.status.replace('_', ' ')}`,
        type: 'INFO',
        linkTo: 'WORKERS'
      });

      if (data.status === 'TERMINATED' || data.status === 'ON_LEAVE') {
        addNotification({
          userId: 'all',
          title: 'Запит на звільнення / відпустку',
          message: `Працівник ${user.name} змінив статус на ${data.status.replace('_', ' ')}`,
          type: 'WARNING',
          linkTo: '#worker-' + user.id
        });
      }
    }

    if (Object.keys(data).length > 0 && !data.status) {
      addNotification({
        userId: 'all',
        title: 'Оновлення працівника',
        message: `Оновлено дані працівника: ${user.name}`,
        type: 'INFO',
        linkTo: '#worker-' + user.id
      });
    }

    addAuditLog('EDIT', 'Працівники', `Оновлено дані\n${data.name || user.name}`);

    setState(prev => {
      const merged = (updatedRow || { ...user, ...patch }) as User;
      const hasRow = prev.users.some(u => u.id === id);
      const nextUsers = hasRow
        ? prev.users.map(u => (u.id === id ? { ...u, ...merged } : u))
        : [merged, ...prev.users];
      return {
        ...prev,
        beds: newBeds,
        users: nextUsers
      };
    });

    if (Object.keys(dbUpdate).length > 0 && currentUser?.id === id) {
      toast.success('Дані збережено');
    }

    return true;
  }, [setState, stateRef, addAuditLog, addNotification, currentUser, setAppCurrentUser]);

  const addUser = useCallback(async (worker: Omit<User, 'id'>) => {
    try {
      // Для COORDINATOR INSERT у public.users зазвичай дозволений лише тоді,
      // коли новий WORKER явно прив'язаний до координатора (WITH CHECK у RLS).
      const dbWorker: Record<string, unknown> = { ...worker };
      if (currentUser?.role === 'COORDINATOR') {
        if (!dbWorker.coordinatorId) dbWorker.coordinatorId = currentUser.id;
        if (!dbWorker.role) dbWorker.role = 'WORKER';
        if (!dbWorker.status) dbWorker.status = 'ACTIVE';
        if (!dbWorker.theme) dbWorker.theme = currentUser.theme || 'light';
      }

      // Prefer RPC: allows centralized RLS-safe insert in DB (SECURITY DEFINER).
      // Fallback to direct insert if RPC is not available in this Supabase project.
      let insertedRow: any = null;
      const rpc = await supabase.rpc('api_insert_user', { p_row: dbWorker });
      if (!rpc.error && rpc.data) {
        const raw = rpc.data as any[] | any;
        insertedRow = Array.isArray(raw) ? raw[0] : raw;
      } else if (rpc.error) {
        const msg = String(rpc.error.message || '');
        const missingRpc =
          /api_insert_user|function .* does not exist|Could not find the function|PGRST202/i.test(msg);
        if (!missingRpc) {
          console.error('api_insert_user error:', rpc.error);
        }
      }

      if (!insertedRow) {
        const { data, error } = await supabase
          .from('users')
          .insert([dbWorker])
          .select()
          .single();

        if (error) {
          console.error('Supabase insert error:', error);
          throw error;
        }
        insertedRow = data;
      }

      const newUser = insertedRow as User;
      
      addAuditLog('CREATE', 'Працівники', `Створено профіль\n${newUser.name}`);
      addNotification({
        userId: 'all',
        title: 'Новий працівник',
        message: `Додано нового працівника: ${newUser.name}`,
        type: 'INFO',
        linkTo: '#worker-' + newUser.id
      });
      
      setState(prev => ({ ...prev, users: [newUser, ...prev.users] }));
    } catch (error) {
      console.error('Помилка при додаванні користувача:', error);
      const e = error as { message?: string; code?: string };
      const msg = e?.message || 'Не вдалося додати працівника (RLS)';
      const rls =
        e?.code === '42501' ||
        /row-level security|violates row-level security|permission denied/i.test(msg);
      toast.error(
        rls
          ? 'RLS блокує INSERT у users для координатора. Використай invite-link або додай RPC public.api_insert_user на Supabase.'
          : msg
      );
    }
  }, [setState, addAuditLog, addNotification, currentUser]);

  return {
    regenerateGlobalLink,
    toggleGlobalLinkStatus,
    updateGlobalLinkBindings,
    generateInviteLink,
    updateInviteLinkStatus,
    toggleWorkerAccess,
    resetWorkerPassword,
    registerWorkerViaLink,
    deleteUser,
    updateUser,
    addUser
  };
};
