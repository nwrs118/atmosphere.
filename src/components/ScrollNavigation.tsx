import React, { useState, useEffect } from 'react';
import { ArrowDown } from 'lucide-react';

export const ScrollNavigation: React.FC = () => {
  const [atBottom, setAtBottom] = useState(false);

  const sections = ['direct', 'ambiance', 'assistant', 'fonctions', 'etapes'];

  useEffect(() => {
    const handleScroll = () => {
      const currentScroll = window.scrollY;
      const isBottom =
        currentScroll + window.innerHeight >= document.documentElement.scrollHeight - 80;
      setAtBottom(isBottom);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToNextSection = () => {
    if (atBottom) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const currentScroll = window.scrollY + 120;
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) {
        const top = el.offsetTop - 80;
        if (top > currentScroll) {
          window.scrollTo({ top, behavior: 'smooth' });
          return;
        }
      }
    }
    // If past all sections, scroll to bottom
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  return (
    <aside aria-label="Défiler vers le bas" className="fixed bottom-7 right-7 z-40 select-none">
      <button
        onClick={scrollToNextSection}
        title={atBottom ? 'Revenir en haut' : 'Défiler vers le bas'}
        aria-label={atBottom ? 'Revenir en haut' : 'Défiler vers le bas'}
        className="group relative w-12 h-12 rounded-full glass-nav border border-sky-300/80 dark:border-white/20 hover:border-sky-500/70 dark:hover:border-sky-400/50 bg-white/90 dark:bg-slate-900/70 hover:bg-sky-50 dark:hover:bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-[0_10px_28px_rgba(14,116,144,0.18)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:shadow-sky-500/25 flex items-center justify-center transition-all duration-300 cursor-pointer"
      >
        {/* Soft glowing ambient aura */}
        <span
          className="absolute inset-0 rounded-full bg-sky-400/20 blur-md group-hover:bg-sky-400/35 transition-all"
          aria-hidden="true"
        />

        {/* Animated down arrow */}
        <span className="relative z-10 animate-bounce">
          <ArrowDown className="w-5 h-5 text-sky-600 dark:text-sky-300 group-hover:text-sky-700 dark:group-hover:text-sky-200 transition-colors" />
        </span>
      </button>
    </aside>
  );
};
