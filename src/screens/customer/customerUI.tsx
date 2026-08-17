import { ChevronLeft, ChevronRight, RefreshCw, Upload, Download, X, CheckCircle, AlertTriangle } from 'lucide-react'
import { useRef, useState } from 'react'

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium"
      style={{ background: color + '18', color, border: `1px solid ${color}30` }}
    >
      {label}
    </span>
  )
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

/**
 * Simple page-number pagination. Only render this when `total > pageSize`
 * (callers should check that themselves so empty/short lists stay clean).
 */
export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className="flex items-center justify-between px-4 py-2.5" style={{ borderTop: '1px solid #1a2030' }}>
      <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>
        Showing {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="p-1 rounded"
          style={{ background: '#0e1520', color: page <= 1 ? '#3a5060' : '#c8d8e8', border: '1px solid #1a2030', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-[10px] font-mono px-2" style={{ color: '#698199' }}>
          Page {page} of {totalPages}
        </span>
        <button
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="p-1 rounded"
          style={{ background: '#0e1520', color: page >= totalPages ? '#3a5060' : '#c8d8e8', border: '1px solid #1a2030', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA TOOLBAR — Refresh / Import / Export
// ═══════════════════════════════════════════════════════════════════════════

interface ImportOutcome {
  importedCount: number
  skipped: { row: number; reason: string }[]
}

interface DataToolbarProps {
  onRefresh: () => void
  onExport: () => void
  onImportFile?: (file: File) => ImportOutcome | Promise<ImportOutcome>
  refreshing?: boolean
  exporting?: boolean
  /** True whenever these actions are running against the local/mock data
   * path rather than a real backend (no VITE_API_BASE_URL configured, or
   * the configured backend wasn't reachable). Surfaced so it's never silently
   * ambiguous whether "Refresh" actually talked to a server. */
  usingLocalData?: boolean
  /** A real backend-reported error (as opposed to "file couldn't be read") -
   * shown distinctly so validation feedback from the server isn't flattened
   * into the generic "bad file" message below. */
  dataError?: string
  onDismissError?: () => void
  exportLabel?: string
}

/**
 * Drop-in Refresh / Import / Export controls. Import accepts a .csv file
 * (same shape Export produces), reports how many rows were imported vs
 * skipped and why — the caller supplies the actual parse/merge logic via
 * onImportFile so this stays a pure UI piece.
 */
export function DataToolbar({
  onRefresh, onExport, onImportFile, refreshing, exporting, usingLocalData, dataError, onDismissError, exportLabel,
}: DataToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importResult, setImportResult] = useState<ImportOutcome | null>(null)
  const [importError, setImportError] = useState('')
  const [importing, setImporting] = useState(false)

  async function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file later
    if (!file || !onImportFile) return

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setImportError('Please choose a .csv file.')
      return
    }

    setImporting(true)
    try {
      const result = await onImportFile(file)
      setImportResult(result)
      setImportError('')
    } catch (err) {
      // A thrown ApiError (real backend rejected the file - see
      // src/api/customerApi.ts) has a useful .message; anything else
      // (e.g. FileReader failure) gets the generic fallback below.
      setImportError(err instanceof Error && err.name === 'ApiError' ? err.message : 'Could not read that file. Make sure it is a valid CSV export.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        {usingLocalData && (
          <span
            className="px-2 py-1 text-[9px] font-mono rounded"
            style={{ background: '#f5a62318', color: '#f5a623', border: '1px solid #f5a62333' }}
            title="No backend is connected — Refresh/Import/Export are using local demo data (see CUSTOMER_API_CONTRACT.md)."
          >
            Local data
          </span>
        )}
        <button
          onClick={onRefresh}
          disabled={refreshing}
          title="Reload from source data"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono rounded disabled:opacity-50"
          style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
        {onImportFile && (
          <>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              title="Import customers from CSV"
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono rounded disabled:opacity-50"
              style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }}
            >
              <Upload size={12} /> {importing ? 'Importing…' : 'Import'}
            </button>
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleFileChosen} className="hidden" />
          </>
        )}
        <button
          onClick={onExport}
          disabled={exporting}
          title="Export to CSV"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono rounded disabled:opacity-50"
          style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }}
        >
          <Download size={12} /> {exporting ? 'Exporting…' : (exportLabel ?? 'Export')}
        </button>
      </div>

      {(importError || dataError) && (
        <div
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded shadow-lg"
          style={{ background: '#0d1017', border: '1px solid #f0455f44' }}
        >
          <AlertTriangle size={14} color="#f0455f" />
          <span className="text-[11px] font-mono" style={{ color: '#f0455f' }}>{importError || dataError}</span>
          <button onClick={() => { setImportError(''); onDismissError?.() }} style={{ color: '#698199' }}><X size={14} /></button>
        </div>
      )}

      {importResult && (
        <ImportSummaryModal result={importResult} onClose={() => setImportResult(null)} />
      )}
    </>
  )
}

function ImportSummaryModal({ result, onClose }: { result: ImportOutcome; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(8, 9, 13, 0.6)' }} onClick={onClose}>
      <div className="w-full max-w-sm rounded-lg p-5" style={{ background: '#0d1017', border: '1px solid #1a2333' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-3">
          {result.importedCount > 0 ? <CheckCircle size={18} color="#22c55e" /> : <AlertTriangle size={18} color="#f5a623" />}
          <h3 className="text-sm font-semibold" style={{ color: '#c8d8e8' }}>Import Complete</h3>
        </div>
        <p className="text-[11px] font-mono mb-3" style={{ color: '#8c9bab' }}>
          {result.importedCount} customer{result.importedCount === 1 ? '' : 's'} imported
          {result.skipped.length > 0 ? `, ${result.skipped.length} row${result.skipped.length === 1 ? '' : 's'} skipped` : ''}.
        </p>

        {result.skipped.length > 0 && (
          <div className="max-h-40 overflow-y-auto rounded p-2.5 mb-3" style={{ background: '#121620' }}>
            {result.skipped.map((s, i) => (
              <div key={i} className="text-[10px] font-mono mb-1" style={{ color: '#f5a623' }}>
                Row {s.row}: {s.reason}
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} className="w-full py-2 text-[10px] font-mono rounded font-bold" style={{ background: '#1a2030', color: '#c8d8e8' }}>
          Close
        </button>
      </div>
    </div>
  )
}
