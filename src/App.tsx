import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CopyPlus,
  CornerDownLeft,
  FilePlus,
  Folder,
  FolderPlus,
  FolderSymlink,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Toolbar } from './components/Toolbar';
import { DropIndicator, TreeRow } from './components/TreeRow';
import { ImportModal } from './components/ImportModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ContextMenu, ContextMenuState } from './components/ContextMenu';
import { MoveToModal } from './components/MoveToModal';
import { WorkspaceSummary, WorkspaceSwitcher } from './components/WorkspaceSwitcher';
import {
  DropMode,
  ExportFormat,
  ExportTheme,
  NodeType,
  ProjectTemplate,
  TreeNode,
  addByPath,
  addChildNode,
  addDocsToFolders,
  buildSkeletonZip,
  cloneTree,
  collectExtensionBreakdown,
  countTreeStats,
  createIdGenerator,
  createInitialTree,
  duplicateNode,
  duplicateNodes,
  expandAllNodes,
  filterTree,
  findNode,
  getExportContent,
  getNodePath,
  getVisibleNodeIds,
  indentNode,
  moveNode,
  moveNodeToRootEnd,
  moveNodesToFolder,
  nudgeNodeVertical,
  outdentNode,
  parseTextToNodes,
  removeNode,
  removeNodes,
  renameNode,
  resolveAddTargetFolderId,
  setFolderExpanded,
  setNodeComment,
  sortFolderChildren,
  sortTreeAlphabetically,
  toggleFolderExpanded,
} from './utils/treeEngine';
import {
  decodeShareHash,
  downloadBlob,
  downloadTextFile,
  encodeShareHash,
  getDownloadFilename,
  getExportMimeType,
  svgToPngBlob,
} from './utils/exportClient';

const LEGACY_STORAGE_KEY = 'tree_creator_state_v1';
const WORKSPACES_STORAGE_KEY = 'tree_creator_workspaces_v2';
const THEME_STORAGE_KEY = 'tree_creator_theme_v1';
const EXPORT_THEME_STORAGE_KEY = 'tree_creator_export_theme_v1';
const MAX_HISTORY = 50;

interface ToastState {
  message: string;
  isError: boolean;
  visible: boolean;
}

function hydrateNodeTree(rawNode: unknown, nextId: () => string): TreeNode | null {
  if (!rawNode || typeof rawNode !== 'object') return null;
  const rec = rawNode as Record<string, unknown>;
  const name = typeof rec.name === 'string' ? rec.name.trim() : '';
  if (!name) return null;
  const comment = typeof rec.comment === 'string' ? rec.comment.trim() : undefined;
  if (rec.type === 'folder' || Array.isArray(rec.children)) {
    const kids = Array.isArray(rec.children)
      ? rec.children
          .map((c) => hydrateNodeTree(c, nextId))
          .filter((x): x is TreeNode => x !== null)
      : [];
    return comment
      ? {
          id: nextId(),
          type: 'folder',
          name,
          comment,
          expanded: Boolean(rec.expanded ?? true),
          children: kids,
        }
      : {
          id: nextId(),
          type: 'folder',
          name,
          expanded: Boolean(rec.expanded ?? true),
          children: kids,
        };
  }
  return comment ? { id: nextId(), type: 'file', name, comment } : { id: nextId(), type: 'file', name };
}

