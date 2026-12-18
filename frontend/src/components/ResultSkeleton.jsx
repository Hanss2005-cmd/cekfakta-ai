import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Globe, Loader2, Sparkles } from 'lucide-react';

const ANALYSIS_STEPS = [
  {
    id: 'clean',
    label: 'Membersihkan teks...',
    detail: 'Normalisasi tanda baca, stemming & filter stopword',
    icon: Sparkles,
  },
  {
    id: 'ml',
    label: 'Menganalisis pola bahasa...',
    detail: 'Ekstraksi TF-IDF & bobot fitur LinearSVC (XAI)',
    icon: Cpu,
  },
  {
    id: 'fact',
    label: 'Memverifikasi fakta online...',
    detail: 'Mencocokkan TurnBackHoax & Google News RSS',
    icon: Globe,
  },
];

export default function ResultSkeleton() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev < ANALYSIS_STEPS.length - 1 ? prev + 1 : prev));
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      aria-live="polite"
      aria-label="Sedang menganalisis berita"
      className="animate-fade-in-up space-y-4"
    >
      {/* Animated Pipeline Progress Card */}
      <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs dark:border-indigo-500/30 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {ANALYSIS_STEPS[activeStep].label}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ANALYSIS_STEPS[activeStep].detail}
              </p>
            </div>
          </div>

          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            {activeStep + 1}/{ANALYSIS_STEPS.length}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {ANALYSIS_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isCompleted = idx < activeStep;
            const isCurrent = idx === activeStep;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] transition-all ${
                  isCurrent
                    ? 'border-indigo-300 bg-indigo-50/70 font-semibold text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/70 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-500'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : isCurrent ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <StepIcon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Verdict Skeleton Card */}
      <section className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2.5">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-36 rounded-full bg-slate-100 dark:bg-slate-800/80" />
            </div>
            <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="h-20 w-20 shrink-0 rounded-full border-8 border-slate-100 dark:border-slate-800" />
        </div>

        <div className="mt-4 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800" />

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </section>

      {/* Synopsis & Clarification Skeleton Cards */}
      <section className="animate-pulse space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-3.5 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
      </section>

      <section className="animate-pulse space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-10 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </section>
    </div>
  );
}
