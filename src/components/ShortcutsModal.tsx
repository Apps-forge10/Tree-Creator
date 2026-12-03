import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Navigation & Selection',
    items: [
      { keys: '↑ / ↓', label: 'Move selection up or down' },
      { keys: '→', label: 'Expand folder or enter first child' },
      { keys: '←', label: 'Collapse folder or jump to parent' },
      { keys: 'Space', label: 'Toggle selected folder' },
      { keys: 'Ctrl/Cmd + Click', label: 'Toggle multi-select item' },
      { keys: 'Shift + Click', label: 'Select contiguous range' },
      { keys: 'Ctrl/Cmd + A', label: 'Select all visible items' },
    ],
  },
  {
    title: 'Create & Edit',
    items: [
      { keys: 'A', label: 'New file in selected folder' },
      { keys: 'F', label: 'New folder in selected folder' },
      { keys: '/', label: 'Focus quick-add path input' },
      { keys: 'F2 / R', label: 'Rename selected item' },
      { keys: 'M', label: 'Add or edit inline comment' },
      { keys: 'D / Ctrl+D', label: 'Duplicate selected item(s)' },
      { keys: 'Del / Backspace', label: 'Delete selected item(s)' },
    ],
  },
  {
    title: 'Reorder & History',
    items: [
      { keys: 'Alt + ↑ / ↓', label: 'Move item up or down' },
      { keys: 'Alt + → / ←', label: 'Indent into folder / Outdent' },
      { keys: 'Ctrl+Z', label: 'Undo change' },
      { keys: 'Ctrl+Shift+Z', label: 'Redo change' },
      { keys: 'Ctrl+I', label: 'Open Templates & Import' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1f2328]/45 dark:bg-black/60 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-dialog-title"
        className="w-full max-w-lg bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#d0d7de] dark:border-[#30363d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#0969da] dark:text-[#58a6ff]" aria-hidden="true" />
            <h2 id="shortcuts-dialog-title" className="text-[14px] font-semibold text-[#1f2328] dark:text-[#e6edf3]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[70vh] overflow-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-[11px] font-semibold text-[#656d76] dark:text-[#8b949e] uppercase tracking-wider mb-2">
                {group.title}
              </h3>
              <div className="divide-y divide-[#d0d7de]/50 dark:divide-[#30363d] border border-[#d0d7de] dark:border-[#30363d] rounded-md">
                {group.items.map((item) => (
                  <div
                    key={item.keys}
                    className="px-3 py-1.5 flex items-center justify-between gap-4 text-[12px]"
                  >
                    <span className="text-[#1f2328] dark:text-[#e6edf3]">{item.label}</span>
                    <kbd className="font-mono text-[11px] px-1.5 py-0.5 bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] shrink-0">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
