import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, FileText, Link2, Trash2, X } from 'lucide-react';

export default function HistoryTable({
  isOpen,
  history,
  selectedId,
  onSelect,
  onDeleteItem,
  onClear,
  onClose,
}) {
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'HOAKS' | 'FAKTA'

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const counts = useMemo(() => {
    const hoax = history.filter((item) => item.label === 'HOAKS').length;
    const fact = history.length - hoax;
    return { total: history.length, hoax, fact };
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (filter === 'ALL') return history;
    return history.filter((item) => item.label === filter);
  }, [history, filter]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat Pengecekan Berita"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] transition-opacity dark:bg-black/60"
      />

      {/* Slide-Over Drawer Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Riwayat Pengecekan
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {counts.total}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Klik item untuk membuka kembali di workbench
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup drawer riwayat"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Clear Strip */}
        {history.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3 dark:border-slate-800/80 dark:bg-slate-950/50">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === 'ALL'
                    ? 'bg-slate-900 text-white dark:bg-slate-700'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Semua ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => setFilter('HOAKS')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === 'HOAKS'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400'
                }`}
              >
                Hoaks ({counts.hoax})
              </button>
              <button
                type="button"
                onClick={() => setFilter('FAKTA')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === 'FAKTA'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400'
                }`}
              >
                Fakta ({counts.fact})
              </button>
            </div>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" />
              Bersihkan
            </button>
          </div>
        )}

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto p-4">
          {history.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Clock className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Belum ada riwayat pengecekan
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Hasil analisis berita yang kamu jalankan akan otomatis tersimpan di sini.
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Tidak ada entri kategori <strong className="font-semibold">{filter}</strong>.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map((item) => {
                const isHoax = item.label === 'HOAKS';
                const isSelected = selectedId === item.id;
                const isClickable = Boolean(item.fullResult && onSelect);

                return (
                  <div
                    key={item.id}
                    onClick={() => isClickable && onSelect(item)}
                    role={isClickable ? 'button' : undefined}
                    tabIndex={isClickable ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onSelect(item);
                      }
                    }}
                    className={`group rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/50 dark:border-indigo-500/60 dark:bg-indigo-500/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                    } ${isClickable ? 'cursor-pointer' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wide ${
                            isHoax
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                          {Number(item.confidence).toFixed(1)}%
                        </span>
                      </div>

                      {onDeleteItem && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteItem(item.id);
                          }}
                          aria-label="Hapus item riwayat"
                          className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <p
                      className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                      title={item.source}
                    >
                      {item.source}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="font-mono">
                          {item.date ? `${item.date}, ` : ''}
                          {item.timestamp}
                        </span>
                        {item.type && (
                          <span className="inline-flex items-center gap-1 uppercase">
                            {item.type === 'url' ? (
                              <Link2 className="h-3 w-3" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            {item.type}
                          </span>
                        )}
                      </div>

                      {isClickable && (
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100 dark:text-indigo-400">
                          Buka
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
