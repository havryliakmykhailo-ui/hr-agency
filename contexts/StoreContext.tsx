import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../src/lib/supabase';
import { StoreState, StoreContextType } from './store/types';
import { initialState } from './store/initialState';
import { User } from '../types';
import { 
  fetchUsers, fetchFactories, fetchHousing, fetchRegistrationLinks, 
  fetchRooms, fetchBeds, fetchChatMessages, fetchChatGroups,
  fetchPayrollBatches, fetchPayrollLines, fetchPayrolls,
  fetchAdvances, fetchWorkerRequests,
  fetchPayrollCoefficients, fetchPayrollTemplates,
  fetchWorkerGeneratedDocuments,
  fetchAppState 
} from './store/api';

import { useBaseActions } from './store/useBaseActions';
import { useChatActions } from './store/useChatActions';
import { useWorkerActions } from './store/useWorkerActions';
import { useUserActions } from './store/useUserActions';
import { useHousingActions } from './store/useHousingActions';
import { usePayrollActions } from './store/usePayrollActions';
import { useFactoryActions } from './store/useFactoryActions';
import { useOtherActions } from './store/useOtherActions';
import { mergeFactories, mergePayrollLinesWithBatchExtras, hydratePayrollFromParsedBreakdown } from './store/mergeRemoteState';

/** Якщо fetch users повернув порожньо або ще не містить залогіненого профілю — додаємо currentUser (критично для WORKER і updateUser). */
function mergeUsersWithCurrentUser(fetched: User[], currentUser: User | null): User[] {
  if (!currentUser) return fetched;
  if (fetched.some(u => u.id === currentUser.id)) return fetched;
  return [currentUser, ...fetched];
}

/** Payroll source of truth is DB tables only (no app_state shadow copy). */
function stripPayrollFromAppState(appState: Record<string, any> | null | undefined): Record<string, any> {
  const s = { ...(appState || {}) } as Record<string, any>;
  delete s.payrollBatches;
  delete s.payrollLines;
  delete s.payrolls;
  delete s.payrollFiles;
  delete s.payrollHistory;
  delete s.payrollCoefficients;
  delete s.payrollTemplates;
  delete s.workerGeneratedDocuments;
  return s;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{
  children: ReactNode;
  currentUser: User | null;
  setAppCurrentUser?: React.Dispatch<React.SetStateAction<User | null>>;
}> = ({ children, currentUser, setAppCurrentUser }) => {
  const [state, setState] = useState<StoreState>(initialState);
  const stateRef = useRef<StoreState>(state);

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
          fetchAdvances(),
          fetchPayrollBatches(),
          fetchPayrollLines(),
          fetchPayrolls(),
          fetchWorkerRequests(),
          fetchPayrollCoefficients(),
          fetchPayrollTemplates(),
          fetchWorkerGeneratedDocuments(),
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
          advancesRes,
          payrollBatchesRes,
          payrollLinesRes,
          payrollsRes,
          workerRequestsRes,
          payrollCoefficientsRes,
          payrollTemplatesRes,
          workerGeneratedDocumentsRes,
          appStateRes,
        ] = settled;

        const rawUsers = usersRes.status === 'fulfilled' ? usersRes.value : [];
        const users = mergeUsersWithCurrentUser((rawUsers || []) as User[], currentUser);
        const factories = factoriesRes.status === 'fulfilled' ? factoriesRes.value : [];
        const housing = housingRes.status === 'fulfilled' ? housingRes.value : [];
        const regLinks = regLinksRes.status === 'fulfilled' ? regLinksRes.value : [];
        const rooms = roomsRes.status === 'fulfilled' ? roomsRes.value : [];
        const beds = bedsRes.status === 'fulfilled' ? bedsRes.value : [];
        const chatMessages = chatMessagesRes.status === 'fulfilled' ? chatMessagesRes.value : [];
        const chatGroups = chatGroupsRes.status === 'fulfilled' ? chatGroupsRes.value : [];
        const advances = advancesRes.status === 'fulfilled' ? advancesRes.value : [];
        const payrollBatches = payrollBatchesRes.status === 'fulfilled' ? payrollBatchesRes.value : [];
        const payrollLinesRaw = payrollLinesRes.status === 'fulfilled' ? payrollLinesRes.value : [];
        const payrollLines = mergePayrollLinesWithBatchExtras(payrollLinesRaw, payrollBatches);
        const payrollsRaw = payrollsRes.status === 'fulfilled' ? payrollsRes.value : [];
        const payrolls = hydratePayrollFromParsedBreakdown(payrollsRaw);
        const workerRequests = workerRequestsRes.status === 'fulfilled' ? workerRequestsRes.value : [];
        const payrollCoefficients =
          payrollCoefficientsRes.status === 'fulfilled' ? payrollCoefficientsRes.value : [];
        const payrollTemplates =
          payrollTemplatesRes.status === 'fulfilled' ? payrollTemplatesRes.value : [];
        const workerGeneratedDocuments =
          workerGeneratedDocumentsRes.status === 'fulfilled' ? workerGeneratedDocumentsRes.value : [];
        const appStateRaw = appStateRes.status === 'fulfilled' ? appStateRes.value : {};
        const appState = stripPayrollFromAppState(appStateRaw);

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
          ...appState,
          advances,
          payrollBatches,
          payrollLines,
          payrolls,
          workerRequests,
          payrollCoefficients,
          payrollTemplates,
          workerGeneratedDocuments,
        }));
      } catch (err) {
        console.error('Error initializing store:', err);
      }
    };
    init();
  }, [currentUser?.id]);

  // Sync state to Supabase (Debounced)
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        // Avoid noisy/blocked writes when RLS policies are not yet configured.
        // The app remains fully usable via in-memory state (and optional seed fallback).
        if (!currentUser || currentUser.role === 'WORKER') return;

        const {
          users,
          factories,
          housing,
          registrationLinks,
          rooms,
          beds,
          chatMessages,
          chatGroups,
          workerGeneratedDocuments: _workerGeneratedDocumentsPersist,
          ...appState
        } = state;
        const stateToPersist = stripPayrollFromAppState(appState as Record<string, any>);
        const { error } = await supabase.from('app_state').upsert({ id: 'current', state: stateToPersist });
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
    addDocument, updateDocument, deleteDocument,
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
    addPayrollCoefficient, updatePayrollCoefficient, deletePayrollCoefficient,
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
      updatePayrollCoefficient, addPayrollCoefficient, deletePayrollCoefficient, addPayrollTemplate, updatePayrollTemplate, deletePayrollTemplate,
      addTask, updateTask, deleteTask,
      addHousing, updateHousing, addRoom, removeRoom, addBed, updateBed, removeBed, unassignBed,
      regenerateGlobalLink, toggleGlobalLinkStatus, updateGlobalLinkBindings, registerWorkerViaLink, toggleWorkerAccess, resetWorkerPassword,
      generateInviteLink, updateInviteLinkStatus, deleteUser,
      approveVerification, rejectVerification, submitFixes,
      addWorkerNote, updateWorkerNote, deleteWorkerNote, addWorkerGeneratedDocument, updateWorkerGeneratedDocument, deleteWorkerGeneratedDocument, addWorkerRequest, updateWorkerRequest, addChatMessage, updateChatMessage, markNotificationsRead, markNotificationRead, addNotification,
      createChatGroup, updateChatGroup, markMessagesAsRead, addDocument, updateDocument,
      deleteDocument,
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
