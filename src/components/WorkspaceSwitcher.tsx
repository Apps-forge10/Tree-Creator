import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, CopyPlus, FolderKanban, Plus, Trash2 } from 'lucide-react';
import { TreeNode, countTreeStats } from '../utils/treeEngine';

export interface WorkspaceSummary {
  id: string;
  name: string;
  root: TreeNode;
  updatedAt: number;
}

interface WorkspaceSwitcherProps {
  workspaces: WorkspaceSummary[];
  activeId: string;
  onSelectWorkspace: (id: string) => void;
  onCreateWorkspace: () => void;
  onDuplicateWorkspace: () => void;
  onDeleteWorkspace: (id: string) => void;
}

export function WorkspaceSwitcher({
  workspaces,
  activeId,
  onSelectWorkspace,
  onCreateWorkspace,
  onDuplicateWorkspace,
  onDeleteWorkspace,
}: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch workspace project"
        title={`Workspaces (${workspaces.length})`}
        className="inline-flex items-center gap-1 h-6 px-2 text-[11px] font-medium text-[#57606a] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-[5px] hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] transition-colors cursor-pointer"
      >
        <FolderKanban className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Projects</span>
        <span className="font-mono text-[10px] tabular-nums opacity-80">
          {workspaces.length}
        </span>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Saved workspaces"
          className="absolute left-0 mt-1.5 w-68 bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg py-1.5 z-40"
        >
          <div className="px-3 py-1 flex items-center justify-between border-b border-[#d0d7de]/70 dark:border-[#30363d]">
            <span className="text-[10.5px] font-semibold text-[#656d76] dark:text-[#8b949e] uppercase tracking-wider">
              Saved Projects
            </span>
            <button
              type="button"
              onClick={() => {
                onCreateWorkspace();
                setOpen(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0969da] dark:text-[#58a6ff] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>

          <div className="max-h-56 overflow-auto py-1">
            {workspaces.map((ws) => {
              const isActive = ws.id === activeId;
              const stats = countTreeStats(ws.root);
              return (
                <div
                  key={ws.id}
                  className={`flex items-center gap-1 px-2 py-1 transition-colors ${
                    isActive
                      ? 'bg-[#ddf4ff]/70 dark:bg-[#1f3a5f]/70'
                      : 'hover:bg-[#f6f8fa] dark:hover:bg-[#21262d]'
                  }`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      setOpen(false);
                    }}
                    className="flex-1 min-w-0 px-1.5 py-0.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive
                            ? 'text-[#0969da] dark:text-[#58a6ff] opacity-100'
                            : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] truncate">
                        {ws.name}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-[#656d76] dark:text-[#8b949e] tabular-nums shrink-0">
                      {stats.folders + stats.files}
                    </span>
                  </button>
                  {workspaces.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteWorkspace(ws.id)}
                      aria-label={`Delete workspace ${ws.name}`}
                      title={`Delete ${ws.name}`}
                      className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#cf222e] dark:hover:text-[#f85149] rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#d0d7de]/70 dark:border-[#30363d] pt-1 px-2 flex items-center gap-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDuplicateWorkspace();
                setOpen(false);
              }}
              className="w-full px-2 py-1.5 flex items-center gap-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] rounded cursor-pointer"
            >
              <CopyPlus className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
              <span>Duplicate Current Project</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
