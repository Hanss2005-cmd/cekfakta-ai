import { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ClipboardPaste,
  Code2,
  Copy,
  FileText,
  Globe,
  Highlighter,
  Info,
  Loader2,
  Pencil,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';

const SAMPLE_HOAX =
  'VIRAL! Beredar informasi resmi bahwa pemerintah akan membagikan bantuan dana tunai langsung sebesar Rp 5 juta kepada seluruh pemilik KTP elektronik tanpa syarat mulai minggu depan. Segera daftarkan data diri dan nomor rekening Anda melalui tautan pesan berantai ini sebelum kuota habis!';

const SAMPLE_FACT =
  'Kementerian Komunikasi dan Digital menegaskan bahwa transformasi digital nasional terus difokuskan pada pemerataan infrastruktur internet di wilayah tertinggal, terdepan, dan terluar guna mendukung pertumbuhan ekonomi berbasis teknologi serta layanan publik yang terintegrasi.';

function InlineHighlightedToken({ segment }) {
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
        className={`cursor-help rounded-sm border-b-2 px-1 py-0.5 font-medium transition focus:outline-none focus:ring-2 ${
          isHoaxToken
            ? 'border-rose-400/80 bg-rose-500/15 text-rose-950 hover:bg-rose-500/25 focus:ring-rose-500 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100'
            : 'border-emerald-400/80 bg-emerald-500/15 text-emerald-950 hover:bg-emerald-500/25 focus:ring-emerald-500 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
        }`}
      >
        {segment.text}
      </mark>

      {/* Hover / Focus Tooltip */}
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[230px] -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-[11px] leading-snug text-white opacity-0 shadow-lg transition-all duration-150 group-hover/tok:visible group-hover/tok:opacity-100 group-focus-within/tok:visible group-focus-within/tok:opacity-100 dark:border-slate-700 dark:bg-slate-800"
      >
        <span className="flex items-center justify-between gap-2 font-bold">
          <span className={isHoaxToken ? 'text-rose-400' : 'text-emerald-400'}>
            {isHoaxToken ? 'Pemicu HOAKS' : 'Pemicu FAKTA'}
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
            Bobot LinearSVC: <span className="font-mono text-slate-200">{signedWeight}</span>
          </span>
        )}
      </span>
    </span>
  );
}

