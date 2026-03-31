import React, { useState, useEffect } from 'react';
import { User } from './types';
import { StoreProvider, useStore } from './contexts/StoreContext';
import { supabase } from './src/lib/supabase';
import { SEED_USERS } from './constants';
import { 
  IconHome, IconUsers, IconFactory, IconShield, 
  IconMenu, IconSearch, IconBell, IconMegaphone, IconDocument, IconSun, 
  IconMoon, IconCalendar, IconAdvance, IconPayroll, IconBlacklist, IconCRM, 
  IconRequests, IconBot, IconSettings, IconHousing, IconX, IconCompass, IconMessage
} from './components/Icons';
import { AIAssistant } from './components/AIAssistant';
import { NotificationCenter } from './components/NotificationCenter';
import { Toaster } from 'sonner';

// Pages
import Dashboard from './pages/Dashboard';
import FactoriesPage from './pages/FactoriesPage';
import { WorkerScreen } from './pages/WorkerScreen';
import HousingPage from './pages/HousingPage';
import FinancePage from './pages/FinancePage';
import DocumentsPage from './pages/DocumentsPage';
import ClientBasePage from './pages/ClientBasePage';
import AdminPage from './pages/AdminPage';
import ShiftsPage from './pages/ShiftsPage';
import BroadcastsPage from './pages/BroadcastsPage';
import NearbyPage from './pages/NearbyPage';
import ChatsPage from './pages/ChatsPage';
import RequestsPage from './pages/RequestsPage';
import { TasksPage } from './pages/TasksPage';

type View = 'DASHBOARD' | 'FACTORIES' | 'WORKERS' | 'SHIFTS' | 'HOUSING' | 'DOCUMENTS' | 'FINANCE' | 'CONTROL' | 'CRM' | 'BROADCASTS' | 'USEFUL' | 'CHATS' | 'TASKS' | 'REQUESTS';

const MobileBottomNav: React.FC<{
  currentView: View;
  setCurrentView: (v: View) => void;
  unreadChatsCount: number;
  setShowMore: (s: boolean) => void;
}> = ({ currentView, setCurrentView, unreadChatsCount, setShowMore }) => {
  const mainItems = [
    { view: 'FINANCE', label: 'Фінанси', icon: <IconAdvance /> },
    { view: 'FACTORIES', label: 'Заводи', icon: <IconFactory /> },
    { view: 'CHATS', label: 'Чати', icon: <IconMessage /> },
    { view: 'WORKERS', label: 'Працівники', icon: <IconUsers /> },
    { view: 'REQUESTS', label: 'Запити', icon: <IconRequests /> },
  ];

  return (
    <div className="md:hidden fixed bottom-3 left-4 right-4 z-40 pb-safe">
      <div className="glass-bottom-bar flex justify-around items-center px-2 py-2 relative">
        {mainItems.map(item => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => { setCurrentView(item.view as View); setShowMore(false); }}
              className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-300 ease-out z-10 group ${isActive ? 'glass-nav-active' : ''}`}
            >
              <div className={`relative transition-all duration-300 ease-out flex items-center justify-center ${isActive ? 'text-surface-900 dark:text-white scale-110' : 'text-surface-400 dark:text-surface-500 group-hover:text-surface-600 dark:group-hover:text-surface-300 scale-100'}`}>
                {item.icon}
                
                {item.view === 'CHATS' && unreadChatsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full border-2 border-white dark:border-[#1c1c1e] shadow-sm px-1">
                    {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
        
        <button
          onClick={() => setShowMore(true)}
          className="relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-300 ease-out z-10 group"
        >
          <div className="relative transition-all duration-300 ease-out flex items-center justify-center text-surface-400 dark:text-surface-500 group-hover:text-surface-600 dark:group-hover:text-surface-300 scale-100">
            <IconMenu />
          </div>
        </button>
      </div>
    </div>
  );
};

const MoreDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  navItems: { view: string; label: string; icon: React.ReactNode }[];
  currentView: View;
  setCurrentView: (v: View) => void;
  onLogout: () => void;
}> = ({ isOpen, onClose, navItems, currentView, setCurrentView, onLogout }) => {
  if (!isOpen) return null;

  const mainViews = ['FINANCE', 'FACTORIES', 'CHATS', 'WORKERS', 'REQUESTS'];
  const moreItems = navItems.filter(item => !mainViews.includes(item.view));

  return (
    <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
      <div className="absolute inset-0 bg-surface-900/30 dark:bg-surface-900/60 transition-opacity" onClick={onClose} />
      <div className="relative bg-white/80 dark:bg-surface-900/80 backdrop-blur-2xl rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] border-t border-white/50 dark:border-surface-800/50 flex flex-col max-h-[80vh] animate-fade-in-up">
        <div className="flex items-center justify-between p-4 border-b border-surface-100 dark:border-surface-800">
          <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Меню</h3>
          <button onClick={onClose} className="p-2 text-surface-400 hover:text-red-500 rounded-xl transition-colors"><IconX /></button>
        </div>
        <div className="overflow-y-auto p-4 grid grid-cols-3 gap-4 custom-scrollbar">
          {moreItems.map(item => {
            const isActive = currentView === item.view;
            return (
              <button
                key={item.view}
                onClick={() => { setCurrentView(item.view as View); onClose(); }}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all ${isActive ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 shadow-sm border border-brand-100 dark:border-brand-500/20' : 'bg-surface-50 dark:bg-surface-800/50 text-surface-600 dark:text-surface-400 border border-transparent hover:border-surface-200 dark:hover:border-surface-700'}`}
              >
                <div className="mb-2">{item.icon}</div>
                <span className="text-[10px] font-bold text-center leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="p-4 border-t border-surface-100 dark:border-surface-800 pb-safe">
          <button 
            onClick={onLogout} 
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black uppercase tracking-widest bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Вийти
          </button>
        </div>
      </div>
    </div>
  );
};

