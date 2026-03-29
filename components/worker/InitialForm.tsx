import React, { useState } from 'react';
import { User } from '../../types';

export const InitialForm: React.FC<{
  user: User;
  onComplete: (data: Partial<User>) => void | Promise<void>;
  onCancel?: () => void;
}> = ({ user, onComplete, onCancel }) => {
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

  const initialPhone = parsePhone(user.phone || '');
  const initialViber = parsePhone(user.viber || '');
  const initialTelegram = parsePhone(user.telegram || '');
  const initialWhatsapp = parsePhone(user.whatsapp || '');

  const formatInitialDate = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    if (dateStr.includes('-')) {
      const [year, month, day] = dateStr.split('-');
      if (year && month && day) return `${day}.${month}.${year}`;
    }
    return dateStr;
  };

  const [formData, setFormData] = useState({
    name: user.name || '',
    phoneCode: initialPhone.code,
    phone: initialPhone.number,
    email: user.email || '',
    addressUA: user.addressUA || '',
    addressCZ: user.addressCZ || '',
    startDate: formatInitialDate(user.joinedAt),
    iban: user.iban || '',
    viberCode: initialViber.code,
    viber: initialViber.number,
    telegramCode: initialTelegram.code,
    telegram: initialTelegram.number,
    whatsappCode: initialWhatsapp.code,
    whatsapp: initialWhatsapp.number,
    maritalStatus: user.maritalStatus ?? false,
    childrenCount: user.childrenCount?.toString() || '0',
    childrenAges: (user.childrenAges || []) as (number | '')[]
  });
  const [ibanError, setIbanError] = useState('');
  const [childrenCountError, setChildrenCountError] = useState('');
  const [dateError, setDateError] = useState('');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [addressUAError, setAddressUAError] = useState('');
  const [addressCZError, setAddressCZError] = useState('');
  const [oneNumberForMessengers, setOneNumberForMessengers] = useState(true);
  const [messengerCode, setMessengerCode] = useState('+380');
  const [messengerNumber, setMessengerNumber] = useState('');

  const toLatin = (str: string) => {
    const cyrillicToLatinMap: Record<string, string> = {
      'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'H', 'Ґ': 'G', 'Д': 'D', 'Е': 'E', 'Є': 'Ye', 'Ж': 'Zh', 'З': 'Z', 'И': 'Y', 'І': 'I', 'Ї': 'Yi', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'Kh', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Shch', 'Ь': '', 'Ю': 'Yu', 'Я': 'Ya',
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e', 'є': 'ye', 'ж': 'zh', 'з': 'z', 'и': 'y', 'і': 'i', 'ї': 'yi', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ь': '', 'ю': 'yu', 'я': 'ya'
    };
    return str.split('').map(char => cyrillicToLatinMap[char] || char).join('');
  };

  const validateIban = (value: string) => {
    if (!value) return true; // Optional field, but if filled it must be valid
    const regex = /^(\d+-)?\d+\/\d{4}$/;
    return regex.test(value);
  };

  const validatePhone = (code: string, number: string) => {
    if (!number) return true;
    const cleanNumber = number.replace(/\D/g, '');
    if (code === '+380' || code === '+420') {
      return cleanNumber.length === 9;
    }
    return cleanNumber.length >= 9 && cleanNumber.length <= 15;
  };

  const validateDate = (value: string) => {
    if (!value) return true;
    const regex = /^\d{2}\.\d{2}\.\d{4}$/;
    return regex.test(value);
  };

  const [phoneError, setPhoneError] = useState('');
  const [messengerError, setMessengerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setPhoneError('');
    setMessengerError('');
    setIbanError('');
    setChildrenCountError('');
    setDateError('');
    setNameError('');
    setEmailError('');
    setAddressUAError('');
    setAddressCZError('');
    
    let hasError = false;

    if (!formData.name.trim()) {
      setNameError('ПІБ є обов’язковим полем');
      hasError = true;
    }

    if (!formData.phone) {
      setPhoneError('Телефон є обов’язковим полем');
      hasError = true;
    } else if (!validatePhone(formData.phoneCode, formData.phone)) {
      setPhoneError(`Невірний формат телефону для ${formData.phoneCode}. Введіть 9 цифр номера.`);
      hasError = true;
    }

    if (!formData.email.trim()) {
      setEmailError('Email є обов’язковим полем');
      hasError = true;
    }

    if (!formData.addressUA.trim()) {
      setAddressUAError('Адреса в Україні є обов’язковою');
      hasError = true;
    }

    if (!formData.addressCZ.trim()) {
      setAddressCZError('Адреса в Чехії є обов’язковою');
      hasError = true;
    }

    if (formData.iban && !validateIban(formData.iban)) {
      setIbanError('Невірний формат рахунку. Використовуйте формат 123456789/2000 або 123-123456789/0300');
      hasError = true;
    }

    if (!formData.startDate) {
      setDateError('Дата наступу на роботу є обов’язковою');
      hasError = true;
    } else if (!validateDate(formData.startDate)) {
      setDateError('Невірний формат дати. Використовуйте формат ДД.ММ.РРРР (наприклад 01.01.2026)');
      hasError = true;
    }

    const count = parseInt(formData.childrenCount, 10);
    if (isNaN(count) || count < 0 || count > 10) {
      setChildrenCountError('Введіть ціле число від 0 до 10');
      hasError = true;
    } else if (count > 0) {
      let missingAge = false;
      let invalidAge = false;
      for (let i = 0; i < count; i++) {
        const age = formData.childrenAges[i];
        if (age === '' || age === undefined) {
          missingAge = true;
        } else if (age < 0 || age > 25) {
          invalidAge = true;
        }
      }
      if (missingAge) {
        setChildrenCountError('Будь ласка, вкажіть вік для всіх дітей');
        hasError = true;
      } else if (invalidAge) {
        setChildrenCountError('Вік дитини має бути від 0 до 25 років');
        hasError = true;
      }
    }
    
    let viber = formData.viber ? formData.viberCode + formData.viber : '';
    let telegram = formData.telegram ? formData.telegramCode + formData.telegram : '';
    let whatsapp = formData.whatsapp ? formData.whatsappCode + formData.whatsapp : '';
    
    if (oneNumberForMessengers) {
      if (!messengerNumber) {
        setMessengerError('Номер телефону для месенджерів є обов’язковим');
        hasError = true;
      } else if (!validatePhone(messengerCode, messengerNumber)) {
        setMessengerError(`Невірний формат телефону для ${messengerCode}. Введіть 9 цифр номера.`);
        hasError = true;
      }
      const fullMessenger = messengerNumber ? messengerCode + messengerNumber : '';
      viber = fullMessenger;
      telegram = fullMessenger;
      whatsapp = fullMessenger;
    } else {
      if (!formData.viber && !formData.telegram && !formData.whatsapp) {
        setMessengerError('Вкажіть хоча б один номер для месенджерів (Viber, Telegram або WhatsApp)');
        hasError = true;
      } else {
        if (formData.viber && !validatePhone(formData.viberCode, formData.viber)) {
          setMessengerError(`Невірний формат телефону для Viber (${formData.viberCode})`);
          hasError = true;
        }
        if (formData.telegram && !validatePhone(formData.telegramCode, formData.telegram)) {
          setMessengerError(`Невірний формат телефону для Telegram (${formData.telegramCode})`);
          hasError = true;
        }
        if (formData.whatsapp && !validatePhone(formData.whatsappCode, formData.whatsapp)) {
          setMessengerError(`Невірний формат телефону для WhatsApp (${formData.whatsappCode})`);
          hasError = true;
        }
      }
    }

    if (hasError) return;
    
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      let formattedDate = undefined;
      if (formData.startDate) {
        const [day, month, year] = formData.startDate.split('.');
        if (day && month && year) {
          formattedDate = `${year}-${month}-${day}`;
        }
      }

      const payload = {
        name: toLatin(formData.name),
        phone: formData.phone ? formData.phoneCode + formData.phone : undefined,
        email: formData.email,
        addressUA: formData.addressUA,
        addressCZ: formData.addressCZ,
        maritalStatus: formData.maritalStatus,
        childrenCount: count,
        childrenAges: formData.childrenAges.slice(0, count).map(age => age === '' ? 0 : age),
        iban: formData.iban || undefined,
        viber: viber || undefined,
        telegram: telegram || undefined,
        whatsapp: whatsapp || undefined,
        joinedAt: formattedDate
      };
      console.log('InitialForm submitting payload:', payload);
      await onComplete(payload);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 premium-card p-8 shadow-xl">
      <h2 className="text-2xl font-black mb-6 text-surface-900 dark:text-white">Опитування нового працівника</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">ПІБ (Кирилицею або Латиницею)</label>
          <input required type="text" value={formData.name} onChange={e => { setFormData({...formData, name: e.target.value}); setNameError(''); }} className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${nameError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} />
          {nameError && <div className="text-xs text-red-500 mt-1 font-semibold">{nameError}</div>}
          <div className="text-xs text-surface-500 mt-1">Буде автоматично конвертовано в латиницю: {toLatin(formData.name)}</div>
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Телефон</label>
          <div className="flex gap-2">
            <select 
              value={formData.phoneCode} 
              onChange={e => setFormData({...formData, phoneCode: e.target.value})}
              className="w-1/3 p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700"
            >
              <option value="+380">🇺🇦 +380</option>
              <option value="+420">🇨🇿 +420</option>
            </select>
            <input 
              required 
              type="text" 
              value={formData.phone} 
              onChange={e => {
                const val = e.target.value.replace(/\D/g, '');
                setFormData({...formData, phone: val});
                setPhoneError('');
              }} 
              className={`w-2/3 p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${phoneError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
              placeholder="123456789"
            />
          </div>
          {phoneError && <div className="text-xs text-red-500 mt-1 font-semibold">{phoneError}</div>}
        </div>

        <div className="bg-surface-50 dark:bg-surface-800/50 p-4 rounded-xl border border-surface-200 dark:border-surface-700 space-y-4">
          <div>
            <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Номер телефону для месенджерів</label>
            <p className="text-xs text-surface-500 dark:text-surface-400 mb-3">
              Вкажіть номер телефону, на який у вас зареєстровані Viber, Telegram, WhatsApp.
              Якщо в усіх месенджерах один і той самий номер — достатньо вказати один.
              Якщо номери різні — вкажіть окремо для кожного месенджера.
            </p>
            
            <label className="flex items-center space-x-2 cursor-pointer mb-4">
              <input 
                type="checkbox" 
                checked={oneNumberForMessengers}
                onChange={(e) => setOneNumberForMessengers(e.target.checked)}
                className="w-4 h-4 text-brand-600 rounded border-surface-300 focus:ring-brand-500"
              />
              <span className="text-sm font-medium text-surface-700 dark:text-surface-300">Один номер для всіх месенджерів</span>
            </label>

            {oneNumberForMessengers ? (
              <div>
                <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 mb-1">Номер для Viber / Telegram / WhatsApp</label>
                <div className="flex gap-2">
                  <select 
                    value={messengerCode} 
                    onChange={e => setMessengerCode(e.target.value)}
                    className="w-1/3 p-3 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700"
                  >
                    <option value="+380">🇺🇦 +380</option>
                    <option value="+420">🇨🇿 +420</option>
                  </select>
                  <input 
                    required
                    type="text" 
                    value={messengerNumber} 
                    onChange={e => {
                      const val = e.target.value.replace(/\D/g, '');
                      setMessengerNumber(val);
                      setMessengerError('');
                    }} 
                    placeholder="123456789"
                    className={`w-2/3 p-3 rounded-xl bg-white dark:bg-surface-900 border ${messengerError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 mb-1">Viber</label>
                  <div className="flex gap-2">
                    <select 
                      value={formData.viberCode} 
                      onChange={e => setFormData({...formData, viberCode: e.target.value})}
                      className="w-1/3 p-3 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      type="text" 
                      value={formData.viber} 
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData({...formData, viber: val});
                        setMessengerError('');
                      }} 
                      placeholder="123456789"
                      className={`w-2/3 p-3 rounded-xl bg-white dark:bg-surface-900 border ${messengerError && messengerError.includes('Viber') ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 mb-1">Telegram</label>
                  <div className="flex gap-2">
                    <select 
                      value={formData.telegramCode} 
                      onChange={e => setFormData({...formData, telegramCode: e.target.value})}
                      className="w-1/3 p-3 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      type="text" 
                      value={formData.telegram} 
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData({...formData, telegram: val});
                        setMessengerError('');
                      }} 
                      placeholder="123456789"
                      className={`w-2/3 p-3 rounded-xl bg-white dark:bg-surface-900 border ${messengerError && messengerError.includes('Telegram') ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 mb-1">WhatsApp</label>
                  <div className="flex gap-2">
                    <select 
                      value={formData.whatsappCode} 
                      onChange={e => setFormData({...formData, whatsappCode: e.target.value})}
                      className="w-1/3 p-3 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700"
                    >
                      <option value="+380">🇺🇦 +380</option>
                      <option value="+420">🇨🇿 +420</option>
                    </select>
                    <input 
                      type="text" 
                      value={formData.whatsapp} 
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData({...formData, whatsapp: val});
                        setMessengerError('');
                      }} 
                      placeholder="123456789"
                      className={`w-2/3 p-3 rounded-xl bg-white dark:bg-surface-900 border ${messengerError && messengerError.includes('WhatsApp') ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
                    />
                  </div>
                </div>
              </div>
            )}
            {messengerError && <div className="text-xs text-red-500 mt-2 font-semibold">{messengerError}</div>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Email</label>
          <input required type="email" value={formData.email} onChange={e => { setFormData({...formData, email: e.target.value}); setEmailError(''); }} className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${emailError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} />
          {emailError && <div className="text-xs text-red-500 mt-1 font-semibold">{emailError}</div>}
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Číslo účtu / Банківський рахунок</label>
          <input 
            type="text" 
            value={formData.iban} 
            onChange={e => {
              setFormData({...formData, iban: e.target.value});
              setIbanError('');
            }} 
            placeholder="123456789/2000 або 123-123456789/0300"
            className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${ibanError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
          />
          {ibanError && <div className="text-xs text-red-500 mt-1 font-semibold">{ibanError}</div>}
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Адреса проживання в Україні</label>
          <input required type="text" placeholder="місто/село, вулиця та номер будинку" value={formData.addressUA} onChange={e => { setFormData({...formData, addressUA: e.target.value}); setAddressUAError(''); }} className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${addressUAError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} />
          {addressUAError && <div className="text-xs text-red-500 mt-1 font-semibold">{addressUAError}</div>}
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Адреса проживання в Чехії</label>
          <input required type="text" placeholder="місто/село, вулиця, номер будинку та PSČ, наприклад 700 30" value={formData.addressCZ} onChange={e => { setFormData({...formData, addressCZ: e.target.value}); setAddressCZError(''); }} className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${addressCZError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} />
          {addressCZError && <div className="text-xs text-red-500 mt-1 font-semibold">{addressCZError}</div>}
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Сімейний стан (одружений / заміжня)</label>
          <select value={formData.maritalStatus ? 'true' : 'false'} onChange={e => setFormData({...formData, maritalStatus: e.target.value === 'true'})} className="w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
            <option value="false">Ні</option>
            <option value="true">Так</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Кількість дітей</label>
          <input 
            required
            type="text" 
            value={formData.childrenCount} 
            onChange={e => {
              const val = e.target.value.replace(/\D/g, '');
              setFormData({...formData, childrenCount: val});
              setChildrenCountError('');
            }} 
            className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${childrenCountError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
          />
          {childrenCountError && <div className="text-xs text-red-500 mt-1 font-semibold">{childrenCountError}</div>}
        </div>
        {parseInt(formData.childrenCount, 10) > 0 && Array.from({ length: Math.min(parseInt(formData.childrenCount, 10), 10) }).map((_, idx) => (
          <div key={idx}>
            <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Вік дитини {idx + 1}</label>
            <input 
              required
              type="text" 
              value={formData.childrenAges[idx] != null ? formData.childrenAges[idx].toString() : ''} 
              onChange={e => {
                const val = e.target.value.replace(/\D/g, '');
                const newAges = [...formData.childrenAges];
                newAges[idx] = val ? parseInt(val, 10) : '';
                setFormData({...formData, childrenAges: newAges});
                setChildrenCountError('');
              }} 
              className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${childrenCountError && (formData.childrenAges[idx] === '' || formData.childrenAges[idx] === undefined) ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
            />
          </div>
        ))}
        <div>
          <label className="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1">Дата наступу на роботу</label>
          <input 
            required 
            type="text" 
            placeholder="01.01.2026"
            value={formData.startDate} 
            onChange={e => {
              setFormData({...formData, startDate: e.target.value});
              setDateError('');
            }} 
            className={`w-full p-3 rounded-xl bg-surface-50 dark:bg-surface-800 border ${dateError ? 'border-red-500 focus:ring-red-500' : 'border-surface-200 dark:border-surface-700'}`} 
          />
          {dateError && <div className="text-xs text-red-500 mt-1 font-semibold">{dateError}</div>}
        </div>
        <div className="flex gap-3 mt-4">
          {onCancel && (
            <button 
              type="button" 
              onClick={onCancel} 
              disabled={isSubmitting}
              className="w-1/3 bg-surface-200 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-black py-4 rounded-xl hover:bg-surface-300 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors"
            >
              Скасувати
            </button>
          )}
          <button 
            type="submit" 
            disabled={isSubmitting}
            className={`${onCancel ? 'w-2/3' : 'w-full'} bg-brand-600 text-white font-black py-4 rounded-xl hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex justify-center items-center`}
          >
            {isSubmitting ? <span className="animate-pulse">Збереження...</span> : 'Зберегти та продовжити'}
          </button>
        </div>
      </form>
    </div>
  );
};
