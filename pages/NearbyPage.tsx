import React, { useState } from 'react';
import { User } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconMapPin, IconTaxi, IconPhone, IconEmergency, IconBus, IconHousing, IconFactory, IconSearch } from '../components/Icons';

const UsefulPage: React.FC<{ user: User }> = ({ user }) => {
  const { housing, factories, users } = useStore();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  
  // Find current housing and factory
  const h = housing.find(x => x.id === user.housingId);
  const f = factories.find(x => x.id === user.factoryId);
  
  const hAddr = h?.address || 'Prague, Czech Republic';
  const fAddr = f?.location || '';

  // Extract Coordinators assigned to this worker's factory
  const coords = users.filter(u => u.role === 'COORDINATOR' && f?.coordinatorIds?.includes(u.id));

  // Map URLs
  const mapIframeUrl = `https://maps.google.com/maps?q=${encodeURIComponent(hAddr)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  
  const handleSearchNearby = (query: string) => {
    setActiveCategory(query);
    const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}+near+${encodeURIComponent(hAddr)}`;
    window.open(url, '_blank');
  };

  const handleRouteToWork = () => {
    if (!fAddr) {
      alert("На жаль, локація заводу не вказана.");
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(hAddr)}&destination=${encodeURIComponent(fAddr)}`;
    window.open(url, '_blank');
  };

  const handleCallCoord = () => {
    if (coords.length > 0 && coords[0].phone) {
      window.location.href = `tel:${coords[0].phone}`;
    } else {
      alert("Контакт координатора не знайдено.");
    }
  };

  const categories = [
    { label: 'Лікарня / Аптека', query: 'Лікарня або аптека', color: 'bg-red-50 text-red-600 border-red-200' },
    { label: 'Супермаркет', query: 'Супермаркет або продуктовий магазин', color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
    { label: 'Банк / Банкомат', query: 'Банк або банкомат', color: 'bg-brand-50 text-brand-600 border-brand-200' },
    { label: 'Зупинка / Транспорт', query: 'Зупинка громадського транспорту', color: 'bg-amber-50 text-amber-600 border-amber-200' },
    { label: 'Пошта (Česká pošta)', query: 'Česká pošta', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 max-w-2xl mx-auto">
      
      <div className="mb-6">
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Корисно</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Локації, маршрути та швидкий зв'язок</p>
      </div>

      {/* Main Action: Route to Work */}
      <button 
        onClick={handleRouteToWork}
        className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white p-6 rounded-3xl shadow-xl transition-all active:scale-95 relative overflow-hidden flex items-center justify-between group"
      >
        <div className="absolute right-0 top-0 w-32 h-32 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform"></div>
        <div className="relative z-10 text-left">
          <h2 className="text-2xl font-black uppercase tracking-widest flex items-center gap-3 drop-shadow-md">
            Маршрут на роботу
          </h2>
          <p className="text-brand-200 text-sm font-bold mt-2">
            Від: <span className="text-white">{hAddr.split(',')[0]}</span>
          </p>
          <p className="text-brand-200 text-sm font-bold">
            До: <span className="text-white">{f?.name || 'Заводу'}</span>
          </p>
        </div>
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 shadow-inner relative z-10">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
        </div>
      </button>

      {/* Quick Action Buttons Row */}
      <div className="grid grid-cols-4 gap-3">
        <button onClick={handleCallCoord} className="premium-card p-4 flex flex-col items-center justify-center gap-2 hover:border-brand-400 transition-colors">
          <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center"><IconPhone /></div>
          <span className="text-[10px] font-black uppercase tracking-widest text-surface-600 dark:text-surface-400 text-center leading-tight">Подзвонити<br/>Коорд.</span>
        </button>
        <button onClick={() => handleSearchNearby('Виклик таксі')} className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex flex-col items-center justify-center gap-2 hover:border-amber-400 transition-colors">
          <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center"><IconTaxi /></div>
          <span className="text-[10px] font-black uppercase tracking-widest text-surface-600 dark:text-surface-400 text-center leading-tight">Виклик<br/>Таксі</span>
        </button>
        <button className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex flex-col items-center justify-center gap-2 hover:border-emerald-400 transition-colors">
          <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><IconHousing /></div>
          <span className="text-[10px] font-black uppercase tracking-widest text-surface-600 dark:text-surface-400 text-center leading-tight">Ресепшн<br/>Гуртож.</span>
        </button>
        <a href="tel:112" className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-red-200 dark:border-red-900/50 flex flex-col items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center"><IconEmergency /></div>
          <span className="text-[10px] font-black uppercase tracking-widest text-red-600 dark:text-red-400 text-center leading-tight">Екстрена<br/>Служба</span>
        </a>
      </div>

      {/* Map & Location Details */}
      <div className="premium-card overflow-hidden">
         <div className="p-5 border-b border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50 flex items-center gap-3">
           <div className="w-10 h-10 bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rounded-xl flex items-center justify-center"><IconMapPin /></div>
           <div>
             <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm">Ваша Локація</h3>
             <p className="text-xs font-bold text-surface-500">{hAddr}</p>
           </div>
         </div>
         <div className="h-64 w-full bg-surface-200 dark:bg-surface-800 relative">
           {h ? (
             <iframe 
               title="Map view"
               width="100%" 
               height="100%" 
               frameBorder="0" 
               scrolling="no" 
               marginHeight={0} 
               marginWidth={0} 
               src={mapIframeUrl}
               className="grayscale-[30%] contrast-125"
             ></iframe>
           ) : (
             <div className="flex items-center justify-center h-full text-surface-400 font-bold text-sm">Адреса не знайдена</div>
           )}
         </div>
      </div>

      {/* Nearby Categories */}
      <div className="premium-card p-6">
         <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm mb-4">Поруч зі мною</h3>
         <div className="flex flex-wrap gap-3">
           {categories.map((cat, idx) => (
             <button 
               key={idx}
               onClick={() => handleSearchNearby(cat.query)}
               className={`px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 hover:scale-105 active:scale-95 ${cat.color}`}
             >
               <IconSearch /> {cat.label}
             </button>
           ))}
         </div>
         <p className="text-[10px] font-bold text-surface-400 mt-4 text-center">
           * Натисніть на категорію, щоб відкрити Google Maps із пошуком найближчих місць.
         </p>
      </div>

      {/* Important Contacts */}
      <div className="premium-card p-6">
         <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm mb-4">Важливі контакти</h3>
         <div className="space-y-3">
           
           <div className="p-4 rounded-xl border border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50 flex justify-between items-center">
             <div>
               <div className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-0.5">Координатор ({f?.name || 'Загальний'})</div>
               <div className="font-bold text-sm text-surface-900 dark:text-white">{coords.length > 0 ? coords[0].name : 'Агентура'}</div>
             </div>
             <div className="font-mono font-bold text-brand-600 dark:text-brand-400">{coords.length > 0 ? coords[0].phone : '+420 800 000 000'}</div>
           </div>

           <div className="p-4 rounded-xl border border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50 flex justify-between items-center">
             <div>
               <div className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-0.5">Адміністратор житла</div>
               <div className="font-bold text-sm text-surface-900 dark:text-white">{h?.address.split(',')[0] || 'Ресепшн'}</div>
             </div>
             <div className="font-mono font-bold text-brand-600 dark:text-brand-400">+420 777 000 111</div>
           </div>

         </div>
      </div>

    </div>
  );
};

export default UsefulPage;