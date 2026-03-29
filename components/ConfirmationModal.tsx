import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IconX, IconCheck } from './Icons';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Підтвердити',
  cancelText = 'Скасувати',
  type = 'info'
}) => {
  const getColors = () => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-red-50 dark:bg-red-500/10',
          text: 'text-red-600 dark:text-red-400',
          button: 'bg-red-600 hover:bg-red-700 shadow-red-500/20',
          icon: <IconX className="w-7 h-7" />
        };
      case 'warning':
        return {
          bg: 'bg-amber-50 dark:bg-amber-500/10',
          text: 'text-amber-600 dark:text-amber-400',
          button: 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20',
          icon: <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        };
      default:
        return {
          bg: 'bg-brand-50 dark:bg-brand-500/10',
          text: 'text-brand-600 dark:text-brand-400',
          button: 'bg-brand-600 hover:bg-brand-700 shadow-brand-500/20',
          icon: <IconCheck className="w-7 h-7" />
        };
    }
  };

  const colors = getColors();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-surface-950/60 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm bg-white dark:bg-surface-950 rounded-[2.5rem] shadow-2xl border border-surface-200 dark:border-surface-800 overflow-hidden"
          >
            <div className="p-10">
              <div className={`w-16 h-16 ${colors.bg} ${colors.text} rounded-2xl flex items-center justify-center mb-8 mx-auto shadow-inner`}>
                {colors.icon}
              </div>
              
              <h3 className="text-2xl font-black text-center text-surface-900 dark:text-white mb-3 uppercase tracking-tight">
                {title}
              </h3>
              
              <p className="text-surface-500 dark:text-surface-400 text-center text-sm font-bold leading-relaxed px-2">
                {message}
              </p>
            </div>
            
            <div className="flex p-6 gap-4 bg-surface-50/50 dark:bg-surface-900/50 border-t border-surface-100 dark:border-surface-800">
              <button
                onClick={onClose}
                className="flex-1 py-4 px-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 transition-all active:scale-95"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`flex-1 py-4 px-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white ${colors.button} shadow-xl transition-all active:scale-95`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
