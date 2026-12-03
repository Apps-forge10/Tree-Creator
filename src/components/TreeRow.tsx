import React, { useEffect, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  Box,
  Braces,
  ChevronRight,
  CopyPlus,
  Cpu,
  Database,
  File,
  FileArchive,
  FileCode2,
  FilePlus,
  FileSpreadsheet,
  FileText,
  Film,
  FlaskConical,
  Folder,
  FolderGit2,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Globe,
  GripVertical,
  Image,
  KeyRound,
  Lock,
  MessageSquare,
  Music,
  Palette,
  PenTool,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Type,
} from 'lucide-react';
import {
  DropMode,
  FileCategory,
  FileVisual,
  NodeType,
  TreeNode,
  getFileVisual,
  isDescendant,
} from '../utils/treeEngine';

export interface DropIndicator {
  targetId: string;
  mode: DropMode;
}

interface TreeRowProps {
  node: TreeNode;
  root: TreeNode;
  isDark: boolean;
  selectedIds: Set<string>;
  primarySelectedId: string | null;
  renamingId: string | null;
  commentingId: string | null;
  selectAllOnRename: boolean;
  dragId: string | null;
  dropIndicator: DropIndicator | null;
  onSelectRow: (node: TreeNode, e: React.MouseEvent) => void;
  onStartRename: (nodeId: string) => void;
  onCommitRename: (nodeId: string, nextName: string | null) => void;
  onStartComment: (nodeId: string) => void;
  onCommitComment: (nodeId: string, nextComment: string | null) => void;
  onAddChild: (folderId: string, type: NodeType) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onDragStartNode: (nodeId: string) => void;
  onDragEndNode: () => void;
  onUpdateDropIndicator: (indicator: DropIndicator | null) => void;
  onDropOnNode: (targetNode: TreeNode, mode: DropMode) => void;
  onContextMenuNode: (e: React.MouseEvent, node: TreeNode) => void;
}

