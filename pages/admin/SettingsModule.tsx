import React, { useState, useMemo } from 'react';
import { User, Role } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { toast } from 'sonner';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { SettingsLinksPanel } from './settings/SettingsLinksPanel';
import { SettingsWorkerAccessPanel } from './settings/SettingsWorkerAccessPanel';
import { SettingsCoordinatorLinksPanel } from './settings/SettingsCoordinatorLinksPanel';
import { SettingsCoordinatorAccessPanel } from './settings/SettingsCoordinatorAccessPanel';
import { SettingsAssignResourcesModal } from './settings/SettingsAssignResourcesModal';

export const SettingsModule: React.FC<{ user: User }> = ({ user }) => {
  const { registrationLinks, users, factories, housing, toggleWorkerAccess, resetWorkerPassword, regenerateGlobalLink, toggleGlobalLinkStatus, updateGlobalLinkBindings, generateInviteLink, updateInviteLinkStatus, deleteUser, updateFactory, updateHousing } = useStore();
  const [activeTab, setActiveTab] = useState<'LINKS' | 'ACCESS' | 'COORD_LINKS' | 'COORD_ACCESS'>('LINKS');
  const [assignModalCoord, setAssignModalCoord] = useState<User | null>(null);
  const [quickInviteRole, setQuickInviteRole] = useState<Role>('WORKER');
  const [quickInviteFactory, setQuickInviteFactory] = useState<string | undefined>(undefined);
  const [quickInviteHousing, setQuickInviteHousing] = useState<string | undefined>(undefined);
  const [coordLinkFactoryId, setCoordLinkFactoryId] = useState<string | undefined>(undefined);
  const [coordWorkerFactory, setCoordWorkerFactory] = useState<string | undefined>(undefined);
  const [coordWorkerHousing, setCoordWorkerHousing] = useState<string | undefined>(undefined);
  const [userToReset, setUserToReset] = useState<User | null>(null);
  const [showRegenGlobalConfirm, setShowRegenGlobalConfirm] = useState(false);
  const [coordToDelete, setCoordToDelete] = useState<string | null>(null);

  const globalLink = registrationLinks.find(l => l.isGlobal);
  const coordLinks = registrationLinks.filter(l => !l.isGlobal && l.role === 'COORDINATOR');
  const myWorkerLinks = registrationLinks
    .filter(l => !l.isGlobal && l.role === 'WORKER' && l.createdBy === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const coordinatorFactories = useMemo(() => {
    if (user.role !== 'COORDINATOR') return [];
    return factories.filter(
      f => f.coordinatorId === user.id || (f.coordinatorIds || []).includes(user.id)
    );
  }, [user.role, user.id, factories]);

  const ownerQuickHousingOptions = useMemo(() => {
    if (!quickInviteFactory) return [];
    const f = factories.find(x => x.id === quickInviteFactory);
    if (f?.assignedHousingIds?.length) {
      return housing.filter(h => f.assignedHousingIds!.includes(h.id));
    }
    return housing;
  }, [quickInviteFactory, factories, housing]);

  const coordWorkerHousingOptions = useMemo(() => {
    if (!coordWorkerFactory) return [];
    const f = factories.find(x => x.id === coordWorkerFactory);
    if (f?.assignedHousingIds?.length) {
      const linked = housing.filter(h => f.assignedHousingIds!.includes(h.id));
      if (linked.length) return linked;
    }
    return housing.filter(h => h.coordinatorId === user.id);
  }, [coordWorkerFactory, factories, housing, user.id]);

  const copyToClipboard = (token: string) => {
    const url = `${window.location.origin}${window.location.pathname}?register=${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Посилання скопійовано');
  };

  const handleResetPassword = (w: User) => {
    setUserToReset(w);
  };

  const confirmResetPassword = () => {
    if (!userToReset) return;
    try {
      resetWorkerPassword(userToReset.id);
      toast.success(`Тимчасовий пароль згенеровано для ${userToReset.email}`);
    } catch (error) {
      toast.error('Помилка при скиданні пароля');
    } finally {
      setUserToReset(null);
    }
  };

  const confirmRegenerateGlobalLink = () => {
    try {
      regenerateGlobalLink();
      toast.success('Глобальне посилання оновлено');
    } catch (error) {
      toast.error('Помилка при оновленні посилання');
    } finally {
      setShowRegenGlobalConfirm(false);
    }
  };

  const confirmDeleteCoordinator = () => {
    if (!coordToDelete) return;
    try {
      deleteUser(coordToDelete);
      toast.success('Координатора видалено');
    } catch (error) {
      toast.error('Помилка при видаленні координатора');
    } finally {
      setCoordToDelete(null);
    }
  };

  const accessWorkers = users.filter(u => u.role === 'WORKER');

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12 w-full min-w-0 max-w-full overflow-x-hidden">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight leading-tight break-words">Налаштування Доступів</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Управління доступом працівників до додатку</p>
      </div>

      <div className="flex border-b border-surface-200 dark:border-surface-800 overflow-x-auto custom-scrollbar snap-x snap-mandatory -mx-1 px-1 sm:mx-0 sm:px-0">
         <button onClick={() => setActiveTab('LINKS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'LINKS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Посилання працівників
         </button>
         <button onClick={() => setActiveTab('ACCESS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'ACCESS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Доступи працівників
         </button>
         {user.role === 'OWNER' && (
           <>
             <button onClick={() => setActiveTab('COORD_LINKS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'COORD_LINKS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
               Посилання координаторів
             </button>
             <button onClick={() => setActiveTab('COORD_ACCESS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'COORD_ACCESS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
               Доступи координаторів
             </button>
           </>
         )}
      </div>

      {activeTab === 'LINKS' && (
        <SettingsLinksPanel
          user={user}
          factories={factories}
          housing={housing}
          globalLink={globalLink}
          quickInviteRole={quickInviteRole}
          setQuickInviteRole={setQuickInviteRole}
          setQuickInviteHousing={setQuickInviteHousing}
          quickInviteFactory={quickInviteFactory}
          setQuickInviteFactory={setQuickInviteFactory}
          ownerQuickHousingOptions={ownerQuickHousingOptions}
          quickInviteHousing={quickInviteHousing}
          generateInviteLink={generateInviteLink}
          coordinatorFactories={coordinatorFactories}
          coordWorkerFactory={coordWorkerFactory}
          setCoordWorkerFactory={setCoordWorkerFactory}
          coordWorkerHousing={coordWorkerHousing}
          setCoordWorkerHousing={setCoordWorkerHousing}
          coordWorkerHousingOptions={coordWorkerHousingOptions}
          myWorkerLinks={myWorkerLinks}
          copyToClipboard={copyToClipboard}
          updateGlobalLinkBindings={updateGlobalLinkBindings}
          toggleGlobalLinkStatus={toggleGlobalLinkStatus}
          setShowRegenGlobalConfirm={setShowRegenGlobalConfirm}
        />
      )}

      {activeTab === 'ACCESS' && (
        <SettingsWorkerAccessPanel
          accessWorkers={accessWorkers}
          globalLink={globalLink}
          toggleWorkerAccess={toggleWorkerAccess}
          onResetPassword={handleResetPassword}
        />
      )}

      {activeTab === 'COORD_LINKS' && user.role === 'OWNER' && (
        <SettingsCoordinatorLinksPanel
          user={user}
          factories={factories}
          coordLinkFactoryId={coordLinkFactoryId}
          setCoordLinkFactoryId={setCoordLinkFactoryId}
          generateInviteLink={generateInviteLink}
          coordLinks={coordLinks}
          copyToClipboard={copyToClipboard}
          updateInviteLinkStatus={updateInviteLinkStatus}
        />
      )}

      {activeTab === 'COORD_ACCESS' && user.role === 'OWNER' && (
        <SettingsCoordinatorAccessPanel
          users={users}
          factories={factories}
          housing={housing}
          onOpenAssign={setAssignModalCoord}
          toggleWorkerAccess={toggleWorkerAccess}
          onRequestDeleteCoord={setCoordToDelete}
        />
      )}
      </div>

      <SettingsAssignResourcesModal
        assignModalCoord={assignModalCoord}
        onClose={() => setAssignModalCoord(null)}
        factories={factories}
        housing={housing}
        updateFactory={updateFactory}
        updateHousing={updateHousing}
      />
      {userToReset && (
        <ConfirmationModal
          isOpen={!!userToReset}
          onClose={() => setUserToReset(null)}
          onConfirm={confirmResetPassword}
          title="Скинути пароль"
          message={`Згенерувати новий пароль для ${userToReset.email}?`}
          confirmText="Скинути"
          cancelText="Скасувати"
          type="warning"
        />
      )}
      {showRegenGlobalConfirm && (
        <ConfirmationModal
          isOpen={showRegenGlobalConfirm}
          onClose={() => setShowRegenGlobalConfirm(false)}
          onConfirm={confirmRegenerateGlobalLink}
          title="Перегенерувати посилання"
          message="Старе посилання перестане працювати. Ви впевнені?"
          confirmText="Перегенерувати"
          cancelText="Скасувати"
          type="warning"
        />
      )}
      {coordToDelete && (
        <ConfirmationModal
          isOpen={!!coordToDelete}
          onClose={() => setCoordToDelete(null)}
          onConfirm={confirmDeleteCoordinator}
          title="Видалити координатора"
          message="Ви впевнені, що хочете видалити цього координатора?"
          confirmText="Видалити"
          cancelText="Скасувати"
          type="danger"
        />
      )}
    </>
  );
};
