import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  FolderOpen,
  FolderTree,
  GitBranch,
  KeyRound,
  Layers,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import {
  PROJECT_TEMPLATES,
  PathImportEntry,
  ProjectTemplate,
  TreeNode,
  buildTreeFromPaths,
  countTreeStats,
  createIdGenerator,
  parseGitHubRepoInput,
  parseTextToNodes,
} from '../utils/treeEngine';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onLoadTemplate: (template: ProjectTemplate) => void;
  onImportNodes: (rawText: string, mode: 'replace' | 'append') => void;
  onImportTreeNode: (tree: TreeNode, mode: 'replace' | 'append', label: string) => void;
}

const SAMPLE_PASTE = `my-app/
├── src/
│   ├── components/
│   │   └── Button.tsx
│   ├── index.ts
│   └── styles.css
└── package.json`;

function countParsed(nodes: TreeNode[]): { folders: number; files: number } {
  let folders = 0;
  let files = 0;
  const walk = (arr: TreeNode[]) => {
    for (const n of arr) {
      if (n.type === 'folder') {
        folders += 1;
        walk(n.children ?? []);
      } else {
        files += 1;
      }
    }
  };
  walk(nodes);
  return { folders, files };
}

async function readAllDirectoryEntries(entry: FileSystemEntry): Promise<PathImportEntry[]> {
  const results: PathImportEntry[] = [];
  const MAX_LOCAL_ITEMS = 6000;

  const walk = async (curr: FileSystemEntry, prefix: string): Promise<void> => {
    if (results.length >= MAX_LOCAL_ITEMS) return;
    if (curr.isFile) {
      const path = prefix ? `${prefix}/${curr.name}` : curr.name;
      results.push({ path, type: 'file' });
      return;
    }
    if (curr.isDirectory) {
      const dirEntry = curr as FileSystemDirectoryEntry;
      const folderPath = prefix ? `${prefix}/${curr.name}` : curr.name;
      if (folderPath) {
        results.push({ path: folderPath, type: 'folder' });
      }
      const reader = dirEntry.createReader();
      const children: FileSystemEntry[] = [];
      // readEntries may return chunks; loop until empty array
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve) => {
          reader.readEntries(
            (entries) => resolve(entries),
            () => resolve([]),
          );
        });
        if (!batch.length) break;
        children.push(...batch);
        if (children.length >= MAX_LOCAL_ITEMS) break;
      }
      for (const child of children) {
        await walk(child, folderPath);
        if (results.length >= MAX_LOCAL_ITEMS) break;
      }
    }
  };

  await walk(entry, '');
  return results;
}

