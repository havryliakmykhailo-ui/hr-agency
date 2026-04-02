import React, { useState } from 'react';
import { useStore } from '../contexts/StoreContext';
import { PayrollCoefficient, PayrollTemplate } from '../types';
import { IconEdit, IconTrash } from './Icons';

export const CoefficientsContent: React.FC = () => {
  const { payrollCoefficients, payrollTemplates, addPayrollCoefficient, updatePayrollCoefficient, deletePayrollCoefficient, addPayrollTemplate, updatePayrollTemplate, deletePayrollTemplate, users, factories } = useStore();
  
  const [activeTab, setActiveTab] = useState<'COEFFICIENTS' | 'TEMPLATES'>('COEFFICIENTS');

  // Coefficient State
  const [editingCoeff, setEditingCoeff] = useState<PayrollCoefficient | null>(null);
  const [isAddingCoeff, setIsAddingCoeff] = useState(false);
  const [coeffForm, setCoeffForm] = useState<Partial<PayrollCoefficient>>({
    base: 1, weekend: 1.25, holiday: 2.0, overtime: 1.25, night: 1.20, vacation: 1.0, sick: 0.6, bonus: 1.0, premium: 1.0, housingCompensation: 1.0, otherAdditions: 1.0
  });

  // Template State
  const [editingTemplate, setEditingTemplate] = useState<PayrollTemplate | null>(null);
  const [isAddingTemplate, setIsAddingTemplate] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<PayrollTemplate>>({
    name: '', prompt: '', isDefault: false
  });

  const handleSaveCoeff = () => {
    if (editingCoeff) {
      updatePayrollCoefficient(editingCoeff.id, coeffForm);
      setEditingCoeff(null);
    } else {
      addPayrollCoefficient(coeffForm as Omit<PayrollCoefficient, 'id'>);
      setIsAddingCoeff(false);
    }
    setCoeffForm({ base: 1, weekend: 1.25, holiday: 2.0, overtime: 1.25, night: 1.20, vacation: 1.0, sick: 0.6, bonus: 1.0, premium: 1.0, housingCompensation: 1.0, otherAdditions: 1.0 });
  };

  const handleSaveTemplate = () => {
    if (editingTemplate) {
      updatePayrollTemplate(editingTemplate.id, templateForm);
      setEditingTemplate(null);
    } else {
      addPayrollTemplate(templateForm as Omit<PayrollTemplate, 'id'>);
      setIsAddingTemplate(false);
    }
    setTemplateForm({ name: '', prompt: '', isDefault: false });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex space-x-4 border-b border-surface-200 dark:border-surface-800 pb-2">
        <button 
          className={`text-sm font-bold ${activeTab === 'COEFFICIENTS' ? 'text-brand-600' : 'text-surface-500'}`}
          onClick={() => setActiveTab('COEFFICIENTS')}
        >
          Коефіцієнти
        </button>
        <button 
          className={`text-sm font-bold ${activeTab === 'TEMPLATES' ? 'text-brand-600' : 'text-surface-500'}`}
          onClick={() => setActiveTab('TEMPLATES')}
        >
          Шаблони
        </button>
      </div>

      {activeTab === 'COEFFICIENTS' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-surface-900 dark:text-white">Управління коефіцієнтами</h3>
            <button 
              onClick={() => { setIsAddingCoeff(true); setEditingCoeff(null); setCoeffForm({ base: 1, weekend: 1.25, holiday: 2.0, overtime: 1.25, night: 1.20, vacation: 1.0, sick: 0.6 }); }}
              className="bg-brand-600 text-white px-4 py-2 rounded-xl text-sm font-bold"
            >
              Додати коефіцієнт
            </button>
          </div>

          {(isAddingCoeff || editingCoeff) && (
            <div className="bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-200 dark:border-surface-700 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-surface-500">Фабрика (опціонально)</label>
                  <select 
                    value={coeffForm.factoryId || ''} 
                    onChange={e => setCoeffForm({...coeffForm, factoryId: e.target.value || undefined})}
                    className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">Всі фабрики</option>
                    {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-surface-500">Працівник (опціонально)</label>
                  <select 
                    value={coeffForm.workerId || ''} 
                    onChange={e => setCoeffForm({...coeffForm, workerId: e.target.value || undefined})}
                    className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">Всі працівники</option>
                    {users.filter(u => u.role === 'WORKER').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { key: 'base', label: 'Базові години' },
                  { key: 'weekend', label: 'Вихідні' },
                  { key: 'holiday', label: 'Святкові' },
                  { key: 'overtime', label: 'Надгодини' },
                  { key: 'night', label: 'Нічні' },
                  { key: 'vacation', label: 'Відпустка' },
                  { key: 'sick', label: 'Лікарняні/Absence' },
                  { key: 'bonus', label: 'Бонуси' },
                  { key: 'premium', label: 'Премії' },
                  { key: 'housingCompensation', label: 'Компенсація житла' },
                  { key: 'otherAdditions', label: 'Інші доплати' }
                ].map(field => (
                  <div key={field.key}>
                    <label className="text-xs font-bold text-surface-500">{field.label}</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={coeffForm[field.key as keyof PayrollCoefficient] as number || ''} 
                      onChange={e => setCoeffForm({...coeffForm, [field.key]: parseFloat(e.target.value)})}
                      className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end space-x-2">
                <button onClick={() => { setIsAddingCoeff(false); setEditingCoeff(null); }} className="px-4 py-2 text-sm font-bold text-surface-500">Скасувати</button>
                <button onClick={handleSaveCoeff} className="bg-brand-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Зберегти</button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {payrollCoefficients.map(coeff => (
              <div key={coeff.id} className="bg-white dark:bg-surface-900 p-4 rounded-2xl border border-surface-200 dark:border-surface-800 flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm">
                    {coeff.workerId ? `Працівник: ${users.find(u => u.id === coeff.workerId)?.name}` : coeff.factoryId ? `Фабрика: ${factories.find(f => f.id === coeff.factoryId)?.name}` : 'Глобальний коефіцієнт'}
                  </div>
                  <div className="text-xs text-surface-500 mt-1 flex flex-wrap gap-3">
                    <span>Базові: {coeff.base}</span>
                    <span>Вихідні: {coeff.weekend}</span>
                    <span>Святкові: {coeff.holiday}</span>
                    <span>Надгодини: {coeff.overtime}</span>
                    <span>Нічні: {coeff.night}</span>
                    <span>Відпустка: {coeff.vacation}</span>
                    <span>Лікарняні: {coeff.sick}</span>
                    <span>Бонуси: {coeff.bonus}</span>
                    <span>Премії: {coeff.premium}</span>
                    <span>Житло: {coeff.housingCompensation}</span>
                    <span>Інше: {coeff.otherAdditions}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => { setEditingCoeff(coeff); setCoeffForm(coeff); setIsAddingCoeff(false); }}
                    className="p-2 text-surface-400 hover:text-brand-600"
                  >
                    <IconEdit className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePayrollCoefficient(coeff.id)}
                    className="p-2 text-surface-400 hover:text-red-600"
                    title="Видалити коефіцієнт"
                  >
                    <IconTrash className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
            {payrollCoefficients.length === 0 && (
              <div className="text-center py-8 text-surface-500 text-sm">Немає налаштованих коефіцієнтів</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'TEMPLATES' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-surface-900 dark:text-white">Управління шаблонами</h3>
            <button 
              onClick={() => { setIsAddingTemplate(true); setEditingTemplate(null); setTemplateForm({ name: '', prompt: '', isDefault: false }); }}
              className="bg-brand-600 text-white px-4 py-2 rounded-xl text-sm font-bold"
            >
              Додати шаблон
            </button>
          </div>

          {(isAddingTemplate || editingTemplate) && (
            <div className="bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-200 dark:border-surface-700 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-surface-500">Назва шаблону</label>
                  <input 
                    type="text" 
                    value={templateForm.name || ''} 
                    onChange={e => setTemplateForm({...templateForm, name: e.target.value})}
                    className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-surface-500">Фабрика</label>
                  <select 
                    value={templateForm.factoryId || ''} 
                    onChange={e => setTemplateForm({...templateForm, factoryId: e.target.value})}
                    className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">Оберіть фабрику</option>
                    {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-surface-500">Промпт для AI</label>
                <textarea 
                  value={templateForm.prompt || ''} 
                  onChange={e => setTemplateForm({...templateForm, prompt: e.target.value})}
                  className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm h-24"
                  placeholder="Опишіть, як AI має обробляти цей файл..."
                />
              </div>

              <div className="flex items-center space-x-2">
                <input 
                  type="checkbox" 
                  id="isDefault"
                  checked={templateForm.isDefault || false}
                  onChange={e => setTemplateForm({...templateForm, isDefault: e.target.checked})}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <label htmlFor="isDefault" className="text-sm text-surface-700 dark:text-surface-300">Шаблон за замовчуванням для цієї фабрики</label>
              </div>

              <div className="flex justify-end space-x-2">
                <button onClick={() => { setIsAddingTemplate(false); setEditingTemplate(null); }} className="px-4 py-2 text-sm font-bold text-surface-500">Скасувати</button>
                <button onClick={handleSaveTemplate} className="bg-brand-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Зберегти</button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {payrollTemplates.map(template => (
              <div key={template.id} className="bg-white dark:bg-surface-900 p-4 rounded-2xl border border-surface-200 dark:border-surface-800 flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm flex items-center space-x-2">
                    <span>{template.name}</span>
                    {template.isDefault && <span className="bg-brand-100 text-brand-700 text-[10px] px-2 py-0.5 rounded-full uppercase font-black">Default</span>}
                  </div>
                  <div className="text-xs text-surface-500 mt-1">
                    Фабрика: {factories.find(f => f.id === template.factoryId)?.name || 'Невідомо'}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => { setEditingTemplate(template); setTemplateForm(template); setIsAddingTemplate(false); }}
                    className="p-2 text-surface-400 hover:text-brand-600"
                  >
                    <IconEdit className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => deletePayrollTemplate(template.id)}
                    className="p-2 text-surface-400 hover:text-red-600"
                  >
                    <IconTrash className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
            {payrollTemplates.length === 0 && (
              <div className="text-center py-8 text-surface-500 text-sm">Немає налаштованих шаблонів</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
