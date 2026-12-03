import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  CopyPlus,
  FilePlus,
  Files,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FolderSymlink,
  MessageSquare,
  Pencil,
  Trash2,
} from 'lucide-react';
import { TreeNode } from '../utils/treeEngine';

export interface ContextMenuState {
  x: number;
  y: number;
  targetType: 'root' | 'node';
  nodeId: string;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  targetNode: TreeNode | null;
  selectedCount: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onClose: () => void;
  onAddFile: (folderId: string) => void;
  onAddFolder: (folderId: string) => void;
  onAddDocsToFolder: (folderId: string) => void;
  onToggleExpand: (folderId: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSortFolder: (folderId: string) => void;
  onDuplicate: (nodeId: string) => void;
  onRename: (nodeId: string) => void;
  onEditComment: (nodeId: string) => void;
  onRenameRoot: () => void;
  onCopyPath: (nodeId: string) => void;
  onMoveUp: (nodeId: string) => void;
  onMoveDown: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onBatchDuplicate: () => void;
  onBatchMoveTo: () => void;
  onBatchDelete: () => void;
  onOpenImport: () => void;
}

interface MenuItemDef {
  id: string;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

type MenuSection = MenuItemDef[];

export function ContextMenu({
  menu,
  targetNode,
  selectedCount,
  canMoveUp,
  canMoveDown,
  onClose,
  onAddFile,
  onAddFolder,
  onAddDocsToFolder,
  onToggleExpand,
  onExpandAll,
  onCollapseAll,
  onSortFolder,
  onDuplicate,
  onRename,
  onEditComment,
  onRenameRoot,
  onCopyPath,
  onMoveUp,
  onMoveDown,
  onDelete,
  onBatchDuplicate,
  onBatchMoveTo,
  onBatchDelete,
  onOpenImport,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: menu?.x ?? 0,
    top: menu?.y ?? 0,
  });

  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 8;
    const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
    setPos({
      left: Math.min(Math.max(pad, menu.x), maxLeft),
      top: Math.min(Math.max(pad, menu.y), maxTop),
    });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(
          menuRef.current?.querySelectorAll<HTMLButtonElement>(
            'button[role="menuitem"]:not(:disabled)',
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
    const handleDismiss = () => onClose();

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
    };
  }, [menu, onClose]);

