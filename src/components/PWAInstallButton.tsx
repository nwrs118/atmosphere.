import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'nav' | 'compact' | 'dashboard';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'nav',
  onInstalled,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // If already installed or browser doesn't prompt, do not clutter UI unless installable
  if (!isInstallable || isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const success = await install();
    if (success && onInstalled) {
      onInstalled();
    }
  };

  if (variant === 'dashboard') {
    return (
      <button
        onClick={handleInstallClick}
        className="control h-11 px-3 rounded-2xl flex items-center gap-2 text-xs font-semibold text-sky-300 hover:text-white bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 transition-all cursor-pointer shadow-sm"
        title="Installer l'application Atmosphere sur votre appareil"
      >
        <Download className="w-4 h-4 text-sky-400 animate-bounce" />
        <span className="hidden lg:inline">Installer l’app</span>
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        onClick={handleInstallClick}
        className="p-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/30 transition-all flex items-center gap-1.5 text-xs font-medium cursor-pointer"
        title="Installer l'application PWA"
      >
        <Download className="w-4 h-4 text-sky-400" />
        <span className="text-[11px] font-semibold">Installer</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleInstallClick}
      className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/30 hover:border-sky-400/50 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
      title="Installer l'application Atmosphere sur votre téléphone ou ordinateur"
    >
      <Smartphone className="w-3.5 h-3.5 text-sky-400" />
      <span>Installer l’app</span>
    </button>
  );
};
