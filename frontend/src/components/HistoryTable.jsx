import { useMemo, useState } from 'react';
import { ArrowRight, Clock, FileText, Link2, Trash2, X } from 'lucide-react';

export default function HistoryTable({
  history,
  selectedId,
  onSelect,
  onDeleteItem,
  onClear,
}) {
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'HOAKS' | 'FAKTA'

  const counts = useMemo(() => {
    const hoax = history.filter((item) => item.label === 'HOAKS').length;
    const fact = history.length - hoax;
    return { total: history.length, hoax, fact };
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (filter === 'ALL') return history;
    return history.filter((item) => item.label === filter);
  }, [history, filter]);

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                Riwayat Pengecekan
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {counts.total}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Tersimpan otomatis di browser • Klik item untuk melihat detail hasil kembali
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Pills */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  filter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Semua ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => setFilter('HOAKS')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  filter === 'HOAKS'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400'
                }`}
              >
                Hoaks ({counts.hoax})
              </button>
              <button
                type="button"
                onClick={() => setFilter('FAKTA')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  filter === 'FAKTA'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400'
                }`}
              >
                Fakta ({counts.fact})
              </button>
            </div>

            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Bersihkan
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-6">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-950/30">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Clock className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Belum ada riwayat pengecekan berita
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Analisis teks atau URL berita di atas untuk melihat hasil verifikasi dan menyimpannya secara otomatis di sini.
            </p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Tidak ada entri dengan kategori <strong className="font-semibold">{filter}</strong>.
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
                  className={`group flex flex-col justify-between gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                    isSelected
                      ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15 dark:border-indigo-500/60 dark:bg-indigo-500/10'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  } ${isClickable ? 'cursor-pointer' : ''}`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide ${
                        isHoax
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {item.label}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-medium text-slate-800 dark:text-slate-100"
                        title={item.source}
                      >
                        {item.source}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                        <span className="font-mono">
                          {item.date ? `${item.date}, ` : ''}
                          {item.timestamp}
                        </span>
                        {item.type && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 uppercase">
                              {item.type === 'url' ? (
                                <Link2 className="h-3 w-3" />
                              ) : (
                                <FileText className="h-3 w-3" />
                              )}
                              {item.type}
                            </span>
                          </>
                        )}
                        {isClickable && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 font-medium text-indigo-600 opacity-0 transition group-hover:opacity-100 dark:text-indigo-400">
                              Lihat detail
                              <ArrowRight className="h-3 w-3" />
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-3">
                    <div className="text-right">
                      <span className="block font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {Number(item.confidence).toFixed(2)}%
                      </span>
                      <div className="mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            isHoax ? 'bg-rose-500' : 'bg-emerald-500'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, Number(item.confidence) || 0))}%`,
                          }}
                        />
                      </div>
                    </div>

                    {onDeleteItem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteItem(item.id);
                        }}
                        aria-label="Hapus item riwayat"
                        title="Hapus dari riwayat"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
