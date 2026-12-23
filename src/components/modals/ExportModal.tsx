import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Download, Copy, Check, FileCode2, Upload } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { buildExportFiles, downloadProjectZip } from '../../utils/exportProject';

export function ExportModal() {
  const open = useBuilderStore((s) => s.exportModalOpen);
  const page = useBuilderStore((s) => s.page);
  const setExportModalOpen = useBuilderStore((s) => s.setExportModalOpen);
  const applyGeneratedPage = useBuilderStore((s) => s.applyGeneratedPage);
  const showNotice = useBuilderStore((s) => s.showNotice);

  const files = useMemo(() => (open ? buildExportFiles(page) : []), [open, page]);
  const [selectedPath, setSelectedPath] = useState('src/App.tsx');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setExportModalOpen]);

  if (!open) return null;

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadProjectZip(page);
      showNotice('ZIP-Projekt erfolgreich heruntergeladen');
    } finally {
      setDownloading(false);
    }
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ''));
        applyGeneratedPage(parsed);
        setExportModalOpen(false);
      } catch {
        setImportError('Ungültige JSON-Schema-Datei.');
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSchemaJson = () => {
    const slug =
      page.brandName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'forma3d-schema';
    const blob = new Blob([JSON.stringify(page, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-schema.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showNotice('Seiten-Schema als JSON gespeichert');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="React & 3D Code-Export"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex h-[84vh] max-h-[720px] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#101116] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Eigenständiges React + 3D Projekt exportieren
            </h2>
            <p className="text-xs text-zinc-400">
              {files.length} Dateien · React 19, Tailwind CSS v4, React Three Fiber & Framer Motion — ohne Builder-Abhängigkeiten
            </p>
            {importError && (
              <p className="mt-1 text-xs text-red-400" role="alert">
                {importError}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleImportJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#171922] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/30 hover:text-white whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Schema-JSON laden</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSchemaJson}
              className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#171922] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/30 hover:text-white whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Schema-JSON speichern</span>
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadZip}
              className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading ? 'Packe ZIP...' : 'Als .ZIP herunterladen'}</span>
            </button>
            <button
              type="button"
              onClick={() => setExportModalOpen(false)}
              aria-label="Export-Dialog schließen"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* File Tree + Code Viewer */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-12">
          <div className="overflow-y-auto border-b border-white/10 bg-[#0D0E13] p-2.5 md:col-span-3 md:border-b-0 md:border-r">
            <p className="px-2 pb-2 text-[11px] font-medium text-zinc-400">Projektdateien</p>
            <div className="space-y-0.5">
              {files.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors ${
                    activeFile?.path === file.path
                      ? 'bg-blue-600/20 text-blue-200'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col overflow-hidden bg-[#08090D] md:col-span-9">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
              <span className="font-mono text-xs text-zinc-300">{activeFile?.path}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded border border-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-white/10"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>Kopiert</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Code kopieren</span>
                  </>
                )}
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-300">
              <code>{activeFile?.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
