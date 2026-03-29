import React, { useState, useEffect } from 'react';
import { User, Housing, HousingRoom, HousingBed, Factory } from '../types';
import { useStore } from '../contexts/StoreContext';
import { t } from '../constants';
import { IconSearch, IconPhone, IconFactory, IconUsers, IconCalendar, IconX, IconEdit, IconCheck, IconHousing, IconMore, IconMapPin, IconDocument } from '../components/Icons';
import { WorkerQuickActions } from '../components/WorkerQuickActions';

const IconPlus = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>;

const WorkerHousingView: React.FC<{ user: User }> = ({ user }) => {
  const { housing, rooms, beds, factories, users } = useStore();
  const myHousing = housing.find(h => h.id === user.housingId);
  const myBed = beds.find(b => b.id === user.bedId);
  const myRoom = rooms.find(r => r.id === myBed?.roomId);

  if (!myHousing) {
    return (
      <div className="space-y-6 animate-fade-in-up pb-12 max-w-3xl mx-auto">
         <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Моє Житло</h1>
         <div className="premium-card p-12 text-center flex flex-col items-center justify-center">
            <div className="w-20 h-20 bg-surface-100 dark:bg-surface-800 text-surface-400 rounded-full flex items-center justify-center mb-6 shadow-inner"><IconHousing /></div>
            <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest mb-2">Житло не призначено</h2>
            <p className="font-bold text-surface-500 max-w-sm">Ваше місце проживання ще не налаштовано в системі. Будь ласка, зверніться до координатора для вирішення цього питання.</p>
         </div>
      </div>
    );
  }

  const housingAmount = user.housingType === 'FREE' ? 0 : (user.housingAmount || myHousing.pricePerMonth || 0);

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Моє Житло</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">{myHousing.type}</p>
      </div>
      
      <div className="premium-card overflow-hidden relative">
         {/* Header */}
         <div className="p-8 bg-gradient-to-br from-brand-600 to-purple-700 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none -transurface-y-1/4 transurface-x-1/4"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black mb-2 drop-shadow-md leading-tight">{myHousing.address}</h2>
              <p className="text-brand-200 text-sm font-bold flex items-center gap-2 uppercase tracking-widest mt-4">
                <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm"><IconMapPin /></span>
                Ваша поточна адреса
              </p>
            </div>
         </div>
         
         {/* Details Grid */}
         <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-surface-50 dark:bg-surface-800/50 p-5 rounded-2xl border border-surface-100 dark:border-surface-700 flex flex-col justify-center items-center text-center shadow-inner col-span-2 sm:col-span-1">
               <div className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-1">Кімната</div>
               <div className="text-4xl font-black text-surface-900 dark:text-white drop-shadow-sm">{myRoom?.number || '---'}</div>
            </div>
            <div className="bg-surface-50 dark:bg-surface-800/50 p-5 rounded-2xl border border-surface-100 dark:border-surface-700 flex flex-col justify-center items-center text-center shadow-inner col-span-2 sm:col-span-1">
               <div className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-1">Ліжко</div>
               <div className="text-4xl font-black text-surface-900 dark:text-white drop-shadow-sm">{myBed?.number || '---'}</div>
            </div>
            <div className="bg-surface-50 dark:bg-surface-800/50 p-5 rounded-2xl border border-surface-100 dark:border-surface-700 flex flex-col justify-center items-center text-center shadow-inner col-span-2">
               <div className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-1">Оплата за житло</div>
               <div className="text-2xl font-black text-surface-900 dark:text-white drop-shadow-sm">{housingAmount} <span className="text-sm text-surface-500">CZK/міс</span></div>
               <div className="text-[10px] font-bold text-surface-500 mt-1 uppercase tracking-widest text-center">
                 {user.housingType === 'FREE' ? 'Безкоштовно (Оплачує компанія)' : 
                  user.housingType === 'COMPENSATED' ? 'Компенсація витрат' :
                  'Утримання із зарплати'}
               </div>
            </div>
         </div>

         {/* Rules / Info */}
         <div className="px-6 pb-6">
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 rounded-2xl p-5">
               <h4 className="text-xs font-black uppercase tracking-widest text-amber-800 dark:text-amber-500 mb-3 flex items-center gap-2">
                 <IconDocument /> Правила проживання
               </h4>
               <ul className="space-y-2 text-sm font-semibold text-amber-900/80 dark:text-amber-200/80 list-disc pl-4 marker:text-amber-400">
                 <li>Дотримуватись тиші після 22:00.</li>
                 <li>Підтримувати чистоту в кімнаті та місцях загального користування.</li>
                 <li>Куріння дозволено лише у спеціально відведених місцях.</li>
                 <li>У разі поломки майна негайно повідомляти адміністратора.</li>
               </ul>
            </div>
         </div>
      </div>
    </div>
  );
};