export function TreeRow({
  node,
  root,
  isDark,
  selectedIds,
  primarySelectedId,
  renamingId,
  commentingId,
  selectAllOnRename,
  dragId,
  dropIndicator,
  onSelectRow,
  onStartRename,
  onCommitRename,
  onStartComment,
  onCommitComment,
  onAddChild,
  onDuplicateNode,
  onDeleteNode,
  onDragStartNode,
  onDragEndNode,
  onUpdateDropIndicator,
  onDropOnNode,
  onContextMenuNode,
}: TreeRowProps) {
  const isSelected = selectedIds.has(node.id);
  const isPrimarySelected = primarySelectedId === node.id;
  const isRenaming = renamingId === node.id;
  const isCommenting = commentingId === node.id;
  const isDragging = dragId === node.id;
  const activeDropMode =
    dropIndicator && dropIndicator.targetId === node.id ? dropIndicator.mode : null;

  const [draftName, setDraftName] = useState(node.name);
  const [draftComment, setDraftComment] = useState(node.comment ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const committedRef = useRef(false);
  const commentCommittedRef = useRef(false);

  useEffect(() => {
    if (isPrimarySelected && !isRenaming && !isCommenting) {
      rowRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [isPrimarySelected, isRenaming, isCommenting]);

  useEffect(() => {
    if (isRenaming) {
      committedRef.current = false;
      setDraftName(node.name);
      const timer = setTimeout(() => {
        const input = inputRef.current;
        if (!input) return;
        input.focus();
        const dot = node.name.lastIndexOf('.');
        if (!selectAllOnRename && dot > 0) {
          input.setSelectionRange(0, dot);
        } else {
          input.select();
        }
      }, 15);
      return () => clearTimeout(timer);
    }
  }, [isRenaming, node.name, selectAllOnRename]);

  useEffect(() => {
    if (isCommenting) {
      commentCommittedRef.current = false;
      setDraftComment(node.comment ?? '');
      const timer = setTimeout(() => {
        const input = commentInputRef.current;
        if (!input) return;
        input.focus();
        input.select();
      }, 15);
      return () => clearTimeout(timer);
    }
  }, [isCommenting, node.comment]);

  const finishRename = (save: boolean) => {
    if (committedRef.current) return;
    committedRef.current = true;
    onCommitRename(node.id, save ? draftName : null);
  };

  const finishComment = (save: boolean) => {
    if (commentCommittedRef.current) return;
    commentCommittedRef.current = true;
    onCommitComment(node.id, save ? draftComment : null);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (isRenaming || isCommenting) {
      e.preventDefault();
      return;
    }
    e.stopPropagation();
    onDragStartNode(node.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', node.id);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dragId || dragId === node.id) return;
    const findSrc = (curr: TreeNode): TreeNode | null => {
      if (curr.id === dragId) return curr;
      for (const child of curr.children ?? []) {
        const res = findSrc(child);
        if (res) return res;
      }
      return null;
    };
    const srcNode = findSrc(root);
    if (!srcNode) return;
    if (srcNode.type === 'folder' && isDescendant(srcNode, node.id)) return;

    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientY - rect.top) / Math.max(1, rect.height);
    let mode: DropMode;
    if (node.type === 'folder') {
      if (ratio < 0.25) mode = 'before';
      else if (ratio > 0.75) mode = 'after';
      else mode = 'inside';
    } else {
      mode = ratio < 0.5 ? 'before' : 'after';
    }

    if (!dropIndicator || dropIndicator.targetId !== node.id || dropIndicator.mode !== mode) {
      onUpdateDropIndicator({ targetId: node.id, mode });
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      if (dropIndicator?.targetId === node.id) {
        onUpdateDropIndicator(null);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragId || !dropIndicator || dropIndicator.targetId !== node.id) return;
    onDropOnNode(node, dropIndicator.mode);
  };

  const visual = node.type === 'file' ? getFileVisual(node.name) : null;
  const dotIdx = node.type === 'file' ? node.name.lastIndexOf('.') : -1;
  const hasSplitExt = dotIdx > 0 && dotIdx < node.name.length - 1;
  const resolvedAccent = visual ? (isDark ? visual.accentTextDark : visual.accentText) : '';

  return (
    <div data-node-id={node.id}>
      <div
        ref={rowRef}
        data-selected={isSelected ? 'true' : 'false'}
        draggable={!isRenaming && !isCommenting}
        onDragStart={handleDragStart}
        onDragEnd={onDragEndNode}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onContextMenu={(e) => {
          if (isRenaming || isCommenting) return;
          e.preventDefault();
          e.stopPropagation();
          onContextMenuNode(e, node);
        }}
        className={[
          'group relative flex items-center gap-1 px-1.5 py-[1px] min-h-[26px] rounded-[5px] select-none transition-colors duration-100',
          isSelected
            ? 'bg-[#ddf4ff] dark:bg-[#1f3a5f] ring-1 ring-inset ring-[#54aeff]/60 dark:ring-[#388bfd]/60'
            : 'hover:bg-[#f6f8fa] dark:hover:bg-[#21262d]',
          isDragging ? 'opacity-40' : '',
          activeDropMode === 'inside'
            ? 'bg-[#dafbe1] dark:bg-[#1b4721] outline-1 outline-dashed outline-[#1f883d] dark:outline-[#3fb950] -outline-offset-1'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {activeDropMode === 'before' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 right-1.5 -top-[1px] h-[2px] bg-[#0969da] dark:bg-[#58a6ff] rounded-full"
          />
        )}
        {activeDropMode === 'after' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 right-1.5 -bottom-[1px] h-[2px] bg-[#0969da] dark:bg-[#58a6ff] rounded-full"
          />
        )}

        <GripVertical
          aria-hidden="true"
          className={`w-3 h-3 text-[#8c959f] dark:text-[#6e7681] shrink-0 transition-opacity cursor-grab hidden sm:block ${
            isSelected ? 'opacity-60' : 'opacity-0 group-hover:opacity-60'
          }`}
        />

        {isRenaming ? (
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0 text-[#656d76] dark:text-[#8b949e]">
              {node.type === 'folder' && (
                <ChevronRight
                  className={`w-3 h-3 transition-transform duration-150 ${
                    node.expanded ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
              )}
            </span>
            <NodeIcon node={node} visual={visual} isDark={isDark} />
            <input
              ref={inputRef}
              type="text"
              aria-label={`Rename ${node.name}`}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => finishRename(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  finishRename(true);
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  finishRename(false);
                }
                e.stopPropagation();
              }}
              className="flex-1 min-w-0 text-[12.5px] leading-tight px-1.5 py-0.5 bg-white dark:bg-[#0d1117] border border-[#0969da] dark:border-[#58a6ff] rounded text-[#1f2328] dark:text-[#e6edf3] outline-none"
            />
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={(e) => onSelectRow(node, e)}
              onDoubleClick={() => onStartRename(node.id)}
              title={
                node.type === 'folder'
                  ? `${node.name}/ (${node.children?.length ?? 0} items)${node.comment ? ` — ${node.comment}` : ''}`
                  : `${node.name} — ${visual!.categoryLabel}${node.comment ? ` — ${node.comment}` : ''}`
              }
              aria-expanded={node.type === 'folder' ? Boolean(node.expanded) : undefined}
              aria-label={
                node.type === 'folder'
                  ? `${node.name} folder, ${node.expanded ? 'expanded' : 'collapsed'}`
                  : `${node.name} file`
              }
              className="flex items-center gap-1.5 min-w-0 text-left py-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0969da] rounded shrink-0 max-w-full"
            >
              <span className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0 text-[#656d76] dark:text-[#8b949e]">
                {node.type === 'folder' && (
                  <ChevronRight
                    className={`w-3 h-3 transition-transform duration-150 ${
                      node.expanded ? 'rotate-90' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <NodeIcon node={node} visual={visual} isDark={isDark} />
              <span className="text-[12.5px] leading-snug truncate">
                {node.type === 'folder' ? (
                  <span className="font-medium text-[#1f2328] dark:text-[#e6edf3]">
                    {node.name}
                  </span>
                ) : hasSplitExt ? (
                  <>
                    <span className="text-[#1f2328] dark:text-[#e6edf3]">
                      {node.name.slice(0, dotIdx)}
                    </span>
                    <span className="text-[#57606a] dark:text-[#8b949e]">
                      {node.name.slice(dotIdx)}
                    </span>
                  </>
                ) : (
                  <span className="text-[#1f2328] dark:text-[#e6edf3]">{node.name}</span>
                )}
              </span>
            </button>

            {isCommenting ? (
              <input
                ref={commentInputRef}
                type="text"
                aria-label={`Comment for ${node.name}`}
                value={draftComment}
                placeholder="Add inline comment..."
                onChange={(e) => setDraftComment(e.target.value)}
                onBlur={() => finishComment(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    finishComment(true);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    finishComment(false);
                  }
                  e.stopPropagation();
                }}
                className="flex-1 min-w-[120px] text-[11.5px] leading-tight px-1.5 py-0.5 bg-white dark:bg-[#0d1117] border border-[#0969da] dark:border-[#58a6ff] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76] dark:placeholder:text-[#8b949e] outline-none"
              />
            ) : node.comment ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStartComment(node.id);
                }}
                title={`Edit comment: ${node.comment}`}
                className="text-[11px] italic text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] truncate min-w-0 flex-1 text-left cursor-pointer"
              >
                # {node.comment}
              </button>
            ) : (
              <span
                onClick={(e) => onSelectRow(node, e)}
                onDoubleClick={() => onStartRename(node.id)}
                className="flex-1 min-w-0 h-5 cursor-pointer"
              />
            )}
          </div>
        )}

        {!isRenaming && !isCommenting && (
          <div className="relative flex items-center shrink-0">
            {node.type === 'file' && visual && (
              <span
                aria-hidden="true"
                className={`font-mono text-[9.5px] font-semibold leading-none px-1.5 py-[3px] rounded-[3px] border tracking-wide uppercase transition-opacity duration-100 pointer-events-none ${
                  isSelected
                    ? 'hidden'
                    : 'hidden sm:inline-flex group-hover:hidden group-focus-within:hidden'
                }`}
                style={{
                  backgroundColor: isDark ? `${visual.color}24` : `${visual.color}14`,
                  borderColor: isDark ? `${visual.color}55` : `${visual.color}36`,
                  color: resolvedAccent,
                }}
              >
                {visual.shortLabel}
              </span>
            )}

            {node.type === 'folder' && (node.children?.length ?? 0) > 0 && (
              <span
                aria-hidden="true"
                className={`font-mono text-[10px] text-[#8c959f] dark:text-[#6e7681] tabular-nums pr-1 transition-opacity duration-100 pointer-events-none ${
                  isSelected
                    ? 'hidden'
                    : 'hidden sm:inline group-hover:hidden group-focus-within:hidden'
                }`}
              >
                {node.children!.length}
              </span>
            )}

            <div
              className={`items-center gap-0.5 shrink-0 ${
                isPrimarySelected && selectedIds.size === 1
                  ? 'flex'
                  : 'hidden group-hover:flex group-focus-within:flex'
              }`}
            >
              {node.type === 'folder' && (
                <>
                  <button
                    type="button"
                    onClick={() => onAddChild(node.id, 'file')}
                    title={`Add file inside ${node.name} (A)`}
                    aria-label={`Add file inside ${node.name}`}
                    className="p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
                  >
                    <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddChild(node.id, 'folder')}
                    title={`Add folder inside ${node.name} (F)`}
                    aria-label={`Add folder inside ${node.name}`}
                    className="p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
                  >
                    <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => onStartComment(node.id)}
                title={`Edit comment for ${node.name} (M)`}
                aria-label={`Edit comment for ${node.name}`}
                className={`p-0.5 hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da] ${
                  node.comment
                    ? 'text-[#0969da] dark:text-[#58a6ff]'
                    : 'text-[#656d76] dark:text-[#8b949e]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicateNode(node.id)}
                title={`Duplicate ${node.name} (D)`}
                aria-label={`Duplicate ${node.name}`}
                className="p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
              >
                <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onStartRename(node.id)}
                title={`Rename ${node.name} (F2)`}
                aria-label={`Rename ${node.name}`}
                className="p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteNode(node.id)}
                title={`Delete ${node.name} (Del)`}
                aria-label={`Delete ${node.name}`}
                className="p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#cf222e] dark:hover:text-[#f85149] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {node.type === 'folder' && node.expanded && (node.children?.length ?? 0) > 0 && (
        <div className="ml-[15px] border-l border-[#d0d7de]/85 dark:border-[#30363d] pl-1.5">
          {node.children!.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              root={root}
              isDark={isDark}
              selectedIds={selectedIds}
              primarySelectedId={primarySelectedId}
              renamingId={renamingId}
              commentingId={commentingId}
              selectAllOnRename={selectAllOnRename}
              dragId={dragId}
              dropIndicator={dropIndicator}
              onSelectRow={onSelectRow}
              onStartRename={onStartRename}
              onCommitRename={onCommitRename}
              onStartComment={onStartComment}
              onCommitComment={onCommitComment}
              onAddChild={onAddChild}
              onDuplicateNode={onDuplicateNode}
              onDeleteNode={onDeleteNode}
              onDragStartNode={onDragStartNode}
              onDragEndNode={onDragEndNode}
              onUpdateDropIndicator={onUpdateDropIndicator}
              onDropOnNode={onDropOnNode}
              onContextMenuNode={onContextMenuNode}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getCategoryGlyph(category: FileCategory): React.ReactNode {
  const cls = 'w-3 h-3';
  switch (category) {
    case 'react':
      return <Atom className={cls} aria-hidden="true" />;
    case 'typescript':
    case 'javascript':
    case 'code':
      return <FileCode2 className={cls} aria-hidden="true" />;
    case 'web':
      return <Globe className={cls} aria-hidden="true" />;
    case 'style':
      return <Palette className={cls} aria-hidden="true" />;
    case 'data':
      return <Braces className={cls} aria-hidden="true" />;
    case 'config':
      return <SlidersHorizontal className={cls} aria-hidden="true" />;
    case 'env':
      return <KeyRound className={cls} aria-hidden="true" />;
    case 'markdown':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'doc':
      return <FileText className={cls} aria-hidden="true" />;
    case 'sheet':
      return <FileSpreadsheet className={cls} aria-hidden="true" />;
    case 'image':
      return <Image className={cls} aria-hidden="true" />;
    case 'vector':
      return <PenTool className={cls} aria-hidden="true" />;
    case 'audio':
      return <Music className={cls} aria-hidden="true" />;
    case 'video':
      return <Film className={cls} aria-hidden="true" />;
    case 'archive':
      return <FileArchive className={cls} aria-hidden="true" />;
    case 'font':
      return <Type className={cls} aria-hidden="true" />;
    case 'database':
      return <Database className={cls} aria-hidden="true" />;
    case 'shell':
      return <Terminal className={cls} aria-hidden="true" />;
    case 'test':
      return <FlaskConical className={cls} aria-hidden="true" />;
    case 'git':
      return <GitBranch className={cls} aria-hidden="true" />;
    case 'docker':
      return <Box className={cls} aria-hidden="true" />;
    case 'lock':
      return <Lock className={cls} aria-hidden="true" />;
    case 'security':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'binary':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'text':
      return <FileText className={cls} aria-hidden="true" />;
    case 'generic':
    default:
      return <File className={cls} aria-hidden="true" />;
  }
}

function NodeIcon({
  node,
  visual,
  isDark,
}: {
  node: TreeNode;
  visual: FileVisual | null;
  isDark: boolean;
}) {
  if (node.type === 'folder') {
    const lower = node.name.trim().toLowerCase();
    const isGitFolder = lower === '.git' || lower === '.github';
    return (
      <span className="inline-flex items-center justify-center w-[18px] h-[18px] shrink-0">
        {isGitFolder ? (
          <FolderGit2 className="w-4 h-4 text-[#f14e32] fill-[#f14e32]/15" aria-hidden="true" />
        ) : node.expanded ? (
          <FolderOpen className="w-4 h-4 text-[#d4a04a] fill-[#dcb67a]/35" aria-hidden="true" />
        ) : (
          <Folder className="w-4 h-4 text-[#d4a04a] fill-[#dcb67a]/35" aria-hidden="true" />
        )}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center justify-center w-[18px] h-[18px] rounded-[4px] border shrink-0"
      style={{
        backgroundColor: isDark ? `${visual!.color}26` : `${visual!.color}16`,
        borderColor: isDark ? `${visual!.color}52` : `${visual!.color}38`,
        color: isDark ? visual!.accentTextDark : visual!.accentText,
      }}
    >
      {getCategoryGlyph(visual!.category)}
    </span>
  );
}
