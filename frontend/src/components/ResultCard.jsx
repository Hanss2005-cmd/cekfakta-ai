import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  HelpCircle,
  Highlighter,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

function ConfidenceGauge({ value, isHoax }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 92 92">
        <circle
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          strokeWidth="7"
          className={
            isHoax
              ? 'stroke-rose-100 dark:stroke-rose-950'
              : 'stroke-emerald-100 dark:stroke-emerald-950'
          }
        />
        <circle
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          strokeWidth="7"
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
          className={`font-mono text-base font-extrabold leading-none ${
            isHoax
              ? 'text-rose-700 dark:text-rose-400'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {clamped.toFixed(1)}%
        </span>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Keyakinan
        </span>
      </div>
    </div>
  );
}

function EmptyResultState() {
  return (
    <section className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400">
        <ShieldCheck className="h-7 w-7" />
      </div>

      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        Hasil Analisis &amp; Verifikasi
      </h2>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
        Tempel teks berita atau masukkan tautan artikel di panel kiri, lalu klik{' '}
        <strong className="font-semibold text-slate-700 dark:text-slate-200">
          Analisis Berita
        </strong>{' '}
        untuk memulai pengecekan.
      </p>

      <div className="mt-7 grid w-full max-w-md grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <Highlighter className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            Explainable AI
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Sorotan kata pemicu inline + bobot model
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            Sinopsis TF-IDF
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Ringkasan inti berita &amp; poin validasi
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <Globe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            Cek Fakta Live
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Rujukan TurnBackHoax &amp; Google News
          </p>
        </div>
      </div>

      <div className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <Sparkles className="h-3 w-3 text-indigo-500" />
        Tips: Coba klik tombol Contoh Fakta / Contoh Hoaks di panel kiri
      </div>
    </section>
  );
}

export default function ResultCard({
  result,
  canSubmitFeedback = false,
  onSubmitFeedback,
}) {
  const [feedbackState, setFeedbackState] = useState('idle'); // 'idle' | 'submitting' | 'saved' | 'error'
  const [feedbackMsg, setFeedbackMsg] = useState('');

  if (!result) {
    return <EmptyResultState />;
  }

  const isHoax = result.label === 'HOAKS';
  const confidenceValue = Math.min(100, Math.max(0, Number(result.confidence) || 0));
  const mlConfidence =
    result.ml_confidence !== undefined ? Number(result.ml_confidence) : null;
  const factCheck = result.fact_check;

  const getStatusBadge = (status) => {
    if (status === 'TERVERIFIKASI_HOAKS') {
      return {
        text: 'Terverifikasi Hoaks (Cek Fakta)',
        cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
        dot: 'bg-rose-500',
      };
    }
    if (status === 'TERVERIFIKASI_FAKTA') {
      return {
        text: 'Terkonfirmasi Media Kredibel',
        cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
        dot: 'bg-emerald-500',
      };
    }
    return {
      text: 'Mengandalkan Pola Bahasa AI',
      cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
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
    <div className="animate-fade-in-up space-y-4">
      {/* 1. KARTU VONIS UTAMA */}
      <section
        className={`overflow-hidden rounded-2xl border bg-white p-5 shadow-xs dark:bg-slate-900 ${
          isHoax
            ? 'border-rose-300 dark:border-rose-500/50'
            : 'border-emerald-300 dark:border-emerald-500/50'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-extrabold tracking-wider text-white ${
                  isHoax ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
              >
                {isHoax ? (
                  <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2.5} />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.5} />
                )}
                {isHoax ? 'HOAKS' : 'FAKTA / VALID'}
              </span>

              {fcBadge && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${fcBadge.cls}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${fcBadge.dot}`} />
                  {fcBadge.text}
                </span>
              )}
            </div>

            <div>
              <h2
                className={`text-lg font-extrabold tracking-tight sm:text-xl ${
                  isHoax
                    ? 'text-rose-950 dark:text-rose-100'
                    : 'text-emerald-950 dark:text-emerald-100'
                }`}
              >
                {isHoax
                  ? 'Terindikasi Berita Hoaks'
                  : 'Terindikasi Berita Fakta / Valid'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {isHoax
                  ? 'Pola bahasa AI atau rujukan cek fakta menunjukkan indikasi disinformasi.'
                  : 'Pola bahasa AI dan/atau rujukan media konsisten dengan informasi faktual.'}
              </p>
            </div>
          </div>

          <ConfidenceGauge value={confidenceValue} isHoax={isHoax} />
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                isHoax ? 'bg-rose-600' : 'bg-emerald-600'
              }`}
              style={{ width: `${confidenceValue}%` }}
            />
          </div>
        </div>

        {/* 3 Compact Metric Summaries */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Skor Gabungan
            </span>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                className={`text-xs font-extrabold ${
                  isHoax
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {result.label}
              </span>
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                {confidenceValue.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pola Bahasa AI
            </span>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                className={`text-xs font-extrabold ${
                  result.ml_label === 'HOAKS'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {result.ml_label || result.label}
              </span>
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                {mlConfidence !== null
                  ? `${mlConfidence.toFixed(2)}%`
                  : `${confidenceValue.toFixed(2)}%`}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Rujukan Cek Fakta
            </span>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Sumber
              </span>
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {factCheck?.sources?.length ?? 0} rujukan
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KARTU SINOPSIS BERITA (EKSTRAKTIF TF-IDF) */}
      {result.synopsis && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <BookOpen className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Sinopsis Berita
              </h3>
            </div>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Ekstraktif TF-IDF
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {result.synopsis}
          </p>
        </section>
      )}

      {/* 3. KARTU KLARIFIKASI & KALIMAT VALIDASI */}
      {result.clarification && (
        <section
          className={`rounded-2xl border p-5 shadow-xs ${
            isHoax
              ? 'border-rose-200 bg-rose-50/45 dark:border-rose-500/25 dark:bg-rose-950/20'
              : 'border-emerald-200 bg-emerald-50/45 dark:border-emerald-500/25 dark:bg-emerald-950/20'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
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
              <h3
                className={`text-xs font-bold uppercase tracking-wider ${
                  isHoax
                    ? 'text-rose-900 dark:text-rose-200'
                    : 'text-emerald-900 dark:text-emerald-200'
                }`}
              >
                Klarifikasi &amp; Kalimat Validasi
              </h3>
            </div>

            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${
                isHoax ? 'bg-rose-600' : 'bg-emerald-600'
              }`}
            >
              {isHoax ? 'Indikasi Hoaks' : 'Tervalidasi'}
            </span>
          </div>

          {result.clarification.summary && (
            <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {result.clarification.summary}
            </p>
          )}

          {Array.isArray(result.clarification.points) &&
            result.clarification.points.length > 0 && (
              <ul className="mt-3 space-y-2">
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
                      className={`flex items-start gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300 ${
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
        </section>
      )}

      {/* 4. KARTU RUJUKAN CEK FAKTA TERKAIT */}
      {factCheck && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Globe className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Rujukan Cek Fakta Terkait
              </h3>
            </div>

            {factCheck.query && (
              <span className="max-w-full truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                &ldquo;{factCheck.query}&rdquo;
              </span>
            )}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            {factCheck.summary}
          </p>

          {factCheck.domain_credibility && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                Domain:
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                {factCheck.domain_credibility.domain}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  getTierInfo(factCheck.domain_credibility.tier).cls
                }`}
              >
                {getTierInfo(factCheck.domain_credibility.tier).label}
              </span>
            </div>
          )}

          {factCheck.sources && factCheck.sources.length > 0 ? (
            <ul className="mt-3.5 space-y-2">
              {factCheck.sources.map((src, idx) => (
                <li
                  key={`${src.url}-${idx}`}
                  className="group rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-500/40 dark:hover:bg-slate-900"
                >
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1.5 text-xs font-semibold leading-snug text-indigo-700 group-hover:underline sm:text-sm dark:text-indigo-400"
                  >
                    <span>{src.title}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:opacity-100" />
                  </a>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {src.source}
                    </span>
                    {typeof src.overlap === 'number' && (
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {Math.round(src.overlap * 100)}% cocok
                      </span>
                    )}
                    {src.is_debunk && (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                        <AlertTriangle className="h-3 w-3" />
                        Klarifikasi Hoaks
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-slate-200 px-3.5 py-2.5 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
              Tidak ditemukan tautan rujukan spesifik di TurnBackHoax.id maupun Google News untuk kueri ini.
            </p>
          )}
        </section>
      )}

      {/* 5. KARTU FEEDBACK PENGGUNA (CONTINUOUS LEARNING) */}
      {canSubmitFeedback && onSubmitFeedback && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-start justify-between gap-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  Prediksi Kurang Tepat?
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {feedbackState === 'saved' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {feedbackMsg}
                    </span>
                  ) : feedbackState === 'error' ? (
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {feedbackMsg}
                    </span>
                  ) : (
                    'Kirim koreksi label ke custom_feedback.csv untuk pelatihan ulang model.'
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
                >
                  {feedbackState === 'submitting' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ThumbsUp className="h-3.5 w-3.5" />
                  )}
                  Tandai Fakta
                </button>
                <button
                  type="button"
                  disabled={feedbackState === 'submitting'}
                  onClick={() => handleFeedbackClick(1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-500/15"
                >
                  {feedbackState === 'submitting' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ThumbsDown className="h-3.5 w-3.5" />
                  )}
                  Tandai Hoaks
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