function loadInitialWorkspaces(nextId: () => string): {
  workspaces: WorkspaceSummary[];
  activeId: string;
} {
  try {
    const v2Raw = localStorage.getItem(WORKSPACES_STORAGE_KEY);
    if (v2Raw) {
      const parsed = JSON.parse(v2Raw) as {
        activeId?: string;
        workspaces?: Array<{ id?: string; name?: string; root?: unknown; updatedAt?: number }>;
      };
      if (Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
        const hydrated: WorkspaceSummary[] = [];
        for (const ws of parsed.workspaces) {
          const root = hydrateNodeTree(ws.root, nextId);
          if (root) {
            hydrated.push({
              id: typeof ws.id === 'string' && ws.id ? ws.id : `ws-${hydrated.length + 1}`,
              name: typeof ws.name === 'string' && ws.name.trim() ? ws.name.trim() : root.name,
              root,
              updatedAt: typeof ws.updatedAt === 'number' ? ws.updatedAt : Date.now(),
            });
          }
        }
        if (hydrated.length > 0) {
          const validActive = hydrated.some((w) => w.id === parsed.activeId)
            ? (parsed.activeId as string)
            : hydrated[0].id;
          return { workspaces: hydrated, activeId: validActive };
        }
      }
    }
  } catch {
    // Fall through to legacy migration
  }

  // Migrate legacy single-tree storage smoothly
  let firstRoot: TreeNode | null = null;
  try {
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsed = parseTextToNodes(legacyRaw, nextId);
      if (parsed.rootName || parsed.nodes.length > 0) {
        firstRoot = {
          id: nextId(),
          type: 'folder',
          name: parsed.rootName || 'my-project',
          expanded: true,
          children: parsed.nodes,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }

  if (!firstRoot) {
    firstRoot = createInitialTree(nextId);
  }
  const initialWs: WorkspaceSummary = {
    id: 'ws-1',
    name: firstRoot.name,
    root: firstRoot,
    updatedAt: Date.now(),
  };
  return { workspaces: [initialWs], activeId: initialWs.id };
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

function loadInitialExportTheme(): ExportTheme {
  try {
    const saved = localStorage.getItem(EXPORT_THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'minimal') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export default function App() {
  const idGenRef = useRef<(() => string) | null>(null);
  if (!idGenRef.current) {
    idGenRef.current = createIdGenerator();
  }

  const initialWsData = useRef<{ workspaces: WorkspaceSummary[]; activeId: string } | null>(null);
  if (!initialWsData.current) {
    initialWsData.current = loadInitialWorkspaces(idGenRef.current);
  }

  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>(initialWsData.current.workspaces);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initialWsData.current.activeId);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0],
    [workspaces, activeWorkspaceId],
  );

  const [root, setRoot] = useState<TreeNode>(activeWorkspace.root);
  const [past, setPast] = useState<TreeNode[]>([]);
  const [future, setFuture] = useState<TreeNode[]>([]);

  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [exportTheme, setExportTheme] = useState<ExportTheme>(loadInitialExportTheme);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionAnchorId, setSelectionAnchorId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [commentingId, setCommentingId] = useState<string | null>(null);
  const [selectAllOnRename, setSelectAllOnRename] = useState(false);
  const [renamingRoot, setRenamingRoot] = useState(false);
  const [rootDraft, setRootDraft] = useState(root.name);
  const [quickPath, setQuickPath] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);
  const [lastCopied, setLastCopied] = useState<ExportFormat | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [moveToOpen, setMoveToOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [filterQuery, setFilterQuery] = useState('');
  const [extFilter, setExtFilter] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>({
    message: '',
    isError: false,
    visible: false,
  });

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootInputRef = useRef<HTMLInputElement>(null);
  const quickInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<TreeNode>(root);
  rootRef.current = root;

  const primarySelectedId = selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const showToast = useCallback((message: string, isError = false) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, isError, visible: true });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 1700);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync Tailwind dark class on <html>
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(EXPORT_THEME_STORAGE_KEY, exportTheme);
    } catch {
      // Ignore
    }
  }, [exportTheme]);

  // Keep active workspace synced whenever root changes
  useEffect(() => {
    setWorkspaces((prev) =>
      prev.map((ws) =>
        ws.id === activeWorkspaceId
          ? { ...ws, name: root.name, root, updatedAt: Date.now() }
          : ws,
      ),
    );
  }, [root, activeWorkspaceId]);

  // Persist workspaces collection to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        WORKSPACES_STORAGE_KEY,
        JSON.stringify({ activeId: activeWorkspaceId, workspaces }),
      );
      localStorage.setItem(LEGACY_STORAGE_KEY, getExportContent(root, 'json'));
    } catch {
      // Ignore storage quota errors
    }
  }, [workspaces, activeWorkspaceId, root]);

  // Hydrate shared tree from #t=... URL hash on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#t=')) return;
    const payload = hash.slice(3);
    let cancelled = false;

    decodeShareHash(payload, idGenRef.current!).then((sharedRoot) => {
      if (cancelled) return;
      if (!sharedRoot) {
        try {
          window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
        } catch {
          // Ignore history restriction
        }
        showToast('Invalid or corrupted share link', true);
        return;
      }
      const newWsId = `ws-shared-${Date.now()}`;
      const newWs: WorkspaceSummary = {
        id: newWsId,
        name: sharedRoot.name,
        root: sharedRoot,
        updatedAt: Date.now(),
      };
      setWorkspaces((prev) => [newWs, ...prev]);
      setActiveWorkspaceId(newWsId);
      setRoot(sharedRoot);
      rootRef.current = sharedRoot;
      setPast([]);
      setFuture([]);
      setSelectedIds([]);
      setSelectionAnchorId(null);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      } catch {
        // Ignore history restriction
      }
      showToast(`Loaded shared tree: ${sharedRoot.name}`);
    });

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const commitTree = useCallback((updater: (prev: TreeNode) => TreeNode) => {
    const prev = rootRef.current;
    const next = updater(prev);
    if (next === prev) return;
    rootRef.current = next;
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
    setFuture([]);
    setRoot(next);
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      const curr = rootRef.current;
      rootRef.current = previous;
      setFuture((f) => [curr, ...f.slice(0, MAX_HISTORY - 1)]);
      setRoot(previous);
      showToast('Undone');
      return prevPast.slice(0, -1);
    });
  }, [showToast]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      const curr = rootRef.current;
      rootRef.current = next;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), curr]);
      setRoot(next);
      showToast('Redone');
      return prevFuture.slice(1);
    });
  }, [showToast]);

  useEffect(() => {
    if (renamingRoot) {
      setRootDraft(root.name);
      const timer = setTimeout(() => {
        rootInputRef.current?.focus();
        rootInputRef.current?.select();
      }, 15);
      return () => clearTimeout(timer);
    }
  }, [renamingRoot, root.name]);

  const stats = useMemo(() => countTreeStats(root), [root]);
  const extensionBreakdown = useMemo(() => collectExtensionBreakdown(root), [root]);
  const isFiltered = Boolean(filterQuery.trim() || extFilter);

  useEffect(() => {
    if (extFilter && !extensionBreakdown.some((item) => item.key === extFilter)) {
      setExtFilter(null);
    }
  }, [extFilter, extensionBreakdown]);

  const displayedRoot = useMemo(
    () => (isFiltered ? filterTree(root, filterQuery, extFilter) : root),
    [root, isFiltered, filterQuery, extFilter],
  );

  const targetFolder = useMemo(() => {
    const targetId = resolveAddTargetFolderId(root, primarySelectedId);
    if (targetId === root.id) return null;
    return findNode(root, targetId)?.node ?? null;
  }, [root, primarySelectedId]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectionAnchorId(null);
  }, []);

  const selectSingle = useCallback((id: string | null) => {
    if (!id) {
      setSelectedIds([]);
      setSelectionAnchorId(null);
    } else {
      setSelectedIds([id]);
      setSelectionAnchorId(id);
    }
  }, []);

  // Workspace actions
  const handleSelectWorkspace = useCallback(
    (wsId: string) => {
      if (wsId === activeWorkspaceId) return;
      const target = workspaces.find((w) => w.id === wsId);
      if (!target) return;
      setActiveWorkspaceId(wsId);
      setRoot(target.root);
      rootRef.current = target.root;
      setPast([]);
      setFuture([]);
      clearSelection();
      setRenamingId(null);
      setCommentingId(null);
      setFilterQuery('');
      setExtFilter(null);
      showToast(`Switched to ${target.name}`);
    },
    [activeWorkspaceId, workspaces, clearSelection, showToast],
  );

  const handleCreateWorkspace = useCallback(() => {
    const nextNum = workspaces.length + 1;
    const newRoot: TreeNode = {
      id: idGenRef.current!(),
      type: 'folder',
      name: `project-${nextNum}`,
      expanded: true,
      children: [],
    };
    const newWs: WorkspaceSummary = {
      id: `ws-${Date.now()}`,
      name: newRoot.name,
      root: newRoot,
      updatedAt: Date.now(),
    };
    setWorkspaces((prev) => [newWs, ...prev]);
    setActiveWorkspaceId(newWs.id);
    setRoot(newRoot);
    rootRef.current = newRoot;
    setPast([]);
    setFuture([]);
    clearSelection();
    showToast(`Created ${newRoot.name}`);
  }, [workspaces.length, clearSelection, showToast]);

  const handleDuplicateWorkspace = useCallback(() => {
    const reseeded = parseTextToNodes(getExportContent(rootRef.current, 'json'), idGenRef.current!);
    const copyRoot: TreeNode = {
      id: idGenRef.current!(),
      type: 'folder',
      name: `${rootRef.current.name}-copy`,
      comment: rootRef.current.comment,
      expanded: true,
      children: reseeded.nodes,
    };
    const newWs: WorkspaceSummary = {
      id: `ws-${Date.now()}`,
      name: copyRoot.name,
      root: copyRoot,
      updatedAt: Date.now(),
    };
    setWorkspaces((prev) => [newWs, ...prev]);
    setActiveWorkspaceId(newWs.id);
    setRoot(copyRoot);
    rootRef.current = copyRoot;
    setPast([]);
    setFuture([]);
    clearSelection();
    showToast(`Duplicated workspace`);
  }, [clearSelection, showToast]);

  const handleDeleteWorkspace = useCallback(
    (wsId: string) => {
      if (workspaces.length <= 1) return;
      const remaining = workspaces.filter((w) => w.id !== wsId);
      setWorkspaces(remaining);
      if (wsId === activeWorkspaceId && remaining[0]) {
        setActiveWorkspaceId(remaining[0].id);
        setRoot(remaining[0].root);
        rootRef.current = remaining[0].root;
        setPast([]);
        setFuture([]);
        clearSelection();
      }
      showToast('Project deleted');
    },
    [workspaces, activeWorkspaceId, clearSelection, showToast],
  );

  const handleAddChild = useCallback(
    (folderId: string, type: NodeType) => {
      const res = addChildNode(rootRef.current, folderId, type, idGenRef.current!);
      commitTree(() => res.root);
      setFilterQuery('');
      setExtFilter(null);
      setCommentingId(null);
      selectSingle(res.createdNode.id);
      setSelectAllOnRename(true);
      setRenamingId(res.createdNode.id);
    },
    [commitTree, selectSingle],
  );

  const handleToolbarAdd = useCallback(
    (type: NodeType) => {
      const targetId = resolveAddTargetFolderId(rootRef.current, primarySelectedId);
      handleAddChild(targetId, type);
    },
    [primarySelectedId, handleAddChild],
  );

  const handleAddDocsToFolders = useCallback(
    (targetFolderId?: string) => {
      const res = addDocsToFolders(rootRef.current, idGenRef.current!, targetFolderId);
      if (res.addedCount === 0) {
        showToast('README.md & MANIFEST.md already exist in all folders');
        return;
      }
      commitTree(() => res.root);
      setFilterQuery('');
      setExtFilter(null);
      showToast(
        `Added ${res.addedCount} ${res.addedCount === 1 ? 'doc' : 'docs'} across ${res.folderCount} ${res.folderCount === 1 ? 'folder' : 'folders'}`,
      );
    },
    [commitTree, showToast],
  );

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPath.trim();
    if (!trimmed) return;
    const baseId = resolveAddTargetFolderId(rootRef.current, primarySelectedId);
    const res = addByPath(rootRef.current, baseId, trimmed, idGenRef.current!);
    if (res.createdCount > 0) {
      commitTree(() => res.root);
      setQuickPath('');
      setFilterQuery('');
      setExtFilter(null);
      if (res.lastCreatedId) selectSingle(res.lastCreatedId);
      showToast(`Added ${res.createdCount} ${res.createdCount === 1 ? 'item' : 'items'}`);
    }
  };

  const handleSelectRow = useCallback(
    (node: TreeNode, e: React.MouseEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.shiftKey) {
        const visible = getVisibleNodeIds(displayedRoot);
        const anchor = selectionAnchorId && visible.includes(selectionAnchorId)
          ? selectionAnchorId
          : primarySelectedId;
        const startIdx = anchor ? visible.indexOf(anchor) : -1;
        const endIdx = visible.indexOf(node.id);
        if (startIdx >= 0 && endIdx >= 0) {
          const lo = Math.min(startIdx, endIdx);
          const hi = Math.max(startIdx, endIdx);
          const range = visible.slice(lo, hi + 1);
          setSelectedIds(range);
          return;
        }
      }

      if (mod) {
        setSelectedIds((prev) => {
          const exists = prev.includes(node.id);
          if (exists) return prev.filter((id) => id !== node.id);
          return [...prev, node.id];
        });
        setSelectionAnchorId(node.id);
        return;
      }

      selectSingle(node.id);
      if (node.type === 'folder') {
        setRoot((prev) => toggleFolderExpanded(prev, node.id));
      }
    },
    [displayedRoot, selectionAnchorId, primarySelectedId, selectSingle],
  );

  const handleCommitRename = useCallback(
    (nodeId: string, nextName: string | null) => {
      setRenamingId((curr) => (curr === nodeId ? null : curr));
      setSelectAllOnRename(false);
      if (nextName !== null && nextName.trim()) {
        commitTree((prev) => renameNode(prev, nodeId, nextName));
      }
    },
    [commitTree],
  );

  const handleStartComment = useCallback((nodeId: string) => {
    setRenamingId(null);
    setCommentingId(nodeId);
  }, []);

  const handleCommitComment = useCallback(
    (nodeId: string, nextComment: string | null) => {
      setCommentingId((curr) => (curr === nodeId ? null : curr));
      if (nextComment !== null) {
        commitTree((prev) => setNodeComment(prev, nodeId, nextComment));
      }
    },
    [commitTree],
  );

  const handleCommitRootRename = useCallback(
    (save: boolean) => {
      setRenamingRoot(false);
      if (save && rootDraft.trim() && rootDraft.trim() !== root.name) {
        commitTree((prev) => ({ ...prev, name: rootDraft.trim() }));
      }
    },
    [rootDraft, root.name, commitTree],
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const res = duplicateNode(rootRef.current, nodeId, idGenRef.current!);
      if (res.duplicatedId) {
        commitTree(() => res.root);
        selectSingle(res.duplicatedId);
        showToast('Duplicated');
      }
    },
    [commitTree, selectSingle, showToast],
  );

  const handleBatchDuplicate = useCallback(() => {
    if (selectedIds.length === 0) return;
    const res = duplicateNodes(rootRef.current, selectedIds, idGenRef.current!);
    if (res.duplicatedIds.length > 0) {
      commitTree(() => res.root);
      setSelectedIds(res.duplicatedIds);
      setSelectionAnchorId(res.duplicatedIds[0]);
      showToast(`Duplicated ${res.duplicatedIds.length} items`);
    }
  }, [selectedIds, commitTree, showToast]);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const visible = getVisibleNodeIds(rootRef.current);
      const idx = visible.indexOf(nodeId);
      const nextSelected = idx >= 0 ? (visible[idx + 1] ?? visible[idx - 1] ?? null) : null;

      commitTree((prev) => removeNode(prev, nodeId));
      setSelectedIds((curr) => {
        const remaining = curr.filter((id) => id !== nodeId);
        if (remaining.length > 0) return remaining;
        return nextSelected ? [nextSelected] : [];
      });
      setRenamingId((curr) => (curr === nodeId ? null : curr));
      setCommentingId((curr) => (curr === nodeId ? null : curr));
      showToast('Deleted');
    },
    [commitTree, showToast],
  );

  const handleBatchDelete = useCallback(() => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    commitTree((prev) => removeNodes(prev, selectedIds));
    clearSelection();
    setRenamingId(null);
    setCommentingId(null);
    showToast(`Deleted ${count} ${count === 1 ? 'item' : 'items'}`);
  }, [selectedIds, commitTree, clearSelection, showToast]);

  const handleBatchMoveToFolder = useCallback(
    (targetFolderId: string) => {
      if (selectedIds.length === 0) return;
      commitTree((prev) => moveNodesToFolder(prev, selectedIds, targetFolderId));
      showToast(`Moved ${selectedIds.length} ${selectedIds.length === 1 ? 'item' : 'items'}`);
    },
    [selectedIds, commitTree, showToast],
  );

  const handleExpandAll = useCallback((open: boolean) => {
    setRoot((prev) => expandAllNodes(prev, open));
  }, []);

  const handleSortAll = useCallback(() => {
    commitTree((prev) => sortTreeAlphabetically(prev));
    showToast('Sorted A–Z');
  }, [commitTree, showToast]);

  const handleSortFolder = useCallback(
    (folderId: string) => {
      if (folderId === rootRef.current.id) {
        commitTree((prev) => sortTreeAlphabetically(prev));
        showToast('Sorted tree A–Z');
      } else {
        commitTree((prev) => sortFolderChildren(prev, folderId));
        showToast('Folder sorted A–Z');
      }
    },
    [commitTree, showToast],
  );

  const copyTextToClipboard = useCallback(async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleCopyPath = useCallback(
    async (nodeId: string) => {
      const path = getNodePath(rootRef.current, nodeId);
      if (!path) return;
      const ok = await copyTextToClipboard(path);
      showToast(ok ? 'Path copied!' : 'Copy failed', !ok);
    },
    [copyTextToClipboard, showToast],
  );

  const handleContextMenuNode = useCallback(
    (e: React.MouseEvent, node: TreeNode) => {
      if (!selectedIdSet.has(node.id)) {
        selectSingle(node.id);
      }
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        targetType: 'node',
        nodeId: node.id,
      });
    },
    [selectedIdSet, selectSingle],
  );

  const handleContextMenuRoot = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      targetType: 'root',
      nodeId: rootRef.current.id,
    });
  }, []);

  const handleLoadTemplate = useCallback(
    (tpl: ProjectTemplate) => {
      commitTree(() => tpl.build(idGenRef.current!));
      clearSelection();
      setRenamingId(null);
      setCommentingId(null);
      showToast(`Loaded ${tpl.name}`);
    },
    [commitTree, clearSelection, showToast],
  );

  const handleImportNodes = useCallback(
    (rawText: string, mode: 'replace' | 'append') => {
      const parsed = parseTextToNodes(rawText, idGenRef.current!);
      if (parsed.nodes.length === 0) {
        showToast('Nothing to import', true);
        return;
      }
      if (mode === 'replace') {
        commitTree((prev) => ({
          ...prev,
          name: parsed.rootName || prev.name,
          expanded: true,
          children: parsed.nodes,
        }));
        clearSelection();
        showToast('Tree replaced');
      } else {
        const targetId = resolveAddTargetFolderId(rootRef.current, primarySelectedId);
        commitTree((prev) => {
          const next = cloneTree(prev);
          const target = findNode(next, targetId)?.node ?? next;
          target.children = [...(target.children ?? []), ...parsed.nodes];
          target.expanded = true;
          return next;
        });
        showToast('Imported into tree');
      }
    },
    [primarySelectedId, commitTree, clearSelection, showToast],
  );

  const handleImportTreeNode = useCallback(
    (importedTree: TreeNode, mode: 'replace' | 'append', label: string) => {
      // Reseed IDs with app's generator so IDs never collide
      const reseed = (n: TreeNode): TreeNode => ({
        ...n,
        id: idGenRef.current!(),
        children: n.children ? n.children.map(reseed) : undefined,
      });
      const fresh = reseed(importedTree);

      if (mode === 'replace') {
        commitTree(() => fresh);
        clearSelection();
        setFilterQuery('');
        setExtFilter(null);
        showToast(`Imported ${label}`);
      } else {
        const targetId = resolveAddTargetFolderId(rootRef.current, primarySelectedId);
        commitTree((prev) => {
          const next = cloneTree(prev);
          const target = findNode(next, targetId)?.node ?? next;
          target.children = [...(target.children ?? []), fresh];
          target.expanded = true;
          return next;
        });
        showToast(`Appended ${label}`);
      }
    },
    [primarySelectedId, commitTree, clearSelection, showToast],
  );

  const handleDropOnNode = useCallback(
    (targetNode: TreeNode, mode: DropMode) => {
      if (!dragId) return;
      commitTree((prev) => moveNode(prev, dragId, targetNode.id, mode));
      setDragId(null);
      setDropIndicator(null);
      showToast('Moved');
    },
    [dragId, commitTree, showToast],
  );

  const handlePanelDragOver = (e: React.DragEvent<HTMLElement>) => {
    if (!dragId) return;
    if ((e.target as HTMLElement).closest('[data-node-id]')) return;
    e.preventDefault();
    setDropIndicator({ targetId: '__ROOT__', mode: 'inside' });
  };

  const handlePanelDrop = (e: React.DragEvent<HTMLElement>) => {
    if (!dragId) return;
    if ((e.target as HTMLElement).closest('[data-node-id]')) return;
    e.preventDefault();
    commitTree((prev) => moveNodeToRootEnd(prev, dragId));
    setDragId(null);
    setDropIndicator(null);
    showToast('Moved to root');
  };

  const handleCopyExport = useCallback(
    async (format: ExportFormat) => {
      const text = getExportContent(rootRef.current, format, exportTheme);
      setLastCopied(format);

      try {
        if (
          format === 'html' &&
          navigator.clipboard?.write &&
          typeof ClipboardItem !== 'undefined'
        ) {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([text], { type: 'text/html' }),
              'text/plain': new Blob([text], { type: 'text/plain' }),
            }),
          ]);
          showToast('HTML copied!');
          return;
        }
      } catch {
        // Fall back to text copy
      }

      const ok = await copyTextToClipboard(text);
      showToast(ok ? `${format.toUpperCase()} copied!` : 'Copy failed', !ok);
    },
    [exportTheme, copyTextToClipboard, showToast],
  );

  const handleDownloadExport = useCallback(
    (format: ExportFormat) => {
      const text = getExportContent(rootRef.current, format, exportTheme);
      const filename = getDownloadFilename(rootRef.current.name, format);
      downloadTextFile(text, filename, getExportMimeType(format));
      showToast(`Downloaded ${filename}`);
    },
    [exportTheme, showToast],
  );

  const handleDownloadPng = useCallback(async () => {
    try {
      const blob = await svgToPngBlob(rootRef.current, exportTheme, 2);
      const filename = getDownloadFilename(rootRef.current.name, 'png');
      downloadBlob(blob, filename);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('PNG export failed', true);
    }
  }, [exportTheme, showToast]);

  const handleDownloadZip = useCallback(() => {
    try {
      const bytes = buildSkeletonZip(rootRef.current);
      const filename = getDownloadFilename(rootRef.current.name, 'zip');
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/zip' }), filename);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('ZIP export failed', true);
    }
  }, [showToast]);

  const handleShareLink = useCallback(async () => {
    const encoded = await encodeShareHash(rootRef.current);
    const shareUrl = `${window.location.origin}${window.location.pathname}#t=${encoded}`;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1800);
      showToast('Share link copied!');
    } else {
      showToast('Could not copy share link', true);
    }
  }, [copyTextToClipboard, showToast]);

  // Keyboard navigation, multi-select, comments, and shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (importOpen || shortcutsOpen || moveToOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setImportOpen(false);
          setShortcutsOpen(false);
          setMoveToOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';

      if (inInput) {
        if (e.key === 'Escape' && target && target === quickInputRef.current) {
          target.blur();
        }
        return;
      }

      if (renamingId || commentingId || renamingRoot) return;

      const mod = e.ctrlKey || e.metaKey;

      // Undo / Redo
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Select all visible (Ctrl/Cmd + A)
      if (mod && e.key.toLowerCase() === 'a') {
        const visible = getVisibleNodeIds(displayedRoot);
        if (visible.length > 0) {
          e.preventDefault();
          setSelectedIds(visible);
          setSelectionAnchorId(visible[0]);
        }
        return;
      }

      // Open Import modal (Ctrl+I)
      if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setImportOpen(true);
        return;
      }

      // Duplicate (Ctrl+D or D)
      if ((mod && e.key.toLowerCase() === 'd') || (!mod && !e.altKey && e.key.toLowerCase() === 'd')) {
        if (selectedIds.length > 1) {
          e.preventDefault();
          handleBatchDuplicate();
        } else if (primarySelectedId) {
          e.preventDefault();
          handleDuplicateNode(primarySelectedId);
        }
        return;
      }

      // Focus Quick Add bar (/)
      if (e.key === '/' && !mod && !e.altKey) {
        e.preventDefault();
        quickInputRef.current?.focus();
        return;
      }

      // Keyboard Shortcuts Modal (?)
      if (e.key === '?' && !mod) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      // Escape clears selection
      if (e.key === 'Escape') {
        clearSelection();
        return;
      }

      // Quick create shortcuts: A (file), F (folder)
      if (!mod && !e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleToolbarAdd('file');
        return;
      }
      if (!mod && !e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleToolbarAdd('folder');
        return;
      }

      // Reorder shortcuts with Alt + Arrows
      if (e.altKey && primarySelectedId && selectedIds.length === 1) {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          commitTree((prev) => nudgeNodeVertical(prev, primarySelectedId, 'up'));
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          commitTree((prev) => nudgeNodeVertical(prev, primarySelectedId, 'down'));
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          commitTree((prev) => indentNode(prev, primarySelectedId));
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          commitTree((prev) => outdentNode(prev, primarySelectedId));
          return;
        }
      }

      // Tree navigation with Arrow keys (Shift+Arrow extends selection)
      const visible = getVisibleNodeIds(displayedRoot);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (visible.length === 0) return;
        const currIdx = primarySelectedId ? visible.indexOf(primarySelectedId) : -1;
        const nextIdx =
          e.key === 'ArrowDown'
            ? currIdx < visible.length - 1
              ? currIdx + 1
              : 0
            : currIdx > 0
              ? currIdx - 1
              : visible.length - 1;
        const nextId = visible[nextIdx];
        if (e.shiftKey && selectionAnchorId && visible.includes(selectionAnchorId)) {
          const anchorIdx = visible.indexOf(selectionAnchorId);
          const lo = Math.min(anchorIdx, nextIdx);
          const hi = Math.max(anchorIdx, nextIdx);
          const range = visible.slice(lo, hi + 1);
          setSelectedIds(range);
        } else {
          selectSingle(nextId);
        }
        return;
      }

      if (!primarySelectedId) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedIds.length > 1) {
          handleBatchDelete();
        } else {
          handleDeleteNode(primarySelectedId);
        }
        return;
      }

      const found = findNode(root, primarySelectedId);
      if (!found) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (found.node.type === 'folder') {
          if (!found.node.expanded) {
            setRoot((prev) => setFolderExpanded(prev, primarySelectedId, true));
          } else if (found.node.children?.length) {
            selectSingle(found.node.children[0].id);
          }
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (found.node.type === 'folder' && found.node.expanded) {
          setRoot((prev) => setFolderExpanded(prev, primarySelectedId, false));
        } else if (found.parent && found.parent.id !== root.id) {
          selectSingle(found.parent.id);
        }
        return;
      }

      if (e.key === ' ') {
        if (found.node.type === 'folder') {
          e.preventDefault();
          setRoot((prev) => toggleFolderExpanded(prev, primarySelectedId));
        }
        return;
      }

      if (e.key === 'F2' || (!mod && !e.altKey && e.key.toLowerCase() === 'r')) {
        e.preventDefault();
        setSelectAllOnRename(false);
        setCommentingId(null);
        setRenamingId(primarySelectedId);
        return;
      }

      if (!mod && !e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleStartComment(primarySelectedId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    root,
    displayedRoot,
    selectedIds,
    primarySelectedId,
    selectionAnchorId,
    renamingId,
    commentingId,
    renamingRoot,
    importOpen,
    shortcutsOpen,
    moveToOpen,
    commitTree,
    clearSelection,
    selectSingle,
    handleUndo,
    handleRedo,
    handleDuplicateNode,
    handleBatchDuplicate,
    handleToolbarAdd,
    handleDeleteNode,
    handleBatchDelete,
    handleStartComment,
  ]);

  const contextTargetInfo = useMemo(() => {
    if (!contextMenu || contextMenu.targetType !== 'node') {
      return { node: null, canMoveUp: false, canMoveDown: false };
    }
    const found = findNode(root, contextMenu.nodeId);
    if (!found) {
      return { node: null, canMoveUp: false, canMoveDown: false };
    }
    const siblings = found.parent?.children ?? [];
    const idx = siblings.indexOf(found.node);
    return {
      node: found.node,
      canMoveUp: idx > 0,
      canMoveDown: idx >= 0 && idx < siblings.length - 1,
    };
  }, [contextMenu, root]);

  const children = displayedRoot.children ?? [];
  const hasAnyChildren = (root.children?.length ?? 0) > 0;

  return (
    <div className="flex flex-col h-screen bg-[#f6f8fa] dark:bg-[#0d1117] text-[#1f2328] dark:text-[#e6edf3] transition-colors">
      <Toolbar
        theme={theme}
        exportTheme={exportTheme}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        lastCopied={lastCopied}
        shareCopied={shareCopied}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onChangeExportTheme={setExportTheme}
        onAddFile={() => handleToolbarAdd('file')}
        onAddFolder={() => handleToolbarAdd('folder')}
        onAddDocsAll={() => handleAddDocsToFolders()}
        onExpandAll={() => handleExpandAll(true)}
        onCollapseAll={() => handleExpandAll(false)}
        onSortAll={handleSortAll}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenImport={() => setImportOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onShareLink={handleShareLink}
        onCopyExport={handleCopyExport}
        onDownloadExport={handleDownloadExport}
        onDownloadPng={handleDownloadPng}
        onDownloadZip={handleDownloadZip}
      />

      <main
        onDragOver={handlePanelDragOver}
        onDrop={handlePanelDrop}
        onContextMenu={handleContextMenuRoot}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            clearSelection();
          }
        }}
        className="flex-1 overflow-auto p-3 sm:p-6"
      >
        <section
          aria-label="Directory tree editor"
          className="max-w-4xl mx-auto bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg overflow-hidden"
        >
          {/* Root Project Header + Workspace Switcher */}
          <div
            onContextMenu={handleContextMenuRoot}
            className="bg-[#f6f8fa]/70 dark:bg-[#1c2128] px-3 sm:px-4 py-2 border-b border-[#d0d7de] dark:border-[#30363d] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <WorkspaceSwitcher
                workspaces={workspaces}
                activeId={activeWorkspace.id}
                onSelectWorkspace={handleSelectWorkspace}
                onCreateWorkspace={handleCreateWorkspace}
                onDuplicateWorkspace={handleDuplicateWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
              />

              <span className="text-[#d0d7de] dark:text-[#30363d] select-none" aria-hidden="true">
                /
              </span>

              <Folder
                className="w-4 h-4 text-[#d4a04a] fill-[#dcb67a]/35 shrink-0"
                aria-hidden="true"
              />
              {renamingRoot ? (
                <input
                  ref={rootInputRef}
                  type="text"
                  aria-label="Project root name"
                  value={rootDraft}
                  onChange={(e) => setRootDraft(e.target.value)}
                  onBlur={() => handleCommitRootRename(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCommitRootRename(true);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      handleCommitRootRename(false);
                    }
                  }}
                  className="text-[13px] font-semibold px-1.5 py-0.5 bg-white dark:bg-[#0d1117] border border-[#0969da] dark:border-[#58a6ff] rounded text-[#1f2328] dark:text-[#e6edf3] outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setRenamingRoot(true)}
                  aria-label={`Rename project root ${root.name}`}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1f2328] dark:text-[#e6edf3] hover:text-[#0969da] dark:hover:text-[#58a6ff] cursor-pointer group truncate rounded focus-visible:outline-2 focus-visible:outline-[#0969da]"
                >
                  <span className="truncate">{root.name}</span>
                  <Pencil
                    className="w-3 h-3 text-[#656d76] dark:text-[#8b949e] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-[12px] text-[#656d76] dark:text-[#8b949e] tabular-nums whitespace-nowrap">
                <span>{stats.folders} folders</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>{stats.files} files</span>
              </div>

              <div className="hidden sm:flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => handleAddChild(root.id, 'file')}
                  title={`Add file to ${root.name}`}
                  aria-label={`Add file to ${root.name}`}
                  className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
                >
                  <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleAddChild(root.id, 'folder')}
                  title={`Add folder to ${root.name}`}
                  aria-label={`Add folder to ${root.name}`}
                  className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-white dark:hover:bg-[#30363d] border border-transparent hover:border-[#d0d7de] dark:hover:border-[#484f58] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0969da]"
                >
                  <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick-Add Path Bar */}
          <form
            onSubmit={handleQuickAddSubmit}
            className="px-3 sm:px-4 py-1.5 border-b border-[#d0d7de]/70 dark:border-[#30363d] bg-white dark:bg-[#161b22] flex items-center gap-2"
          >
            <input
              ref={quickInputRef}
              type="text"
              aria-label="Quick add path"
              value={quickPath}
              onChange={(e) => setQuickPath(e.target.value)}
              placeholder={
                targetFolder
                  ? `Add inside ${targetFolder.name}/ (e.g. hooks/useAuth.ts or utils/) — press /`
                  : 'Quick add path (e.g. src/hooks/useAuth.ts, assets/icons/) — press /'
              }
              className="flex-1 min-w-0 h-7 px-2 text-[12px] font-mono bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76]/80 dark:placeholder:text-[#8b949e]/75 focus:bg-white dark:focus:bg-[#0d1117] focus:border-[#0969da] outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!quickPath.trim()}
              className="inline-flex items-center gap-1 h-7 px-2.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-[#f6f8fa] dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] disabled:opacity-45 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0"
            >
              <CornerDownLeft className="w-3 h-3 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>

          {/* Compact Filter & Extension Breakdown Bar */}
          {extensionBreakdown.length > 0 && (
            <div className="px-3 sm:px-4 py-1.5 border-b border-[#d0d7de]/70 dark:border-[#30363d] bg-[#f6f8fa]/45 dark:bg-[#0d1117]/40 flex flex-wrap items-center gap-2">
              <div className="relative flex items-center w-full sm:w-48 shrink-0">
                <Search
                  className="w-3 h-3 text-[#656d76] dark:text-[#8b949e] absolute left-2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Filter files by name or extension"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter name or .ext..."
                  className="w-full h-6 pl-6 pr-6 text-[11.5px] bg-white dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded-[4px] text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76]/75 dark:placeholder:text-[#8b949e]/75 focus:border-[#0969da] outline-none"
                />
                {filterQuery && (
                  <button
                    type="button"
                    onClick={() => setFilterQuery('')}
                    aria-label="Clear filter text"
                    className="absolute right-1 p-0.5 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter by file extension"
                className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 py-0.5"
              >
                <button
                  type="button"
                  onClick={() => setExtFilter(null)}
                  className={`inline-flex items-center gap-1 h-5 px-1.5 text-[11px] font-medium rounded-[4px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    extFilter === null
                      ? 'bg-[#1f2328] dark:bg-[#e6edf3] border-[#1f2328] dark:border-[#e6edf3] text-white dark:text-[#0d1117]'
                      : 'bg-white dark:bg-[#21262d] border-[#d0d7de] dark:border-[#30363d] text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] hover:bg-[#f3f4f6] dark:hover:bg-[#30363d]'
                  }`}
                >
                  <span>All</span>
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">
                    {stats.files}
                  </span>
                </button>
                {extensionBreakdown.map((ext) => {
                  const active = extFilter === ext.key;
                  return (
                    <button
                      key={ext.key}
                      type="button"
                      onClick={() => setExtFilter(active ? null : ext.key)}
                      title={`Filter ${ext.label} files (${ext.count})`}
                      className={`inline-flex items-center gap-1 h-5 px-1.5 text-[11px] font-mono rounded-[4px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#ddf4ff] dark:bg-[#1f3a5f] border-[#54aeff] dark:border-[#388bfd] text-[#0969da] dark:text-[#58a6ff] font-semibold'
                          : 'bg-white dark:bg-[#21262d] border-[#d0d7de] dark:border-[#30363d] text-[#1f2328] dark:text-[#e6edf3] hover:bg-[#f3f4f6] dark:hover:bg-[#30363d]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: ext.color }}
                      />
                      <span>{ext.label}</span>
                      <span className="text-[10px] text-[#656d76] dark:text-[#8b949e] tabular-nums">
                        {ext.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contextual Multi-Select Batch Action Bar */}
          {selectedIds.length >= 2 && (
            <div
              role="region"
              aria-label="Batch selection actions"
              className="px-3 sm:px-4 py-1.5 border-b border-[#54aeff]/40 dark:border-[#388bfd]/40 bg-[#ddf4ff]/65 dark:bg-[#1f3a5f]/70 flex items-center justify-between gap-2 flex-wrap"
            >
              <span className="text-[12px] font-semibold text-[#0969da] dark:text-[#58a6ff] tabular-nums">
                {selectedIds.length} items selected
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBatchDuplicate}
                  className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                >
                  <CopyPlus className="w-3 h-3" aria-hidden="true" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMoveToOpen(true)}
                  className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                >
                  <FolderSymlink className="w-3 h-3" aria-hidden="true" />
                  <span>Move To…</span>
                </button>
                <button
                  type="button"
                  onClick={handleBatchDelete}
                  className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#cf222e] dark:text-[#f85149] bg-white dark:bg-[#21262d] border border-[#cf222e]/30 dark:border-[#f85149]/30 rounded hover:bg-[#ffebe9] dark:hover:bg-[#490202]/60 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  aria-label="Clear multi-selection"
                  className="inline-flex items-center gap-1 h-6 px-2 text-[11.5px] font-medium text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          )}

          {/* Tree Rows */}
          <div
            onContextMenu={handleContextMenuRoot}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                clearSelection();
              }
            }}
            className="p-2 sm:p-2.5 min-h-[250px]"
          >
            {!hasAnyChildren ? (
              <div className="py-10 px-4 text-center border border-dashed border-[#d0d7de] dark:border-[#30363d] rounded-md bg-[#f6f8fa]/60 dark:bg-[#0d1117]/60">
                <p className="text-[13px] text-[#656d76] dark:text-[#8b949e] mb-3">
                  Empty project — add a file, folder, or import from templates, local folder, or GitHub.
                </p>
                <div className="inline-flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => handleAddChild(root.id, 'file')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                  >
                    <FilePlus className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
                    <span>Add File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddChild(root.id, 'folder')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
                    <span>Add Folder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded-md hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] cursor-pointer"
                  >
                    <span>Templates &amp; Import</span>
                  </button>
                </div>
              </div>
            ) : children.length === 0 ? (
              <div className="py-8 px-4 text-center border border-dashed border-[#d0d7de] dark:border-[#30363d] rounded-md bg-[#f6f8fa]/60 dark:bg-[#0d1117]/60">
                <p className="text-[12.5px] text-[#656d76] dark:text-[#8b949e] mb-2.5">
                  No files match the current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterQuery('');
                    setExtFilter(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium text-[#0969da] dark:text-[#58a6ff] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              <div data-testid="tree-container" className="text-[12.5px]">
                {children.map((child) => (
                  <TreeRow
                    key={child.id}
                    node={child}
                    root={displayedRoot}
                    isDark={theme === 'dark'}
                    selectedIds={selectedIdSet}
                    primarySelectedId={primarySelectedId}
                    renamingId={renamingId}
                    commentingId={commentingId}
                    selectAllOnRename={selectAllOnRename}
                    dragId={dragId}
                    dropIndicator={dropIndicator}
                    onSelectRow={handleSelectRow}
                    onStartRename={(id) => {
                      setCommentingId(null);
                      setSelectAllOnRename(false);
                      setRenamingId(id);
                    }}
                    onCommitRename={handleCommitRename}
                    onStartComment={handleStartComment}
                    onCommitComment={handleCommitComment}
                    onAddChild={handleAddChild}
                    onDuplicateNode={handleDuplicateNode}
                    onDeleteNode={handleDeleteNode}
                    onDragStartNode={(id) => setDragId(id)}
                    onDragEndNode={() => {
                      setDragId(null);
                      setDropIndicator(null);
                    }}
                    onUpdateDropIndicator={setDropIndicator}
                    onDropOnNode={handleDropOnNode}
                    onContextMenuNode={handleContextMenuNode}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Shortcut Hint Bar */}
          <div className="px-3 sm:px-4 py-1.5 bg-[#f6f8fa]/60 dark:bg-[#1c2128] border-t border-[#d0d7de]/70 dark:border-[#30363d] text-[11px] text-[#656d76] dark:text-[#8b949e] flex items-center justify-between gap-2 flex-wrap">
            <span>
              <span className="hidden sm:inline">
                Right-click menu · Ctrl/Shift+Click multi-select · M comment · A file · F folder · F2 rename
              </span>
              <span className="sm:hidden">Tap select · Double-tap rename · Drag to move</span>
            </span>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="text-[#0969da] dark:text-[#58a6ff] hover:underline font-medium cursor-pointer hidden sm:inline"
            >
              All shortcuts (?)
            </button>
          </div>
        </section>
      </main>

      <ContextMenu
        menu={contextMenu}
        targetNode={contextTargetInfo.node}
        selectedCount={selectedIds.length}
        canMoveUp={contextTargetInfo.canMoveUp}
        canMoveDown={contextTargetInfo.canMoveDown}
        onClose={() => setContextMenu(null)}
        onAddFile={(targetId) => {
          const folderId = resolveAddTargetFolderId(rootRef.current, targetId);
          handleAddChild(folderId, 'file');
        }}
        onAddFolder={(targetId) => {
          const folderId = resolveAddTargetFolderId(rootRef.current, targetId);
          handleAddChild(folderId, 'folder');
        }}
        onAddDocsToFolder={(targetId) => handleAddDocsToFolders(targetId)}
        onToggleExpand={(folderId) => {
          setRoot((prev) => toggleFolderExpanded(prev, folderId));
        }}
        onExpandAll={() => handleExpandAll(true)}
        onCollapseAll={() => handleExpandAll(false)}
        onSortFolder={handleSortFolder}
        onDuplicate={handleDuplicateNode}
        onRename={(nodeId) => {
          setCommentingId(null);
          setSelectAllOnRename(false);
          setRenamingId(nodeId);
        }}
        onEditComment={handleStartComment}
        onRenameRoot={() => setRenamingRoot(true)}
        onCopyPath={handleCopyPath}
        onMoveUp={(nodeId) =>
          commitTree((prev) => nudgeNodeVertical(prev, nodeId, 'up'))
        }
        onMoveDown={(nodeId) =>
          commitTree((prev) => nudgeNodeVertical(prev, nodeId, 'down'))
        }
        onDelete={handleDeleteNode}
        onBatchDuplicate={handleBatchDuplicate}
        onBatchMoveTo={() => setMoveToOpen(true)}
        onBatchDelete={handleBatchDelete}
        onOpenImport={() => setImportOpen(true)}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onLoadTemplate={handleLoadTemplate}
        onImportNodes={handleImportNodes}
        onImportTreeNode={handleImportTreeNode}
      />

      <MoveToModal
        open={moveToOpen}
        root={root}
        movingIds={selectedIds}
        onClose={() => setMoveToOpen(false)}
        onMoveToFolder={handleBatchMoveToFolder}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 px-5 py-2 rounded-md text-[13px] font-medium text-white pointer-events-none transition-all duration-200 shadow-md ${
          toast.isError ? 'bg-[#cf222e]' : 'bg-[#1f883d]'
        } ${
          toast.visible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4'
        }`}
      >
        {toast.message}
      </div>
    </div>
  );
}