const MainLayout: React.FC<{ user: User, onLogout: () => void }> = ({ user, onLogout }) => {
  const [currentView, setCurrentView] = useState<View>(user.role === 'WORKER' ? 'WORKERS' : 'DASHBOARD');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const { users, updateUser, chatMessages, chatGroups } = useStore();
  
  const activeUser = users.find(u => u.id === user.id) || user;

  const unreadChatsCount = React.useMemo(() => {
    return chatMessages.filter(m => {
      if (m.senderId === activeUser.id) return false;
      if (m.readBy?.includes(activeUser.id)) return false;
      
      if (m.groupId) {
        const group = chatGroups.find(g => g.id === m.groupId);
        return group?.participantIds.includes(activeUser.id);
      } else {
        return m.receiverId === activeUser.id;
      }
    }).length;
  }, [chatMessages, chatGroups, activeUser.id]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (activeUser.role === 'WORKER') {
        setCurrentView('WORKERS');
        return;
      }
      
      if (hash.startsWith('#chat-')) {
        setCurrentView('CHATS');
      } else if (hash.startsWith('#worker-') || hash.startsWith('#search-')) {
        setCurrentView('WORKERS');
      } else if (hash.startsWith('#documents-')) {
        setCurrentView('DOCUMENTS');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    // Also check on mount
    handleHashChange();

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeUser.role]);

  useEffect(() => {
    const timer = setTimeout(() => setIsInitializing(false), 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (activeUser.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [activeUser.theme]);

  const toggleTheme = () => {
    updateUser(activeUser.id, { theme: activeUser.theme === 'light' ? 'dark' : 'light' });
  };

  const ownerNav = [
    { view: 'DASHBOARD', label: 'Дашборд', icon: <IconHome /> },
    { view: 'FINANCE', label: 'Фінанси', icon: <IconAdvance /> },
    { view: 'FACTORIES', label: 'Заводи', icon: <IconFactory /> },
    { view: 'CHATS', label: 'Чати', icon: <IconMessage /> },
    { view: 'WORKERS', label: 'Працівники', icon: <IconUsers /> },
    { view: 'REQUESTS', label: 'Запити', icon: <IconRequests /> },
    { view: 'SHIFTS', label: 'Графіки змін', icon: <IconCalendar /> },
    { view: 'HOUSING', label: 'Житло', icon: <IconHousing /> },
    { view: 'DOCUMENTS', label: 'Документи', icon: <IconDocument /> },
    { view: 'TASKS', label: 'Задачі', icon: <IconDocument /> },
    { view: 'CRM', label: 'База клієнтів', icon: <IconCRM /> },
    { view: 'BROADCASTS', label: 'Розсилки', icon: <IconMegaphone /> },
    { view: 'CONTROL', label: 'Налаштування', icon: <IconSettings /> },
  ];

  const finalOwnerNav = activeUser.role === 'OWNER' 
    ? ownerNav.filter(i => i.view !== 'TASKS') 
    : activeUser.role === 'COORDINATOR'
    ? ownerNav.filter(i => !['CRM'].includes(i.view))
    : ownerNav;

  const workerNav = [
    { view: 'WORKERS', label: 'Мій профіль', icon: <IconHome /> },
  ];

  const navItems = activeUser.role === 'WORKER' ? workerNav : finalOwnerNav;

  if (isInitializing) {
    return (
      <div className="flex h-screen bg-surface-50 dark:bg-surface-950 p-6 transition-colors duration-300">
         <div className="w-64 h-full premium-card shimmer mr-6"></div>
         <div className="flex-1 flex flex-col gap-6">
           <div className="h-16 w-full premium-card shimmer"></div>
           <div className="flex-1 premium-card shimmer"></div>
         </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentView) {
      case 'DASHBOARD': return <Dashboard user={activeUser} onNavigate={(v) => setCurrentView(v as View)} />;
      case 'TASKS': return <TasksPage />;
      case 'REQUESTS': return <RequestsPage user={activeUser} />;
      case 'CHATS': return <ChatsPage user={activeUser} />;
      case 'FACTORIES': return <FactoriesPage user={activeUser} />;
      case 'WORKERS': return <WorkerScreen user={activeUser} onNavigate={(v) => setCurrentView(v as View)} />;
      case 'SHIFTS': return <ShiftsPage user={activeUser} />;
      case 'HOUSING': return <HousingPage user={activeUser} />;
      case 'DOCUMENTS': return <DocumentsPage user={activeUser} />;
      case 'FINANCE': return <FinancePage user={activeUser} />;
      case 'CRM': return <ClientBasePage user={activeUser} />;
      case 'BROADCASTS': return <BroadcastsPage user={activeUser} />;
      case 'CONTROL': return <AdminPage user={activeUser} />;
      case 'USEFUL': return <NearbyPage user={activeUser} />;
      default: 
        return <div className="flex items-center justify-center h-full text-surface-400 font-bold text-xl">Модуль в розробці.</div>;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950 text-surface-800 dark:text-surface-100 font-sans selection:bg-brand-500/30 selection:text-brand-900 dark:selection:text-brand-100 transition-colors duration-300">
      {/* Sidebar */}
      <aside className={`hidden md:flex relative top-0 left-0 h-full ${sidebarOpen ? 'w-64' : 'w-[80px]'} bg-surface-50 dark:bg-surface-950 border-r border-surface-200/50 dark:border-surface-800/50 transition-all duration-300 flex-col z-40 shrink-0`}>
        <div className="h-20 flex items-center justify-between md:justify-center px-6">
          <div className={`flex items-center gap-3 w-full ${!sidebarOpen && 'md:justify-center md:px-0'}`}>
            <div className="w-9 h-9 bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0 shadow-soft">A</div>
            {sidebarOpen && <span className="font-bold text-[15px] text-surface-900 dark:text-white truncate tracking-tight">{activeUser.role === 'WORKER' ? 'Worker App' : 'Agency ERP'}</span>}
          </div>
          {/* Close button for mobile */}
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-surface-400 hover:text-surface-600 dark:hover:text-surface-200">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-6 space-y-1.5 px-4 custom-scrollbar">
          {navItems.map(item => {
            const isActive = currentView === item.view;
            return (
              <button
                key={item.view}
                onClick={() => {
                  setCurrentView(item.view as View);
                  if (window.innerWidth < 768) setSidebarOpen(false);
                }}
                title={!sidebarOpen ? item.label : undefined}
                className={`w-full flex items-center px-3 py-2.5 rounded-xl transition-all duration-200 group relative overflow-hidden ${
                  isActive ? 'bg-white dark:bg-surface-800 text-brand-600 dark:text-brand-400 font-semibold shadow-soft border border-surface-200/50 dark:border-surface-700/50' : 'hover:bg-surface-100/80 dark:hover:bg-surface-800/50 text-surface-500 dark:text-surface-400 font-medium border border-transparent'
                }`}
              >
                <span className={`flex-shrink-0 z-10 transition-colors ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-surface-400 group-hover:text-surface-600 dark:group-hover:text-surface-300'}`}>
                  {item.icon}
                </span>
                {sidebarOpen && <span className="ml-3.5 text-[14px] truncate z-10">{item.label}</span>}
                {item.view === 'CHATS' && unreadChatsCount > 0 && (
                  <span className={`ml-auto bg-brand-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full ${!sidebarOpen && 'md:absolute md:top-1 md:right-1 md:px-1.5'}`}>
                    {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-4">
          <button 
            onClick={onLogout} 
            className={`w-full flex items-center justify-center py-2.5 rounded-xl text-[14px] font-medium transition-all ${
              sidebarOpen ? 'hover:bg-surface-200/50 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400' : 'text-surface-400 hover:text-surface-600 hover:bg-surface-200/50 dark:hover:bg-surface-800'
            }`}
            title={!sidebarOpen ? 'Вийти' : undefined}
          >
            {sidebarOpen ? 'Вийти' : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative w-full bg-surface-50 dark:bg-surface-950 md:rounded-tl-[2rem] md:border-t md:border-l border-surface-200/50 dark:border-surface-800/50 shadow-sm">
        {/* Header */}
        <header className="h-20 bg-surface-50/80 dark:bg-surface-950/80 backdrop-blur-xl border-b border-surface-200/50 dark:border-surface-800/50 flex items-center justify-between px-6 sm:px-8 z-10 flex-shrink-0 sticky top-0 transition-colors duration-300">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hidden md:block text-surface-400 hover:text-surface-600 dark:hover:text-surface-200 transition-colors">
              <IconMenu />
            </button>
          </div>
          
          <div className="flex items-center gap-4 sm:gap-6">
            <button onClick={toggleTheme} className="text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 p-2 hover:bg-surface-200/50 dark:hover:bg-surface-800 rounded-full transition-colors">
              {activeUser.theme === 'dark' ? <IconSun /> : <IconMoon />}
            </button>

            <NotificationCenter onNavigate={(v) => setCurrentView(v as View)} />
            
            <div className="h-6 w-px bg-surface-200 dark:bg-surface-800"></div>
            
            <div className="flex items-center gap-3 cursor-pointer hover:bg-surface-200/30 dark:hover:bg-surface-800/50 p-1.5 pr-4 rounded-full transition-all border border-transparent hover:border-surface-200 dark:hover:border-surface-700">
              {activeUser.avatar ? (
                <img src={activeUser.avatar} alt="Avatar" className="w-9 h-9 rounded-full object-cover shadow-sm ring-1 ring-surface-200 dark:ring-surface-700" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm shadow-sm ring-1 ring-brand-100 dark:ring-brand-800/50">
                  {activeUser.name.charAt(0)}
                </div>
              )}
              <div className="text-left hidden sm:block">
                <div className="font-semibold text-[14px] leading-tight text-surface-900 dark:text-surface-100">{activeUser.name}</div>
                <div className="text-[11px] font-medium text-surface-500 dark:text-surface-400 mt-0.5">{activeUser.role}</div>
              </div>
            </div>
          </div>
        </header>

        <main className={`flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto scroll-smooth bg-surface-50 dark:bg-surface-950 relative ${currentView === 'CHATS' ? 'p-0' : 'p-6 sm:p-10'} ${activeUser.role !== 'WORKER' ? 'pb-24 md:pb-10' : ''}`}>
          {/* Mobile Glass Background Blobs */}
          <div className="md:hidden fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
            <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-brand-400/20 dark:bg-brand-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-70"></div>
            <div className="absolute top-[40%] right-[-20%] w-[60vw] h-[60vw] rounded-full bg-blue-400/20 dark:bg-blue-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-60"></div>
            <div className="absolute bottom-[-10%] left-[10%] w-[70vw] h-[70vw] rounded-full bg-purple-400/20 dark:bg-purple-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-60"></div>
          </div>
          
          <div className={`mx-auto animate-fade-in-up min-h-0 flex flex-1 flex-col relative z-10 ${
            (
              currentView === 'CHATS' ||
              currentView === 'FACTORIES' ||
              currentView === 'WORKERS' ||
              currentView === 'REQUESTS' ||
              currentView === 'SHIFTS' ||
              currentView === 'HOUSING' ||
              currentView === 'DOCUMENTS' ||
              currentView === 'CRM' ||
              currentView === 'BROADCASTS' ||
              currentView === 'FINANCE'
            )
              ? 'max-w-none w-full'
              : 'max-w-[1400px] 2xl:max-w-[1680px]'
          } `}>
            {renderContent()}
          </div>
        </main>

        <AIAssistant user={activeUser} screenKey={currentView} />

        {activeUser.role !== 'WORKER' && (
          <>
            <MobileBottomNav 
              currentView={currentView} 
              setCurrentView={setCurrentView} 
              unreadChatsCount={unreadChatsCount} 
              setShowMore={setShowMore} 
            />
            <MoreDrawer 
              isOpen={showMore} 
              onClose={() => setShowMore(false)} 
              navItems={navItems} 
              currentView={currentView} 
              setCurrentView={setCurrentView} 
              onLogout={onLogout} 
            />
          </>
        )}
      </div>
    </div>
  );
};

const LoginForm: React.FC<{ onLogin: (email: string, pass: string) => Promise<string> }> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggleTheme = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    if (newDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const err = await onLogin(email, password);
      if (err) setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-[#0a0a0a] px-4 font-sans relative overflow-hidden transition-colors duration-500">
      {/* Immersive background with subtle gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-brand-600/10 dark:bg-brand-600/10 blur-[120px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[800px] h-[800px] bg-purple-600/10 dark:bg-purple-600/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Theme Toggle */}
      <button 
        onClick={toggleTheme}
        className="fixed top-6 right-6 w-12 h-12 flex items-center justify-center bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl rounded-2xl shadow-xl border border-surface-200 dark:border-white/10 text-surface-600 dark:text-surface-400 hover:text-brand-500 transition-all active:scale-95 z-50"
      >
        {isDark ? <IconSun /> : <IconMoon />}
      </button>

      <div className="max-w-md w-full relative z-10">
        <div className="bg-white/90 dark:bg-white/[0.03] backdrop-blur-3xl rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] dark:shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] border border-surface-200 dark:border-white/10 p-10 md:p-12 animate-fade-in-up">
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-gradient-to-br from-brand-500 to-purple-600 rounded-3xl flex items-center justify-center text-white font-bold text-4xl mx-auto mb-8 shadow-2xl shadow-brand-500/20 transform hover:rotate-6 transition-transform duration-500">
              A
            </div>
            <h2 className="text-4xl font-light text-surface-900 dark:text-white tracking-tight mb-3 serif">Agency ERP</h2>
            <p className="text-surface-500 dark:text-surface-400 text-sm uppercase tracking-[0.2em] font-medium">Система управління персоналом</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider ml-1">Електронна пошта</label>
              <input 
                type="email" 
                required 
                className="w-full px-5 py-4 bg-surface-100 dark:bg-white/[0.05] border border-surface-200 dark:border-white/10 rounded-2xl focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50 outline-none transition-all text-base text-surface-900 dark:text-white placeholder-surface-400 dark:placeholder-surface-600"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@example.com"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider ml-1">Пароль</label>
              <input 
                type="password" 
                required 
                className="w-full px-5 py-4 bg-surface-100 dark:bg-white/[0.05] border border-surface-200 dark:border-white/10 rounded-2xl focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50 outline-none transition-all text-base text-surface-900 dark:text-white placeholder-surface-400 dark:placeholder-surface-600"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="text-red-600 dark:text-red-400 text-sm font-medium text-center bg-red-500/10 py-4 rounded-2xl border border-red-500/20 animate-shake">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full bg-surface-900 dark:bg-white text-white dark:text-black hover:bg-surface-800 dark:hover:bg-surface-200 disabled:opacity-50 disabled:cursor-not-allowed font-bold py-5 px-4 rounded-2xl transition-all shadow-xl active:scale-[0.98] mt-4 flex justify-center items-center text-lg"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-current/20 border-t-current rounded-full animate-spin"></div>
                  <span>Вхід...</span>
                </div>
              ) : (
                'Увійти в систему'
              )}
            </button>
          </form>

          <div className="text-[10px] text-surface-400 dark:text-surface-600 text-center mt-12 pt-8 border-t border-surface-100 dark:border-white/5 uppercase tracking-[0.15em] font-semibold">
            © 2026 Agency ERP • All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};

const RegistrationScreen: React.FC<{ token: string, onDone: () => void }> = ({ token, onDone }) => {
  const { registrationLinks, registerWorkerViaLink } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const link = registrationLinks.find(l => l.token === token);
  // Do not block the UI based on preloaded registration links.
  // Under strict RLS anon clients often cannot read `registration_links`,
  // while real validation/consumption happens in `consume_registration_link` RPC.
  const isInvalid = false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (password.length < 8) {
      setError('Пароль має містити мінімум 8 символів');
      return;
    }
    if (password !== confirm) {
      setError('Паролі не співпадають');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await registerWorkerViaLink(token, email, password);
      // #region agent log
      fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
        body: JSON.stringify({
          sessionId: 'e03451',
          location: 'App.tsx:RegistrationScreen:submitResult',
          message: 'registerWorkerViaLink result',
          data: {
            ok: res === true,
            errLen: typeof res === 'string' ? res.length : 0,
            runId: 'post-fix',
            hypothesisId: 'H5',
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      if (res === true) {
        setSuccess(true);
      } else {
        setError(res);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950 px-4 font-sans relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-500/20 dark:bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="max-w-md w-full bg-white/80 dark:bg-surface-900/80 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-white/50 dark:border-surface-800 p-8 relative z-10 animate-fade-in-up">
        {success ? (
           <div className="text-center py-8">
             <div className="w-16 h-16 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 font-black">✓</div>
             <h2 className="text-xl font-black text-surface-900 dark:text-white mb-2">Реєстрація успішна!</h2>
             <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mb-8">Ваш обліковий запис створено. Тепер ви можете увійти в систему.</p>
             <button onClick={onDone} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-black py-4 rounded-xl transition-all shadow-lg">Увійти</button>
           </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-extrabold text-surface-900 dark:text-white tracking-tight">Реєстрація Worker App</h2>
              <p className="text-surface-500 dark:text-surface-400 mt-2 text-xs font-semibold uppercase tracking-widest">Створіть особистий кабінет</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-surface-500 mb-1">Електронна пошта *</label>
                <input type="email" required className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-950/50 border border-surface-200 dark:border-surface-800 rounded-xl focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-bold placeholder-surface-400 dark:text-white" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-surface-500 mb-1">Пароль (мін. 8 символів) *</label>
                <input type="password" required minLength={8} className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-950/50 border border-surface-200 dark:border-surface-800 rounded-xl focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-bold placeholder-surface-400 dark:text-white" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-surface-500 mb-1">Підтвердження пароля *</label>
                <input type="password" required minLength={8} className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-950/50 border border-surface-200 dark:border-surface-800 rounded-xl focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-bold placeholder-surface-400 dark:text-white" value={confirm} onChange={e => setConfirm(e.target.value)} />
              </div>
              
              {error && <div className="text-red-600 text-xs font-bold text-center bg-red-50 dark:bg-red-500/10 py-3 rounded-xl border border-red-100 dark:border-red-500/20">{error}</div>}
              
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg active:scale-[0.98] mt-2 flex justify-center items-center"
              >
                {isSubmitting ? <span className="animate-pulse">Реєстрація...</span> : 'Зареєструватися'}
              </button>

              {error === 'Цей email вже зареєстрований' && (
                <button type="button" onClick={onDone} className="w-full mt-2 text-brand-600 dark:text-brand-400 font-bold text-sm hover:underline">
                  Увійти в існуючий акаунт
                </button>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};

const AppRouter: React.FC<{ currentUser: User | null, setCurrentUser: (u: User | null) => void }> = ({ currentUser, setCurrentUser }) => {
  const { users, addAuditLog } = useStore();
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  
  // Basic routing using URL param
  const urlParams = new URLSearchParams(window.location.search);
  const registerToken = urlParams.get('register');

  if (registerToken) {
    return <RegistrationScreen token={registerToken} onDone={() => window.location.href = window.location.pathname} />
  }

  if (!currentUser) {
    return (
      <LoginForm 
        onLogin={async (email, pwd) => {
          // Supabase Auth
          const { data: authData, error } = await supabase.auth.signInWithPassword({
            email,
            password: pwd
          });

          if (error) {
            if (demoMode) {
              const demoPass = 'demo12345';
              const seedMatch = (SEED_USERS as any[]).find(u => (u.email || '').toLowerCase() === email.toLowerCase());
              if (seedMatch && pwd === demoPass) {
                addAuditLog('SYSTEM', 'Система', `DEMO login\nКористувач: ${seedMatch.email}`);
                setCurrentUser(seedMatch as User);
                return '';
              }
              return `DEMO: невірний пароль (використай "${demoPass}") або email не з демо-списку`;
            }
            return error.message;
          }

          // Fetch current user's profile from DB (RLS allows self reads via auth.uid()).
          const authUserId = authData?.user?.id;
          if (!authUserId) return 'Не вдалося отримати дані користувача.';
          const { data: profile, error: profileError } = await supabase
            .from('users')
            .select('*')
            .eq('id', authUserId)
            .single();

          if (profileError || !profile) return 'Користувача не знайдено в базі даних.';
          
          const user = profile as User;
          if (user.accessStatus === 'BLOCKED') return 'Ваш доступ заблоковано. Зверніться до координатора.';
          
          addAuditLog('SYSTEM', 'Система', `Успішний вхід\nКористувач: ${user.email}`);
          setCurrentUser(user);
          return '';
        }} 
      />
    );
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  if (currentUser.role === 'WORKER') {
    return <WorkerScreen user={currentUser} onLogout={handleLogout} />;
  }

  return <MainLayout user={currentUser} onLogout={handleLogout} />
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserFromDb = async (id: string, email: string) => {
    try {
      const { data, error } = await supabase.from('users').select('*').eq('id', id).single();
      if (error) {
        console.error('Error loading profile from public.users:', error.message);
        return;
      }
      if (data) {
        setCurrentUser(data as User);
      } else {
        console.warn('User not found in public.users table');
        setCurrentUser(null);
      }
    } catch (err) {
      console.error('Error fetching user:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserFromDb(session.user.id, session.user.email || '');
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchUserFromDb(session.user.id, session.user.email || '');
      } else {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div></div>;
  }

  return (
    <StoreProvider currentUser={currentUser} setAppCurrentUser={setCurrentUser}>
       <Toaster position="top-center" richColors />
       <AppRouter currentUser={currentUser} setCurrentUser={setCurrentUser} />
    </StoreProvider>
  );
}
