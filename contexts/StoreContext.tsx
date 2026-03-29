import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../src/lib/supabase';
import { StoreState, StoreContextType } from './store/types';
import { initialState } from './store/initialState';
import { User } from '../types';
import {
  SEED_USERS,
  SEED_FACTORIES,
  SEED_HOUSING,
  SEED_ROOMS,
  SEED_BEDS,
  SEED_CHAT_GROUPS,
  SEED_CHAT_MESSAGES,
  SEED_REGISTRATION_LINKS,
} from '../constants';
import { 
  fetchUsers, fetchFactories, fetchHousing, fetchRegistrationLinks, 
  fetchRooms, fetchBeds, fetchChatMessages, fetchChatGroups, fetchAppState 
} from './store/api';

import { useBaseActions } from './store/useBaseActions';
import { useChatActions } from './store/useChatActions';
import { useWorkerActions } from './store/useWorkerActions';
import { useUserActions } from './store/useUserActions';
import { useHousingActions } from './store/useHousingActions';
import { usePayrollActions } from './store/usePayrollActions';
import { useFactoryActions } from './store/useFactoryActions';
import { useOtherActions } from './store/useOtherActions';
import { mergeFactories } from './store/mergeRemoteState';

/** Якщо fetch users повернув порожньо або ще не містить залогіненого профілю — додаємо currentUser (критично для WORKER і updateUser). */
function mergeUsersWithCurrentUser(fetched: User[], currentUser: User | null): User[] {
  if (!currentUser) return fetched;
  if (fetched.some(u => u.id === currentUser.id)) return fetched;
  return [currentUser, ...fetched];
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{
  children: ReactNode;
  currentUser: User | null;
  setAppCurrentUser?: React.Dispatch<React.SetStateAction<User | null>>;
}> = ({ children, currentUser, setAppCurrentUser }) => {
  const [state, setState] = useState<StoreState>(initialState);
  const stateRef = useRef<StoreState>(state);
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Initialize data
  useEffect(() => {
    const init = async () => {
      try {
        const settled = await Promise.allSettled([
          fetchUsers(),
          fetchFactories(),
          fetchHousing(),
          fetchRegistrationLinks(),
          fetchRooms(),
          fetchBeds(),
          fetchChatMessages(),
          fetchChatGroups(),
          fetchAppState(),
        ]);

        const [
          usersRes,
          factoriesRes,
          housingRes,
          regLinksRes,
          roomsRes,
          bedsRes,
          chatMessagesRes,
          chatGroupsRes,
          appStateRes,
        ] = settled;

        // IMPORTANT:
        // - In DEMO mode we fallback to seed data to make the UI usable.
        // - In real mode we never inject seed data; we show empty lists and rely on real DB.
        const rawUsers = usersRes.status === 'fulfilled' && usersRes.value.length ? usersRes.value : (demoMode ? (SEED_USERS as any[]) : []);
        const users = mergeUsersWithCurrentUser(rawUsers as User[], currentUser);
        const factories = factoriesRes.status === 'fulfilled' && factoriesRes.value.length ? factoriesRes.value : (demoMode ? (SEED_FACTORIES as any[]) : []);
        const housing = housingRes.status === 'fulfilled' && housingRes.value.length ? housingRes.value : (demoMode ? (SEED_HOUSING as any[]) : []);
        const regLinks = regLinksRes.status === 'fulfilled' && regLinksRes.value.length ? regLinksRes.value : (demoMode ? (SEED_REGISTRATION_LINKS as any[]) : []);
        const rooms = roomsRes.status === 'fulfilled' && roomsRes.value.length ? roomsRes.value : (demoMode ? (SEED_ROOMS as any[]) : []);
        const beds = bedsRes.status === 'fulfilled' && bedsRes.value.length ? bedsRes.value : (demoMode ? (SEED_BEDS as any[]) : []);
        const chatMessages = chatMessagesRes.status === 'fulfilled' && chatMessagesRes.value.length ? chatMessagesRes.value : (demoMode ? (SEED_CHAT_MESSAGES as any[]) : []);
        const chatGroups = chatGroupsRes.status === 'fulfilled' && chatGroupsRes.value.length ? chatGroupsRes.value : (demoMode ? (SEED_CHAT_GROUPS as any[]) : []);
        const appState = appStateRes.status === 'fulfilled' ? appStateRes.value : {};

        setState(prev => ({
          ...prev,
          users,
          factories: mergeFactories(prev.factories, factories),
          housing,
          registrationLinks: regLinks,
          rooms,
          beds,
          chatMessages,
          chatGroups,
          ...appState
        }));
      } catch (err) {
        console.error('Error initializing store:', err);
      }
    };
    init();
  }, [currentUser?.id, demoMode]);

  // Sync state to Supabase (Debounced)
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        // Avoid noisy/blocked writes when RLS policies are not yet configured.
        // The app remains fully usable via in-memory state (and optional seed fallback).
        if (!currentUser || currentUser.role === 'WORKER') return;

        const { users, factories, housing, registrationLinks, rooms, beds, chatMessages, chatGroups, ...appState } = state;
        const { error } = await supabase.from('app_state').upsert({ id: 'current', state: appState });
        if (error) {
          console.warn('[supabase] app_state upsert blocked:', error.message);
        }
      } catch (err) {
        console.error('Error syncing state:', err);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [state, currentUser]);

  // Actions
  const { addAuditLog, addNotification, markNotificationRead, markNotificationsRead } = useBaseActions(setState, currentUser);
  
  const { 
    createChatGroup, updateChatGroup, markMessagesAsRead, 
    addChatMessage, updateChatMessage 
  } = useChatActions(setState, stateRef, addNotification);

  const {
    addWorkerNote, updateWorkerNote, deleteWorkerNote,
    addWorkerGeneratedDocument, updateWorkerGeneratedDocument, deleteWorkerGeneratedDocument,
    addWorkerRequest, updateWorkerRequest,
    addDocument, updateDocument,
    approveVerification, rejectVerification, submitFixes
  } = useWorkerActions(setState, stateRef, addAuditLog, addNotification, currentUser);

  const {
    regenerateGlobalLink, toggleGlobalLinkStatus, updateGlobalLinkBindings,
    registerWorkerViaLink, toggleWorkerAccess, resetWorkerPassword,
    generateInviteLink, updateInviteLinkStatus, deleteUser,
        updateUser, addUser
  } = useUserActions(setState, stateRef, addAuditLog, addNotification, currentUser, setAppCurrentUser);

  const {
    addHousing, updateHousing, addRoom, removeRoom, 
    addBed, updateBed, removeBed, assignBed, unassignBed
  } = useHousingActions(setState, stateRef, addAuditLog, currentUser);

  const {
    recalculateForecasts, approveAdvance, rejectAdvance, requestAdvance, updateAdvanceSettings,
    addPayrollBatch, updatePayrollBatch, applyPayrollBatch, confirmPayroll, updatePayroll,
    addPayrollFile, deletePayrollFile, addPayrollHistory,
    addPayrollCoefficient, updatePayrollCoefficient,
    addPayrollTemplate, updatePayrollTemplate, deletePayrollTemplate,
    importTimesheet
  } = usePayrollActions(setState, stateRef, addAuditLog, addNotification, currentUser);

  const {
    addDraftFactory, updateFactory, deleteFactory,
    addTask, updateTask, deleteTask,
    addShiftSchedule, updateShiftSchedule, deleteShiftSchedule,
    updateWorkerShiftAccess, selectWorkerShift, updateWorkerShiftStatus
  } = useFactoryActions(setState, stateRef, addAuditLog, addNotification, currentUser);

  const {
    approveLeave, rejectLeave, simulateOCR,
    addBlacklist, removeBlacklist,
    addQnA, updateQnA, deleteQnA,
    addAILog, updateAILogFeedback,
    addBroadcast, addNote, updateNote, deleteNote, addRequest
  } = useOtherActions(setState, addAuditLog, addNotification);

  return (
    <StoreContext.Provider value={{ 
      ...state, 
      updateUser, addUser, addAuditLog, approveAdvance, rejectAdvance, requestAdvance, updateAdvanceSettings,
      approveLeave, rejectLeave, addDraftFactory, updateFactory, deleteFactory, simulateOCR, addBlacklist, removeBlacklist, addQnA, updateQnA, deleteQnA, addAILog, updateAILogFeedback,
      assignBed, addBroadcast, addRequest,
      importTimesheet, confirmPayroll, updatePayroll,
      addNote, updateNote, deleteNote,
      addPayrollBatch, updatePayrollBatch, applyPayrollBatch,
      addPayrollFile, deletePayrollFile, addPayrollHistory,
      updatePayrollCoefficient, addPayrollCoefficient, addPayrollTemplate, updatePayrollTemplate, deletePayrollTemplate,
      addTask, updateTask, deleteTask,
      addHousing, updateHousing, addRoom, removeRoom, addBed, updateBed, removeBed, unassignBed,
      regenerateGlobalLink, toggleGlobalLinkStatus, updateGlobalLinkBindings, registerWorkerViaLink, toggleWorkerAccess, resetWorkerPassword,
      generateInviteLink, updateInviteLinkStatus, deleteUser,
      approveVerification, rejectVerification, submitFixes,
      addWorkerNote, updateWorkerNote, deleteWorkerNote, addWorkerGeneratedDocument, updateWorkerGeneratedDocument, deleteWorkerGeneratedDocument, addWorkerRequest, updateWorkerRequest, addChatMessage, updateChatMessage, markNotificationsRead, markNotificationRead, addNotification,
      createChatGroup, updateChatGroup, markMessagesAsRead, addDocument, updateDocument,
      addShiftSchedule, updateShiftSchedule, deleteShiftSchedule, updateWorkerShiftAccess, selectWorkerShift, updateWorkerShiftStatus,
      currentUser
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
