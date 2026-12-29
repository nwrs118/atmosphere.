import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Mail,
  Send,
  X,
  Loader2,
  CloudOff,
} from 'lucide-react';
import { useAppSelector } from '../store/hooks';

const SUPPORT_EMAIL = 'neurovaspace@gmail.com';
const SUBMIT_COOLDOWN_MS = 30_000;

function resolveFormEndpoint(): string {
  const custom = (import.meta.env.VITE_FORMSUBMIT_ENDPOINT as string | undefined)?.trim();
  if (custom) {
    try {
      const parsed = new URL(custom);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'formsubmit.co' &&
        parsed.pathname.startsWith('/ajax/')
      ) {
        return parsed.toString();
      }
    } catch {
      // fall through to default endpoint
    }
  }
  return `https://formsubmit.co/ajax/${SUPPORT_EMAIL}`;
}

const FORMSUBMIT_ENDPOINT = resolveFormEndpoint();

type IssueCategory =
  | 'Données météo'
  | 'Carte & Radar'
  | 'Ambiance sonore'
  | 'Interface / Thème'
  | 'Performance / Bug'
  | 'Autre';

const CATEGORIES: IssueCategory[] = [
  'Données météo',
  'Carte & Radar',
  'Ambiance sonore',
  'Interface / Thème',
  'Performance / Bug',
  'Autre',
];

interface ReportFormProps {
  compact?: boolean;
  onClose?: () => void;
}

