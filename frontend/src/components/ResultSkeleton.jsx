import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Globe, Loader2, Sparkles } from 'lucide-react';

const ANALYSIS_STEPS = [
  {
    id: 'clean',
    label: 'Membersihkan teks...',
    detail: 'Case folding, normalisasi tanda baca & filter stopword Indonesia',
    icon: Sparkles,
  },
  {
    id: 'ml',
    label: 'Menganalisis pola bahasa...',
    detail: 'Ekstraksi fitur TF-IDF (Word & Char N-Gram) + klasifikasi AI',
    icon: Cpu,
  },
  {
    id: 'fact',
    label: 'Memverifikasi fakta online...',
    detail: 'Mencocokkan klaim dengan TurnBackHoax & rujukan Google News',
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
    <section
      aria-live="polite"
      aria-label="Sedang menganalisis berita"
      className="animate-fade-in-up mt-7 overflow-hidden rounded-3xl border border-indigo-200/80 bg-white shadow-xl shadow-indigo-500/5 dark:border-indigo-500/30 dark:bg-slate-900 dark:shadow-none"
    >
      {/* Animated Pipeline Status Strip */}
      <div className="border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50/70 p-6 dark:border-slate-800 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-500/25">
              <Loader2 className="h-5 w-5 animate-spin" />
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

          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            Tahap {activeStep + 1} / {ANALYSIS_STEPS.length}
          </span>
        </div>

        {/* Stepper Pills */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {ANALYSIS_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isCompleted = idx < activeStep;
            const isCurrent = idx === activeStep;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition-all ${
                  isCurrent
                    ? 'border-indigo-300 bg-white font-semibold text-indigo-700 shadow-xs dark:border-indigo-500/50 dark:bg-slate-800 dark:text-indigo-300'
                    : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/70 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                      : 'border-slate-200/70 bg-slate-50/60 text-slate-400 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-500'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : isCurrent ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <StepIcon className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skeleton Preview Body */}
      <div className="animate-pulse space-y-6 p-6 sm:p-7">
        {/* Verdict & Gauge Skeleton */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-44 rounded-full bg-slate-100 dark:bg-slate-800/80" />
            </div>
            <div className="h-6 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full max-w-lg rounded-md bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="h-24 w-24 shrink-0 rounded-full border-8 border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900" />
        </div>

        {/* Confidence Bar Skeleton */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <div className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-12 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800" />
        </div>

        {/* Sub-cards Skeleton */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
            <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex flex-wrap gap-2">
              <div className="h-7 w-20 rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-7 w-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-7 w-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="h-7 w-28 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
          <div className="space-y-2.5 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
            <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-3 w-5/6 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </section>
  );
}
