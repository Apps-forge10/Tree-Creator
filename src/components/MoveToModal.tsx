import { useMemo, useState } from 'react';
import { Folder, FolderSymlink, X } from 'lucide-react';
import { TreeNode, findNode, getAllFolders, isDescendant } from '../utils/treeEngine';

interface MoveToModalProps {
  open: boolean;
  root: TreeNode;
  movingIds: string[];
  onClose: () => void;
  onMoveToFolder: (targetFolderId: string) => void;
}

export function MoveToModal({
  open,
  root,
  movingIds,
  onClose,
  onMoveToFolder,
}: MoveToModalProps) {
  const [query, setQuery] = useState('');

  const folders = useMemo(() => {
    const all = getAllFolders(root);
    const movingSet = new Set(movingIds);
    const movingNodes = movingIds
      .map((id) => findNode(root, id)?.node)
      .filter((n): n is TreeNode => Boolean(n));

    return all.filter((f) => {
      if (movingSet.has(f.id)) return false;
      for (const m of movingNodes) {
        if (m.type === 'folder' && isDescendant(m, f.id)) return false;
      }
      if (query.trim()) {
        return f.path.toLowerCase().includes(query.trim().toLowerCase());
      }
      return true;
    });
  }, [root, movingIds, query]);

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
        aria-labelledby="move-dialog-title"
        className="w-full max-w-md bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#d0d7de] dark:border-[#30363d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderSymlink className="w-4 h-4 text-[#0969da] dark:text-[#58a6ff]" aria-hidden="true" />
            <h2 id="move-dialog-title" className="text-[14px] font-semibold text-[#1f2328] dark:text-[#e6edf3]">
              Move {movingIds.length} {movingIds.length === 1 ? 'item' : 'items'} to folder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close move dialog"
            className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3 space-y-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter destination folder..."
            aria-label="Filter destination folder"
            autoFocus
            className="w-full h-8 px-2.5 text-[12px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76] dark:placeholder:text-[#8b949e] focus:bg-white dark:focus:bg-[#0d1117] focus:border-[#0969da] outline-none"
          />

          <div className="max-h-60 overflow-auto border border-[#d0d7de] dark:border-[#30363d] rounded-md divide-y divide-[#d0d7de]/50 dark:divide-[#30363d]/60">
            {folders.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12px] text-[#656d76] dark:text-[#8b949e]">
                No valid destination folders available.
              </div>
            ) : (
              folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onMoveToFolder(folder.id);
                    onClose();
                  }}
                  style={{ paddingLeft: `${10 + folder.depth * 14}px` }}
                  className="w-full pr-3 py-2 flex items-center gap-2 text-left text-[12px] text-[#1f2328] dark:text-[#e6edf3] hover:bg-[#ddf4ff]/70 dark:hover:bg-[#1f3a5f] transition-colors cursor-pointer"
                >
                  <Folder className="w-3.5 h-3.5 text-[#d4a04a] fill-[#dcb67a]/35 shrink-0" aria-hidden="true" />
                  <span className="font-mono truncate">{folder.path}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
