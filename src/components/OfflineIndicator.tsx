import React from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  onRetry?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ onRetry }) => {
  const { isOffline, wasOffline } = useOnlineStatus();

  if (!isOffline && !wasOffline) {
    return null;
  }

  return (
    <aside
      aria-label="État de la connexion"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-auto transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
    >
      {isOffline ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-amber-500/40 text-amber-200 shadow-2xl shadow-amber-950/40">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
              <WifiOff className="w-4 h-4 animate-pulse" />
            </span>
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold text-amber-100">Mode hors ligne actif</span>
              <span className="text-[11px] text-amber-200/80 leading-tight">
                Données météo chargées depuis le cache local PWA.
              </span>
            </div>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-semibold border border-amber-500/30 flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Réessayer</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-950/90 backdrop-blur-xl border border-emerald-500/40 text-emerald-200 shadow-2xl shadow-emerald-950/40">
          <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
            <Wifi className="w-4 h-4" />
          </span>
          <div className="flex flex-col text-left">
            <span className="text-xs font-bold text-emerald-100">Connexion rétablie</span>
            <span className="text-[11px] text-emerald-200/80 leading-tight">
              Synchronisation des prévisions météo en temps réel.
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
