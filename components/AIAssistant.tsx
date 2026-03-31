import React, { useState, useEffect, useRef } from 'react';
import { User, AIAction } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconBot, IconCheck, IconX } from './Icons';
import { t } from '../constants';
import { motion } from 'framer-motion';

interface AIAssistantProps {
  user: User;
  screenKey: string;
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  actions?: AIAction[];
  logId?: string;
}

const WorkerBotIcon = () => (
  <div className="text-3xl drop-shadow-md">👷‍♂️</div>
);

export const AIAssistant: React.FC<AIAssistantProps> = ({ user, screenKey }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const store = useStore();
  const { qna, housing, factories, users, addAILog, updateAILogFeedback, requestAdvance, advances, payrolls, requests, shiftSchedules } = store;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const aiName = user.role === 'WORKER' ? 'AI КООРДИНАТОР' : 'AI ПОМІЧНИК';

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const isUkr = user.language !== 'cs';
      const greeting = user.role === 'WORKER' 
        ? (isUkr ? `Привіт, ${user.name.split(' ')[0]}! Я ваш AI координатор. Чим можу допомогти?` : `Ahoj, ${user.name.split(' ')[0]}! Jsem váš AI koordinátor. Jak vám mohu pomoci?`)
        : (isUkr ? `Вітаю, ${user.name.split(' ')[0]}! Я ваш AI помічник. Готовий надати звіти та інформацію по системі.` : `Dobrý den, ${user.name.split(' ')[0]}! Jsem váš AI asistent. Jsem připraven poskytnout zprávy a informace o systému.`);
      
      setMessages([{ 
        id: `msg-${Date.now()}`,
        role: 'ai', 
        text: greeting
      }]);
    }
  }, [isOpen, messages.length, user.name, user.role, user.language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleAction = (action: AIAction) => {
    switch (action) {
      case 'REQUEST_ADVANCE':
        // #region agent log
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e03451'},body:JSON.stringify({sessionId:'e03451',runId:'pre-fix',hypothesisId:'H2',location:'components/AIAssistant.tsx:handleAction:REQUEST_ADVANCE',message:'AI action REQUEST_ADVANCE invoked',data:{workerId:user.id,workerName:user.name,amount:1000},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        requestAdvance(user.id, 1000);
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}`,
          role: 'ai',
          text: user.language === 'cs' ? '✅ Vaše žádost o zálohu (1000 CZK) byla úspěšně odeslána.' : '✅ Вашу заявку на стандартний аванс (1000 CZK) успішно надіслано.'
        }]);
        break;
      case 'SHOW_HOUSING':
        const h = housing.find(hx => hx.id === user.housingId);
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}`,
          role: 'ai',
          text: h ? (user.language === 'cs' ? `🏠 Vaše adresa:\n${h.address}` : `🏠 Ваша поточна адреса проживання:\n${h.address}`) : (user.language === 'cs' ? 'Informace o ubytování chybí.' : 'На жаль, інформація про ваше житло відсутня в системі.')
        }]);
        break;
      case 'CONTACT_COORD':
        const f = factories.find(fx => fx.id === user.factoryId);
        const coords = f?.coordinatorIds?.map(cId => users.find(u => u.id === cId)).filter(Boolean) || [];
        const coordText = coords.length > 0 
          ? coords.map(c => `${c?.name}: ${c?.phone || (user.language === 'cs' ? 'Žádné číslo' : 'Немає номеру')}`).join('\n') 
          : (user.language === 'cs' ? 'Koordinátor nenalezen.' : 'Не вдалося знайти координатора.');
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}`,
          role: 'ai',
          text: (user.language === 'cs' ? `📞 Kontakty na koordinátory:\n${coordText}` : `📞 Контакти координаторів:\n${coordText}`)
        }]);
        break;
    }
  };

  const handleFeedback = (logId: string, feedback: 'LIKE' | 'DISLIKE') => {
    updateAILogFeedback(logId, feedback);
    const btnContainer = document.getElementById(`feedback-${logId}`);
    if (btnContainer) {
      btnContainer.innerHTML = `<span class="text-xs font-bold text-surface-400">Дякуємо за відгук!</span>`;
    }
  };

  const generateAdminResponse = (text: string, isCz: boolean) => {
    const lower = text.toLowerCase();
    
    if (lower.includes('працівник') || lower.includes('робітник') || lower.includes('люди') || lower.includes('zaměstnanec') || lower.includes('lidi')) {
      const active = users.filter(u => u.role === 'WORKER' && u.status === 'ACTIVE').length;
      const total = users.filter(u => u.role === 'WORKER').length;
      return isCz ? `📊 Zpráva o zaměstnancích:\nCelkem v systému: ${total}\nAktivní: ${active}` : `📊 Звіт по працівниках:\nВсього в системі: ${total}\nАктивних: ${active}`;
    }
    if (lower.includes('завод') || lower.includes('фабрик') || lower.includes('továrn') || lower.includes('fabrik')) {
      return isCz ? `🏭 Zpráva o továrnách:\nCelkem továren: ${factories.length}` : `🏭 Звіт по заводах:\nВсього заводів: ${factories.length}`;
    }
    if (lower.includes('звільн') || lower.includes('propust') || lower.includes('výpověď')) {
      const dismissed = users.filter(u => u.role === 'WORKER' && u.status === 'DISMISSED').length;
      return isCz ? `📉 Zpráva o propuštěných:\nPropuštěno: ${dismissed}` : `📉 Звіт по звільненнях:\nЗвільнено працівників: ${dismissed}`;
    }
    if (lower.includes('житл') || lower.includes('кімнат') || lower.includes('ліжк') || lower.includes('ubytování') || lower.includes('pokoj') || lower.includes('postel')) {
      return isCz ? `🏠 Zpráva o ubytování:\nCelkem ubytoven: ${housing.length}` : `🏠 Звіт по житлу:\nВсього об'єктів: ${housing.length}`;
    }
    if (lower.includes('аванс') || lower.includes('záloh')) {
      const pending = advances.filter(a => a.status === 'PENDING').length;
      return isCz ? `💸 Zpráva o zálohách:\nČeká na schválení: ${pending}` : `💸 Звіт по авансах:\nОчікують підтвердження: ${pending}`;
    }
    if (lower.includes('зарплат') || lower.includes('виплат') || lower.includes('výplat') || lower.includes('mzda')) {
      return isCz ? `💰 Zpráva o výplatách:\nCelkem výplatních pásek: ${payrolls.length}` : `💰 Звіт по зарплатах:\nВсього відомостей: ${payrolls.length}`;
    }
    if (lower.includes('запит') || lower.includes('požadavek') || lower.includes('žádost')) {
      const pending = requests.filter(r => r.status === 'PENDING').length;
      return isCz ? `📝 Zpráva o žádostech:\nNové žádosti: ${pending}` : `📝 Звіт по запитах:\nНових запитів: ${pending}`;
    }
    if (lower.includes('графік') || lower.includes('змін') || lower.includes('směn') || lower.includes('rozvrh')) {
      return isCz ? `📅 Zpráva o směnách:\nCelkem rozvrhů: ${shiftSchedules.length}` : `📅 Звіт по графіках:\nВсього графіків: ${shiftSchedules.length}`;
    }
    
    return isCz 
      ? 'Omlouvám se, ale nenašel jsem přesná data pro váš dotaz. Zkuste se zeptat na zaměstnance, továrny, ubytování, zálohy, výplaty, žádosti nebo směny.'
      : 'На жаль, я не знайшов точних даних за вашим запитом. Спробуйте запитати про працівників, заводи, житло, аванси, зарплати, запити або графіки.';
  };

  const handleSend = () => {
    if (!input.trim()) return;
    
    const userText = input.trim();
    const isCz = userText.toLowerCase().includes('jak') || userText.toLowerCase().includes('co') || userText.toLowerCase().includes('kdo') || user.language === 'cs';
    const currentLang = isCz ? 'cs' : 'uk';
    
    setMessages(prev => [...prev, { id: `msg-${Date.now()}`, role: 'user', text: userText }]);
    setInput('');
    setIsTyping(true);

    if (user.role === 'WORKER') {
      setTimeout(() => {
        setIsTyping(false);
        let candidates = qna.filter(t => t.isActive && (t.language === currentLang || t.language === 'uk'));
        candidates = candidates.filter(t => {
          if (t.conditions) {
            if (t.conditions.factoryId && t.conditions.factoryId !== user.factoryId) return false;
            if (t.conditions.workerStatus && t.conditions.workerStatus !== user.status) return false;
          }
          return true;
        });

        const lowerInput = userText.toLowerCase();
        let matchedTemplates = candidates.filter(t => 
          t.triggers.some(trigger => lowerInput.includes(trigger?.toLowerCase().trim()))
        );

        if (matchedTemplates.length > 0) {
          matchedTemplates.sort((a, b) => b.priority - a.priority);
          const bestMatch = matchedTemplates[0];
          const logId = `ailog-${Date.now()}`;
          addAILog({ workerId: user.id, workerName: user.name, question: userText, matchedTemplateId: bestMatch.id, isResolved: true });

          setMessages(prev => [...prev, { id: `msg-ai-${Date.now()}`, role: 'ai', text: bestMatch.answer, actions: bestMatch.actions, logId }]);
        } else {
          const logId = `ailog-${Date.now()}`;
          addAILog({ workerId: user.id, workerName: user.name, question: userText, isResolved: false });
          setMessages(prev => [...prev, { 
            id: `msg-ai-${Date.now()}`,
            role: 'ai', 
            text: isCz ? 'Omlouvám se, nenašel jsem odpověď. Zkuste to jinak nebo kontaktujte koordinátora.' : 'На жаль, я не знайшов відповіді на ваше питання у базі знань. Спробуйте перефразувати або зверніться до координатора.',
            actions: ['CONTACT_COORD'],
            logId
          }]);
        }
      }, 800);
      
    } else {
      setTimeout(() => {
        setIsTyping(false);
        const response = generateAdminResponse(userText, isCz);
        setMessages(prev => [...prev, { 
          id: `msg-ai-${Date.now()}`,
          role: 'ai', 
          text: response 
        }]);
      }, 1000);
    }
  };

  const actionLabels: Record<AIAction, string> = {
    'REQUEST_ADVANCE': user.language === 'cs' ? '💸 Požádat o zálohu' : '💸 Подати заявку на аванс',
    'SHOW_HOUSING': user.language === 'cs' ? '🏠 Ukázat adresu ubytování' : '🏠 Показати адресу житла',
    'CONTACT_COORD': user.language === 'cs' ? '📞 Kontaktovat koordinátora' : '📞 Зв\'язатись з координатором'
  };

  return (
    <motion.div 
      drag
      dragConstraints={{ left: -window.innerWidth + 100, right: 0, top: -window.innerHeight + 100, bottom: 0 }}
      dragElastic={0.1}
      dragMomentum={false}
      className="fixed bottom-20 md:bottom-6 right-6 z-[60] flex flex-col items-end"
      style={{ touchAction: 'none' }}
    >
      <div 
        className={`transition-all duration-300 ease-in-out origin-bottom-right ${isOpen ? 'scale-100 opacity-100 mb-4' : 'scale-90 opacity-0 pointer-events-none absolute bottom-0 right-0'}`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="premium-card shadow-2xl w-[calc(100vw-32px)] sm:w-96 h-[500px] max-h-[70vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-surface-900 dark:bg-surface-950 text-white p-4 flex justify-between items-center shadow-md z-10 border-b border-surface-800 shrink-0 cursor-default">
            <div className="flex items-center gap-3">
              <div className="bg-brand-500/20 p-1.5 rounded-full shadow-inner">
                <WorkerBotIcon />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">{aiName}</h3>
                <p className="text-[10px] text-brand-300 uppercase tracking-widest font-bold">Agency ERP</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-surface-400 hover:text-white transition-colors p-1.5 bg-surface-800 dark:bg-surface-900 rounded-full hover:bg-surface-700 dark:hover:bg-surface-800">
              <IconX />
            </button>
          </div>
          
          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-surface-50 dark:bg-surface-900/50 custom-scrollbar overscroll-contain">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} animate-fade-in-up`}>
                <div className="flex max-w-[90%]">
                  {m.role === 'ai' && (
                    <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center mr-2 flex-shrink-0 text-brand-600 dark:text-brand-400 mt-1">
                      <WorkerBotIcon />
                    </div>
                  )}
                  <div className={`px-4 py-3 text-sm shadow-sm ${m.role === 'user' ? 'bg-brand-600 text-white rounded-2xl rounded-tr-sm' : 'bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-800 dark:text-surface-200 rounded-2xl rounded-tl-sm whitespace-pre-wrap leading-relaxed'}`}>
                    {m.text}
                  </div>
                </div>

                {/* AI Actions & Feedback UI */}
                {m.role === 'ai' && (
                  <div className="ml-10 mt-2 flex flex-col gap-2 items-start w-full pr-10">
                    {/* Action Buttons */}
                    {m.actions && m.actions.length > 0 && (
                      <div className="flex flex-col gap-1.5 w-full">
                        {m.actions.map(act => (
                          <button 
                            key={act} 
                            onClick={() => handleAction(act)}
                            className="bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 text-xs font-bold px-3 py-2 rounded-xl border border-brand-200 dark:border-brand-500/30 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors text-left shadow-sm"
                          >
                            {actionLabels[act]}
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {/* Feedback UI */}
                    {m.logId && (
                      <div id={`feedback-${m.logId}`} className="flex items-center gap-2 mt-1">
                        <button onClick={() => handleFeedback(m.logId!, 'LIKE')} className="p-1 rounded text-surface-400 hover:text-emerald-500 hover:bg-emerald-50 transition-colors" title="Корисно">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.514" /></svg>
                        </button>
                        <button onClick={() => handleFeedback(m.logId!, 'DISLIKE')} className="p-1 rounded text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors" title="Не вирішило проблему">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.514" /></svg>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start animate-fade-in-up">
                 <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center mr-2 flex-shrink-0 text-brand-600 dark:text-brand-400 mt-1">
                    <WorkerBotIcon />
                  </div>
                <div className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 px-4 py-3.5 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1.5 h-[44px]">
                  <div className="w-1.5 h-1.5 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-surface-400 dark:bg-surface-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input Area */}
          <div className="p-3 bg-white dark:bg-surface-900 border-t border-surface-100 dark:border-surface-800 flex gap-2 shrink-0">
            <input 
              type="text" 
              className="flex-1 border-none bg-surface-100 dark:bg-surface-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-shadow text-surface-900 dark:text-white placeholder-surface-400 dark:placeholder-surface-500"
              placeholder={user.language === 'cs' ? 'Napište zprávu...' : 'Напишіть повідомлення...'}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <button 
              onClick={handleSend} 
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shrink-0 ${input.trim() ? 'bg-brand-600 text-white shadow-md hover:bg-brand-700' : 'bg-surface-200 dark:bg-surface-700 text-surface-400 dark:text-surface-500'}`}
              disabled={!input.trim()}
            >
              <svg className="w-5 h-5 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
          </div>
        </div>
      </div>
      
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="bg-white dark:bg-surface-800 border-2 border-brand-500/20 p-3 rounded-full shadow-2xl hover:scale-105 transition-all flex items-center justify-center group relative cursor-pointer"
        >
          {user.role === 'WORKER' && (
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
          )}
          <WorkerBotIcon />
        </button>
      )}
    </motion.div>
  );
};