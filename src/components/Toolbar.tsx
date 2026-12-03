import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  BookOpen,
  Braces,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Code2,
  Download,
  FileArchive,
  FileImage,
  FilePlus,
  Files,
  FileText,
  FolderInput,
  FolderPlus,
  FolderTree,
  Image,
  Keyboard,
  Moon,
  Redo2,
  Share2,
  Sun,
  Terminal,
  Undo2,
} from 'lucide-react';
import { ExportFormat, ExportTheme } from '../utils/treeEngine';

interface ToolbarProps {
  theme: 'light' | 'dark';
  exportTheme: ExportTheme;
  canUndo: boolean;
  canRedo: boolean;
  lastCopied: ExportFormat | null;
  shareCopied: boolean;
  onToggleTheme: () => void;
  onChangeExportTheme: (theme: ExportTheme) => void;
  onAddFile: () => void;
  onAddFolder: () => void;
  onAddDocsAll: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSortAll: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenImport: () => void;
  onOpenShortcuts: () => void;
  onShareLink: () => void;
  onCopyExport: (format: ExportFormat) => void;
  onDownloadExport: (format: ExportFormat) => void;
  onDownloadPng: () => void;
  onDownloadZip: () => void;
}

const EXPORT_OPTIONS: ReadonlyArray<{
  id: ExportFormat;
  label: string;
  description: string;
  badge: string;
  icon: typeof FileText;
}> = [
  {
    id: 'ascii',
    label: 'ASCII Text',
    description: 'Box-drawing tree (.txt)',
    badge: 'TXT',
    icon: FileText,
  },
  {
    id: 'md',
    label: 'Markdown',
    description: 'Nested list for README (.md)',
    badge: 'MD',
    icon: BookOpen,
  },
  {
    id: 'html',
    label: 'HTML Snippet',
    description: 'Styled markup card (.html)',
    badge: 'HTML',
    icon: Code2,
  },
  {
    id: 'svg',
    label: 'SVG Vector',
    description: 'Crisp scalable graphic (.svg)',
    badge: 'SVG',
    icon: Image,
  },
  {
    id: 'json',
    label: 'JSON',
    description: 'Structured schema (.json)',
    badge: 'JSON',
    icon: Braces,
  },
  {
    id: 'sh',
    label: 'Bash Scaffold',
    description: 'mkdir & touch script (.sh)',
    badge: 'SH',
    icon: Terminal,
  },
  {
    id: 'ps1',
    label: 'PowerShell Scaffold',
    description: 'New-Item Windows script (.ps1)',
    badge: 'PS1',
    icon: Terminal,
  },
];

const EXPORT_THEMES: ReadonlyArray<{ id: ExportTheme; label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'minimal', label: 'Minimal' },
];

