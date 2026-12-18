import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  Clock,
  FileText,
  Link2,
  Moon,
  ShieldCheck,
  Sun,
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
  // Light Mode is default unless user explicitly saved 'dark' in localStorage
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState('text'); // 'text' | 'url'
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [isEditingText, setIsEditingText] = useState(true);
  const [lastAnalyzedText, setLastAnalyzedText] = useState('');
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);

  // Mutually exclusive drawers/panels: 'none' | 'methodology' | 'metrics' | 'history'
  const [activePanel, setActivePanel] = useState('none');

  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState('');
  const [retraining, setRetraining] = useState(false);
  const [retrainNotice, setRetrainNotice] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const rightPaneRef = useRef(null);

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

  const handleTogglePanel = (panelName) => {
    const next = activePanel === panelName ? 'none' : panelName;
    setActivePanel(next);
    if (next === 'metrics' && !metricsLoading) {
      fetchMetrics();
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setError('');
    setIsEditingText(true);
  };

  const handleReset = () => {
    setTextInput('');
    setUrlInput('');
    setResult(null);
    setIsEditingText(true);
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
      // Automatically switch left pane to inline XAI view when annotated segments exist
      if (Array.isArray(data.annotated_segments) && data.annotated_segments.length > 0) {
        setIsEditingText(false);
      }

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
        url: activeTab === 'url' ? payload.url : null,
        label: data.label,
        confidence: data.confidence,
        factCheckStatus: data.fact_check?.status || null,
        fullResult: data,
      };

      setSelectedHistoryId(entryId);
      setHistory((prev) => [newEntry, ...prev].slice(0, 50));

      // On mobile stacked layout, smoothly scroll to results
      if (window.innerWidth < 1024) {
        setTimeout(() => {
          rightPaneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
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
    const restoredText =
      item.rawText ||
      item.fullResult.analyzed_text ||
      item.fullResult.cleaned_preview ||
      '';
    setLastAnalyzedText(restoredText);
    if (item.type === 'url' && item.url) {
      setActiveTab('url');
      setUrlInput(item.url);
    } else if (restoredText) {
      setActiveTab('text');
      setTextInput(restoredText);
    }
    if (
      Array.isArray(item.fullResult.annotated_segments) &&
      item.fullResult.annotated_segments.length > 0
    ) {
      setIsEditingText(false);
    } else {
      setIsEditingText(true);
    }
    setSelectedHistoryId(item.id);
    setActivePanel('none');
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

  const methodologyOpen = activePanel === 'methodology';
  const metricsOpen = activePanel === 'metrics';
  const historyOpen = activePanel === 'history';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Sticky SaaS Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Logo + Name + Small Green System Status Badge */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  CekFakta{' '}
                  <span className="text-indigo-600 dark:text-indigo-400">AI</span>
                </span>
                <button
                  type="button"
                  onClick={apiStatus === 'offline' ? fetchMetrics : () => handleTogglePanel('metrics')}
                  title={
                    apiStatus === 'online'
                      ? 'Backend FastAPI aktif dan siap digunakan'
                      : apiStatus === 'offline'
                        ? 'Klik untuk cek ulang koneksi backend'
                        : 'Memeriksa status backend...'
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                    apiStatus === 'online'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : apiStatus === 'offline'
                        ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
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
                  <span className="hidden sm:inline">
                    {apiStatus === 'online'
                      ? 'Sistem Aktif'
                      : apiStatus === 'offline'
                        ? 'API Offline'
                        : 'Memeriksa...'}
                  </span>
                </button>
              </div>
            </div>

            {/* Center: Segmented Pill Switcher (Desktop) */}
            <div
              role="tablist"
              aria-label="Mode input analisis"
              className="hidden items-center rounded-full border border-slate-200 bg-slate-100 p-1 lg:inline-flex dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'text'}
                onClick={() => handleTabChange('text')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'text'
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Input Teks Berita
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'url'}
                onClick={() => handleTabChange('url')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'url'
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                Input URL Artikel
              </button>
            </div>

            {/* Right: Metodologi, Performa Model, Riwayat, Dark/Light Toggle */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleTogglePanel('methodology')}
                aria-expanded={methodologyOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                  methodologyOpen
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Metodologi</span>
                <ChevronDown
                  className={`hidden h-3 w-3 transition-transform duration-200 md:inline ${
                    methodologyOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => handleTogglePanel('metrics')}
                aria-expanded={metricsOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                  metricsOpen
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Performa Model</span>
                {metrics?.pending_feedback_count > 0 && (
                  <span
                    className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold ${
                      metricsOpen
                        ? 'bg-white text-indigo-700'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {metrics.pending_feedback_count}
                  </span>
                )}
                <ChevronDown
                  className={`hidden h-3 w-3 transition-transform duration-200 md:inline ${
                    metricsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => handleTogglePanel('history')}
                aria-expanded={historyOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                  historyOpen
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Riwayat</span>
                {history.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${
                      historyOpen
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {history.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={darkMode ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
                title={darkMode ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile/Tablet Segmented Switcher Row */}
          <div className="flex justify-center border-t border-slate-100 py-2.5 lg:hidden dark:border-slate-800/80">
            <div
              role="tablist"
              aria-label="Mode input analisis mobile"
              className="grid w-full max-w-sm grid-cols-2 rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'text'}
                onClick={() => handleTabChange('text')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'text'
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Input Teks Berita
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'url'}
                onClick={() => handleTabChange('url')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'url'
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                Input URL Artikel
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Workbench Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* Collapsible Drawer Panels (Metodologi & Performa Model) */}
        <ModelInfoSection
          isOpen={methodologyOpen}
          metrics={metrics}
          onClose={() => setActivePanel('none')}
        />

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
          onClose={() => setActivePanel('none')}
        />

        {/* 50:50 Split-Screen Grid (Desktop 2 columns, Mobile stack) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* LEFT PANE: Editor & Inline XAI Analysis */}
          <div className="lg:sticky lg:top-22">
            <InputSection
              activeTab={activeTab}
              textInput={textInput}
              onTextChange={(val) => {
                setTextInput(val);
                setError('');
              }}
              urlInput={urlInput}
              onUrlChange={(val) => {
                setUrlInput(val);
                setError('');
              }}
              loading={loading}
              error={error}
              onDismissError={() => setError('')}
              result={result}
              isEditingText={isEditingText}
              onToggleEditing={setIsEditingText}
              onSubmit={handleAnalyze}
              onReset={handleReset}
            />
          </div>

          {/* RIGHT PANE: Analysis & Verification Results */}
          <div ref={rightPaneRef} className="scroll-mt-24">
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
        </div>
      </main>

      {/* Right Slide-Over Drawer for Riwayat */}
      <HistoryTable
        isOpen={historyOpen}
        history={history}
        selectedId={selectedHistoryId}
        onSelect={handleSelectHistory}
        onDeleteItem={handleDeleteHistoryItem}
        onClear={handleClearHistory}
        onClose={() => setActivePanel('none')}
      />

      {/* Minimal SaaS Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            CekFakta AI — Workbench Verifikasi Berita Berbasis Machine Learning
          </span>
          <span className="font-mono text-[11px]">
            {metrics?.best_model || 'LinearSVC'} •{' '}
            {metrics?.dataset_size
              ? `${metrics.dataset_size.toLocaleString('id-ID')} dataset`
              : '23.762 dataset'}{' '}
            • Local XAI + Fact-Check
          </span>
        </div>
      </footer>
    </div>
  );
}