const HousingEditModal: React.FC<{
  housing: Partial<Housing>;
  factories: Factory[];
  users: User[];
  onClose: () => void;
  onSave: (data: Partial<Housing>, factoryIds?: string[], workerIds?: string[]) => void;
  onDelete?: (id: string) => void;
}> = ({ housing, factories, users, onClose, onSave, onDelete }) => {
  const [isFixed, setIsFixed] = useState(!!housing.fixedPriceTotal);
  const [selectedFactoryIds, setSelectedFactoryIds] = useState<string[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!initialized && housing.id) {
      const inHousing = users.filter(u => u.role === 'WORKER' && u.housingId === housing.id);
      const fIds = Array.from(new Set(inHousing.map(u => u.factoryId).filter(Boolean))) as string[];
      setSelectedFactoryIds(fIds.slice(0, 5));
      setSelectedWorkerIds(inHousing.map(u => u.id));
      setInitialized(true);
    }
  }, [housing.id, initialized, users]);

  const toggleFactory = (fId: string) => {
    setSelectedFactoryIds(prev => {
      if (prev.includes(fId)) {
        const factoryWorkers = users.filter(u => u.factoryId === fId).map(u => u.id);
        setSelectedWorkerIds(wPrev => wPrev.filter(id => !factoryWorkers.includes(id)));
        return prev.filter(id => id !== fId);
      }
      if (prev.length >= 5) {
        alert("Максимум 5 заводів для одного житла");
        return prev;
      }
      return [...prev, fId];
    });
  };

  const toggleWorker = (wId: string) => {
    setSelectedWorkerIds(prev => prev.includes(wId) ? prev.filter(id => id !== wId) : [...prev, wId]);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: Partial<Housing> = {
      address: formData.get('address') as string,
      type: formData.get('type') as any,
      capacity: Number(formData.get('capacity')),
      status: formData.get('status') as any,
    };

    if (isFixed) {
      data.fixedPriceTotal = Number(formData.get('fixedPriceTotal'));
      data.pricePerMonth = 0; // Defaulting since we use fixed
    } else {
      data.pricePerMonth = Number(formData.get('pricePerMonth'));
      data.fixedPriceTotal = undefined;
    }

    onSave(data, selectedFactoryIds.length > 0 ? selectedFactoryIds : undefined, selectedFactoryIds.length > 0 ? selectedWorkerIds : undefined);
  };

  return (
    <div className="absolute inset-0 z-50 bg-surface-50 dark:bg-surface-950 flex flex-col animate-fade-in-up">
      <div className="h-16 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-b border-surface-200 dark:border-surface-800 flex items-center justify-between px-4 shrink-0 shadow-sm relative z-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="p-2 -ml-2 text-surface-400 hover:text-surface-900 dark:hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-black text-surface-900 dark:text-white uppercase tracking-widest">
            {housing.id ? 'Редагування Житла' : 'Нове Житло'}
          </h2>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col p-4 sm:p-6 space-y-6">
        <form onSubmit={handleSubmit} className="bg-white dark:bg-surface-900 rounded-2xl p-5 sm:p-6 max-w-3xl mx-auto w-full space-y-6 shadow-sm border border-surface-200 dark:border-surface-800">
           <div className="space-y-4">
             <div>
               <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Адреса</label>
               <input name="address" defaultValue={housing.address || ''} required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
             </div>
             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Тип житла</label>
                 <select name="type" defaultValue={housing.type || 'Гуртожиток'} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                   <option value="Гуртожиток">Гуртожиток</option>
                   <option value="Квартира">Квартира</option>
                   <option value="Будинок">Будинок</option>
                   <option value="Інше">Інше</option>
                 </select>
               </div>
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Місткість (Осіб)</label>
                 <input name="capacity" type="number" defaultValue={housing.capacity || ''} required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
               </div>
             </div>

             <div className="p-4 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700 space-y-3">
               <label className="flex items-center gap-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={isFixed} 
                    onChange={(e) => setIsFixed(e.target.checked)} 
                    className="w-5 h-5 rounded text-brand-600 border-surface-300 dark:border-surface-600 focus:ring-brand-500 cursor-pointer"
                  />
                  <span className="text-sm font-bold text-surface-900 dark:text-white group-hover:text-brand-600 transition-colors">Фіксована ціна за весь об'єкт</span>
               </label>
               
               {isFixed ? (
                 <div className="animate-fade-in-up">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Загальна фікс. ціна (CZK/міс)</label>
                   <input name="fixedPriceTotal" type="number" defaultValue={housing.fixedPriceTotal || ''} required className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" placeholder="Напр: 25000" />
                   <p className="text-[10px] font-bold text-surface-500 mt-1.5">Ціна за особу буде розрахована автоматично (Ціна / К-ть проживаючих).</p>
                 </div>
               ) : (
                 <div className="animate-fade-in-up">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Ціна за особу (CZK/міс)</label>
                   <input name="pricePerMonth" type="number" defaultValue={housing.pricePerMonth || ''} required className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" placeholder="Напр: 5000" />
                 </div>
               )}
             </div>

             <div>
               <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Статус</label>
               <select name="status" defaultValue={housing.status || 'ACTIVE'} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                 <option value="ACTIVE">ACTIVE</option>
                 <option value="DRAFT">DRAFT</option>
               </select>
             </div>

             {/* Assign Workers Section with Multi-select Factories */}
             <div className="pt-4 mt-2 border-t border-surface-200 dark:border-surface-800">
               <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Прив'язка заводів (до 5)</label>
               <div className="flex flex-wrap gap-2 mt-2">
                 {factories.map(f => {
                   const isSelected = selectedFactoryIds.includes(f.id);
                   return (
                     <button 
                       type="button"
                       key={f.id}
                       onClick={() => toggleFactory(f.id)}
                       className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors shadow-sm ${isSelected ? 'bg-brand-50 border-brand-200 text-brand-700 dark:bg-brand-500/20 dark:border-brand-500/50 dark:text-brand-300' : 'bg-white border-surface-200 text-surface-600 dark:bg-surface-800 dark:border-surface-700 dark:text-surface-400 hover:border-brand-300'}`}
                     >
                       {f.name}
                     </button>
                   );
                 })}
               </div>

               {selectedFactoryIds.length > 0 && (
                 <div className="mt-4 space-y-4 max-h-56 overflow-y-auto custom-scrollbar p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700">
                   {selectedFactoryIds.map(fId => {
                     const factory = factories.find(f => f.id === fId);
                     const factoryWorkers = users.filter(u => u.role === 'WORKER' && u.factoryId === fId);
                     
                     return (
                       <div key={fId} className="space-y-1">
                         <div className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-1 sticky top-0 bg-surface-50 dark:bg-surface-800/90 py-1 backdrop-blur-sm z-10">
                           {factory?.name}
                         </div>
                         {factoryWorkers.map(w => {
                            const isChecked = selectedWorkerIds.includes(w.id);
                            return (
                              <label key={w.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white dark:hover:bg-surface-800 cursor-pointer transition-colors border border-transparent hover:border-surface-200 dark:hover:border-surface-600">
                                <input 
                                  type="checkbox" 
                                  checked={isChecked} 
                                  onChange={() => toggleWorker(w.id)} 
                                  className="w-4 h-4 text-brand-600 rounded border-surface-300 focus:ring-brand-500 bg-white dark:bg-surface-900 cursor-pointer" 
                                />
                                <span className="text-sm font-bold text-surface-700 dark:text-surface-300">{w.name}</span>
                                {w.housingId === housing.id && <span className="ml-auto text-[9px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded uppercase font-black">Вже тут</span>}
                              </label>
                            );
                         })}
                         {factoryWorkers.length === 0 && (
                           <div className="text-[10px] text-surface-400 font-bold ml-2">Немає працівників</div>
                         )}
                       </div>
                     );
                   })}
                 </div>
               )}
             </div>
           </div>

           {/* Spacer for sticky footer */}
           <div className="h-24"></div>
        </form>
      </div>
      
      <div className="sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-t border-surface-200 dark:border-surface-800 p-4 shrink-0 z-20">
        <div className="max-w-3xl mx-auto flex gap-3">
          {housing.id && onDelete && (
            <button type="button" onClick={() => onDelete(housing.id as string)} className="flex-1 bg-red-500/10 text-red-600 dark:text-red-400 font-black py-3.5 rounded-xl hover:bg-red-500/20 transition-colors uppercase tracking-widest text-sm">
              Видалити
            </button>
          )}
          <button type="button" onClick={(e) => {
            const form = e.currentTarget.closest('.absolute')?.querySelector('form');
            if (form) {
              if (form.checkValidity()) {
                form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
              } else {
                form.reportValidity();
              }
            }
          }} className="flex-[2] bg-brand-600 text-white font-black py-3.5 rounded-xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/30 uppercase tracking-widest text-sm">
            Зберегти
          </button>
        </div>
      </div>
    </div>
  );
};

interface HousingFlipCardProps {
  housing: Housing;
  rooms: HousingRoom[];
  beds: HousingBed[];
  users: User[];
  factories: Factory[];
  isOwner: boolean;
  onEdit: (h: Housing) => void;
}

const HousingFlipCard: React.FC<HousingFlipCardProps> = ({ housing, rooms, beds, users, factories, isOwner, onEdit }) => {
  const { assignBed, unassignBed, addBed, removeBed, updateBed, addRoom, removeRoom } = useStore();
  const [isFlipped, setIsFlipped] = useState(false);
  const [backTab, setBackTab] = useState<'RESIDENTS' | 'PLANNER'>('RESIDENTS');
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const [actionBed, setActionBed] = useState<HousingBed | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [editBedPrice, setEditBedPrice] = useState<string>('');

  useEffect(() => {
    if (actionBed) {
      setEditBedPrice(actionBed.price != null ? actionBed.price.toString() : '');
    }
  }, [actionBed]);

  const hRooms = rooms.filter(r => r.housingId === housing.id);
  const housingActiveBeds = beds.filter(b => hRooms.some(r => r.id === b.roomId));
  const bedResidentIds = housingActiveBeds.map(b => b.workerId).filter(Boolean) as string[];
  const actualResidents = users.filter(u => u.role === 'WORKER' && (u.housingId === housing.id || bedResidentIds.includes(u.id)));

  const actualCapacity = housingActiveBeds.length > 0 ? housingActiveBeds.length : housing.capacity;
  const actualOccupied = actualResidents.length;
  const occupancyPercent = actualCapacity > 0 ? (actualOccupied / actualCapacity) * 100 : 0;
  
  const isFixedPrice = !!housing.fixedPriceTotal;
  const displayPrice1Label = isFixedPrice ? "Фікс. ціна (Об'єкт)" : "Ціна / Ніч";
  const displayPrice1Value = isFixedPrice ? housing.fixedPriceTotal : Math.round(housing.pricePerMonth / 30);
  
  const displayPrice2Label = isFixedPrice ? "Ціна за особу / міс" : "Ціна / Місяць";
  const displayPrice2Value = isFixedPrice 
    ? (actualOccupied > 0 ? Math.round(housing.fixedPriceTotal! / actualOccupied) : 0)
    : housing.pricePerMonth;

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const diffX = touchStartPos.x - e.changedTouches[0].clientX;
    const diffY = touchStartPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) return;
    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false);
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip, input')) return;
    setIsFlipped(true);
  };

  const handleAddBed = (roomId: string) => {
    const roomBeds = beds.filter(b => b.roomId === roomId);
    const nextNum = roomBeds.length > 0 ? Math.max(...roomBeds.map(b => parseInt(b.number) || 0)) + 1 : 1;
    addBed({ roomId, number: nextNum.toString() });
  };

  const handleAddRoom = () => {
    const hRooms = rooms.filter(r => r.housingId === housing.id);
    const nextNum = hRooms.length > 0 ? Math.max(...hRooms.map(r => parseInt(r.number) || 0)) + 1 : 1;
    addRoom({ housingId: housing.id, number: nextNum.toString(), capacity: 0 });
  };

  const handleRemoveRoom = (roomId: string) => {
    const roomBeds = beds.filter(b => b.roomId === roomId);
    if (roomBeds.length > 0) {
      if (!confirm('Ця кімната містить ліжка. Ви впевнені, що хочете видалити її разом з усіма ліжками?')) return;
      roomBeds.forEach(b => removeBed(b.id));
    }
    removeRoom(roomId);
  };

  const handleRemoveBed = (bedId: string) => {
    removeBed(bedId);
    setActionBed(null);
  };

  const handleAssignWorker = (workerId: string) => {
    if (!actionBed) return;
    assignBed(workerId, actionBed.id);
    setActionBed(null);
    setShowAssignModal(false);
  };

  const handleUnassignWorker = () => {
    if (!actionBed) return;
    unassignBed(actionBed.id);
    setActionBed(null);
  };

  const handleMoveBed = (newRoomId: string) => {
    if (!actionBed) return;
    const targetRoomBeds = beds.filter(b => b.roomId === newRoomId);
    const nextNum = targetRoomBeds.length > 0 ? Math.max(...targetRoomBeds.map(b => parseInt(b.number) || 0)) + 1 : 1;
    updateBed(actionBed.id, { roomId: newRoomId, number: nextNum.toString() });
    setActionBed(null);
    setShowMoveModal(false);
  };

  const handleSaveBedPrice = () => {
    if (!actionBed) return;
    const priceVal = editBedPrice ? Number(editBedPrice) : undefined;
    updateBed(actionBed.id, { price: priceVal });
    setActionBed({ ...actionBed, price: priceVal });
  };

  const handleDragStart = (e: React.DragEvent, bed: HousingBed) => {
    e.dataTransfer.setData('bedId', bed.id);
  };

  const handleBedDrop = (e: React.DragEvent, targetBed: HousingBed) => {
    e.preventDefault();
    e.stopPropagation();
    const draggedBedId = e.dataTransfer.getData('bedId');
    if (!draggedBedId || draggedBedId === targetBed.id) return;

    const draggedBed = beds.find(b => b.id === draggedBedId);
    if (!draggedBed) return;

    updateBed(draggedBed.id, { roomId: targetBed.roomId, number: targetBed.number });
    updateBed(targetBed.id, { roomId: draggedBed.roomId, number: draggedBed.number });
  };

  const handleRoomDrop = (e: React.DragEvent, targetRoomId: string) => {
    e.preventDefault();
    const draggedBedId = e.dataTransfer.getData('bedId');
    if (!draggedBedId) return;

    const draggedBed = beds.find(b => b.id === draggedBedId);
    if (draggedBed && draggedBed.roomId !== targetRoomId) {
      const targetRoomBeds = beds.filter(b => b.roomId === targetRoomId);
      const nextNum = targetRoomBeds.length > 0 ? Math.max(...targetRoomBeds.map(b => parseInt(b.number) || 0)) + 1 : 1;
      updateBed(draggedBed.id, { roomId: targetRoomId, number: nextNum.toString() });
    }
  };

  const contactName = "Адміністратор " + housing.address.split(',')[0].split(' ')[0];
  const contactPhone = "+420 777 000 " + housing.id.replace(/\D/g, '').padStart(3, '1');

  return (
    <>
      <div 
        style={{ perspective: '1500px' }} 
        className="w-full h-[600px] relative z-10 group"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div 
          style={{ 
            transformStyle: 'preserve-3d', 
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', 
            transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' 
          }} 
          className="w-full h-full relative"
        >
          {/* ======================= FRONT SIDE ======================= */}
          <div 
            style={{ backfaceVisibility: 'hidden', zIndex: isFlipped ? 1 : 2, pointerEvents: isFlipped ? 'none' : 'auto' }} 
            className="absolute inset-0 w-full h-full premium-card flex flex-col overflow-hidden cursor-pointer"
            onClick={flipToBack}
          >
            {/* Header */}
            <div className="p-6 pb-5 bg-gradient-to-br from-brand-600 to-purple-700 relative flex justify-between items-start shrink-0 text-white overflow-hidden">
               <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -transurface-y-1/2 transurface-x-1/4 pointer-events-none"></div>
               <div className="flex items-start gap-4 relative z-10">
                 <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-inner shrink-0">
                   <IconHousing />
                 </div>
                 <div className="pt-1 pr-2">
                   <h3 className="text-2xl font-black leading-tight drop-shadow-md line-clamp-2">{housing.address}</h3>
                   <div className="text-[10px] font-bold text-brand-200 uppercase tracking-widest mt-1 bg-black/20 inline-block px-2 py-0.5 rounded backdrop-blur-md">
                     {housing.type}
                   </div>
                 </div>
               </div>
               <div className="relative z-10 flex flex-col items-end gap-2 no-flip">
                 {isOwner && (
                   <button 
                     onClick={(e) => { e.stopPropagation(); onEdit(housing); }} 
                     className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shadow-sm"
                     title="Редагувати житло"
                   >
                     <IconEdit />
                   </button>
                 )}
                 <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider shadow-sm border ${housing.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/50' : 'bg-amber-500/20 text-amber-100 border-amber-400/50'}`}>
                   {housing.status}
                 </span>
               </div>
            </div>

            {/* Body */}
            <div className="p-6 flex-1 flex flex-col space-y-5 overflow-y-auto custom-scrollbar overscroll-contain">
               <div className="grid grid-cols-2 gap-3 shrink-0">
                 <div className="bg-brand-50/50 dark:bg-brand-500/5 p-4 rounded-2xl border border-brand-100 dark:border-brand-500/20 flex flex-col justify-center">
                   <span className="text-[10px] font-black uppercase tracking-widest text-brand-800 dark:text-brand-300 mb-1">{displayPrice1Label}</span>
                   <span className="text-2xl font-black text-brand-600 dark:text-brand-400">{displayPrice1Value} <span className="text-xs font-bold text-brand-400">CZK</span></span>
                 </div>
                 <div className="bg-brand-50/50 dark:bg-brand-500/5 p-4 rounded-2xl border border-brand-100 dark:border-brand-500/20 flex flex-col justify-center">
                   <span className="text-[10px] font-black uppercase tracking-widest text-brand-800 dark:text-brand-300 mb-1">{displayPrice2Label}</span>
                   <span className="text-2xl font-black text-brand-600 dark:text-brand-400">{displayPrice2Value} <span className="text-xs font-bold text-brand-400">CZK</span></span>
                 </div>
               </div>

               <div className="grid grid-cols-2 gap-3 shrink-0">
                 <div className="bg-emerald-50/50 dark:bg-emerald-500/5 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-500/20 flex flex-col justify-center relative overflow-hidden">
                   <div className="absolute right-0 top-0 h-full w-1.5 bg-emerald-400"></div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 dark:text-emerald-300 mb-1">Проживає</span>
                   <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{actualOccupied} <span className="text-xs font-bold text-emerald-400">осіб</span></span>
                 </div>
                 <div className={`p-4 rounded-2xl border flex flex-col justify-center relative overflow-hidden ${actualCapacity - actualOccupied <= 0 ? 'bg-red-50/50 border-red-100 dark:bg-red-500/5 dark:border-red-900/50' : 'bg-amber-50/50 border-amber-100 dark:bg-amber-500/5 dark:border-amber-500/20'}`}>
                   <div className={`absolute right-0 top-0 h-full w-1.5 ${actualCapacity - actualOccupied <= 0 ? 'bg-red-500' : 'bg-amber-400'}`}></div>
                   <span className={`text-[10px] font-black uppercase tracking-widest mb-1 ${actualCapacity - actualOccupied <= 0 ? 'text-red-800 dark:text-red-400' : 'text-amber-800 dark:text-amber-300'}`}>Вільних місць</span>
                   <span className={`text-3xl font-black ${actualCapacity - actualOccupied <= 0 ? 'text-red-600 dark:text-red-500' : 'text-amber-600 dark:text-amber-400'}`}>{Math.max(0, actualCapacity - actualOccupied)} <span className={`text-xs font-bold ${actualCapacity - actualOccupied <= 0 ? 'text-red-400' : 'text-amber-400'}`}>місць</span></span>
                 </div>
               </div>
               
               {/* Occupancy Progress */}
               <div className="shrink-0 no-flip mt-2">
                 <div className="w-full bg-surface-100 dark:bg-surface-800 rounded-full h-3 shadow-inner overflow-hidden">
                   <div className={`h-full rounded-full transition-all duration-1000 ${occupancyPercent > 90 ? 'bg-red-500' : occupancyPercent > 70 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, occupancyPercent)}%` }}></div>
                 </div>
               </div>

               {/* Contact */}
               <div className="mt-auto bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-100 dark:border-surface-700 flex items-center gap-4 shrink-0 no-flip">
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-surface-800 flex items-center justify-center text-brand-600 dark:text-brand-400 shadow-sm shrink-0">
                    <IconPhone />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">{contactName}</div>
                    <a href={`tel:${contactPhone}`} className="text-sm font-extrabold text-surface-900 dark:text-white hover:text-brand-600 transition-colors">{contactPhone}</a>
                  </div>
               </div>
            </div>
            
            <div className="p-3 text-center text-[9px] font-black uppercase tracking-widest text-surface-400 bg-surface-50 dark:bg-surface-800/50 border-t border-surface-100 dark:border-surface-800 pointer-events-none flex justify-center items-center gap-1.5 shrink-0">
              <svg className="w-3.5 h-3.5 animate-pulse text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
              Клікніть для управління
            </div>
          </div>

          {/* ======================= BACK SIDE ======================= */}
          <div 
            style={{ 
              backfaceVisibility: 'hidden', 
              transform: 'rotateY(180deg)',
              zIndex: isFlipped ? 2 : 1, 
              pointerEvents: isFlipped ? 'auto' : 'none' 
            }} 
            className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden"
          >
            {/* Back Header */}
            <div className="p-3 border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex justify-between items-center shrink-0 relative z-10">
               <div className="flex items-center gap-2">
                 <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsFlipped(false); }} className="p-2 text-surface-500 hover:text-brand-600 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-xl transition-colors">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                 </button>
                 <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-xs truncate max-w-[150px]">{housing.address.split(',')[0]}</h3>
               </div>
               <span className="text-[9px] font-black bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-400 px-2 py-1 rounded shadow-sm mr-2">PANEL</span>
            </div>

            {/* Back Tabs */}
            <div className="flex border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl shrink-0 relative z-10">
              <button onClick={() => setBackTab('RESIDENTS')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-colors ${backTab === 'RESIDENTS' ? 'border-b-2 border-brand-600 text-brand-600 dark:text-brand-400' : 'text-surface-400 hover:text-surface-600 dark:hover:text-surface-300'}`}>Мешканці ({actualResidents.length})</button>
              <button onClick={() => setBackTab('PLANNER')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${backTab === 'PLANNER' ? 'border-b-2 border-brand-600 text-brand-600 dark:text-brand-400' : 'text-surface-400 hover:text-surface-600 dark:hover:text-surface-300'}`}>
                Схема (План)
                {isOwner && <span className="w-2 h-2 bg-emerald-500 rounded-full" title="Owner Mode"></span>}
              </button>
            </div>

            {/* Back Content */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar overscroll-contain bg-surface-50 dark:bg-surface-950/50" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
              
              {/* TAB: RESIDENTS */}
              {backTab === 'RESIDENTS' && (
                <div className="space-y-3">
                  {actualResidents.map(w => {
                    const factory = factories.find(f => f.id === w.factoryId);
                    return (
                      <div key={w.id} className="premium-card p-3.5 flex items-center justify-between">
                         <div className="flex items-center gap-3 overflow-hidden">
                           <div className="w-10 h-10 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-500 font-bold text-sm shrink-0">
                             {w.name.charAt(0)}
                           </div>
                           <div className="overflow-hidden">
                             <div className="font-bold text-sm text-surface-900 dark:text-white truncate">{w.name}</div>
                             <div className="text-[10px] font-semibold text-surface-500 truncate flex items-center gap-1 mt-0.5">
                               <IconFactory /> {factory?.name || 'Без заводу'}
                               {!w.bedId && <span className="ml-2 text-amber-500 font-black uppercase tracking-widest">Без ліжка</span>}
                             </div>
                           </div>
                         </div>
                         <div className="shrink-0">
                           <WorkerQuickActions worker={w} />
                         </div>
                      </div>
                    )
                  })}
                  {actualResidents.length === 0 && (
                    <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-2xl">
                      Тут ще ніхто не проживає.
                    </div>
                  )}
                </div>
              )}

              {/* TAB: PLANNER */}
              {backTab === 'PLANNER' && (
                <div className="space-y-5 pb-8">
                  {hRooms.map(room => {
                    const roomBeds = housingActiveBeds.filter(b => b.roomId === room.id);
                    return (
                      <div 
                        key={room.id} 
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleRoomDrop(e, room.id)}
                        className="premium-card p-4 relative overflow-hidden"
                      >
                        <div className="flex justify-between items-center mb-4 pb-2 border-b border-surface-100 dark:border-surface-800">
                          <div className="flex items-center gap-2">
                            <h4 className="font-black text-surface-900 dark:text-white flex items-center gap-2">
                              <span className="w-2 h-4 bg-brand-500 rounded-full"></span>
                              Кімната {room.number}
                            </h4>
                            {isOwner && (
                              <button 
                                onClick={() => handleRemoveRoom(room.id)}
                                className="p-1 text-surface-400 hover:text-red-500 transition-colors"
                                title="Видалити кімнату"
                              >
                                <IconX />
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] font-bold bg-surface-100 dark:bg-surface-800 text-surface-500 px-2 py-1 rounded">Місць: {roomBeds.length}</span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                           {roomBeds.sort((a,b) => a.number.localeCompare(b.number, undefined, {numeric: true})).map(bed => {
                             const worker = users.find(u => u.id === bed.workerId);
                             return (
                               <div 
                                 key={bed.id}
                                 draggable={isOwner}
                                 onDragStart={(e) => handleDragStart(e, bed)}
                                 onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                 onDrop={(e) => handleBedDrop(e, bed)}
                                 onClick={() => isOwner && setActionBed(bed)} 
                                 className={`p-3 rounded-xl flex flex-col items-center justify-center text-center transition-all relative ${isOwner ? 'cursor-pointer hover:scale-[1.02] active:cursor-grabbing' : ''} ${worker ? 'border-2 border-brand-200 bg-brand-50 dark:border-brand-500/30 dark:bg-brand-500/10 shadow-sm' : 'border-2 border-dashed border-surface-300 dark:border-surface-600 bg-surface-50/50 dark:bg-surface-800/30'}`}
                               >
                                 {worker ? (
                                   <>
                                     <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-black text-xs mb-1.5 shadow-md pointer-events-none">
                                       {worker.name.charAt(0)}
                                     </div>
                                     <div className="text-[11px] font-black truncate w-full text-surface-900 dark:text-white leading-tight mb-0.5 pointer-events-none">{worker.name.split(' ')[0]}</div>
                                     <div className="text-[9px] text-surface-500 font-bold uppercase tracking-wider pointer-events-none">Ліжко {bed.number}</div>
                                     {bed.price && <div className="text-[10px] font-black text-brand-600 dark:text-brand-400 mt-1 pointer-events-none">{bed.price} CZK</div>}
                                   </>
                                 ) : (
                                   <>
                                     <div className="w-8 h-8 rounded-full bg-white dark:bg-surface-700 text-surface-300 dark:text-surface-500 flex items-center justify-center font-black text-xs mb-1.5 shadow-sm border border-surface-200 dark:border-surface-600 pointer-events-none">
                                       <IconPlus />
                                     </div>
                                     <div className="text-[11px] font-black text-surface-400 dark:text-surface-500 mb-0.5 uppercase tracking-widest pointer-events-none">Вільне</div>
                                     <div className="text-[9px] text-surface-400 dark:text-surface-500 font-bold uppercase tracking-wider pointer-events-none">Ліжко {bed.number}</div>
                                     {bed.price && <div className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 mt-1 pointer-events-none">{bed.price} CZK</div>}
                                   </>
                                 )}
                               </div>
                             );
                           })}
                           {isOwner && (
                             <button 
                               onClick={() => handleAddBed(room.id)} 
                               className="p-3 border-2 border-dashed border-brand-200 dark:border-brand-500/30 bg-brand-50/30 dark:bg-brand-500/5 rounded-xl flex flex-col items-center justify-center text-brand-400 hover:text-brand-600 hover:bg-brand-50 transition-colors min-h-[90px]"
                             >
                               <IconPlus />
                               <span className="text-[10px] font-black uppercase tracking-widest mt-1">Додати</span>
                             </button>
                           )}
                        </div>
                      </div>
                    );
                  })}
                  {hRooms.length === 0 && <p className="text-center text-surface-400 text-sm font-bold">Кімнати не налаштовані</p>}
                  
                  {isOwner && (
                    <button 
                      onClick={handleAddRoom}
                      className="w-full p-4 border-2 border-dashed border-brand-300 dark:border-brand-500/30 bg-brand-50/20 dark:bg-brand-500/5 rounded-2xl flex items-center justify-center gap-3 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-all font-black uppercase tracking-widest text-xs"
                    >
                      <IconPlus />
                      Додати кімнату
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODALS ================= */}
      {actionBed && !showAssignModal && !showMoveModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4 sm:p-0" onClick={() => setActionBed(null)}>
           <div className="premium-card w-full max-w-sm p-6 shadow-2xl animate-fade-in-up" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-black text-xl text-surface-900 dark:text-white">Ліжко {actionBed.number}</h3>
                  <p className="text-xs font-bold text-surface-500 mt-1 uppercase tracking-widest">Управління місцем</p>
                </div>
                <div className="w-12 h-12 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center"><IconHousing /></div>
              </div>
              
              <div className="space-y-3">
                {actionBed.workerId ? (
                   <button onClick={handleUnassignWorker} className="w-full bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:text-amber-400 py-3.5 rounded-xl font-black text-sm uppercase tracking-widest transition-colors shadow-sm border border-amber-200 dark:border-amber-500/30">
                     Відкріпити Працівника
                   </button>
                ) : (
                   <button onClick={() => setShowAssignModal(true)} className="w-full bg-brand-600 hover:bg-brand-700 text-white py-3.5 rounded-xl font-black text-sm uppercase tracking-widest transition-colors shadow-lg active:scale-95">
                     Закріпити Працівника
                   </button>
                )}
                
                <button onClick={() => setShowMoveModal(true)} className="w-full bg-surface-50 hover:bg-surface-100 text-surface-700 dark:bg-surface-800 dark:hover:bg-surface-700 dark:text-surface-300 py-3.5 rounded-xl font-black text-sm uppercase tracking-widest transition-colors border border-surface-200 dark:border-surface-700">
                  Перемістити в іншу кімнату
                </button>
                
                <div className="pt-4 mt-2 border-t border-surface-100 dark:border-surface-800">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Доплата / Ціна за місце (CZK)</label>
                  <div className="flex gap-2 mt-1">
                    <input 
                      type="number" 
                      value={editBedPrice} 
                      onChange={e => setEditBedPrice(e.target.value)} 
                      className="flex-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" 
                      placeholder="Напр: 3000"
                    />
                    <button 
                      onClick={handleSaveBedPrice} 
                      className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors"
                    >
                      Зберегти
                    </button>
                  </div>
                </div>

                <div className="pt-4 mt-2 border-t border-surface-100 dark:border-surface-800">
                  <button onClick={() => handleRemoveBed(actionBed.id)} className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-colors">
                    Видалити Ліжко
                  </button>
                </div>
              </div>
           </div>
        </div>
      )}

      {/* 2. Assign Worker Modal */}
      {showAssignModal && actionBed && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-surface-900/60 backdrop-blur-md p-4">
          <div className="premium-card w-full max-w-md shadow-2xl animate-fade-in-up flex flex-col max-h-[85vh] overflow-hidden">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 shrink-0 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
              <div>
                <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Вибір Працівника</h3>
                <p className="text-[10px] font-bold text-surface-500 mt-1">Для поселення на Ліжко {actionBed.number}</p>
              </div>
              <button onClick={() => {setShowAssignModal(false); setActionBed(null);}} className="p-2 bg-white dark:bg-surface-800 text-surface-400 hover:text-red-500 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700"><IconX /></button>
            </div>
            
            <div className="overflow-y-auto space-y-2 p-4 custom-scrollbar flex-1 bg-surface-50/50 dark:bg-surface-900">
               {users.filter(u => u.role === 'WORKER' && u.status === 'ACTIVE').map(w => {
                 const isFree = !w.bedId;
                 const isPriority = isFree && w.housingId === housing.id;
                 
                 return (
                   <button 
                     key={w.id} 
                     onClick={() => handleAssignWorker(w.id)}
                     className={`w-full p-4 flex justify-between items-center bg-white dark:bg-surface-800 border rounded-2xl hover:shadow-md transition-all text-left group ${isPriority ? 'border-brand-300 dark:border-brand-600 bg-brand-50/30 dark:bg-brand-900/20' : 'border-surface-200 dark:border-surface-700 hover:border-brand-400'}`}
                   >
                     <div className="flex items-center gap-3">
                       <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors ${isPriority ? 'bg-brand-100 text-brand-700 dark:bg-brand-800 dark:text-brand-200' : 'bg-surface-100 dark:bg-surface-700 text-surface-500 group-hover:bg-brand-100 group-hover:text-brand-600'}`}>
                         {w.name.charAt(0)}
                       </div>
                       <div>
                         <div className="font-bold text-sm text-surface-900 dark:text-white">{w.name}</div>
                         <div className="text-[10px] font-semibold text-surface-400 mt-0.5 flex items-center gap-1">
                           {w.phone || 'Немає номеру'}
                           {isPriority && <span className="ml-2 text-brand-500 font-black uppercase tracking-widest bg-brand-50 dark:bg-brand-900/30 px-1.5 py-0.5 rounded">Очікує ліжко</span>}
                         </div>
                       </div>
                     </div>
                     <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border ${isFree ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30' : 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30'}`}>
                       {isFree ? 'Вільний' : 'Переселити'}
                     </span>
                   </button>
                 );
               })}
               {users.filter(u => u.role === 'WORKER' && u.status === 'ACTIVE').length === 0 && <div className="text-center p-4 font-bold text-surface-400">Немає активних працівників</div>}
            </div>
          </div>
        </div>
      )}

      {/* 3. Move Bed Modal */}
      {showMoveModal && actionBed && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-surface-900/60 backdrop-blur-md p-4">
          <div className="premium-card w-full max-w-sm shadow-2xl animate-fade-in-up flex flex-col max-h-[85vh] overflow-hidden">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50 shrink-0">
              <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Перемістити Ліжко</h3>
              <p className="text-[10px] font-bold text-surface-500 mt-1">Оберіть нову кімнату для Ліжка {actionBed.number}</p>
            </div>
            <div className="p-6 space-y-3 overflow-y-auto custom-scrollbar flex-1">
               {hRooms.map(r => {
                 if (r.id === actionBed.roomId) return null; // Don't show current room
                 return (
                   <button 
                     key={r.id} 
                     onClick={() => handleMoveBed(r.id)}
                     className="w-full p-4 flex justify-between items-center bg-white dark:bg-surface-800 border-2 border-surface-200 dark:border-surface-700 rounded-xl hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-all font-bold text-surface-700 dark:text-surface-300"
                   >
                     Кімната {r.number}
                     <IconCheck />
                   </button>
                 )
               })}
            </div>
            <div className="p-4 bg-surface-50 dark:bg-surface-950/50 border-t border-surface-100 dark:border-surface-800 shrink-0">
               <button onClick={() => {setShowMoveModal(false); setActionBed(null);}} className="w-full p-3 text-surface-500 font-bold hover:bg-surface-200 dark:hover:bg-surface-800 rounded-xl transition-colors text-sm uppercase tracking-widest">Скасувати</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const HousingPage: React.FC<{ user: User }> = ({ user }) => {
  if (user.role === 'WORKER') return <WorkerHousingView user={user} />;

  const { housing: allHousing, rooms, beds, users, factories, updateHousing, addHousing, removeHousing, updateUser, unassignBed } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingHousing, setEditingHousing] = useState<Partial<Housing> | null>(null);
  const [pendingAssignments, setPendingAssignments] = useState<{address: string, factoryIds: string[], workerIds: string[]} | null>(null);

  const housing = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myHousingIds = myFactories.flatMap(f => f.assignedHousingIds || []);
        return allHousing.filter(h => myHousingIds.includes(h.id) || h.coordinatorId === user.id);
    }
    return allHousing;
  }, [allHousing, factories, user]);

  const filteredHousing = housing.filter(h => h.address?.toLowerCase().includes(searchTerm.toLowerCase()));

  const processAssignments = (hId: string, fIds?: string[], wIds?: string[]) => {
    if (!fIds || !wIds) return;
    const factoryWorkers = users.filter(u => fIds.includes(u.factoryId || '') && u.role === 'WORKER');
    factoryWorkers.forEach(w => {
      const shouldBeInHousing = wIds.includes(w.id);
      const isInHousing = w.housingId === hId;

      if (shouldBeInHousing && !isInHousing) {
        updateUser(w.id, { housingId: hId });
      } else if (!shouldBeInHousing && isInHousing) {
        updateUser(w.id, { housingId: undefined, bedId: undefined });
        if (w.bedId) unassignBed(w.bedId);
      }
    });
  };

  useEffect(() => {
    if (pendingAssignments && housing.length > 0) {
      const newHousing = housing.find(h => h.address === pendingAssignments.address);
      if (newHousing) {
        processAssignments(newHousing.id, pendingAssignments.factoryIds, pendingAssignments.workerIds);
        setPendingAssignments(null);
      }
    }
  }, [housing, pendingAssignments, users]);

  const handleSaveHousing = (data: Partial<Housing>, factoryIds?: string[], workerIds?: string[]) => {
    if (editingHousing && editingHousing.id) {
      updateHousing(editingHousing.id, data);
      processAssignments(editingHousing.id, factoryIds, workerIds);
    } else {
      addHousing({
        address: data.address || '',
        capacity: data.capacity || 0,
        occupied: 0,
        status: data.status as any || 'ACTIVE',
        type: data.type as any || 'Гуртожиток',
        pricePerMonth: data.pricePerMonth || 0,
        fixedPriceTotal: data.fixedPriceTotal
      });
      if (factoryIds && workerIds) {
        setPendingAssignments({ address: data.address || '', factoryIds, workerIds });
      }
    }
    setEditingHousing(null);
  };

  const handleDeleteHousing = (id: string) => {
    if (window.confirm('Ви впевнені, що хочете видалити це житло?')) {
      removeHousing(id);
      setEditingHousing(null);
    }
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Житло</h1>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Управління об'єктами та поселенням</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-all">
              <span className="text-surface-400"><IconSearch /></span>
              <input 
                type="text" 
                placeholder="Пошук житла..."
                className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full placeholder-surface-400 dark:placeholder-surface-500 text-surface-700 dark:text-surface-200"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            {user.role === 'OWNER' && (
              <button
                onClick={() => setEditingHousing({ address: '', capacity: 10, occupied: 0, status: 'ACTIVE', type: 'Гуртожиток', pricePerMonth: 5000 })}
                className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider shadow-lg active:scale-95 transition-all w-full sm:w-auto whitespace-nowrap"
              >
                + Додати житло
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
           {filteredHousing.map(h => (
             <HousingFlipCard 
               key={h.id}
               housing={h}
               rooms={rooms}
               beds={beds}
               users={users}
               factories={factories}
               isOwner={user.role === 'OWNER'}
               onEdit={setEditingHousing}
             />
           ))}
           {filteredHousing.length === 0 && (
             <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
               <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає об'єктів житла.</p>
             </div>
           )}
        </div>
      </div>

      {editingHousing && (
        <HousingEditModal 
          housing={editingHousing}
          factories={factories}
          users={users}
          onClose={() => setEditingHousing(null)}
          onSave={handleSaveHousing}
          onDelete={handleDeleteHousing}
        />
      )}
    </>
  );
};

export default HousingPage;
