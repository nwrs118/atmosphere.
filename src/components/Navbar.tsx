import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Menu, X, Sparkles, Sun, Moon } from 'lucide-react';

import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/slices/uiSlice';
import { PWAInstallButton } from './PWAInstallButton';
import { assetUrl } from '../utils/assetUrl';

interface NavbarProps {
  activeSound: string | null;
  onToggleSound: () => void;
  onNavigateToDemo: () => void;
  onOpenApp?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSound,
  onToggleSound,
  onNavigateToDemo,
  onOpenApp,
}) => {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.ui.theme);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLaunchApp = () => {
    if (onOpenApp) {
      onOpenApp();
    } else {
      onNavigateToDemo();
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-2 transition-all duration-300">
      <div
        className={`max-w-7xl mx-auto rounded-2xl transition-all duration-300 ${
          scrolled ? 'glass-nav-scrolled py-2.5 px-4 sm:px-5' : 'glass-nav py-3 px-4 sm:px-6'
        }`}
      >
        <div className="flex items-center justify-between gap-4 xl:gap-6 min-w-0">
          {/* Zone 1: Brand Wordmark */}
          <a href="#" className="flex items-center gap-2 group whitespace-nowrap shrink-0">
            <img
              src={assetUrl('assets/brand/atmosphere-logo.png')}
              alt="Atmosphere Logo"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-200 shrink-0"
            />
            <span className="font-['Pacifico',cursive] text-xl sm:text-2xl tracking-normal text-slate-900 dark:text-white -rotate-2 group-hover:rotate-0 transition-transform duration-200 inline-block drop-shadow-md">
              Atmosphere
              <span className="text-sky-500 dark:text-sky-400 group-hover:text-sky-400 dark:group-hover:text-sky-300 transition-colors">
                .
              </span>
            </span>
          </a>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 min-w-0">
            <a
              href="#fonctions"
              className="hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Fonctionnalités
            </a>
            <a
              href="#direct"
              className="hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Radar
            </a>
            <a
              href="#ambiance"
              className="hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span>Ambiance</span>
              {activeSound && (
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300 border border-sky-400/30">
                  Actif
                </span>
              )}
            </a>
            <a
              href="#assistant"
              className="hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Assistant
            </a>
            <a
              href="#etapes"
              className="hover:text-sky-600 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Guide
            </a>
          </nav>

          {/* Zone 3: Actions & Auth State */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Quick sound toggle (icon button) */}
            <button
              onClick={onToggleSound}
              title={
                activeSound
                  ? `Ambiance sonore : ${activeSound} (cliquer pour couper)`
                  : "Activer l'ambiance sonore"
              }
              aria-label={activeSound ? 'Couper le son' : "Activer l'ambiance sonore"}
              className={`w-9 h-9 rounded-xl border transition-all duration-200 flex items-center justify-center cursor-pointer shrink-0 ${
                activeSound
                  ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300 border-sky-400/40 shadow-sm shadow-sky-500/20'
                  : 'bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {activeSound ? (
                <Volume2 className="w-4 h-4 text-sky-500 dark:text-sky-400 animate-pulse" />
              ) : (
                <VolumeX className="w-4 h-4 opacity-75" />
              )}
            </button>

            {/* Quick Theme Toggle (Light / Dark) */}
            <button
              onClick={() => dispatch(toggleTheme())}
              title={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0"
              aria-label="Basculer le thème"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300 hover:rotate-45 transition-transform" />
              ) : (
                <Moon className="w-4 h-4 text-sky-600 hover:-rotate-12 transition-transform" />
              )}
            </button>

            {/* PWA Install Button (only on wide desktop to prevent crowding) */}
            <div className="hidden xl:block shrink-0">
              <PWAInstallButton variant="nav" />
            </div>

            <button
              onClick={handleLaunchApp}
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-sky-500 to-sky-400 hover:from-sky-400 hover:to-sky-300 text-slate-950 shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ouvrir l’app
            </button>

            {/* Mobile / Tablet menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-9 h-9 rounded-xl bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:bg-slate-200/80 dark:hover:bg-white/10 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet dropdown menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden pt-4 pb-2 border-t border-slate-200/80 dark:border-white/10 mt-3 flex flex-col gap-1.5 text-sm text-slate-700 dark:text-slate-200">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLaunchApp();
              }}
              className="px-3 py-2.5 text-left rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-200 border border-sky-400/35 font-semibold flex items-center justify-between cursor-pointer"
            >
              <span>Application Météo Complète</span>
              <Sparkles className="w-4 h-4 text-sky-500 dark:text-sky-300" />
            </button>

            <a
              href="#fonctions"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Fonctionnalités
            </a>
            <a
              href="#direct"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Radar & Direct
            </a>
            <a
              href="#ambiance"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
            >
              <span>Ambiance sonore</span>
              {activeSound && (
                <span className="text-xs text-sky-600 dark:text-sky-300 capitalize">
                  {activeSound}
                </span>
              )}
            </a>
            <a
              href="#assistant"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Assistant IA
            </a>
            <a
              href="#etapes"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Guide
            </a>

            <div className="pt-2 mt-1 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center gap-2">
              <PWAInstallButton variant="nav" />
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
