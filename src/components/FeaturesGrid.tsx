import React from 'react';
import {
  MapPin,
  Map,
  Sparkles,
  Headphones,
  Star,
  BellRing,
  ArrowRight,
  UserCheck,
  Compass,
  CheckCircle2,
} from 'lucide-react';

interface FeaturesGridProps {
  onOpenApp: () => void;
  onScrollToSection: (id: string) => void;
}

export const FeaturesGrid: React.FC<FeaturesGridProps> = ({ onOpenApp, onScrollToSection }) => {
  const features = [
    {
      icon: MapPin,
      title: 'Votre position, automatiquement',
      desc: 'Détection instantanée de vos coordonnées géographiques et heure locale synchronisée en direct.',
      target: 'direct',
    },
    {
      icon: Map,
      title: 'Carte & Radar interactifs',
      desc: 'Visualisez les nuages, les précipitations et les champs de vent à 50 km autour de votre position.',
      target: 'direct',
    },
    {
      icon: Sparkles,
      title: 'Assistant météorologique IA',
      desc: 'Posez des questions concrètes en langage naturel pour savoir quoi porter et comment organiser vos journées.',
      target: 'assistant',
    },
    {
      icon: Headphones,
      title: 'Ambiance sonore procédurale',
      desc: 'Oiseaux, pluie battante, orages ou grillons synthétisés selon la météo réelle pour vous accompagner.',
      target: 'ambiance',
    },
    {
      icon: Star,
      title: 'Villes favorites & Comparateur',
      desc: 'Enregistrez vos métropoles de cœur (Tunis, Paris, Marseille...) et comparez leurs températures.',
      target: 'direct',
    },
    {
      icon: BellRing,
      title: 'Alertes météorologiques',
      desc: 'Prévenez les imprévus avant l’arrivée d’un épisode de canicule, de verglas ou de rafales intenses.',
      target: 'direct',
    },
  ];

  const steps = [
    {
      num: '1',
      icon: UserCheck,
      title: 'Ouvrez Atmosphere',
      desc: 'Accès immédiat, gratuit et sans inscription.',
    },
    {
      num: '2',
      icon: Compass,
      title: 'Sélectionnez votre ville',
      desc: 'Autorisez la localisation ou recherchez n’importe quelle commune.',
    },
    {
      num: '3',
      icon: CheckCircle2,
      title: 'Profitez de la météo',
      desc: 'Consultez le radar, écoutez l’ambiance sonore et interrogez l’IA.',
    },
  ];

  return (
    <>
      {/* 6 Features Section */}
      <section id="fonctions" className="py-20 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-mono tracking-widest text-sky-600 dark:text-sky-400 font-semibold">
              Fonctionnalités Clés
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
              Tout ce qu’il faut, rien de superflu
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              Une seule interface pour savoir quoi porter, quand sortir et à quoi s’attendre avec
              certitude.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  onClick={() => onScrollToSection(feat.target)}
                  className="glass-panel p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 hover:border-sky-500/50 dark:hover:border-sky-400/40 hover:bg-white dark:hover:bg-white/[0.07] transition-all duration-300 group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-sky-500/10 dark:bg-white/5 border border-sky-500/20 dark:border-white/10 flex items-center justify-center text-sky-600 dark:text-sky-300 group-hover:scale-110 group-hover:bg-sky-500/20 group-hover:text-sky-700 dark:group-hover:text-sky-200 transition-all duration-200 shadow-sm">
                      <Icon className="w-6 h-6" />
                    </div>

                    <h3 className="mt-5 text-lg font-display font-bold text-[#0c1e38] dark:text-slate-100 tracking-tight">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-white/5 flex items-center justify-between text-xs font-semibold text-sky-700 dark:text-sky-400 group-hover:text-sky-600 dark:group-hover:text-sky-300">
                    <span>Explorer</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Steps Section */}
      <section id="etapes" className="py-20 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-mono tracking-widest text-sky-600 dark:text-sky-400 font-semibold">
              Prise en main express
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
              Prêt en trois étapes
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              Pas d’installation lourde, tout fonctionne instantanément dans votre navigateur.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((s, idx) => (
              <div
                key={idx}
                className="glass-panel p-7 rounded-3xl border border-slate-200/80 dark:border-white/10 text-center flex flex-col items-center relative overflow-hidden"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-600 to-sky-500 dark:from-sky-400 dark:to-sky-300 text-white dark:text-slate-950 font-display font-extrabold text-lg flex items-center justify-center shadow-lg shadow-sky-500/20 mb-5">
                  {s.num}
                </div>

                <h3 className="text-lg font-display font-bold text-[#0c1e38] dark:text-slate-100">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Final Call to Action Glass Banner */}
          <div className="mt-16 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden glass-panel border border-sky-400/40 dark:border-sky-400/30 shadow-2xl bg-gradient-to-br from-sky-100/90 via-white/95 to-blue-100/80 dark:from-sky-500/10 dark:via-slate-900/60 dark:to-blue-600/10">
            <div className="max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
                La météo qui vous ressemble
              </h2>
              <p className="mt-3 text-slate-700 dark:text-slate-300 text-sm sm:text-base">
                Rejoignez Atmosphere dès maintenant : gratuit, sans publicité, et conçu pour vous
                simplifier la vie.
              </p>
              <div className="mt-8 flex justify-center">
                <button
                  onClick={onOpenApp}
                  className="px-8 py-4 rounded-xl font-display font-bold text-sm sm:text-base text-white dark:text-slate-950 bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 dark:from-sky-400 dark:to-sky-300 dark:hover:from-sky-300 dark:hover:to-sky-200 shadow-xl shadow-sky-600/25 dark:shadow-sky-500/30 hover:scale-105 active:scale-100 transition-all duration-200 cursor-pointer"
                >
                  Ouvrir l’application météo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
