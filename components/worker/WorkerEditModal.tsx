import React, { useState, useEffect } from 'react';
import { User, Factory, Housing } from '../../types';
import { IconUser, IconFactory, IconHousing, IconPayroll, IconMessage } from '../Icons';
import { ConfirmationModal } from '../ConfirmationModal';

interface WorkerEditModalProps {
  worker: Partial<User> | null;
  factories: Factory[];
  housing: Housing[];
  onClose: () => void;
  onSave: (workerId: string | undefined, data: Partial<User>) => Promise<void>;
  isSubmitting: boolean;
  canDelete?: boolean;
  onDelete?: (workerId: string) => Promise<void> | void;
}

export const WorkerEditModal: React.FC<WorkerEditModalProps> = ({
  worker,
  factories,
  housing,
  onClose,
  onSave,
  isSubmitting,
  canDelete,
  onDelete
}) => {
  const [editingHousingType, setEditingHousingType] = useState<'FREE' | 'DEDUCTED' | 'COMPENSATED'>('DEDUCTED');
  const [editingFactoryId, setEditingFactoryId] = useState<string>('');
  const [editingPosition, setEditingPosition] = useState<string>('');
  const [editingPaymentModel, setEditingPaymentModel] = useState<'FACTORY' | 'AGENCY'>('FACTORY');
  const [editingHourlyRate, setEditingHourlyRate] = useState<string>('');
  const [editingConditions, setEditingConditions] = useState<string>('');
  const [editingLogic, setEditingLogic] = useState<string>('');
  const [editingTemplate, setEditingTemplate] = useState<string>('');
  
  const [modalIbanError, setModalIbanError] = useState<string>('');
  const [modalPhoneError, setModalPhoneError] = useState<string>('');
  const [modalMessengerError, setModalMessengerError] = useState<string>('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [editingPhoneCode, setEditingPhoneCode] = useState<string>('+380');
  const [editingViberCode, setEditingViberCode] = useState<string>('+380');
  const [editingTelegramCode, setEditingTelegramCode] = useState<string>('+380');
  const [editingWhatsappCode, setEditingWhatsappCode] = useState<string>('+380');

  useEffect(() => {
    if (worker) {
      setEditingHousingType(worker.housingType || 'DEDUCTED');
      setEditingFactoryId(worker.factoryId || '');
      setEditingPosition(worker.position || '');
      setEditingPaymentModel(worker.paymentModel || 'FACTORY');
      setEditingHourlyRate(worker.hourlyRate?.toString() || '');
      setEditingConditions(worker.calculationConditions || '');
      setEditingLogic(worker.calculationLogic || '');
      setEditingTemplate(worker.importTemplate || '');
      setModalIbanError('');
      setModalPhoneError('');
      setModalMessengerError('');
      
      const parsePhone = (fullPhone: string) => {
        if (!fullPhone) return { code: '+380', number: '' };
        const clean = fullPhone.replace(/\s+/g, '');
        if (clean.startsWith('+420')) return { code: '+420', number: clean.slice(4) };
        if (clean.startsWith('+380')) return { code: '+380', number: clean.slice(4) };
        if (clean.startsWith('420')) return { code: '+420', number: clean.slice(3) };
        if (clean.startsWith('380')) return { code: '+380', number: clean.slice(3) };
        if (clean.startsWith('0')) return { code: '+380', number: clean.slice(1) };
        return { code: '+380', number: clean.replace(/^\+/, '') };
      };
      
      setEditingPhoneCode(parsePhone(worker.phone || '').code);
      setEditingViberCode(parsePhone(worker.viber || '').code);
      setEditingTelegramCode(parsePhone(worker.telegram || '').code);
      setEditingWhatsappCode(parsePhone(worker.whatsapp || '').code);
      
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [worker]);

  if (!worker) return null;

  const handleConfirmDelete = async () => {
    if (!worker.id || !onDelete) return;
    await Promise.resolve(onDelete(worker.id));
    setConfirmDeleteOpen(false);
    onClose();
  };

  const handleAutoPull = (factoryId: string, positionName: string, model: 'FACTORY' | 'AGENCY') => {
    const factory = factories.find(f => f.id === factoryId);
    if (!factory) return;

    const pos = factory.positionsList?.find(p => p.name === positionName);
    if (pos) {
      setEditingHourlyRate(model === 'FACTORY' ? (pos.factoryRate?.toString() || '') : (pos.agencyRate?.toString() || ''));
    }

    const config = model === 'FACTORY' ? factory.factoryModelConfig : factory.agencyModelConfig;
    if (config) {
      setEditingConditions(config.conditions || '');
      setEditingLogic(config.logic || '');
      setEditingTemplate(config.importTemplate || '');
    } else {
      setEditingConditions('');
      setEditingLogic('');
      setEditingTemplate('');
    }
  };

  const onFactoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newFactoryId = e.target.value;
    setEditingFactoryId(newFactoryId);
    setEditingPosition('');
    setEditingHourlyRate('');
    setEditingConditions('');
    setEditingLogic('');
    setEditingTemplate('');
  };

  const onPositionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPos = e.target.value;
    setEditingPosition(newPos);
    if (newPos) {
      handleAutoPull(editingFactoryId, newPos, editingPaymentModel);
    }
  };

  const onPaymentModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newModel = e.target.value as 'FACTORY' | 'AGENCY';
    setEditingPaymentModel(newModel);
    if (editingPosition) {
      handleAutoPull(editingFactoryId, editingPosition, newModel);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    const formData = new FormData(e.currentTarget);
    
    setModalIbanError('');
    setModalPhoneError('');
    setModalMessengerError('');
    
    let hasError = false;

    const validatePhone = (code: string, number: string) => {
      if (!number) return true;
      const cleanNumber = number.replace(/\D/g, '');
      if (code === '+380' || code === '+420') {
        return cleanNumber.length === 9;
      }
      return cleanNumber.length >= 9 && cleanNumber.length <= 15;
    };

    const phone = formData.get('phone') as string;
    if (phone && !validatePhone(editingPhoneCode, phone)) {
      setModalPhoneError(`Невірний формат телефону для ${editingPhoneCode}. Введіть 9 цифр номера.`);
      hasError = true;
    }

    const viber = formData.get('viber') as string;
    if (viber && !validatePhone(editingViberCode, viber)) {
      setModalMessengerError(`Невірний формат телефону для Viber (${editingViberCode})`);
      hasError = true;
    }
    const telegram = formData.get('telegram') as string;
    if (telegram && !validatePhone(editingTelegramCode, telegram)) {
      setModalMessengerError(`Невірний формат телефону для Telegram (${editingTelegramCode})`);
      hasError = true;
    }
    const whatsapp = formData.get('whatsapp') as string;
    if (whatsapp && !validatePhone(editingWhatsappCode, whatsapp)) {
      setModalMessengerError(`Невірний формат телефону для WhatsApp (${editingWhatsappCode})`);
      hasError = true;
    }

    const iban = formData.get('iban') as string;
    if (iban) {
      const regex = /^(\d+-)?\d+\/\d{4}$/;
      if (!regex.test(iban)) {
        setModalIbanError('Невірний формат рахунку. Використовуйте формат 123456789/2000 або 123-123456789/0300');
        hasError = true;
      }
    }
    
    if (hasError) return;
    
    const hr = formData.get('hourlyRate');
    const ah = formData.get('avgHours');
    const hType = formData.get('housingType') as 'FREE' | 'DEDUCTED' | 'COMPENSATED';
    const haStr = formData.get('housingAmount') as string;
    const factoryId = formData.get('factoryId') as string;
    const housingId = formData.get('housingId') as string;

    const housingAmount = hType === 'FREE' ? undefined : (haStr !== null && haStr.trim() !== '' ? Number(haStr) : undefined);

    const dataToSave: Partial<User> = {
      name: formData.get('name') as string,
      phone: phone ? editingPhoneCode + phone : undefined,
      dob: formData.get('dob') as string || undefined,
      hourlyRate: hr ? Number(hr) : undefined,
      avgHours: ah ? Number(ah) : undefined,
      leaveRequestDate: formData.get('leaveRequestDate') as string || undefined,
      housingType: hType,
      housingAmount: housingAmount,
      birthPlace: formData.get('birthPlace') as string || undefined,
      insuranceName: formData.get('insuranceName') as string || undefined,
      iban: formData.get('iban') as string || undefined,
      viber: viber ? editingViberCode + viber : undefined,
      telegram: telegram ? editingTelegramCode + telegram : undefined,
      whatsapp: whatsapp ? editingWhatsappCode + whatsapp : undefined,
      factoryId: factoryId || undefined,
      housingId: housingId || undefined,
      position: formData.get('position') as string || undefined,
      paymentModel: formData.get('paymentModel') as 'FACTORY' | 'AGENCY' || undefined,
      calculationConditions: formData.get('calculationConditions') as string || undefined,
      calculationLogic: formData.get('calculationLogic') as string || undefined,
      importTemplate: formData.get('importTemplate') as string || undefined,
    };

    if (!worker.id) {
        const email = formData.get('email') as string || `worker${Date.now()}@demo.cz`;
        dataToSave.email = email;
        dataToSave.role = 'WORKER';
        dataToSave.status = 'ACTIVE';
        dataToSave.theme = 'light';
    }

    await onSave(worker.id, dataToSave);
  };

  return (
    <>
    <div className="absolute inset-0 z-50 bg-surface-50 dark:bg-surface-950 flex flex-col animate-fade-in-up">
      <div className="h-16 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-b border-surface-200/50 dark:border-surface-800/50 flex items-center justify-between px-4 shrink-0 shadow-sm relative z-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="p-2 -ml-2 text-surface-500 hover:text-surface-900 dark:hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-black text-surface-900 dark:text-white uppercase tracking-widest">
            {worker.id ? 'Редагування працівника' : 'Новий працівник'}
          </h2>
        </div>
        {canDelete && worker.id && onDelete && (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="px-4 py-2 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 font-black uppercase tracking-widest text-xs hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
          >
            Видалити
          </button>
        )}
      </div>
      
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          <div className="p-4 sm:p-6 space-y-6 max-w-3xl mx-auto w-full flex-1">
            
            {/* Personal Info Section */}
            <div className="premium-card p-5 sm:p-6">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-4 flex items-center gap-2">
                <IconUser /> Основна інформація
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">ПІБ</label>
                  <input name="name" defaultValue={worker.name || ''} required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Телефон</label>
                  <div className="flex gap-2 mt-1">
                    <select 
                      value={editingPhoneCode} 
                      onChange={e => setEditingPhoneCode(e.target.value)}
                      className="w-1/3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-2 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      name="phone" 
                      defaultValue={worker.phone ? worker.phone.replace(editingPhoneCode, '') : ''} 
                      onChange={() => setModalPhoneError('')}
                      className={`w-2/3 bg-surface-50 dark:bg-surface-800 border ${modalPhoneError ? 'border-red-500 focus:border-red-500' : 'border-surface-200 dark:border-surface-700 focus:border-brand-500'} rounded-xl px-4 py-2.5 text-sm font-bold outline-none text-surface-900 dark:text-white`} 
                      placeholder="123456789" 
                    />
                  </div>
                  {modalPhoneError && <div className="text-xs text-red-500 mt-1 font-semibold">{modalPhoneError}</div>}
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Дата народження</label>
                  <input name="dob" type="date" defaultValue={worker.dob || ''} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                </div>
                {!worker.id && (
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Email (Обов'язково)</label>
                    <input name="email" type="email" defaultValue={worker.email || ''} required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" placeholder="worker@example.com" />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Місце народження</label>
                  <input name="birthPlace" defaultValue={worker.birthPlace || ''} placeholder="Київ, Україна" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                </div>
              </div>
            </div>

            {/* Work Details Section */}
            <div className="premium-card p-5 sm:p-6">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-4 flex items-center gap-2">
                <IconFactory /> Робочі деталі
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Завод</label>
                  <select 
                    name="factoryId" 
                    value={editingFactoryId} 
                    onChange={onFactoryChange}
                    className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                  >
                    <option value="">Не призначено</option>
                    {factories.map(f => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Посада</label>
                  <select 
                    name="position" 
                    value={editingPosition} 
                    onChange={onPositionChange}
                    disabled={!editingFactoryId}
                    className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white disabled:opacity-50"
                  >
                    <option value="">Не обрано</option>
                    {factories.find(f => f.id === editingFactoryId)?.positionsList?.map(p => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Модель оплати</label>
                  <select 
                    name="paymentModel" 
                    value={editingPaymentModel} 
                    onChange={onPaymentModelChange}
                    className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                  >
                    <option value="FACTORY">Завод</option>
                    <option value="AGENCY">Агентура</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Ставка (CZK)</label>
                  <input 
                    name="hourlyRate" 
                    type="number" 
                    value={editingHourlyRate} 
                    onChange={e => setEditingHourlyRate(e.target.value)}
                    className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Середні години</label>
                  <input name="avgHours" type="number" defaultValue={worker.avgHours ?? ''} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                </div>
              </div>
            </div>

            {/* Housing Section */}
            <div className="premium-card p-5 sm:p-6">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-4 flex items-center gap-2">
                <IconHousing /> Житло
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Житло</label>
                  <select name="housingId" defaultValue={worker.housingId || ''} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                    <option value="">Не призначено</option>
                    {housing.map(h => (
                      <option key={h.id} value={h.id}>{h.address}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Умови житла</label>
                  <select 
                    name="housingType" 
                    value={editingHousingType} 
                    onChange={e => setEditingHousingType(e.target.value as any)} 
                    className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                  >
                    <option value="FREE">Безкоштовне</option>
                    <option value="DEDUCTED">Утримання із ЗП</option>
                    <option value="COMPENSATED">Компенсація</option>
                  </select>
                </div>
                {editingHousingType !== 'FREE' && (
                  <div className="animate-fade-in-up">
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Сума (CZK)</label>
                    <input name="housingAmount" type="number" defaultValue={worker.housingAmount ?? ''} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" placeholder="Напр: 5000" />
                  </div>
                )}
              </div>
            </div>

            {/* Finance & Insurance Section */}
            <div className="premium-card p-5 sm:p-6">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-4 flex items-center gap-2">
                <IconPayroll /> Фінанси та Страхування
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Страхова компанія (VZP)</label>
                  <input name="insuranceName" defaultValue={worker.insuranceName || ''} placeholder="VZP" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Банківський рахунок</label>
                  <input 
                    name="iban" 
                    defaultValue={worker.iban || ''} 
                    placeholder="123456789/2000 або 123-123456789/0300" 
                    className={`w-full mt-1 bg-surface-50 dark:bg-surface-800 border ${modalIbanError ? 'border-red-500 focus:border-red-500' : 'border-surface-200 dark:border-surface-700 focus:border-brand-500'} rounded-xl px-4 py-2.5 text-sm font-bold outline-none text-surface-900 dark:text-white`} 
                    onChange={() => setModalIbanError('')}
                  />
                  {modalIbanError && <div className="text-xs text-red-500 mt-1 font-semibold">{modalIbanError}</div>}
                </div>
              </div>
            </div>

            {/* Messengers Section */}
            <div className="premium-card p-5 sm:p-6">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-4 flex items-center gap-2">
                <IconMessage /> Месенджери
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-surface-400">Viber</label>
                  <div className="flex gap-2 mt-1">
                    <select 
                      value={editingViberCode} 
                      onChange={e => setEditingViberCode(e.target.value)}
                      className="w-1/3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-2 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      name="viber" 
                      defaultValue={worker.viber ? worker.viber.replace(editingViberCode, '') : ''} 
                      onChange={() => setModalMessengerError('')}
                      placeholder="123456789" 
                      className={`w-2/3 bg-surface-50 dark:bg-surface-800 border ${modalMessengerError && modalMessengerError.includes('Viber') ? 'border-red-500 focus:border-red-500' : 'border-surface-200 dark:border-surface-700 focus:border-brand-500'} rounded-xl px-4 py-2.5 text-sm font-bold outline-none text-surface-900 dark:text-white`} 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-surface-400">Telegram</label>
                  <div className="flex gap-2 mt-1">
                    <select 
                      value={editingTelegramCode} 
                      onChange={e => setEditingTelegramCode(e.target.value)}
                      className="w-1/3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-2 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      name="telegram" 
                      defaultValue={worker.telegram ? worker.telegram.replace(editingTelegramCode, '') : ''} 
                      onChange={() => setModalMessengerError('')}
                      placeholder="123456789" 
                      className={`w-2/3 bg-surface-50 dark:bg-surface-800 border ${modalMessengerError && modalMessengerError.includes('Telegram') ? 'border-red-500 focus:border-red-500' : 'border-surface-200 dark:border-surface-700 focus:border-brand-500'} rounded-xl px-4 py-2.5 text-sm font-bold outline-none text-surface-900 dark:text-white`} 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-surface-400">WhatsApp</label>
                  <div className="flex gap-2 mt-1">
                    <select 
                      value={editingWhatsappCode} 
                      onChange={e => setEditingWhatsappCode(e.target.value)}
                      className="w-1/3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-2 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      name="whatsapp" 
                      defaultValue={worker.whatsapp ? worker.whatsapp.replace(editingWhatsappCode, '') : ''} 
                      onChange={() => setModalMessengerError('')}
                      placeholder="123456789" 
                      className={`w-2/3 bg-surface-50 dark:bg-surface-800 border ${modalMessengerError && modalMessengerError.includes('WhatsApp') ? 'border-red-500 focus:border-red-500' : 'border-surface-200 dark:border-surface-700 focus:border-brand-500'} rounded-xl px-4 py-2.5 text-sm font-bold outline-none text-surface-900 dark:text-white`} 
                    />
                  </div>
                </div>
                {modalMessengerError && <div className="text-xs text-red-500 mt-2 font-semibold">{modalMessengerError}</div>}
              </div>
            </div>

            {/* Other Section */}
            <div className="premium-card p-5 sm:p-6">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-red-500">Дата заявки на звільнення</label>
                <input name="leaveRequestDate" type="date" defaultValue={worker.leaveRequestDate || ''} className="w-full mt-1 bg-red-50/50 dark:bg-red-500/5 border border-red-200 dark:border-red-900/50 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-surface-900 dark:text-white" />
              </div>
            </div>

            {/* Hidden fields for auto-pulled data */}
            <input type="hidden" name="calculationConditions" value={editingConditions} />
            <input type="hidden" name="calculationLogic" value={editingLogic} />
            <input type="hidden" name="importTemplate" value={editingTemplate} />
          </div>

          <div className="sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-t border-surface-200/50 dark:border-surface-800/50 p-4 shrink-0 z-20">
            <div className="max-w-3xl mx-auto flex gap-3">
              <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-black py-3.5 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors uppercase tracking-widest text-sm">
                Скасувати
              </button>
              <button type="submit" disabled={isSubmitting} className="flex-1 bg-brand-600 text-white font-black py-3.5 rounded-xl hover:bg-brand-700 disabled:opacity-50 transition-colors shadow-lg shadow-brand-500/30 uppercase tracking-widest text-sm flex justify-center items-center">
                {isSubmitting ? <span className="animate-pulse">Збереження...</span> : 'Зберегти'}
              </button>
            </div>
          </div>
      </form>
    </div>
    {confirmDeleteOpen && (
      <ConfirmationModal
        isOpen={true}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Видалити працівника?"
        message="Цю дію неможливо скасувати. Профіль працівника буде видалено з додатку."
        confirmText="Видалити"
        cancelText="Скасувати"
        variant="danger"
      />
    )}
    </>
  );
};
