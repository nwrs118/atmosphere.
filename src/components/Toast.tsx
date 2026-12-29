import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 glass-nav px-5 py-3 rounded-2xl shadow-2xl border border-sky-400/40 dark:border-sky-400/30 flex items-center gap-2.5 text-xs sm:text-sm text-[#0c1e38] dark:text-slate-100 font-medium transition-all duration-300"
    >
      <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
      <span>{message}</span>
    </div>
  );
};
