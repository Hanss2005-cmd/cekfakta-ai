import { useState } from 'react';
import {
  Check,
  ClipboardPaste,
  FileText,
  Globe,
  Info,
  Link2,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';

const SAMPLE_HOAX =
  'VIRAL! Beredar informasi resmi bahwa pemerintah akan membagikan bantuan dana tunai langsung sebesar Rp 5 juta kepada seluruh pemilik KTP elektronik tanpa syarat mulai minggu depan. Segera daftarkan data diri dan nomor rekening Anda melalui tautan pesan berantai ini sebelum kuota habis!';

const SAMPLE_FACT =
  'Kementerian Komunikasi dan Digital menegaskan bahwa transformasi digital nasional terus difokuskan pada pemerataan infrastruktur internet di wilayah tertinggal, terdepan, dan terluar guna mendukung pertumbuhan ekonomi berbasis teknologi serta layanan publik yang terintegrasi.';

export default function InputSection({
  activeTab,
  onTabChange,
  textInput,
  onTextChange,
  urlInput,
  onUrlChange,
  loading,
  onSubmit,
  onReset,
}) {
  const [pasteStatus, setPasteStatus] = useState('idle'); // 'idle' | 'pasted' | 'fallback'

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
      if (activeTab === 'text') {
        onTextChange(clipText);
      } else {
        onUrlChange(clipText.trim());
      }
      setPasteStatus('pasted');
      setTimeout(() => setPasteStatus('idle'), 1600);
    } catch {
      setPasteStatus('fallback');
      setTimeout(() => setPasteStatus('idle'), 2000);
    }
  };

  const trimmedText = textInput.trim();
  const charCount = textInput.length;
  const wordCount = trimmedText ? trimmedText.split(/\s+/).length : 0;
  const hasInput =
    activeTab === 'text' ? trimmedText.length > 0 : urlInput.trim().length > 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-slate-200/50 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      {/* Top Toolbar: Segmented Input Tabs + Quick Paste/Clear */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-6 dark:border-slate-800/80 dark:bg-slate-900/60">
        <div
          role="tablist"
          aria-label="Metode input berita"
          className="inline-flex rounded-2xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-slate-700/80 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'text'}
            onClick={() => onTabChange('text')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
              activeTab === 'text'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <FileText className="h-4 w-4" />
            Input Teks Berita
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'url'}
            onClick={() => onTabChange('url')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
              activeTab === 'url'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" />
            Input URL Artikel
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePasteClipboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
          >
            {pasteStatus === 'pasted' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Tertempel</span>
              </>
            ) : (
              <>
                <ClipboardPaste className="h-3.5 w-3.5" />
                <span>{pasteStatus === 'fallback' ? 'Tekan Ctrl+V' : 'Tempel Teks'}</span>
              </>
            )}
          </button>

          {hasInput && (
            <button
              type="button"
              onClick={onReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          )}
        </div>
      </div>

      {/* Form Content */}
      <form onSubmit={handleFormSubmit} className="space-y-5 p-5 sm:p-6">
        {activeTab === 'text' ? (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="news-text"
                className="text-sm font-bold text-slate-800 dark:text-slate-100"
              >
                Judul &amp; Isi Berita
              </label>

              {/* Demo Sample Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  <Sparkles className="h-3 w-3 text-indigo-400" />
                  Contoh Berita:
                </span>
                <button
                  type="button"
                  onClick={() => onTextChange(SAMPLE_FACT)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Contoh Fakta
                </button>
                <button
                  type="button"
                  onClick={() => onTextChange(SAMPLE_HOAX)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/90 px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                  Contoh Hoaks
                </button>
              </div>
            </div>

            <textarea
              id="news-text"
              rows={7}
              value={textInput}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder="Tempel judul dan isi berita berbahasa Indonesia yang ingin diverifikasi kebenarannya di sini..."
              className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950 dark:focus:ring-indigo-500/20"
            />

            {/* Live Word & Character Counter */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-3 font-mono text-[11px]">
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
                  {charCount > 0 && charCount < 15 ? ' (min. 15)' : ''}
                </span>
              </div>

              <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex dark:text-slate-500">
                Tekan
                <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Ctrl
                </kbd>
                +
                <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Enter
                </kbd>
                untuk analisis cepat
              </span>
            </div>
          </div>
        ) : (
          <div>
            <label
              htmlFor="news-url"
              className="mb-2.5 block text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              Tautan (URL) Artikel Berita Online
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Globe className="h-4 w-4" />
              </div>
              <input
                id="news-url"
                type="url"
                value={urlInput}
                onChange={(e) => onUrlChange(e.target.value)}
                disabled={loading}
                placeholder="https://www.kompas.com/tren/read/..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3.5 pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950 dark:focus:ring-indigo-500/20"
              />
            </div>

            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-indigo-800 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                Backend akan mengekstrak judul, isi paragraf, dan mengecek kredibilitas domain artikel secara otomatis sebelum dianalisis oleh model AI.
              </span>
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Mendukung berita berbahasa Indonesia • Riwayat tersimpan lokal
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReset}
              disabled={loading || !hasInput}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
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
        </div>
      </form>
    </section>
  );
}