export default function InputSection({
  activeTab,
  textInput,
  onTextChange,
  urlInput,
  onUrlChange,
  loading,
  error,
  onDismissError,
  result,
  isEditingText,
  onToggleEditing,
  onSubmit,
  onReset,
}) {
  const [pasteStatus, setPasteStatus] = useState('idle'); // 'idle' | 'pasted' | 'fallback'
  const [prepOpen, setPrepOpen] = useState(false);
  const [copiedPrep, setCopiedPrep] = useState(false);

  const annotatedSegments = Array.isArray(result?.annotated_segments)
    ? result.annotated_segments
    : [];
  const hasXaiView = annotatedSegments.length > 0;
  const showXaiInline = hasXaiView && !isEditingText;

  const featureContributions = Array.isArray(result?.feature_contributions)
    ? result.feature_contributions
    : [];
  const hoaxDrivers = featureContributions
    .filter((f) => f.direction === 'hoax')
    .slice(0, 6);
  const faktaDrivers = featureContributions
    .filter((f) => f.direction === 'fakta')
    .slice(0, 6);

  const activeTextForCount = showXaiInline
    ? result?.analyzed_text || textInput
    : textInput;
  const trimmedText = activeTextForCount.trim();
  const charCount = activeTextForCount.length;
  const wordCount = trimmedText ? trimmedText.split(/\s+/).length : 0;
  const hasInput =
    activeTab === 'text' ? textInput.trim().length > 0 : urlInput.trim().length > 0;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
      e.preventDefault();
      onSubmit();
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText) return;
      onToggleEditing(true);
      if (activeTab === 'text') {
        onTextChange(clipText);
      } else {
        onUrlChange(clipText.trim());
      }
      setPasteStatus('pasted');
      setTimeout(() => setPasteStatus('idle'), 1500);
    } catch {
      setPasteStatus('fallback');
      setTimeout(() => setPasteStatus('idle'), 1800);
    }
  };

  const handleLoadSample = (sample) => {
    onToggleEditing(true);
    onTextChange(sample);
  };

  const handleCopyPreprocessed = async () => {
    if (!result?.cleaned_preview) return;
    try {
      await navigator.clipboard.writeText(result.cleaned_preview);
      setCopiedPrep(true);
      setTimeout(() => setCopiedPrep(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Panel Header */}
      <div className="border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              {showXaiInline ? (
                <Highlighter className="h-4 w-4" />
              ) : activeTab === 'url' ? (
                <Globe className="h-4 w-4" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
            </div>
            <h1 className="text-sm font-bold text-slate-900 dark:text-white">
              Editor &amp; Analisis Teks Berita
            </h1>
          </div>

          {/* Live Word & Character Counter */}
          {activeTab === 'text' || showXaiInline ? (
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {wordCount} kata
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-semibold ${
                  charCount > 0 && charCount < 15
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {charCount} karakter
              </span>
            </div>
          ) : (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Mode URL Scraper
            </span>
          )}
        </div>

        {/* Compact Action Toolbar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handlePasteClipboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
            >
              {pasteStatus === 'pasted' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Tertempel</span>
                </>
              ) : (
                <>
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>
                    {pasteStatus === 'fallback'
                      ? 'Gunakan Ctrl+V'
                      : activeTab === 'url'
                        ? 'Tempel URL'
                        : 'Tempel Teks'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              disabled={loading || (!hasInput && !result)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>

          {activeTab === 'text' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadSample(SAMPLE_FACT)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Contoh Fakta
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample(SAMPLE_HOAX)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Contoh Hoaks
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editor / Inline XAI Surface */}
      <form onSubmit={handleFormSubmit} className="p-5">
        {showXaiInline ? (
          <div>
            {/* XAI Mode Bar + Edit Teks Toggle */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Hoaks (+)
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Fakta (-)
                </span>
                <span className="hidden text-slate-400 sm:inline dark:text-slate-500">
                  • Hover kata untuk melihat bobot LinearSVC
                </span>
              </div>

              <button
                type="button"
                onClick={() => onToggleEditing(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
              >
                <Pencil className="h-3 w-3" />
                Edit Teks
              </button>
            </div>

            {/* Inline Highlighted Passage */}
            <div className="min-h-[240px] max-h-[380px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-sm leading-8 text-slate-800 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200">
              {annotatedSegments.map((seg, idx) =>
                seg.direction === 'hoax' || seg.direction === 'fakta' ? (
                  <InlineHighlightedToken key={`${idx}-${seg.text}`} segment={seg} />
                ) : (
                  <span key={`${idx}-txt`}>{seg.text}</span>
                )
              )}
            </div>
          </div>
        ) : activeTab === 'text' ? (
          <div>
            {hasXaiView && (
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Mode Edit Teks
                </span>
                <button
                  type="button"
                  onClick={() => onToggleEditing(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Highlighter className="h-3 w-3" />
                  Lihat Sorotan XAI
                </button>
              </div>
            )}
            <textarea
              id="news-text"
              rows={10}
              value={textInput}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder="Tempel judul dan isi berita berbahasa Indonesia yang ingin diperiksa kebenarannya di sini..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
            />
          </div>
        ) : (
          <div className="space-y-3 py-2">
            {hasXaiView && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onToggleEditing(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Highlighter className="h-3 w-3" />
                  Lihat Teks Artikel &amp; XAI
                </button>
              </div>
            )}
            <label
              htmlFor="news-url"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              Tautan (URL) Artikel Berita Online
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Globe className="h-4 w-4" />
              </div>
              <input
                id="news-url"
                type="url"
                value={urlInput}
                onChange={(e) => onUrlChange(e.target.value)}
                disabled={loading}
                placeholder="https://www.kompas.com/tren/read/..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
              />
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                Backend akan mengekstrak judul, isi paragraf, dan kredibilitas domain secara otomatis, lalu menampilkan sorotan kata pemicu (Explainable AI) di panel ini.
              </span>
            </div>
          </div>
        )}

        {/* Inline Error Message */}
        {error && (
          <div
            role="alert"
            className="animate-fade-in-up mt-3.5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <p className="flex-1 leading-relaxed">{error}</p>
            {onDismissError && (
              <button
                type="button"
                onClick={onDismissError}
                aria-label="Tutup pesan error"
                className="rounded p-0.5 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Primary Action Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex dark:text-slate-500">
            Shortcut
            <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Ctrl
            </kbd>
            +
            <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Enter
            </kbd>
          </span>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menganalisis...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Analisis Berita
              </>
            )}
          </button>
        </div>
      </form>

      {/* Bottom Section: 2-Column Feature Drivers (Hoaks + / Fakta -) */}
      <div className="border-t border-slate-200/80 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Pendorong Skor Hoaks (+) */}
          <div className="rounded-xl border border-rose-200/70 bg-white p-3.5 dark:border-rose-500/20 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Pendorong Skor Hoaks (+)
              </span>
              {result && (
                <span className="font-mono text-[10px] font-semibold text-rose-500">
                  {hoaxDrivers.length} fitur
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {!result ? (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Kata pemicu hoaks akan muncul setelah analisis.
                </span>
              ) : hoaxDrivers.length > 0 ? (
                hoaxDrivers.map((item) => (
                  <span
                    key={`drv-hoax-${item.word}`}
                    title={`Kontribusi: +${item.score.toFixed(4)} | Bobot coef_: ${item.weight > 0 ? '+' : ''}${item.weight.toFixed(4)}`}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
                  >
                    <span>{item.word}</span>
                    <span className="font-mono text-[10px] font-bold text-rose-600 dark:text-rose-400">
                      +{item.score.toFixed(2)}
                    </span>
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Tidak ada pemicu hoaks signifikan.
                </span>
              )}
            </div>
          </div>

          {/* Pendorong Skor Fakta (-) */}
          <div className="rounded-xl border border-emerald-200/70 bg-white p-3.5 dark:border-emerald-500/20 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Pendorong Skor Fakta (-)
              </span>
              {result && (
                <span className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {faktaDrivers.length} fitur
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {!result ? (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Kata pemicu fakta akan muncul setelah analisis.
                </span>
              ) : faktaDrivers.length > 0 ? (
                faktaDrivers.map((item) => (
                  <span
                    key={`drv-fakta-${item.word}`}
                    title={`Kontribusi: ${item.score.toFixed(4)} | Bobot coef_: ${item.weight.toFixed(4)}`}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                  >
                    <span>{item.word}</span>
                    <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {item.score.toFixed(2)}
                    </span>
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Tidak ada pemicu fakta signifikan.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Preprocessing Preview & Top 5 TF-IDF Keywords (Preserved Feature) */}
        {result && (result.cleaned_preview || result.keywords?.length > 0) && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setPrepOpen((prev) => !prev)}
              aria-expanded={prepOpen}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              <span className="inline-flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-slate-400" />
                Detail Preprocessing NLP &amp; 5 Kata Kunci TF-IDF
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                  prepOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {prepOpen && (
              <div className="space-y-3 border-t border-slate-100 px-3.5 py-3 dark:border-slate-800">
                {result.keywords?.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Tag className="h-3 w-3" />
                      5 Kata Kunci Utama (TF-IDF)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.keywords.map((kw, idx) => (
                        <span
                          key={`kw-${kw}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span className="font-mono text-[10px] text-slate-400">
                            #{idx + 1}
                          </span>
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {result.cleaned_preview && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Cuplikan Teks Hasil Preprocessing
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPreprocessed}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {copiedPrep ? (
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
                    </div>
                    <p className="rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                      {result.cleaned_preview}
                      {result.cleaned_preview.length >= 200 ? '...' : ''}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
