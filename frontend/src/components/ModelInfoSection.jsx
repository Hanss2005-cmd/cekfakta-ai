import {
  BookOpen,
  Cpu,
  Database,
  FileSearch,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Preprocessing Teks (NLP)',
    description:
      'Case folding, pembersihan URL, tag HTML, angka, tanda baca berlebih, normalisasi kata tidak baku, stemming, serta filter stopword Bahasa Indonesia.',
    icon: Sparkles,
    badge: 'text_cleaner.py',
  },
  {
    step: '02',
    title: 'Ekstraksi Fitur TF-IDF',
    description:
      'Menggunakan FeatureUnion dari Word TF-IDF (12.000 fitur, n-gram 1–3) dan Character TF-IDF (8.000 fitur, n-gram 3–5) dengan sublinear scaling.',
    icon: Layers,
    badge: '20.000 Fitur',
  },
  {
    step: '03',
    title: 'Klasifikasi & Explainable AI',
    description:
      'Membandingkan Multinomial Naive Bayes, Logistic Regression, dan Calibrated LinearSVC (80% latih / 20% uji) serta mengekstrak bobot fitur (coef_) tiap kata.',
    icon: Cpu,
    badge: 'LinearSVC + XAI',
  },
  {
    step: '04',
    title: 'Cek Fakta & Retraining',
    description:
      'Pencocokan klaim real-time ke TurnBackHoax.id & Google News RSS, didukung penyimpanan koreksi pengguna ke custom_feedback.csv untuk pelatihan ulang.',
    icon: Globe,
    badge: 'Hybrid + Continuous',
  },
];

const DATASET_SOURCES = [
  {
    name: 'TurnBackHoax (MAFINDO)',
    category: 'Label HOAKS (1)',
    role: 'Arsip klarifikasi disinformasi & berita palsu terverifikasi di Indonesia.',
    tone: 'rose',
  },
  {
    name: 'Kompas, Detik & Antara News',
    category: 'Label FAKTA (0)',
    role: 'Korpus pemberitaan faktual dari media arus utama nasional terpercaya.',
    tone: 'emerald',
  },
  {
    name: 'Feedback Pengguna (Backend)',
    category: 'Continuous Learning',
    role: 'Koreksi label pengguna tersimpan di backend/custom_feedback.csv untuk retrain langsung.',
    tone: 'indigo',
  },
];

export default function ModelInfoSection({ isOpen, metrics, onClose }) {
  if (!isOpen) return null;

  const totalData = metrics?.dataset_size
    ? metrics.dataset_size.toLocaleString('id-ID')
    : '23.762';
  const bestModel = metrics?.best_model || 'LinearSVC';
  const bestAcc =
    metrics?.best_model && metrics?.models?.[metrics.best_model]
      ? `${(metrics.models[metrics.best_model].accuracy * 100).toFixed(2)}%`
      : '97.96%';

  return (
    <section
      id="tentang-model"
      className="animate-fade-in-up mb-8 overflow-hidden rounded-3xl border border-indigo-200/80 bg-white shadow-xl shadow-indigo-500/5 transition-colors dark:border-indigo-500/25 dark:bg-slate-900 dark:shadow-none"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50/70 px-6 py-4 dark:border-slate-800/80 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/25">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
              Metodologi AI &amp; Sumber Dataset
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arsitektur sistem deteksi hoaks berbasis Natural Language Processing &amp; verifikasi faktual
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 sm:inline-flex dark:border-indigo-500/30 dark:bg-slate-800 dark:text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {bestModel} • Akurasi {bestAcc}
            </span>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel metodologi"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-8 p-6 sm:p-7">
        {/* 4-Step Pipeline Grid */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Alur Kerja Deteksi Berita
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-indigo-200 hover:bg-white hover:shadow-md hover:shadow-slate-200/40 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-500/40 dark:hover:bg-slate-900 dark:hover:shadow-none"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80 transition group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600 dark:bg-slate-900 dark:text-indigo-400 dark:ring-slate-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300 dark:text-slate-700">
                      {item.step}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>

                  <div className="mt-3 border-t border-slate-200/60 pt-2.5 dark:border-slate-800">
                    <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.badge}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Dataset Sources */}
        <div className="border-t border-slate-100 pt-6 dark:border-slate-800">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Sumber Dataset Pelatihan ({totalData} Artikel Bersih)
              </h3>
            </div>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Stratified Split 80% Latih / 20% Uji (random_state=42)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {DATASET_SOURCES.map((src) => {
              const badgeCls =
                src.tone === 'rose'
                  ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                  : src.tone === 'emerald'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';

              return (
                <div
                  key={src.name}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeCls}`}
                  >
                    {src.category}
                  </span>
                  <h4 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                    {src.name}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {src.role}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
