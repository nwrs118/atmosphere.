import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';

export const Footer: React.FC = () => {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <footer className="mt-20 border-t border-slate-300/70 dark:border-white/10 py-10 text-slate-600 dark:text-slate-400 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img
                src={assetUrl('assets/brand/atmosphere-logo.png')}
                alt="Atmosphere Logo"
                className="w-7 h-7 object-contain drop-shadow-sm"
              />
              <span className="font-['Pacifico',cursive] text-[#0c1e38] dark:text-slate-100 text-lg tracking-normal -rotate-2 inline-block">
                Atmosphere<span className="text-sky-600 dark:text-sky-400">.</span>
              </span>
              <span className="text-slate-400 dark:text-slate-600 hidden sm:inline">|</span>
              <span className="text-slate-600 dark:text-slate-400 text-xs">
                © 2026 Créé par Neurova Space · Tous droits réservés.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-slate-600 dark:text-slate-400">
              <a
                href="#fonctions"
                className="hover:text-[#0c1e38] dark:hover:text-slate-200 transition-colors"
              >
                Fonctionnalités
              </a>
              <a
                href="#direct"
                className="hover:text-[#0c1e38] dark:hover:text-slate-200 transition-colors"
              >
                Radar
              </a>
              <a
                href="#ambiance"
                className="hover:text-[#0c1e38] dark:hover:text-slate-200 transition-colors"
              >
                Sons
              </a>
              <a
                href="#assistant"
                className="hover:text-[#0c1e38] dark:hover:text-slate-200 transition-colors"
              >
                Assistant IA
              </a>
              <a
                href="#support"
                className="hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
              >
                Signaler un problème
              </a>
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="hover:text-[#0c1e38] dark:hover:text-slate-200 cursor-pointer transition-colors"
              >
                Confidentialité &amp; Conditions
              </button>
            </div>
          </div>
        </div>
      </footer>

      {privacyOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-600 dark:text-sky-300">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3
                  id="privacy-modal-title"
                  className="text-lg font-display font-bold text-[#0c1e38] dark:text-slate-100"
                >
                  Confidentialité &amp; Conditions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Fermer"
                className="w-9 h-9 rounded-xl control flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>Aucune publicité ni pistage :</strong> Atmosphere fonctionne sans cookie
                publicitaire et sans création de compte obligatoire.
              </p>
              <p>
                <strong>Données locales :</strong> Vos préférences (thème, villes favorites et cache
                météo hors ligne) sont conservées uniquement sur votre appareil.
              </p>
              <p>
                <strong>Services météo &amp; cartes :</strong> Les prévisions proviennent de
                Open-Meteo, les fonds de carte d’Esri ArcGIS et le radar pluie de RainViewer.
              </p>
              <p>
                <strong>Signalement de problème :</strong> Les informations saisies dans le
                formulaire de support sont envoyées uniquement à{' '}
                <a
                  href="mailto:neurovaspace@gmail.com"
                  className="text-sky-600 dark:text-sky-400 font-medium hover:underline underline-offset-2"
                >
                  neurovaspace@gmail.com
                </a>{' '}
                afin de corriger les dysfonctionnements signalés.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-white/10">
                © 2026 Créé par Neurova Space · Tous droits réservés.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
