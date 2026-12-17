import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Database,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import HistoryTable from './components/HistoryTable';
import InputSection from './components/InputSection';
import MetricsPanel from './components/MetricsPanel';
import ModelInfoSection from './components/ModelInfoSection';
import ResultCard from './components/ResultCard';
import ResultSkeleton from './components/ResultSkeleton';

const API_BASE = 'http://localhost:8000';
const HISTORY_STORAGE_KEY = 'hoax_detector_history_v1';
const THEME_STORAGE_KEY = 'hoax_detector_theme_v1';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [lastAnalyzedText, setLastAnalyzedText] = useState('');
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);

  const [metricsOpen, setMetricsOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState('');
  const [retraining, setRetraining] = useState(false);
  const [retrainNotice, setRetrainNotice] = useState(null); // { type: 'success' | 'error', text: string }
  const [apiStatus, setApiStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const resultRef = useRef(null);

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  const fetchMetrics = useCallback(async () => {
    setMetricsLoading(true);
    setMetricsError('');
    try {
      const res = await fetch(`${API_BASE}/metrics`);
      if (!res.ok) {
        throw new Error('Gagal memuat data performa model dari server.');
      }
      const data = await res.json();
      setMetrics(data);
      setApiStatus('online');
    } catch {
      setApiStatus('offline');
      setMetricsError(
        'Tidak dapat terhubung ke server backend (http://localhost:8000). Pastikan server FastAPI sedang berjalan.'
      );
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitialMetrics = async () => {
      try {
        const res = await fetch(`${API_BASE}/metrics`);
        if (!res.ok) {
          throw new Error('Gagal memuat data performa model dari server.');
        }
        const data = await res.json();
        if (!active) return;
        setMetrics(data);
        setApiStatus('online');
      } catch {
        if (!active) return;
        setApiStatus('offline');
        setMetricsError(
          'Tidak dapat terhubung ke server backend (http://localhost:8000). Pastikan server FastAPI sedang berjalan.'
        );
      }
    };
    loadInitialMetrics();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleMetrics = () => {
    const nextState = !metricsOpen;
    setMetricsOpen(nextState);
    if (nextState) {
      setMethodologyOpen(false);
      if (!metricsLoading) {
        fetchMetrics();
      }
    }
  };

  const handleToggleMethodology = () => {
    const nextState = !methodologyOpen;
    setMethodologyOpen(nextState);
    if (nextState) {
      setMetricsOpen(false);
    }
  };

  const handleReset = () => {
    setTextInput('');
    setUrlInput('');
    setResult(null);
    setLastAnalyzedText('');
    setSelectedHistoryId(null);
    setError('');
  };

  const handleAnalyze = async () => {
    setError('');
    setResult(null);
    setSelectedHistoryId(null);

    const payload =
      activeTab === 'text'
        ? { text: textInput.trim() || null, url: null }
        : { text: null, url: urlInput.trim() || null };

    if (!payload.text && !payload.url) {
      setError(
        activeTab === 'text'
          ? 'Silakan masukkan teks berita terlebih dahulu.'
          : 'Silakan masukkan URL artikel berita terlebih dahulu.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data?.detail || 'Terjadi kesalahan saat menganalisis berita.';
        setError(message);
        return;
      }

      setApiStatus('online');
      setResult(data);

      const feedbackSourceText =
        payload.text || data.analyzed_text || data.cleaned_preview || '';
      setLastAnalyzedText(feedbackSourceText);

      const sourcePreview =
        activeTab === 'url'
          ? payload.url
          : payload.text.length > 100
            ? `${payload.text.slice(0, 100)}...`
            : payload.text;

      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newEntry = {
        id: entryId,
        type: activeTab,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        date: new Date().toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
        }),
        source: sourcePreview,
        rawText: feedbackSourceText,
        label: data.label,
        confidence: data.confidence,
        factCheckStatus: data.fact_check?.status || null,
        fullResult: data,
      };

      setSelectedHistoryId(entryId);
      setHistory((prev) => [newEntry, ...prev].slice(0, 50));

      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch {
      setApiStatus('offline');
      setError(
        'Gagal terhubung ke server backend AI. Pastikan server FastAPI berjalan di http://localhost:8000.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (correctedLabel) => {
    if (!lastAnalyzedText || lastAnalyzedText.trim().length < 15) {
      throw new Error('Teks berita terlalu pendek untuk disimpan sebagai feedback.');
    }
    const res = await fetch(`${API_BASE}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: lastAnalyzedText,
        label: correctedLabel,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || 'Gagal menyimpan feedback ke server.');
    }
    if (typeof data?.feedback_total === 'number') {
      setMetrics((prev) =>
        prev
          ? {
              ...prev,
              feedback_total: data.feedback_total,
              pending_feedback_count:
                data.pending_feedback_count ?? prev.pending_feedback_count,
            }
          : prev
      );
    }
    return data;
  };

  const handleRetrainModel = async () => {
    if (retraining) return;
    setRetraining(true);
    setRetrainNotice(null);
    setMetricsError('');
    try {
      const res = await fetch(`${API_BASE}/retrain`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || 'Gagal melatih ulang model.');
      }
      if (data?.metrics) {
        setMetrics(data.metrics);
      } else {
        await fetchMetrics();
      }
      setApiStatus('online');
      setRetrainNotice({
        type: 'success',
        text:
          data?.message ||
          'Model berhasil dilatih ulang dan langsung dimuat ulang di memori server.',
      });
    } catch (err) {
      setRetrainNotice({
        type: 'error',
        text:
          err?.message ||
          'Gagal melatih ulang model. Pastikan server backend aktif.',
      });
    } finally {
      setRetraining(false);
    }
  };

  const handleSelectHistory = (item) => {
    if (!item.fullResult) return;
    setError('');
    setResult(item.fullResult);
    setLastAnalyzedText(
      item.rawText ||
        item.fullResult.analyzed_text ||
        item.fullResult.cleaned_preview ||
        ''
    );
    setSelectedHistoryId(item.id);
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleDeleteHistoryItem = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (selectedHistoryId === id) {
      setSelectedHistoryId(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setSelectedHistoryId(null);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const bestModelMetrics =
    metrics?.best_model && metrics?.models?.[metrics.best_model]
      ? metrics.models[metrics.best_model]
      : null;

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Subtle Editorial Grid & Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden"
      >
        <div className="bg-editorial-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,white_35%,transparent)]" />
        <div className="absolute -top-28 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-500/15 via-blue-400/10 to-emerald-400/10 blur-3xl dark:from-indigo-500/20 dark:via-blue-500/15 dark:to-emerald-500/10" />
      </div>

      {/* Sticky Editorial Newsroom Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-white/85 backdrop-blur-md transition-colors dark:border-slate-800/85 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-3 sm:px-6">
          {/* Brand Identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/20">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  CekFakta{' '}
                  <span className="text-indigo-600 dark:text-indigo-400">AI</span>
                </span>
                {/* Short System Status Badge */}
                <button
                  type="button"
                  onClick={apiStatus === 'offline' ? fetchMetrics : handleToggleMetrics}
                  title={
                    apiStatus === 'online'
                      ? 'Backend FastAPI aktif dan siap menganalisis'
                      : apiStatus === 'offline'
                        ? 'Klik untuk cek ulang koneksi backend'
                        : 'Memeriksa koneksi backend...'
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                    apiStatus === 'online'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : apiStatus === 'offline'
                        ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  <span className="relative flex h-1.5 w-1.5">
                    {apiStatus === 'online' && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                        apiStatus === 'online'
                          ? 'bg-emerald-500'
                          : apiStatus === 'offline'
                            ? 'bg-rose-500'
                            : 'bg-slate-400'
                      }`}
                    />
                  </span>
                  <span className="hidden md:inline">
                    {apiStatus === 'online'
                      ? 'Sistem Aktif'
                      : apiStatus === 'offline'
                        ? 'API Offline'
                        : 'Memeriksa...'}
                  </span>
                </button>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
                Sistem Deteksi Berita Hoaks Berbasis AI
              </p>
            </div>
          </div>

          {/* Right Navigation Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Toggle Button: Metodologi */}
            <button
              type="button"
              onClick={handleToggleMethodology}
              aria-expanded={methodologyOpen}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
                methodologyOpen
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Metodologi</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  methodologyOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Toggle Button: Performa Model */}
            <button
              type="button"
              onClick={handleToggleMetrics}
              aria-expanded={metricsOpen}
              className={`relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
                metricsOpen
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Performa Model</span>
              <span className="sm:hidden">Model</span>
              {metrics?.pending_feedback_count > 0 && !metricsOpen && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 font-mono text-[10px] font-bold text-white">
                  {metrics.pending_feedback_count}
                </span>
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  metricsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dark/Light Theme Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Editorial Workspace */}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-11">
        {/* Newsroom Hero */}
        <section className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-2xs backdrop-blur-sm dark:border-indigo-500/30 dark:bg-slate-900/80 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            Ruang Verifikasi Fakta • Explainable AI &amp; Continuous Learning
          </div>
          <h1 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Deteksi Berita Hoaks secara{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              Cepat, Transparan &amp; Terukur
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Periksa kebenaran klaim berita berbahasa Indonesia menggunakan model klasifikasi
            TF-IDF Machine Learning dengan sorotan kata pemicu (Explainable AI) dan verifikasi cek fakta real-time.
          </p>

          {/* Compact Trust & System Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
              <Database className="h-3.5 w-3.5 text-indigo-500" />
              <span>
                Dataset:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {metrics?.dataset_size
                    ? metrics.dataset_size.toLocaleString('id-ID')
                    : '23.762'}
                </strong>{' '}
                artikel
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                Model:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {metrics?.best_model || 'LinearSVC'}
                </strong>
                {bestModelMetrics && (
                  <span className="ml-1 font-mono text-emerald-600 dark:text-emerald-400">
                    ({(bestModelMetrics.accuracy * 100).toFixed(2)}%)
                  </span>
                )}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
              <Globe className="h-3.5 w-3.5 text-indigo-500" />
              <span>Cek Fakta TurnBackHoax &amp; Google News</span>
            </div>
          </div>
        </section>

        {/* Collapsible Panel: Metodologi AI & Sumber Dataset (Default Hidden) */}
        <ModelInfoSection
          isOpen={methodologyOpen}
          metrics={metrics}
          onClose={() => setMethodologyOpen(false)}
        />

        {/* Collapsible Panel: Performa Model, Confusion Matrix & Retraining */}
        <MetricsPanel
          isOpen={metricsOpen}
          metrics={metrics}
          loading={metricsLoading}
          error={metricsError}
          retraining={retraining}
          retrainNotice={retrainNotice}
          onRetry={fetchMetrics}
          onRetrain={handleRetrainModel}
          onClearNotice={() => setRetrainNotice(null)}
          onClose={() => setMetricsOpen(false)}
        />

        {/* Main Input Card */}
        <InputSection
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setError('');
          }}
          textInput={textInput}
          onTextChange={setTextInput}
          urlInput={urlInput}
          onUrlChange={setUrlInput}
          loading={loading}
          onSubmit={handleAnalyze}
          onReset={handleReset}
        />

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="animate-fade-in-up mt-5 flex items-start gap-3.5 rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-sm text-rose-800 shadow-sm dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-bold">Gagal Memproses Permintaan</p>
              <p className="mt-0.5 text-rose-700/90 dark:text-rose-300/90">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Tutup pesan error"
              className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 dark:hover:bg-rose-500/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Loading Skeleton OR Result Card */}
        <div ref={resultRef} className="scroll-mt-24">
          {loading ? (
            <ResultSkeleton />
          ) : (
            <ResultCard
              key={selectedHistoryId || result?.cleaned_preview || 'empty'}
              result={result}
              canSubmitFeedback={Boolean(
                lastAnalyzedText && lastAnalyzedText.trim().length >= 15
              )}
              onSubmitFeedback={handleSubmitFeedback}
            />
          )}
        </div>

        {/* Session History Table */}
        <HistoryTable
          history={history}
          selectedId={selectedHistoryId}
          onSelect={handleSelectHistory}
          onDeleteItem={handleDeleteHistoryItem}
          onClear={handleClearHistory}
        />
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-slate-200/80 bg-white/80 py-6 text-xs text-slate-500 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-950/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>CekFakta AI — Sistem Deteksi Berita Hoaks Berbasis AI</span>
          </div>
          <p className="text-center sm:text-right">
            Proyek Kecerdasan Buatan • NLP Bahasa Indonesia, Explainable AI &amp; Continuous Learning
          </p>
        </div>
      </footer>
    </div>
  );
}