export function ImportModal({
  open,
  onClose,
  onLoadTemplate,
  onImportNodes,
  onImportTreeNode,
}: ImportModalProps) {
  const [tab, setTab] = useState<'templates' | 'paste' | 'local' | 'github'>('templates');
  const [rawText, setRawText] = useState(SAMPLE_PASTE);

  // Local folder state
  const [localRootName, setLocalRootName] = useState('');
  const [localEntries, setLocalEntries] = useState<PathImportEntry[]>([]);
  const [localIgnoreNoise, setLocalIgnoreNoise] = useState(true);
  const [localDragging, setLocalDragging] = useState(false);
  const [localReading, setLocalReading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // GitHub repo state
  const [repoInput, setRepoInput] = useState('');
  const [branchInput, setBranchInput] = useState('');
  const [ghToken, setGhToken] = useState('');
  const [showTokenField, setShowTokenField] = useState(false);
  const [ghIgnoreNoise, setGhIgnoreNoise] = useState(true);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghResult, setGhResult] = useState<{
    rootName: string;
    branch: string;
    truncated: boolean;
    entries: PathImportEntry[];
  } | null>(null);

  // Wipe optional private repo token from memory whenever modal closes
  useEffect(() => {
    if (!open) {
      setGhToken('');
      setShowTokenField(false);
    }
  }, [open]);

  const previewStats = useMemo(() => {
    const tmpGen = createIdGenerator();
    const parsed = parseTextToNodes(rawText, tmpGen);
    return {
      rootName: parsed.rootName,
      ...countParsed(parsed.nodes),
      total: parsed.nodes.length,
    };
  }, [rawText]);

  const localPreviewTree = useMemo(() => {
    if (localEntries.length === 0) return null;
    const tmpGen = createIdGenerator();
    return buildTreeFromPaths(localRootName || 'local-folder', localEntries, tmpGen, {
      ignoreNoise: localIgnoreNoise,
    });
  }, [localRootName, localEntries, localIgnoreNoise]);

  const localStats = useMemo(
    () => (localPreviewTree ? countTreeStats(localPreviewTree) : { folders: 0, files: 0 }),
    [localPreviewTree],
  );

  const ghPreviewTree = useMemo(() => {
    if (!ghResult) return null;
    const tmpGen = createIdGenerator();
    return buildTreeFromPaths(ghResult.rootName, ghResult.entries, tmpGen, {
      ignoreNoise: ghIgnoreNoise,
    });
  }, [ghResult, ghIgnoreNoise]);

  const ghStats = useMemo(
    () => (ghPreviewTree ? countTreeStats(ghPreviewTree) : { folders: 0, files: 0 }),
    [ghPreviewTree],
  );

  const handleFolderPickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setLocalError(null);
    const entries: PathImportEntry[] = [];
    let inferredRoot = '';

    for (const file of files) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const parts = rel.split('/').filter(Boolean);
      if (!inferredRoot && parts.length > 1) {
        inferredRoot = parts[0];
      }
      const subPath = parts.length > 1 ? parts.slice(1).join('/') : parts[0];
      if (subPath) {
        entries.push({ path: subPath, type: 'file' });
      }
    }

    setLocalRootName(inferredRoot || 'local-folder');
    setLocalEntries(entries);
    e.target.value = '';
  };

  const handleLocalDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setLocalDragging(false);
    setLocalError(null);

    const items = Array.from(e.dataTransfer.items ?? []);
    const entriesWithGet = items
      .map((it) => it.webkitGetAsEntry?.() ?? null)
      .filter((entry): entry is FileSystemEntry => entry !== null);

    if (entriesWithGet.length > 0) {
      setLocalReading(true);
      try {
        let rootName = 'local-folder';
        const collected: PathImportEntry[] = [];

        if (entriesWithGet.length === 1 && entriesWithGet[0].isDirectory) {
          rootName = entriesWithGet[0].name;
          const all = await readAllDirectoryEntries(entriesWithGet[0]);
          const prefix = `${rootName}/`;
          for (const item of all) {
            if (item.path === rootName) continue;
            const trimmed = item.path.startsWith(prefix)
              ? item.path.slice(prefix.length)
              : item.path;
            if (trimmed) collected.push({ path: trimmed, type: item.type });
          }
        } else {
          for (const entry of entriesWithGet) {
            const sub = await readAllDirectoryEntries(entry);
            collected.push(...sub);
          }
        }

        if (collected.length === 0) {
          setLocalError('Dropped folder appears empty or could not be read.');
        }
        setLocalRootName(rootName);
        setLocalEntries(collected);
      } catch (err) {
        setLocalRootName('');
        setLocalEntries([]);
        setLocalError(
          err instanceof Error && err.message
            ? `Failed to read dropped folder: ${err.message}`
            : 'Failed to read dropped folder in this browser. Try "Browse Folder…".',
        );
      } finally {
        setLocalReading(false);
      }
      return;
    }

    const droppedFiles = Array.from(e.dataTransfer.files ?? []);
    if (droppedFiles.length > 0) {
      setLocalRootName('dropped-files');
      setLocalEntries(droppedFiles.map((f) => ({ path: f.name, type: 'file' })));
    } else {
      setLocalError('No readable folder or files detected in drop. Try "Browse Folder…".');
    }
  };

  const handleFetchGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseGitHubRepoInput(repoInput);
    if (!parsed) {
      setGhError('Enter a valid GitHub repo (e.g. facebook/react or https://github.com/owner/repo).');
      return;
    }

    const effectiveBranch = branchInput.trim() || parsed.branch || '';
    if (
      effectiveBranch &&
      (!/^[A-Za-z0-9_./-]{1,120}$/.test(effectiveBranch) ||
        effectiveBranch.includes('..') ||
        effectiveBranch.startsWith('/') ||
        effectiveBranch.endsWith('/'))
    ) {
      setGhError('Invalid branch name.');
      return;
    }

    const trimmedToken = ghToken.trim();
    if (trimmedToken && (trimmedToken.length > 256 || /[\r\n\s]/.test(trimmedToken))) {
      setGhError('Invalid GitHub token format.');
      return;
    }

    setGhError(null);
    setGhLoading(true);

    const repoParam = `${parsed.owner}/${parsed.repo}`;

    try {
      const qs = new URLSearchParams({ repo: repoParam });
      if (effectiveBranch) qs.set('branch', effectiveBranch);

      type GitHubApiPayload = {
        ok?: boolean;
        error?: string;
        repo?: string;
        branch?: string;
        truncated?: boolean;
        items?: PathImportEntry[];
      };

      let data: GitHubApiPayload | null = null;

      // Primary path: Cloudflare Pages Function proxy (/api/github-tree)
      const fetchSignal =
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(10000)
          : undefined;
      const proxyHeaders: Record<string, string> = {};
      if (trimmedToken) {
        proxyHeaders['X-GitHub-Token'] = trimmedToken;
      }
      const resp = await fetch(`/api/github-tree?${qs.toString()}`, {
        headers: proxyHeaders,
        signal: fetchSignal,
      });
      const contentType = resp.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        data = (await resp.json().catch(() => null)) as GitHubApiPayload | null;
        if (!resp.ok || !data?.ok) {
          throw new Error(data?.error || `Failed to fetch repository (${resp.status})`);
        }
      } else {
        // Clean static dev fallback when Vite runs without Wrangler Functions
        const fallbackHeaders: Record<string, string> = {};
        if (trimmedToken) {
          fallbackHeaders.Authorization = `Bearer ${trimmedToken}`;
        }
        const fallbackSignal =
          typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(8000)
            : undefined;
        let targetBranch = effectiveBranch;
        if (!targetBranch) {
          const metaResp = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
            { headers: fallbackHeaders, signal: fallbackSignal },
          );
          if (!metaResp.ok) {
            throw new Error(
              metaResp.status === 401
                ? 'GitHub token was rejected (invalid or expired).'
                : metaResp.status === 404
                  ? trimmedToken
                    ? `Repository "${repoParam}" was not found or your token lacks read access.`
                    : `Repository "${repoParam}" was not found or is private. Add an optional Private repo token if needed.`
                  : 'GitHub API rate limit reached or unavailable.',
            );
          }
          const meta = (await metaResp.json().catch(() => null)) as { default_branch?: string } | null;
          if (!meta || typeof meta !== 'object') {
            throw new Error('Invalid response received from GitHub API.');
          }
          targetBranch = meta.default_branch || 'main';
        }
        const treeSignal =
          typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(8000)
            : undefined;
        const treeResp = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/git/trees/${encodeURIComponent(targetBranch)}?recursive=1`,
          { headers: fallbackHeaders, signal: treeSignal },
        );
        if (!treeResp.ok) {
          throw new Error(
            treeResp.status === 401
              ? 'GitHub token was rejected (invalid or expired).'
              : treeResp.status === 404
                ? `Branch "${targetBranch}" not found in "${repoParam}".`
                : 'Unable to fetch GitHub repository tree.',
          );
        }
        const rawTree = (await treeResp.json().catch(() => null)) as {
          truncated?: boolean;
          tree?: Array<{ path: string; type: string }>;
        } | null;
        if (!rawTree || typeof rawTree !== 'object') {
          throw new Error('Invalid tree response received from GitHub API.');
        }
        const items = (rawTree.tree ?? [])
          .filter((t) => t && typeof t.path === 'string' && (t.type === 'blob' || t.type === 'tree'))
          .slice(0, 4000)
          .map((t) => ({
            path: t.path,
            type: t.type === 'tree' ? ('folder' as const) : ('file' as const),
          }));
        data = {
          ok: true,
          repo: parsed.repo,
          branch: targetBranch,
          truncated: Boolean(rawTree.truncated) || (rawTree.tree?.length ?? 0) > 4000,
          items,
        };
      }

      setGhResult({
        rootName: data.repo || parsed.repo,
        branch: data.branch || effectiveBranch || 'main',
        truncated: Boolean(data.truncated),
        entries: Array.isArray(data.items) ? data.items : [],
      });
    } catch (err) {
      setGhResult(null);
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      setGhError(
        isTimeout
          ? 'GitHub request timed out. Please try again.'
          : err instanceof Error
            ? err.message
            : 'Failed to fetch GitHub repository.',
      );
    } finally {
      setGhLoading(false);
    }
  };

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
        aria-labelledby="import-dialog-title"
        className="w-full max-w-2xl bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded-lg shadow-lg overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#d0d7de] dark:border-[#30363d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-[#0969da] dark:text-[#58a6ff]" aria-hidden="true" />
            <h2 id="import-dialog-title" className="text-[14px] font-semibold text-[#1f2328] dark:text-[#e6edf3]">
              Templates &amp; Import
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] rounded hover:bg-[#f3f4f6] dark:hover:bg-[#21262d] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Import sources"
          className="px-4 pt-3 border-b border-[#d0d7de] dark:border-[#30363d] bg-[#f6f8fa]/60 dark:bg-[#0d1117]/60 flex items-center gap-1 overflow-x-auto"
        >
          {(
            [
              { id: 'templates', label: 'Starter Templates' },
              { id: 'paste', label: 'Paste / JSON' },
              { id: 'local', label: 'Local Folder' },
              { id: 'github', label: 'GitHub Repo' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-t-md border border-b-0 whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-[#161b22] text-[#1f2328] dark:text-[#e6edf3] border-[#d0d7de] dark:border-[#30363d]'
                  : 'bg-transparent text-[#656d76] dark:text-[#8b949e] border-transparent hover:text-[#1f2328] dark:hover:text-[#e6edf3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'templates' && (
          <div className="p-4 space-y-2 max-h-[65vh] overflow-auto">
            {PROJECT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onLoadTemplate(tpl);
                  onClose();
                }}
                className="w-full text-left px-3.5 py-2.5 bg-white dark:bg-[#0d1117] hover:bg-[#f6f8fa] dark:hover:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#1f2328] dark:text-[#e6edf3] group-hover:text-[#0969da] dark:group-hover:text-[#58a6ff]">
                    {tpl.name}
                  </div>
                  <div className="text-[12px] text-[#656d76] dark:text-[#8b949e] truncate">
                    {tpl.description}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0969da] dark:text-[#58a6ff] shrink-0">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Load</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === 'paste' && (
          <div className="p-4 space-y-3">
            <div>
              <label
                htmlFor="paste-tree-textarea"
                className="block text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] mb-1"
              >
                Paste ASCII tree, indented lines, slash paths, or JSON
              </label>
              <textarea
                id="paste-tree-textarea"
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="src/components/Header.tsx&#10;src/index.ts&#10;package.json"
                className="w-full font-mono text-[12px] leading-relaxed p-2.5 bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded-md text-[#1f2328] dark:text-[#e6edf3] focus:bg-white dark:focus:bg-[#0d1117] focus:border-[#0969da] outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12px] text-[#656d76] dark:text-[#8b949e] tabular-nums">
                {previewStats.total > 0
                  ? `Detected ${previewStats.folders} folders · ${previewStats.files} files`
                  : 'No valid entries detected'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={previewStats.total === 0}
                  onClick={() => {
                    onImportNodes(rawText, 'append');
                    onClose();
                  }}
                  className="px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] disabled:opacity-40 cursor-pointer"
                >
                  Append to Tree
                </button>
                <button
                  type="button"
                  disabled={previewStats.total === 0}
                  onClick={() => {
                    onImportNodes(rawText, 'replace');
                    onClose();
                  }}
                  className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded-md hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] disabled:opacity-40 cursor-pointer"
                >
                  Replace Tree
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'local' && (
          <div className="p-4 space-y-3">
            <input
              ref={folderInputRef}
              type="file"
              webkitdirectory=""
              multiple
              className="hidden"
              onChange={handleFolderPickerChange}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setLocalDragging(true);
              }}
              onDragLeave={() => setLocalDragging(false)}
              onDrop={handleLocalDrop}
              className={`border-2 border-dashed rounded-lg px-4 py-8 text-center transition-colors ${
                localDragging
                  ? 'border-[#0969da] bg-[#ddf4ff]/40 dark:bg-[#1f3a5f]/40'
                  : 'border-[#d0d7de] dark:border-[#30363d] bg-[#f6f8fa]/70 dark:bg-[#0d1117]/70'
              }`}
            >
              <Upload
                className="w-6 h-6 mx-auto mb-2 text-[#656d76] dark:text-[#8b949e]"
                aria-hidden="true"
              />
              <p className="text-[13px] font-medium text-[#1f2328] dark:text-[#e6edf3]">
                {localReading
                  ? 'Reading folder structure...'
                  : 'Drag & drop a local project folder here'}
              </p>
              <p className="text-[11.5px] text-[#656d76] dark:text-[#8b949e] mt-1 mb-3">
                Runs 100% locally in your browser — file contents are never uploaded.
              </p>
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
                <span>Browse Folder…</span>
              </button>
            </div>

            {localError && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2 rounded-md border border-[#cf222e]/40 dark:border-[#f85149]/40 bg-[#ffebe9]/60 dark:bg-[#490202]/40 text-[12px] text-[#cf222e] dark:text-[#f85149]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{localError}</span>
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-[12px] text-[#1f2328] dark:text-[#e6edf3] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={localIgnoreNoise}
                onChange={(e) => setLocalIgnoreNoise(e.target.checked)}
                className="rounded border-[#d0d7de] dark:border-[#30363d]"
              />
              <span>Ignore .git, node_modules, dist, build, and cache folders</span>
            </label>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <span className="text-[12px] text-[#656d76] dark:text-[#8b949e] tabular-nums">
                {localPreviewTree
                  ? `${localPreviewTree.name}/ · ${localStats.folders} folders · ${localStats.files} files`
                  : 'No folder selected yet'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!localPreviewTree || (localStats.folders === 0 && localStats.files === 0)}
                  onClick={() => {
                    if (!localPreviewTree) return;
                    onImportTreeNode(localPreviewTree, 'append', localPreviewTree.name);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] disabled:opacity-40 cursor-pointer"
                >
                  Append to Tree
                </button>
                <button
                  type="button"
                  disabled={!localPreviewTree || (localStats.folders === 0 && localStats.files === 0)}
                  onClick={() => {
                    if (!localPreviewTree) return;
                    onImportTreeNode(localPreviewTree, 'replace', localPreviewTree.name);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded-md hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] disabled:opacity-40 cursor-pointer"
                >
                  Replace Tree
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'github' && (
          <div className="p-4 space-y-3">
            <form onSubmit={handleFetchGitHub} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="gh-repo-input"
                    className="block text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] mb-1"
                  >
                    GitHub repository
                  </label>
                  <input
                    id="gh-repo-input"
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    placeholder="owner/repo or https://github.com/owner/repo"
                    className="w-full h-8 px-2.5 font-mono text-[12px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76]/80 dark:placeholder:text-[#8b949e]/75 focus:bg-white dark:focus:bg-[#0d1117] focus:border-[#0969da] outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gh-branch-input"
                    className="block text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3] mb-1"
                  >
                    Branch (optional)
                  </label>
                  <input
                    id="gh-branch-input"
                    type="text"
                    value={branchInput}
                    onChange={(e) => setBranchInput(e.target.value)}
                    placeholder="default branch"
                    className="w-full h-8 px-2.5 font-mono text-[12px] bg-[#f6f8fa] dark:bg-[#0d1117] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76]/80 dark:placeholder:text-[#8b949e]/75 focus:bg-white dark:focus:bg-[#0d1117] focus:border-[#0969da] outline-none"
                  />
                </div>
              </div>

              {showTokenField && (
                <div className="px-2.5 py-2 rounded-md border border-[#d0d7de] dark:border-[#30363d] bg-[#f6f8fa] dark:bg-[#0d1117] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="gh-token-input"
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#1f2328] dark:text-[#e6edf3]"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#656d76] dark:text-[#8b949e]" aria-hidden="true" />
                      <span>Private repo token (optional)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {ghToken && (
                        <button
                          type="button"
                          onClick={() => setGhToken('')}
                          className="text-[11px] text-[#656d76] dark:text-[#8b949e] hover:text-[#cf222e] dark:hover:text-[#f85149] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setGhToken('');
                          setShowTokenField(false);
                        }}
                        className="text-[11px] text-[#656d76] dark:text-[#8b949e] hover:text-[#1f2328] dark:hover:text-[#e6edf3] cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>
                  <input
                    id="gh-token-input"
                    type="password"
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="github_pat_... (read-only Contents scope)"
                    className="w-full h-8 px-2.5 font-mono text-[12px] bg-white dark:bg-[#161b22] border border-[#d0d7de] dark:border-[#30363d] rounded text-[#1f2328] dark:text-[#e6edf3] placeholder:text-[#656d76]/80 dark:placeholder:text-[#8b949e]/75 focus:border-[#0969da] outline-none"
                  />
                  <p className="text-[11px] text-[#656d76] dark:text-[#8b949e]">
                    Public repos need no token. Kept in memory only, sent via header, never cached or saved.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="inline-flex items-center gap-2 text-[12px] text-[#1f2328] dark:text-[#e6edf3] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={ghIgnoreNoise}
                      onChange={(e) => setGhIgnoreNoise(e.target.checked)}
                      className="rounded border-[#d0d7de] dark:border-[#30363d]"
                    />
                    <span>Ignore .git, node_modules, dist, build folders</span>
                  </label>

                  {!showTokenField && (
                    <button
                      type="button"
                      onClick={() => setShowTokenField(true)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0969da] dark:text-[#2f81f7] hover:underline cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" aria-hidden="true" />
                      <span>Private repo token?</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={ghLoading || !repoInput.trim()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] disabled:opacity-45 cursor-pointer"
                >
                  {ghLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{ghLoading ? 'Fetching…' : 'Fetch Tree'}</span>
                </button>
              </div>
            </form>

            {ghError && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2 rounded-md border border-[#cf222e]/40 dark:border-[#f85149]/40 bg-[#ffebe9]/60 dark:bg-[#490202]/40 text-[12px] text-[#cf222e] dark:text-[#f85149]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{ghError}</span>
              </div>
            )}

            {ghResult && ghPreviewTree && (
              <div className="px-3 py-2.5 rounded-md border border-[#d0d7de] dark:border-[#30363d] bg-[#f6f8fa] dark:bg-[#0d1117] flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[12px] text-[#1f2328] dark:text-[#e6edf3] tabular-nums">
                  <span className="font-semibold">{ghResult.rootName}</span>
                  <span className="text-[#656d76] dark:text-[#8b949e] mx-1.5">@{ghResult.branch}</span>
                  <span>· {ghStats.folders} folders · {ghStats.files} files</span>
                  {ghResult.truncated && (
                    <span className="block text-[11px] text-[#9a6700] dark:text-[#d29922] mt-0.5">
                      Large repository — tree truncated at GitHub’s limit.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onImportTreeNode(ghPreviewTree, 'append', ghResult.rootName);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3] bg-white dark:bg-[#21262d] border border-[#d0d7de] dark:border-[#30363d] rounded-md hover:bg-[#f3f4f6] dark:hover:bg-[#30363d] cursor-pointer"
                  >
                    Append to Tree
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onImportTreeNode(ghPreviewTree, 'replace', ghResult.rootName);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#0969da] dark:bg-[#2f81f7] border border-[#0969da] dark:border-[#2f81f7] rounded-md hover:bg-[#0757ba] dark:hover:bg-[#1f6feb] cursor-pointer"
                  >
                    Replace Tree
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
