import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Highlighter,
  HelpCircle,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Tag,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

function ConfidenceGauge({ value, isHoax }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          className={
            isHoax
              ? 'stroke-rose-200/75 dark:stroke-rose-950/80'
              : 'stroke-emerald-200/75 dark:stroke-emerald-950/80'
          }
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={`transition-all duration-700 ease-out ${
            isHoax
              ? 'stroke-rose-600 dark:stroke-rose-500'
              : 'stroke-emerald-600 dark:stroke-emerald-500'
          }`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-mono text-lg font-extrabold leading-none ${
            isHoax
              ? 'text-rose-700 dark:text-rose-400'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {clamped.toFixed(1)}%
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Keyakinan
        </span>
      </div>
    </div>
  );
}

function HighlightedToken({ segment }) {
  const isHoaxToken = segment.direction === 'hoax';
  const signedScore =
    typeof segment.score === 'number'
      ? `${segment.score > 0 ? '+' : ''}${segment.score.toFixed(3)}`
      : null;
  const signedWeight =
    typeof segment.weight === 'number'
      ? `${segment.weight > 0 ? '+' : ''}${segment.weight.toFixed(3)}`
      : null;

  return (
    <span className="group/tok relative inline-block">
      <mark
        tabIndex={0}
        className={`cursor-help rounded-md px-1 py-0.5 font-semibold transition focus:outline-none focus:ring-2 ${
          isHoaxToken
            ? 'bg-rose-500/20 text-rose-900 ring-1 ring-rose-400/40 hover:bg-rose-500/30 focus:ring-rose-500 dark:bg-rose-500/25 dark:text-rose-200 dark:ring-rose-400/35'
            : 'bg-emerald-500/20 text-emerald-900 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30 focus:ring-emerald-500 dark:bg-emerald-500/25 dark:text-emerald-200 dark:ring-emerald-400/35'
        }`}
      >
        {segment.text}
      </mark>

      {/* Hover / Focus Tooltip */}
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[220px] -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-[11px] text-white opacity-0 shadow-lg transition-all duration-150 group-hover/tok:visible group-hover/tok:opacity-100 group-focus-within/tok:visible group-focus-within/tok:opacity-100 dark:border-slate-600 dark:bg-slate-800"
      >
        <span className="flex items-center justify-between gap-2 font-bold">
          <span className={isHoaxToken ? 'text-rose-400' : 'text-emerald-400'}>
            {isHoaxToken ? 'Indikasi HOAKS' : 'Indikasi FAKTA'}
          </span>
          {signedScore && (
            <span className="font-mono text-slate-200">{signedScore}</span>
          )}
        </span>
        {segment.feature && (
          <span className="mt-1 block text-slate-300">
            Fitur: <span className="font-mono text-white">{segment.feature}</span>
          </span>
        )}
        {signedWeight && (
          <span className="block text-slate-400">
            Bobot coef_: <span className="font-mono text-slate-200">{signedWeight}</span>
          </span>
        )}
      </span>
    </span>
  );
}

export default function ResultCard({
  result,
  canSubmitFeedback = false,
  onSubmitFeedback,
}) {
  const [copiedPreview, setCopiedPreview] = useState(false);
  const [feedbackState, setFeedbackState] = useState('idle'); // 'idle' | 'submitting' | 'saved' | 'error'
  const [feedbackMsg, setFeedbackMsg] = useState('');

  if (!result) return null;

  const isHoax = result.label === 'HOAKS';
  const confidenceValue = Math.min(100, Math.max(0, Number(result.confidence) || 0));
  const mlConfidence =
    result.ml_confidence !== undefined ? Number(result.ml_confidence) : null;
  const factCheck = result.fact_check;

  const annotatedSegments = Array.isArray(result.annotated_segments)
    ? result.annotated_segments
    : [];
  const highlightedTokens = Array.isArray(result.highlighted_tokens)
    ? result.highlighted_tokens
    : [];
  const featureContributions = Array.isArray(result.feature_contributions)
    ? result.feature_contributions
    : [];

  const hoaxFeatures = featureContributions
    .filter((f) => f.direction === 'hoax')
    .slice(0, 5);
  const faktaFeatures = featureContributions
    .filter((f) => f.direction === 'fakta')
    .slice(0, 5);

  const getStatusBadge = (status) => {
    if (status === 'TERVERIFIKASI_HOAKS') {
      return {
        text: 'Terverifikasi Hoaks (Cek Fakta)',
        cls: 'border-rose-200 bg-rose-100/90 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
        dot: 'bg-rose-500',
      };
    }
    if (status === 'TERVERIFIKASI_FAKTA') {
      return {
        text: 'Terkonfirmasi Media Kredibel',
        cls: 'border-emerald-200 bg-emerald-100/90 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
        dot: 'bg-emerald-500',
      };
    }
    return {
      text: 'Mengandalkan Analisis Pola AI',
      cls: 'border-amber-200 bg-amber-100/90 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
      dot: 'bg-amber-500',
    };
  };

  const getTierInfo = (tier) => {
    if (tier === 'trusted') {
      return {
        label: 'Media Terverifikasi',
        cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    }
    if (tier === 'fact_checker') {
      return {
        label: 'Portal Cek Fakta',
        cls: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
      };
    }
    return {
      label: 'Belum Terverifikasi',
      cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    };
  };

  const fcBadge = factCheck ? getStatusBadge(factCheck.status) : null;

  const handleCopyCleaned = async () => {
    if (!result.cleaned_preview) return;
    try {
      await navigator.clipboard.writeText(result.cleaned_preview);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFeedbackClick = async (labelValue) => {
    if (!onSubmitFeedback || feedbackState === 'submitting') return;
    setFeedbackState('submitting');
    setFeedbackMsg('');
    try {
      const res = await onSubmitFeedback(labelValue);
      setFeedbackState('saved');
      setFeedbackMsg(
        res?.message ||
          `Feedback koreksi sebagai ${labelValue === 1 ? 'HOAKS' : 'FAKTA'} berhasil disimpan.`
      );
    } catch (err) {
      setFeedbackState('error');
      setFeedbackMsg(err?.message || 'Gagal menyimpan feedback.');
    }
  };

  return (
    <section
      className={`animate-fade-in-up mt-7 overflow-hidden rounded-3xl border-2 bg-white shadow-xl transition-all dark:bg-slate-900 ${
        isHoax
          ? 'border-rose-400/90 shadow-rose-500/10 dark:border-rose-500/60 dark:shadow-none'
          : 'border-emerald-400/90 shadow-emerald-500/10 dark:border-emerald-500/60 dark:shadow-none'
      }`}
    >
      {/* Hero Verdict Banner */}
      <div
        className={`relative border-b p-6 sm:p-7 ${
          isHoax
            ? 'border-rose-200/80 bg-gradient-to-br from-rose-50 via-rose-50/50 to-white dark:border-rose-500/20 dark:from-rose-950/60 dark:via-rose-950/25 dark:to-slate-900'
            : 'border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-white dark:border-emerald-500/20 dark:from-emerald-950/60 dark:via-emerald-950/25 dark:to-slate-900'
        }`}
      >
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-sm font-extrabold tracking-wider text-white shadow-sm ${
                  isHoax
                    ? 'bg-rose-600 shadow-rose-600/30'
                    : 'bg-emerald-600 shadow-emerald-600/30'
                }`}
              >
                {isHoax ? (
                  <ShieldAlert className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.5} />
                )}
                {isHoax ? 'HOAKS' : 'FAKTA / VALID'}
              </span>

              {fcBadge && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${fcBadge.cls}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${fcBadge.dot}`} />
                  {fcBadge.text}
                </span>
              )}
            </div>

            <div>
              <h3
                className={`text-xl font-extrabold tracking-tight sm:text-2xl ${
                  isHoax
                    ? 'text-rose-950 dark:text-rose-100'
                    : 'text-emerald-950 dark:text-emerald-100'
                }`}
              >
                {isHoax
                  ? 'Berita Terindikasi Mengandung Hoaks'
                  : 'Berita Terindikasi Valid / Fakta'}
              </h3>
              <p
                className={`mt-1 text-sm ${
                  isHoax
                    ? 'text-rose-800/85 dark:text-rose-200/80'
                    : 'text-emerald-800/85 dark:text-emerald-200/80'
                }`}
              >
                {isHoax
                  ? 'Pola bahasa atau rujukan cek fakta menunjukkan indikasi kuat disinformasi. Pastikan melakukan verifikasi ulang sebelum menyebarkan.'
                  : 'Pola bahasa dan/atau rujukan media konsisten dengan pemberitaan faktual. Tetap rujuk kanal informasi resmi terkait.'}
              </p>
            </div>
          </div>

          <ConfidenceGauge value={confidenceValue} isHoax={isHoax} />
        </div>

        {/* Horizontal Confidence Score Progress Bar */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Tingkat Keyakinan Model (Confidence Score)
            </span>
            <span
              className={`font-mono font-bold ${
                isHoax
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {confidenceValue.toFixed(2)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-slate-200/80 dark:bg-slate-950/70 dark:ring-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                isHoax
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600'
                  : 'bg-gradient-to-r from-emerald-500 to-emerald-600'
              }`}
              style={{ width: `${confidenceValue}%` }}
            />
          </div>
        </div>

        {/* 3-Column Score Breakdown Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/85">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Skor Akhir Gabungan
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className={`text-sm font-extrabold ${
                  isHoax
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {result.label}
              </span>
              <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                {confidenceValue.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/85">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pola Bahasa AI (ML)
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className={`text-sm font-extrabold ${
                  result.ml_label === 'HOAKS'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {result.ml_label || result.label}
              </span>
              <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                {mlConfidence !== null
                  ? `${mlConfidence.toFixed(2)}%`
                  : `${confidenceValue.toFixed(2)}%`}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/85">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Rujukan Cek Fakta
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Sumber Ditemukan
              </span>
              <span className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">
                {factCheck?.sources?.length ?? 0} rujukan
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Structured Detail Sub-Cards */}
      <div className="space-y-6 p-6 sm:p-7">
        {/* Sinopsis Berita & Klarifikasi / Validasi */}
        {(result.synopsis || result.clarification) && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Sinopsis Berita */}
            {result.synopsis && (
              <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                        Sinopsis Berita
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Inti ringkasan artikel yang dianalisis
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-indigo-200/80 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300">
                    Ekstraktif TF-IDF
                  </span>
                </div>

                <p className="mt-4 flex-1 rounded-xl border border-slate-200/70 bg-white p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  {result.synopsis}
                </p>
              </div>
            )}

            {/* Klarifikasi & Kalimat Validasi */}
            {result.clarification && (
              <div
                className={`flex flex-col rounded-2xl border p-5 ${
                  isHoax
                    ? 'border-rose-200/90 bg-rose-50/55 dark:border-rose-500/30 dark:bg-rose-950/25'
                    : 'border-emerald-200/90 bg-emerald-50/55 dark:border-emerald-500/30 dark:bg-emerald-950/25'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                        isHoax
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                          : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                      }`}
                    >
                      {isHoax ? (
                        <ShieldAlert className="h-4 w-4" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <h4
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isHoax
                            ? 'text-rose-900 dark:text-rose-200'
                            : 'text-emerald-900 dark:text-emerald-200'
                        }`}
                      >
                        Klarifikasi &amp; Kalimat Validasi
                      </h4>
                      <p
                        className={`text-[11px] ${
                          isHoax
                            ? 'text-rose-700/80 dark:text-rose-300/80'
                            : 'text-emerald-700/80 dark:text-emerald-300/80'
                        }`}
                      >
                        Dasar alasan keputusan model &amp; verifikasi
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isHoax
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isHoax ? 'Klarifikasi Hoaks' : 'Validasi Fakta'}
                  </span>
                </div>

                {result.clarification.summary && (
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                    {result.clarification.summary}
                  </p>
                )}

                {Array.isArray(result.clarification.points) &&
                  result.clarification.points.length > 0 && (
                    <ul className="mt-3.5 space-y-2">
                      {result.clarification.points.map((point, idx) => {
                        const colonIndex = point.indexOf(':');
                        const hasHeading = colonIndex > 0 && colonIndex < 36;
                        const heading = hasHeading
                          ? point.slice(0, colonIndex + 1)
                          : null;
                        const body = hasHeading
                          ? point.slice(colonIndex + 1).trim()
                          : point;

                        return (
                          <li
                            key={`clarify-${idx}`}
                            className={`flex items-start gap-2.5 rounded-xl border bg-white/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/90 dark:text-slate-300 ${
                              isHoax
                                ? 'border-rose-200/70 dark:border-rose-500/20'
                                : 'border-emerald-200/70 dark:border-emerald-500/20'
                            }`}
                          >
                            {isHoax ? (
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                            ) : (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            )}
                            <span>
                              {heading && (
                                <strong className="font-bold text-slate-900 dark:text-white">
                                  {heading}{' '}
                                </strong>
                              )}
                              {body}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
              </div>
            )}
          </div>
        )}

        {/* Explainable AI: Highlighted Trigger Words Directly in News Text */}
        {annotatedSegments.length > 0 && (
          <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/40 to-white p-5 dark:border-indigo-500/25 dark:from-indigo-950/25 dark:to-slate-950/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                  <Highlighter className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Sorotan Kata Pemicu di Teks Berita (Explainable AI)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Arahkan kursor (hover) ke kata yang disorot untuk melihat skor bobot fitur model
                  </p>
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Merah = Indikasi Hoaks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Hijau = Indikasi Fakta
                </span>
              </div>
            </div>

            {/* Highlighted Text Passage */}
            <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-8 text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {annotatedSegments.map((seg, idx) =>
                seg.direction === 'hoax' || seg.direction === 'fakta' ? (
                  <HighlightedToken key={`${idx}-${seg.text}`} segment={seg} />
                ) : (
                  <span key={`${idx}-txt`}>{seg.text}</span>
                )
              )}
            </div>

            {/* Feature Weight Breakdown Pills */}
            {(hoaxFeatures.length > 0 || faktaFeatures.length > 0) && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-3 dark:border-rose-500/20 dark:bg-rose-950/20">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Pendorong Skor Hoaks ({hoaxFeatures.length})
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {hoaxFeatures.length > 0 ? (
                      hoaxFeatures.map((item) => (
                        <span
                          key={`hoax-${item.word}`}
                          title={`Bobot coef_: ${item.weight > 0 ? '+' : ''}${item.weight}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300"
                        >
                          <span>{item.word}</span>
                          <span className="font-mono text-[10px] text-rose-500 dark:text-rose-400">
                            +{item.score.toFixed(2)}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        Tidak ada pemicu hoaks dominan
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 dark:border-emerald-500/20 dark:bg-emerald-950/20">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Pendorong Skor Fakta ({faktaFeatures.length})
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {faktaFeatures.length > 0 ? (
                      faktaFeatures.map((item) => (
                        <span
                          key={`fakta-${item.word}`}
                          title={`Bobot coef_: ${item.weight}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300"
                        >
                          <span>{item.word}</span>
                          <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                            {item.score.toFixed(2)}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        Tidak ada pemicu fakta dominan
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {highlightedTokens.length === 0 && (
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                Tidak ada kata tunggal dengan kontribusi di atas ambang sorotan; prediksi mengandalkan kombinasi fitur karakter &amp; pola kalimat.
              </p>
            )}
          </div>
        )}

        {/* Real-Time Fact-Check Sub-Card */}
        {factCheck && (
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                  <Globe className="h-4 w-4" />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Hasil Verifikasi Fakta Real-Time
                </h4>
              </div>

              {factCheck.query && (
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  Kueri: &ldquo;{factCheck.query}&rdquo;
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {factCheck.summary}
            </p>

            {factCheck.domain_credibility && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  Domain Sumber:
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                  {factCheck.domain_credibility.domain}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    getTierInfo(factCheck.domain_credibility.tier).cls
                  }`}
                >
                  {getTierInfo(factCheck.domain_credibility.tier).label}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  — {factCheck.domain_credibility.note}
                </span>
              </div>
            )}

            {factCheck.sources && factCheck.sources.length > 0 && (
              <div className="mt-4 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                <p className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Rujukan Berita &amp; Artikel Cek Fakta Terkait:
                </p>
                <ul className="space-y-2">
                  {factCheck.sources.map((src, idx) => (
                    <li
                      key={`${src.url}-${idx}`}
                      className="group flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-3 transition hover:border-indigo-300 hover:shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
                    >
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1.5 text-xs font-semibold leading-snug text-indigo-700 group-hover:text-indigo-600 group-hover:underline sm:text-sm dark:text-indigo-400 dark:group-hover:text-indigo-300"
                      >
                        <span>{src.title}</span>
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:opacity-100" />
                      </a>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {src.source}
                        </span>
                        {typeof src.overlap === 'number' && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            {Math.round(src.overlap * 100)}% cocok
                          </span>
                        )}
                        {src.is_debunk && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            Klarifikasi Hoaks
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Keywords + Preprocessed Text 2-Column Sub-Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Top 5 TF-IDF Keywords */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                <Tag className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  5 Kata Kunci Utama (TF-IDF)
                </h4>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Fitur kata dengan bobot frekuensi tertinggi
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {result.keywords && result.keywords.length > 0 ? (
                result.keywords.map((kw, idx) => (
                  <span
                    key={`${kw}-${idx}`}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      isHoax
                        ? 'border-rose-200 bg-rose-50/80 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                        : 'border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold opacity-60">
                      #{idx + 1}
                    </span>
                    {kw}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Tidak ada kata kunci signifikan terdeteksi.
                </span>
              )}
            </div>
          </div>

          {/* Preprocessed Text Preview */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Hasil Preprocessing Teks
                  </h4>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Case folding, stemming &amp; filter stopword
                  </p>
                </div>
              </div>

              {result.cleaned_preview && (
                <button
                  type="button"
                  onClick={handleCopyCleaned}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {copiedPreview ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Salin
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="rounded-xl bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              {result.cleaned_preview}
              {result.cleaned_preview?.length >= 200 ? '...' : ''}
            </p>
          </div>
        </div>

        {/* Continuous Learning Feedback Box (POST /feedback with 0 = Fakta, 1 = Hoaks) */}
        {canSubmitFeedback && onSubmitFeedback && (
          <div className="flex flex-col items-start justify-between gap-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div className="text-xs">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Prediksi Kurang Tepat?
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {feedbackState === 'saved' ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {feedbackMsg}
                    </span>
                  ) : feedbackState === 'error' ? (
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {feedbackMsg}
                    </span>
                  ) : (
                    'Bantu model belajar dari koreksi Anda. Data akan disimpan ke custom_feedback.csv untuk pelatihan ulang.'
                  )}
                </p>
              </div>
            </div>

            {feedbackState !== 'saved' && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={feedbackState === 'submitting'}
                  onClick={() => handleFeedbackClick(0)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
                >
                  {feedbackState === 'submitting' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ThumbsUp className="h-3.5 w-3.5" />
                  )}
                  Tandai sebagai Fakta
                </button>
                <button
                  type="button"
                  disabled={feedbackState === 'submitting'}
                  onClick={() => handleFeedbackClick(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-500/15"
                >
                  {feedbackState === 'submitting' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ThumbsDown className="h-3.5 w-3.5" />
                  )}
                  Tandai sebagai Hoaks
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