export function Toolbar({
  theme,
  exportTheme,
  canUndo,
  canRedo,
  lastCopied,
  shareCopied,
  onToggleTheme,
  onChangeExportTheme,
  onAddFile,
  onAddFolder,
  onAddDocsAll,
  onExpandAll,
  onCollapseAll,
  onSortAll,
  onUndo,
  onRedo,
  onOpenImport,
  onOpenShortcuts,
  onShareLink,
  onCopyExport,
  onDownloadExport,
  onDownloadPng,
  onDownloadZip,
}: ToolbarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!exportOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setExportOpen(false);
        exportBtnRef.current?.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(
          dropdownRef.current?.querySelectorAll<HTMLButtonElement>(
            'button[role="menuitem"]',
          ) ?? [],
        );
        if (items.length === 0) return;
        e.preventDefault();
        e.stopPropagation();
        const currIdx = items.indexOf(document.activeElement as HTMLButtonElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (currIdx + 1) % items.length
            : (currIdx - 1 + items.length) % items.length;
        items[nextIdx]?.focus();
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [exportOpen]);

  return (
    <header className="bg-white dark:bg-[#161b22] border-b border-[#d0d7de] dark:border-[#30363d] px-3 sm:px-4 py-1.5 sm:py-0 sm:h-11 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap shrink-0 transition-colors">
      {/* Brand */}
      <div className="order-1 flex items-center gap-1.5 shrink-0">
        <FolderTree className="w-4 h-4 text-[#0969da] dark:text-[#2f81f7]" aria-hidden="true" />
        <h1 className="text-[13px] font-semibold tracking-tight text-[#1f2328] dark:text-[#e6edf3] whitespace-nowrap">
          Tree Creator
        </h1>
      </div>

      {/* Primary Action Toolbar */}
      <nav
        aria-label="Tree actions"
        className="order-3 sm:order-2 w-full sm:w-auto flex items-center gap-1 overflow-x-auto sm:overflow-visible pt-0.5 sm:pt-0 sm:pl-2 sm:border-l sm:border-[#d0d7de]/80 dark:sm:border-[#30363d]"
      >
        <div className="inline-flex items-center bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded-md p-0.5 shrink-0">
          <button
            type="button"
            onClick={onAddFile}
            title="Add file (A)"
            className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
            <span>+ File</span>
          </button>
          <button
            type="button"
            onClick={onAddFolder}
            title="Add folder (F)"
            className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
            <span>+ Folder</span>
          </button>
          <button
            type="button"
            onClick={onAddDocsAll}
            aria-label="Add README.md and MANIFEST.md to all folders"
            title="Auto-add README.md & MANIFEST.md to all folders (skips node_modules/.venv)"
            className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Files className="w-3.5 h-3.5 text-[#0969da] dark:text-[#58a6ff]" aria-hidden="true" />
            <span>+ Docs</span>
          </button>
        </div>

        <div className="inline-flex items-center bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded-md p-0.5 shrink-0">
          <button
            type="button"
            onClick={onExpandAll}
            aria-label="Expand all folders"
            title="Expand all"
            className="inline-flex items-center gap-1 h-6 px-1.5 lg:px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
            <span className="hidden lg:inline">Expand</span>
          </button>
          <button
            type="button"
            onClick={onCollapseAll}
            aria-label="Collapse all folders"
            title="Collapse all"
            className="inline-flex items-center gap-1 h-6 px-1.5 lg:px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronsDownUp className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
            <span className="hidden lg:inline">Collapse</span>
          </button>
          <button
            type="button"
            onClick={onSortAll}
            aria-label="Sort tree alphabetically"
            title="Sort A–Z (folders first)"
            className="inline-flex items-center gap-1 h-6 px-1.5 lg:px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] hover:shadow-2xs focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownAZ className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
            <span className="hidden lg:inline">Sort</span>
          </button>
        </div>

        <div className="inline-flex items-center bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded-md p-0.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="inline-flex items-center justify-center h-6 w-6 text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex items-center justify-center h-6 w-6 text-[#1f2328] dark:text-[#e6edf3] rounded hover:bg-white dark:hover:bg-[#21262d] disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenImport}
          title="Import templates, paste, local folder, or GitHub repo (Ctrl+I)"
          className="inline-flex items-center gap-1 h-7 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderInput className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
          <span className="hidden md:inline">Import</span>
        </button>

        <button
          type="button"
          onClick={onShareLink}
          aria-label="Copy shareable link"
          title="Copy shareable tree link"
          className="inline-flex items-center gap-1 h-7 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {shareCopied ? (
            <Check className="w-3.5 h-3.5 text-[#1f883d] dark:text-[#3fb950]" aria-hidden="true" />
          ) : (
            <Share2 className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
          )}
          <span className="hidden xl:inline">{shareCopied ? 'Copied' : 'Share'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
          className="inline-flex items-center justify-center h-7 w-7 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-[#e3b341]" aria-hidden="true" />
          ) : (
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="inline-flex items-center justify-center h-7 w-7 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] focus-visible:outline-2 focus-visible:outline-[#0969da] transition-colors shrink-0 cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </nav>

      {/* Single Right-Aligned Export Dropdown */}
      <div ref={dropdownRef} className="order-2 sm:order-3 sm:ml-auto relative shrink-0">
        <button
          ref={exportBtnRef}
          type="button"
          onClick={() => setExportOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={exportOpen}
          aria-label="Export tree"
          className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded-md hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0969da] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${
              exportOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {exportOpen && (
          <div
            role="menu"
            aria-label="Export formats and downloads"
            className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg py-1.5 z-50"
          >
            {/* Export Card Theme Selector */}
            <div className="px-3 py-1.5 border-b border-[#d0d7de]/70 dark:border-[#30363d] flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold text-[#656d76] dark:text-[#8b949e] uppercase tracking-wider">
                Card theme
              </span>
              <div
                role="group"
                aria-label="Export card theme"
                className="inline-flex items-center bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded p-0.5"
              >
                {EXPORT_THEMES.map((opt) => {
                  const active = exportTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeExportTheme(opt.id)}
                      className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded-[3px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#21262d] text-[#1f2328] dark:text-[#e6edf3] shadow-2xs'
                          : 'text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold text-[#656d76] dark:text-[#8b949e] uppercase tracking-wider">
              Click to copy · Icon to download
            </div>

            {EXPORT_OPTIONS.map((item) => {
              const Icon = item.icon;
              const isLastCopied = lastCopied === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] transition-colors"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onCopyExport(item.id);
                      setExportOpen(false);
                    }}
                    className="flex-1 min-w-0 pl-3 pr-1.5 py-1.5 flex items-center justify-between gap-2 text-left focus:bg-[#ddf4ff] dark:focus:bg-[#1f3a5f] focus:outline-none cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e] shrink-0" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] leading-tight">
                          {item.label}
                        </span>
                        <span className="block text-[10.5px] text-[#656d76] dark:text-[#8b949e] truncate leading-tight mt-0.5">
                          {item.description}
                        </span>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {isLastCopied && (
                        <Check className="w-3.5 h-3.5 text-[#1f883d] dark:text-[#3fb950]" aria-hidden="true" />
                      )}
                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] text-[#57606a] dark:text-[#8b949e]">
                        {item.badge}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDownloadExport(item.id);
                      setExportOpen(false);
                    }}
                    title={`Download ${item.label}`}
                    aria-label={`Download ${item.label}`}
                    className="mr-2 p-1.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#0969da] dark:hover:text-[#58a6ff] hover:bg-white dark:hover:bg-[#30363d] rounded focus:outline-none focus:ring-1 focus:ring-[#0969da] cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

            <div className="my-1 border-t border-[#d0d7de]/70 dark:border-[#30363d]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDownloadPng();
                setExportOpen(false);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] focus:bg-[#ddf4ff] dark:focus:bg-[#1f3a5f] focus:outline-none transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FileImage className="w-3.5 h-3.5 text-[#0969da] dark:text-[#58a6ff] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] leading-tight">
                    Download PNG Image
                  </span>
                  <span className="block text-[10.5px] text-[#656d76] dark:text-[#8b949e] truncate leading-tight mt-0.5">
                    2× crisp card ({exportTheme} theme)
                  </span>
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] text-[#57606a] dark:text-[#8b949e]">
                PNG
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDownloadZip();
                setExportOpen(false);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] focus:bg-[#ddf4ff] dark:focus:bg-[#1f3a5f] focus:outline-none transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FileArchive className="w-3.5 h-3.5 text-[#1f883d] dark:text-[#3fb950] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] leading-tight">
                    Download Skeleton ZIP
                  </span>
                  <span className="block text-[10.5px] text-[#656d76] dark:text-[#8b949e] truncate leading-tight mt-0.5">
                    Real folders &amp; empty files archive
                  </span>
                </span>
              </span>
              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] text-[#57606a] dark:text-[#8b949e]">
                ZIP
              </span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