  useEffect(() => {
    if (!menu) return;
    const first = menuRef.current?.querySelector<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)',
    );
    first?.focus();
  }, [menu]);

  if (!menu) return null;

  const sections: MenuSection[] = [];

  if (menu.targetType === 'root') {
    sections.push([
      {
        id: 'root-new-file',
        label: 'New File in Root',
        shortcut: 'A',
        icon: <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onAddFile(menu.nodeId),
      },
      {
        id: 'root-new-folder',
        label: 'New Folder in Root',
        shortcut: 'F',
        icon: <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onAddFolder(menu.nodeId),
      },
      {
        id: 'root-add-docs',
        label: 'Add README & MANIFEST (All)',
        icon: <Files className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onAddDocsToFolder(menu.nodeId),
      },
    ]);
    sections.push([
      {
        id: 'root-expand',
        label: 'Expand All',
        icon: <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onExpandAll,
      },
      {
        id: 'root-collapse',
        label: 'Collapse All',
        icon: <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onCollapseAll,
      },
      {
        id: 'root-sort',
        label: 'Sort Tree A–Z',
        icon: <ArrowDownAZ className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onSortFolder(menu.nodeId),
      },
    ]);
    sections.push([
      {
        id: 'root-rename',
        label: 'Rename Project',
        icon: <Pencil className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onRenameRoot,
      },
      {
        id: 'root-import',
        label: 'Templates & Import',
        shortcut: 'Ctrl+I',
        icon: <FolderInput className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onOpenImport,
      },
    ]);
  } else if (selectedCount > 1) {
    sections.push([
      {
        id: 'batch-duplicate',
        label: `Duplicate Selected (${selectedCount})`,
        shortcut: 'D',
        icon: <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onBatchDuplicate,
      },
      {
        id: 'batch-move-to',
        label: `Move Selected To…`,
        icon: <FolderSymlink className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: onBatchMoveTo,
      },
    ]);
    sections.push([
      {
        id: 'batch-delete',
        label: `Delete Selected (${selectedCount})`,
        shortcut: 'Del',
        icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
        danger: true,
        onSelect: onBatchDelete,
      },
    ]);
  } else if (targetNode) {
    const isFolder = targetNode.type === 'folder';

    if (isFolder) {
      sections.push([
        {
          id: 'new-file',
          label: 'New File',
          shortcut: 'A',
          icon: <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onAddFile(targetNode.id),
        },
        {
          id: 'new-folder',
          label: 'New Folder',
          shortcut: 'F',
          icon: <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onAddFolder(targetNode.id),
        },
        {
          id: 'folder-add-docs',
          label: 'Add README & MANIFEST Here',
          icon: <Files className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onAddDocsToFolder(targetNode.id),
        },
      ]);
      sections.push([
        {
          id: 'toggle',
          label: targetNode.expanded ? 'Collapse Folder' : 'Expand Folder',
          shortcut: 'Space',
          icon: <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onToggleExpand(targetNode.id),
        },
        {
          id: 'sort-folder',
          label: 'Sort Contents A–Z',
          icon: <ArrowDownAZ className="w-3.5 h-3.5" aria-hidden="true" />,
          disabled: (targetNode.children?.length ?? 0) < 2,
          onSelect: () => onSortFolder(targetNode.id),
        },
      ]);
    } else {
      sections.push([
        {
          id: 'new-sibling-file',
          label: 'New File Here',
          shortcut: 'A',
          icon: <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onAddFile(targetNode.id),
        },
        {
          id: 'new-sibling-folder',
          label: 'New Folder Here',
          shortcut: 'F',
          icon: <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />,
          onSelect: () => onAddFolder(targetNode.id),
        },
      ]);
    }

    sections.push([
      {
        id: 'edit-comment',
        label: targetNode.comment ? 'Edit Comment' : 'Add Comment',
        shortcut: 'M',
        icon: <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onEditComment(targetNode.id),
      },
      {
        id: 'duplicate',
        label: 'Duplicate',
        shortcut: 'D',
        icon: <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onDuplicate(targetNode.id),
      },
      {
        id: 'rename',
        label: 'Rename',
        shortcut: 'F2',
        icon: <Pencil className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onRename(targetNode.id),
      },
      {
        id: 'copy-path',
        label: 'Copy Path',
        icon: <Copy className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onCopyPath(targetNode.id),
      },
    ]);

    sections.push([
      {
        id: 'move-up',
        label: 'Move Up',
        shortcut: 'Alt+↑',
        icon: <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />,
        disabled: !canMoveUp,
        onSelect: () => onMoveUp(targetNode.id),
      },
      {
        id: 'move-down',
        label: 'Move Down',
        shortcut: 'Alt+↓',
        icon: <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />,
        disabled: !canMoveDown,
        onSelect: () => onMoveDown(targetNode.id),
      },
    ]);

    sections.push([
      {
        id: 'delete',
        label: 'Delete',
        shortcut: 'Del',
        icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
        danger: true,
        onSelect: () => onDelete(targetNode.id),
      },
    ]);
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={
        menu.targetType === 'root'
          ? 'Project root actions'
          : selectedCount > 1
            ? `Batch actions for ${selectedCount} items`
            : `Actions for ${targetNode?.name ?? 'item'}`
      }
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-50 min-w-[220px] bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg py-1 text-[12px] text-[#1f2328] dark:text-[#e6edf3] select-none"
    >
      {sections.map((section, sIdx) => (
        <React.Fragment key={sIdx}>
          {sIdx > 0 && (
            <div role="separator" className="my-1 border-t border-[#d0d7de]/70 dark:border-[#30363d]" />
          )}
          {section.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                item.onSelect();
                onClose();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none ${
                item.danger
                  ? 'text-[#cf222e] dark:text-[#f85149] hover:bg-[#ffebe9] dark:hover:bg-[#490202]/60 focus:bg-[#ffebe9] dark:focus:bg-[#490202]/60'
                  : 'text-[#1f2328] dark:text-[#e6edf3] hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] focus:bg-[#ddf4ff] dark:focus:bg-[#1f3a5f]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className={
                    item.danger
                      ? 'text-[#cf222e] dark:text-[#f85149]'
                      : 'text-[#656d76] dark:text-[#8b949e]'
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate font-medium">{item.label}</span>
              </span>
              {item.shortcut && (
                <span className="text-[11px] font-mono text-[#656d76] dark:text-[#8b949e] shrink-0">
                  {item.shortcut}
                </span>
              )}
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}
