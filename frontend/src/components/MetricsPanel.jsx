import { useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';

const METRIC_OPTIONS = [
  { key: 'f1_score', label: 'F1-Score' },
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'precision', label: 'Precision' },
  { key: 'recall', label: 'Recall' },
];

function MetricBar({ label, value, highlight = false }) {
  const pct = Math.min(100, Math.max(0, (Number(value) || 0) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span
          className={`font-mono font-semibold ${
            highlight
              ? 'text-indigo-700 dark:text-indigo-300'
              : 'text-slate-800 dark:text-slate-200'
          }`}
        >
          {pct.toFixed(2)}%
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            highlight
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-500'
              : 'bg-slate-400 dark:bg-slate-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function MetricsPanel({
  isOpen,
  metrics,
  loading,
  error,
  retraining = false,
  retrainNotice = null,
  onRetry,
  onRetrain,
  onClearNotice,
  onClose,
}) {
  const [selectedModel, setSelectedModel] = useState(null);
  const [chartMetric, setChartMetric] = useState('f1_score');

  if (!isOpen) return null;

  const modelEntries = metrics?.models ? Object.entries(metrics.models) : [];
  const activeModelName =
    selectedModel && metrics?.models?.[selectedModel]
      ? selectedModel
      : metrics?.best_model || modelEntries[0]?.[0];
  const activeModelData = activeModelName ? metrics?.models?.[activeModelName] : null;
  const cm = activeModelData?.confusion_matrix ||
    metrics?.best_confusion_matrix?.matrix || [
      [0, 0],
      [0, 0],
    ];
  const cmTotal = cm[0][0] + cm[0][1] + cm[1][0] + cm[1][1] || 1;

  const bestF1 =
    metrics?.best_model && metrics?.models?.[metrics.best_model]
      ? (metrics.models[metrics.best_model].f1_score * 100).toFixed(2)
      : null;

  const feedbackTotal = Number(metrics?.feedback_total ?? 0);
  const pendingFeedback = Number(metrics?.pending_feedback_count ?? 0);
  const activeMetricLabel =
    METRIC_OPTIONS.find((opt) => opt.key === chartMetric)?.label || 'F1-Score';

  return (
    <section className="animate-fade-in-up mb-8 overflow-hidden rounded-3xl border border-indigo-200/80 bg-white shadow-xl shadow-indigo-500/5 dark:border-indigo-500/25 dark:bg-slate-900 dark:shadow-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50/70 px-6 py-4 dark:border-slate-800 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/25">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
              Dashboard Evaluasi &amp; Continuous Learning
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Perbandingan 3 model Machine Learning, Confusion Matrix 2×2 &amp; Pelatihan Ulang (Retrain)
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel performa model"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-6">
        {loading && !metrics && (
          <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
            Memuat data evaluasi model dari server...
          </div>
        )}

        {error && !loading && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </button>
          </div>
        )}

        {metrics && (
          <div className="space-y-6">
            {/* Continuous Learning & Retrain Bar */}
            <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 p-4 sm:p-5 dark:border-indigo-500/30 dark:from-indigo-950/40 dark:via-slate-900 dark:to-emerald-950/20">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Continuous Learning (Feedback Pengguna)
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          pendingFeedback > 0
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {pendingFeedback} feedback baru
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Total terkumpul:{' '}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {feedbackTotal}
                      </strong>{' '}
                      koreksi di <code className="font-mono">backend/custom_feedback.csv</code>.
                      Latih ulang untuk menggabungkan feedback dan langsung memperbarui model aktif di memori.
                    </p>
                  </div>
                </div>

                {onRetrain && (
                  <button
                    type="button"
                    disabled={retraining}
                    onClick={onRetrain}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-65 sm:text-sm"
                  >
                    {retraining ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sedang melatih ulang model...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        Latih Ulang Model (Retrain)
                      </>
                    )}
                  </button>
                )}
              </div>

              {retrainNotice && (
                <div
                  className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    retrainNotice.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {retrainNotice.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    {retrainNotice.text}
                  </span>
                  {onClearNotice && (
                    <button
                      type="button"
                      onClick={onClearNotice}
                      aria-label="Tutup notifikasi"
                      className="rounded-md p-0.5 opacity-70 hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Database className="h-3 w-3" />
                  Total Dataset
                </span>
                <p className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {metrics.dataset_size?.toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Artikel berita ID
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Data Latih (80%)
                </span>
                <p className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {metrics.train_size?.toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Training split
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Data Uji (20%)
                </span>
                <p className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {metrics.test_size?.toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Testing evaluation
                </span>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  <Award className="h-3.5 w-3.5" />
                  Model Aktif
                </span>
                <p className="mt-1 truncate font-mono text-xl font-extrabold text-indigo-700 dark:text-indigo-200">
                  {metrics.best_model}
                </p>
                <span className="font-mono text-[11px] font-semibold text-indigo-600/80 dark:text-indigo-300/80">
                  {bestF1 ? `F1-Score ${bestF1}%` : 'Terbaik otomatis'}
                </span>
              </div>
            </div>

            {/* Visual Bar Chart Comparison Across 3 Models */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Grafik Perbandingan 3 Model —{' '}
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {activeMetricLabel}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih metrik evaluasi untuk membandingkan performa tiap algoritma
                  </p>
                </div>

                <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                  {METRIC_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setChartMetric(opt.key)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        chartMetric === opt.key
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5">
                {modelEntries.map(([name, m]) => {
                  const isBest = metrics.best_model === name;
                  const pct = Math.min(100, Math.max(0, (Number(m[chartMetric]) || 0) * 100));
                  return (
                    <div key={`chart-${name}`} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {name}
                          </span>
                          {isBest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                              <Award className="h-2.5 w-2.5" />
                              Model Aktif
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-mono text-sm font-extrabold ${
                            isBest
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {pct.toFixed(2)}%
                        </span>
                      </div>

                      <div className="h-4 w-full overflow-hidden rounded-lg bg-slate-200/80 dark:bg-slate-800">
                        <div
                          className={`flex h-full items-center justify-end rounded-lg pr-2 transition-all duration-500 ${
                            isBest
                              ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500'
                              : 'bg-slate-400 dark:bg-slate-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed 3 Model Cards (Click to switch Confusion Matrix) */}
            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rincian Metrik Algoritma (Klik kartu untuk memilih Confusion Matrix)
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {modelEntries.map(([name, m]) => {
                  const isBest = metrics.best_model === name;
                  const isSelected = activeModelName === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedModel(name)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {name}
                        </span>
                        {isBest && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Terbaik
                          </span>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        <MetricBar label="Accuracy" value={m.accuracy} highlight={isBest} />
                        <MetricBar label="Precision" value={m.precision} />
                        <MetricBar label="Recall" value={m.recall} />
                        <MetricBar label="F1-Score" value={m.f1_score} highlight={isBest} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive 2x2 Confusion Matrix Matrix Table Grid */}
            {activeModelData && (
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Confusion Matrix 2×2 —{' '}
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">
                        {activeModelName}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Aktual (Baris) vs Prediksi (Kolom) pada {cmTotal.toLocaleString('id-ID')} data uji
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Prediksi Benar (TN / TP)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      Prediksi Salah (FP / FN)
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[460px]">
                    {/* Column Headers */}
                    <div className="mb-2 grid grid-cols-[120px_1fr_1fr] gap-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <div className="flex items-center justify-center rounded-lg bg-slate-100/80 py-2 text-[10px] dark:bg-slate-900">
                        Aktual \ Prediksi
                      </div>
                      <div className="rounded-lg bg-emerald-50 py-2 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        Prediksi: FAKTA (0)
                      </div>
                      <div className="rounded-lg bg-rose-50 py-2 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                        Prediksi: HOAKS (1)
                      </div>
                    </div>

                    {/* Row 1: Aktual FAKTA */}
                    <div className="mb-3 grid grid-cols-[120px_1fr_1fr] gap-3">
                      <div className="flex flex-col items-center justify-center rounded-xl bg-emerald-50/80 p-3 text-center text-xs font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <span>Aktual</span>
                        <span className="mt-0.5 font-mono text-[11px]">FAKTA (0)</span>
                      </div>

                      {/* TN */}
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 transition hover:shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/15">
                        <div className="flex items-center justify-between">
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            TN • BENAR
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            {((cm[0][0] / cmTotal) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-950 dark:text-emerald-100">
                          {cm[0][0].toLocaleString('id-ID')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-800/85 dark:text-emerald-200/85">
                          Fakta tepat terdeteksi sebagai Fakta
                        </p>
                      </div>

                      {/* FP */}
                      <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 transition hover:shadow-sm dark:border-amber-500/30 dark:bg-amber-500/15">
                        <div className="flex items-center justify-between">
                          <span className="rounded-md bg-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            FP • SALAH
                          </span>
                          <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                            {((cm[0][1] / cmTotal) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-extrabold text-amber-950 dark:text-amber-100">
                          {cm[0][1].toLocaleString('id-ID')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-amber-800/85 dark:text-amber-200/85">
                          Fakta keliru ditandai sebagai Hoaks
                        </p>
                      </div>
                    </div>

                    {/* Row 2: Aktual HOAKS */}
                    <div className="grid grid-cols-[120px_1fr_1fr] gap-3">
                      <div className="flex flex-col items-center justify-center rounded-xl bg-rose-50/80 p-3 text-center text-xs font-bold text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">
                        <span>Aktual</span>
                        <span className="mt-0.5 font-mono text-[11px]">HOAKS (1)</span>
                      </div>

                      {/* FN */}
                      <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-4 transition hover:shadow-sm dark:border-rose-500/30 dark:bg-rose-500/15">
                        <div className="flex items-center justify-between">
                          <span className="rounded-md bg-rose-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            FN • LOLOS
                          </span>
                          <span className="font-mono text-xs font-bold text-rose-700 dark:text-rose-300">
                            {((cm[1][0] / cmTotal) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-extrabold text-rose-950 dark:text-rose-100">
                          {cm[1][0].toLocaleString('id-ID')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-rose-800/85 dark:text-rose-200/85">
                          Hoaks lolos sebagai Fakta
                        </p>
                      </div>

                      {/* TP */}
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 transition hover:shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/15">
                        <div className="flex items-center justify-between">
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            TP • BENAR
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            {((cm[1][1] / cmTotal) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-950 dark:text-emerald-100">
                          {cm[1][1].toLocaleString('id-ID')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-800/85 dark:text-emerald-200/85">
                          Hoaks tepat terdeteksi sebagai Hoaks
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