export const ReportIssueForm: React.FC<ReportFormProps> = ({ compact = false, onClose }) => {
  const { selectedCityName, coords, data: weather, error: weatherError } = useAppSelector(
    (state) => state.weather
  );
  const { theme, view } = useAppSelector((state) => state.ui);

  const [category, setCategory] = useState<IssueCategory>('Données météo');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const lastSentAtRef = useRef<number>(0);

  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'fallback'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const diagnosticsText = useMemo(() => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Inconnu';
    const lines = [
      `Application : Atmosphere`,
      `Vue active : ${view === 'app' ? 'Tableau de bord' : 'Accueil'}`,
      `Ville sélectionnée : ${selectedCityName} (${coords.lat.toFixed(2)}, ${coords.lon.toFixed(2)})`,
      `Thème : ${theme === 'dark' ? 'Sombre' : 'Clair'}`,
      `Réseau : ${online ? 'En ligne' : 'Hors ligne'}`,
      `Données météo chargées : ${weather ? 'Oui' : 'Non'}${weather?.isFromCache ? ' (cache local)' : ''}`,
      weatherError ? `Dernière erreur API : ${weatherError}` : null,
      `Date : ${new Date().toLocaleString('fr-FR')}`,
      `Navigateur : ${ua}`,
    ].filter(Boolean);
    return lines.join('\n');
  }, [selectedCityName, coords.lat, coords.lon, theme, view, weather, weatherError]);

  const fullEmailBody = useMemo(() => {
    const parts = [
      `Catégorie : ${category}`,
      `Sujet : ${subject.trim() || '(non précisé)'}`,
      senderEmail.trim() ? `Email de réponse : ${senderEmail.trim()}` : null,
      '',
      'Description du problème :',
      description.trim(),
    ].filter((v): v is string => v !== null);

    if (includeDiagnostics) {
      parts.push('', '--- Diagnostic technique ---', diagnosticsText);
    }
    return parts.join('\n');
  }, [category, subject, senderEmail, description, includeDiagnostics, diagnosticsText]);

  const mailtoHref = useMemo(() => {
    const mailSubject = `[Atmosphere · ${category}] ${subject.trim() || 'Signalement de problème'}`;
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(fullEmailBody)}`;
  }, [category, subject, fullEmailBody]);

  const handleCopyReport = async () => {
    const text = `À : ${SUPPORT_EMAIL}\nObjet : [Atmosphere · ${category}] ${subject.trim()}\n\n${fullEmailBody}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    setSubject('');
    setDescription('');
    setErrorMsg(null);
    setStatus('idle');
    setCopied(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Silent drop for automated spam bots filling the hidden honeypot field
    if (honeypot.trim().length > 0) {
      setStatus('sent');
      return;
    }

    const now = Date.now();
    if (lastSentAtRef.current && now - lastSentAtRef.current < SUBMIT_COOLDOWN_MS) {
      const waitSec = Math.ceil((SUBMIT_COOLDOWN_MS - (now - lastSentAtRef.current)) / 1000);
      setErrorMsg(`Veuillez patienter ${waitSec} s avant d’envoyer un autre signalement.`);
      return;
    }

    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();

    if (trimmedSubject.length < 3) {
      setErrorMsg('Veuillez indiquer un court sujet (au moins 3 caractères).');
      return;
    }

    if (trimmedDescription.length < 10) {
      setErrorMsg('Veuillez décrire le dysfonctionnement (au moins 10 caractères).');
      return;
    }

    if (senderEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setErrorMsg('Veuillez saisir une adresse email valide ou laisser le champ vide.');
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('fallback');
      return;
    }

    setStatus('sending');

    try {
      const payload: Record<string, string> = {
        _subject: `[Atmosphere · ${category}] ${trimmedSubject}`,
        _template: 'table',
        _captcha: 'false',
        _honey: '',
        Catégorie: category,
        Sujet: trimmedSubject,
        Description: trimmedDescription,
      };

      if (senderEmail.trim()) {
        payload.email = senderEmail.trim();
        payload['Email de réponse'] = senderEmail.trim();
      }

      if (includeDiagnostics) {
        payload['Diagnostic technique'] = diagnosticsText;
      }

      const res = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json().catch(() => null);
      if (res.ok && result?.success !== 'false' && result?.success !== false) {
        lastSentAtRef.current = Date.now();
        setStatus('sent');
      } else {
        setStatus('fallback');
      }
    } catch {
      setStatus('fallback');
    }
  };

  if (status === 'sent' || status === 'fallback') {
    const isSent = status === 'sent';
    return (
      <div className="space-y-5">
        <div
          className={`flex items-start gap-3.5 p-4 rounded-2xl border ${
            isSent
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-700 dark:text-emerald-200'
              : 'bg-amber-500/10 border-amber-400/30 text-amber-800 dark:text-amber-200'
          }`}
        >
          {isSent ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-500 dark:text-emerald-400" />
          ) : (
            <CloudOff className="w-5 h-5 shrink-0 mt-0.5 text-amber-500 dark:text-amber-400" />
          )}
          <div className="text-sm leading-relaxed">
            <p className="font-semibold">
              {isSent
                ? 'Signalement envoyé avec succès'
                : 'Envoi automatique indisponible pour le moment'}
            </p>
            <p className="mt-1 opacity-90">
              {isSent ? (
                <>
                  Merci ! Votre rapport a été transmis à{' '}
                  <span className="font-medium underline underline-offset-2">{SUPPORT_EMAIL}</span>.
                  Vous pouvez aussi l’envoyer directement via votre messagerie ci-dessous si besoin.
                </>
              ) : (
                <>
                  Pas de souci : utilisez votre application mail ci-dessous pour envoyer le rapport
                  pré-rempli à{' '}
                  <span className="font-medium underline underline-offset-2">{SUPPORT_EMAIL}</span>,
                  ou copiez le texte en un clic.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors btn-keep-white"
          >
            <Mail className="w-4 h-4" />
            <span>Ouvrir dans mon email</span>
          </a>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium control text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Rapport copié' : 'Copier le rapport'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Nouveau signalement
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-4' : 'space-y-5'} noValidate>
      {/* Hidden honeypot field against automated spam */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="report-website">Ne pas remplir</label>
        <input
          id="report-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      {/* Category selection */}
      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
          Zone concernée
        </label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                  active
                    ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold shadow-sm'
                    : 'bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-sky-400/50 hover:text-sky-700 dark:hover:text-sky-200'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject & optional email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="report-subject"
            className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Sujet <span className="text-sky-500">*</span>
          </label>
          <input
            id="report-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={120}
            required
            placeholder="Ex. La carte ne s'affiche pas…"
            className="w-full h-11 px-3.5 rounded-xl bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 transition-all"
          />
        </div>

        <div>
          <label
            htmlFor="report-email"
            className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Votre email <span className="font-normal text-slate-400">(optionnel)</span>
          </label>
          <input
            id="report-email"
            type="email"
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            maxLength={150}
            placeholder="Pour recevoir une réponse"
            className="w-full h-11 px-3.5 rounded-xl bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 transition-all"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="report-description"
          className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
        >
          Description du dysfonctionnement <span className="text-sky-500">*</span>
        </label>
        <textarea
          id="report-description"
          rows={compact ? 3 : 4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          required
          placeholder="Expliquez ce qui se passe, ce que vous attendiez et comment reproduire le problème…"
          className="w-full p-3.5 rounded-xl bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 transition-all resize-y"
        />
      </div>

      {/* Diagnostics toggle */}
      <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={includeDiagnostics}
          onChange={(e) => setIncludeDiagnostics(e.target.checked)}
          className="mt-0.5 rounded border-slate-300 dark:border-white/20 text-sky-500 focus:ring-sky-400/40"
        />
        <span>
          Joindre le diagnostic technique (ville sélectionnée, thème, état réseau et navigateur)
          pour faciliter la correction.
        </span>
      </label>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-xl px-3.5 py-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Destinataire :{' '}
          <a
            href={mailtoHref}
            className="text-sky-600 dark:text-sky-400 hover:underline underline-offset-2 font-medium"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium control text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Via email</span>
          </a>

          <button
            type="submit"
            disabled={status === 'sending'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-display font-bold bg-gradient-to-r from-sky-400 to-sky-300 hover:from-sky-300 hover:to-sky-200 text-slate-950 shadow-lg shadow-sky-500/20 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
          >
            {status === 'sending' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Envoi…</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Envoyer le rapport</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
};

export const ReportIssueSection: React.FC = () => {
  return (
    <section id="support" className="py-16 sm:py-20 relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Support &amp; Amélioration continue
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight text-balance">
            Signaler un problème
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Vous avez remarqué un bug, une donnée inexacte ou un dysfonctionnement ? Envoyez-nous un
            rapport directement sur{' '}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-sky-600 dark:text-sky-400 font-medium hover:underline underline-offset-2"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-xl">
          <ReportIssueForm />
        </div>
      </div>
    </section>
  );
};

interface ReportIssueModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-white/15 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              Support Neurova Space
            </p>
            <h3
              id="report-modal-title"
              className="mt-1 text-xl font-display font-bold text-[#0c1e38] dark:text-slate-100"
            >
              Signaler un problème
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-9 h-9 rounded-xl control flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ReportIssueForm compact onClose={onClose} />
      </div>
    </div>
  );
};
