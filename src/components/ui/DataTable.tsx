import { useMemo, useState, type ReactNode } from 'react';
import { Search, ChevronLeft, ChevronRight, PackageOpen, ChevronUp, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SkeletonRows } from './Skeleton';

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (item: T) => ReactNode;
  sortValue?: (item: T) => string | number;
  align?: 'left' | 'right' | 'center';
}

export interface Filter<T> {
  name: string;
  label: string;
  get: (item: T) => string;
  options?: string[];
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchable?: (keyof T)[];
  filters?: Filter<T>[];
  rowActions?: (item: T) => ReactNode;
  onRowClick?: (item: T) => void;
  pageSize?: number;
  emptyText?: string;
  toolbarExtra?: ReactNode;
  loading?: boolean;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchable = [],
  filters = [],
  rowActions,
  onRowClick,
  pageSize = 10,
  emptyText = 'No records found',
  toolbarExtra,
  loading = false,
}: DataTableProps<T>) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});

  const filterOptions = useMemo(() => {
    const map: Record<string, string[]> = {};
    filters.forEach((f) => {
      map[f.name] = f.options ?? Array.from(new Set(data.map(f.get).filter(Boolean))).sort();
    });
    return map;
  }, [data, filters]);

  const rows = useMemo(() => {
    let r = data;
    if (q) {
      const query = q.toLowerCase();
      r = r.filter((item) => searchable.some((f) => String(item[f] ?? '').toLowerCase().includes(query)));
    }
    filters.forEach((f) => {
      const v = filterVals[f.name];
      if (v && v !== 'All') r = r.filter((item) => String(f.get(item)) === v);
    });
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      const val = col?.sortValue ?? ((item: T) => (item as Record<string, unknown>)[sortKey] as string | number);
      r = [...r].sort((a, b) => {
        const av = val(a);
        const bv = val(b);
        if (av < bv) return -dir;
        if (av > bv) return dir;
        return 0;
      });
    }
    return r;
  }, [data, q, filterVals, sortKey, dir, columns, filters, searchable]);

  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const curPage = Math.min(page, pages);
  const slice = rows.slice((curPage - 1) * pageSize, curPage * pageSize);
  const colCount = columns.length + (rowActions ? 1 : 0);

  const toggleSort = (key: string) => {
    if (sortKey === key) setDir((d) => -d);
    else {
      setSortKey(key);
      setDir(1);
    }
  };

  const pageButtons: number[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - curPage) <= 1) pageButtons.push(p);
    else if (pageButtons[pageButtons.length - 1] !== -1) pageButtons.push(-1);
  }

  return (
    <div>
      <div className="flex items-center gap-2.5 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-[340px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search…"
            className="w-full h-10 rounded-lg border border-border bg-surface2 pl-9 pr-3 text-sm transition focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
          />
        </div>
        {filters.map((f) => (
          <select
            key={f.name}
            value={filterVals[f.name] ?? 'All'}
            onChange={(e) => {
              setFilterVals((s) => ({ ...s, [f.name]: e.target.value }));
              setPage(1);
            }}
            className="h-10 rounded-lg border border-border bg-surface2 pl-3 pr-9 text-sm font-medium cursor-pointer appearance-none bg-no-repeat focus:border-primary focus:outline-none"
            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2394a3b8' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")", backgroundPosition: 'right 10px center' }}
          >
            <option>All</option>
            {filterOptions[f.name]?.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ))}
        {toolbarExtra}
      </div>

      <div className="card-base overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => c.sortable && toggleSort(c.key)}
                    className={cn(
                      'text-left font-semibold text-[0.72rem] uppercase tracking-wide text-muted px-4 py-3 border-b border-border bg-surface2 whitespace-nowrap',
                      c.align === 'right' && 'text-right',
                      c.sortable && 'cursor-pointer select-none hover:text-content',
                    )}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.label}
                      {c.sortable && sortKey === c.key && (dir === 1 ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}
                    </span>
                  </th>
                ))}
                {rowActions && <th className="text-right font-semibold text-[0.72rem] uppercase tracking-wide text-muted px-4 py-3 border-b border-border bg-surface2">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows cols={colCount} />
              ) : slice.length === 0 ? (
                <tr>
                  <td colSpan={colCount}>
                    <div className="text-center py-14 text-muted">
                      <PackageOpen size={48} className="mx-auto mb-3 opacity-50" />
                      <h4 className="text-content text-base font-semibold">{emptyText}</h4>
                      <p className="text-sm">Try adjusting your search or filters.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                slice.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onRowClick?.(item)}
                    className={cn('border-b border-border last:border-0 transition hover:bg-surface3/60', onRowClick && 'cursor-pointer')}
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={cn('px-4 py-3.5 align-middle', c.align === 'right' && 'text-right')}>
                        {c.render ? c.render(item) : String((item as Record<string, unknown>)[c.key] ?? '—')}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-1 justify-end">{rowActions(item)}</div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && total > 0 && (
          <div className="flex items-center justify-between px-4 py-3.5 text-sm text-muted">
            <span>
              Showing <b className="text-content">{(curPage - 1) * pageSize + 1}-{Math.min(total, curPage * pageSize)}</b> of <b className="text-content">{total}</b>
            </span>
            <div className="flex gap-1">
              <PagerBtn disabled={curPage === 1} onClick={() => setPage(curPage - 1)}>
                <ChevronLeft size={16} />
              </PagerBtn>
              {pageButtons.map((p, i) =>
                p === -1 ? (
                  <span key={`e${i}`} className="px-1.5 self-center">
                    …
                  </span>
                ) : (
                  <PagerBtn key={p} active={p === curPage} onClick={() => setPage(p)}>
                    {p}
                  </PagerBtn>
                ),
              )}
              <PagerBtn disabled={curPage === pages} onClick={() => setPage(curPage + 1)}>
                <ChevronRight size={16} />
              </PagerBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PagerBtn({ children, active, disabled, onClick }: { children: ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'min-w-[32px] h-8 px-2 rounded-lg font-semibold grid place-items-center transition disabled:opacity-40',
        active ? 'bg-primary text-white' : 'text-soft hover:bg-surface3',
      )}
    >
      {children}
    </button>
  );
}

/** Small icon action button for table rows. */
export function RowAction({ children, danger, title, onClick }: { children: ReactNode; danger?: boolean; title?: string; onClick?: () => void }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={cn(
        'w-8 h-8 rounded-lg grid place-items-center text-muted transition hover:bg-surface3 hover:text-content',
        danger && 'hover:bg-danger/10 hover:text-danger',
      )}
    >
      {children}
    </button>
  );
}
