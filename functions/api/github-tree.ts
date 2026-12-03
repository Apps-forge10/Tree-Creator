interface Env {
  APP_NAME?: string;
  GITHUB_TOKEN?: string;
}

interface GitHubRepoResponse {
  default_branch?: string;
  message?: string;
}

interface GitHubTreeEntry {
  path: string;
  type: 'blob' | 'tree' | 'commit' | string;
}

interface GitHubTreeResponse {
  sha?: string;
  truncated?: boolean;
  tree?: GitHubTreeEntry[];
  message?: string;
}

const REPO_SEGMENT_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const BRANCH_RE = /^[A-Za-z0-9_./-]{1,120}$/;
const UPSTREAM_TIMEOUT_MS = 8000;

function isValidBranch(branch: string): boolean {
  return (
    BRANCH_RE.test(branch) &&
    !branch.includes('..') &&
    !branch.startsWith('/') &&
    !branch.endsWith('/')
  );
}

function parseRepoParam(raw: string): { owner: string; repo: string; branch?: string } | null {
  let trimmed = raw.trim();
  if (!trimmed) return null;

  let branch: string | undefined;
  const atIdx = trimmed.lastIndexOf('@');
  if (atIdx > 0 && !trimmed.startsWith('http')) {
    branch = trimmed.slice(atIdx + 1).trim() || undefined;
    trimmed = trimmed.slice(0, atIdx).trim();
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsedUrl = new URL(trimmed);
      if (parsedUrl.hostname.toLowerCase() !== 'github.com') return null;
      const parts = parsedUrl.pathname.split('/').filter(Boolean);
      if (parts.length < 2) return null;
      const owner = parts[0];
      const repo = parts[1].replace(/\.git$/i, '');
      if (!branch && parts[2] === 'tree' && parts[3]) {
        branch = parts.slice(3).join('/');
      }
      if (!REPO_SEGMENT_RE.test(owner) || !REPO_SEGMENT_RE.test(repo)) return null;
      if (branch && !isValidBranch(branch)) return null;
      return { owner, repo, branch };
    } catch {
      return null;
    }
  }

  const parts = trimmed.replace(/^\/+|\/+$/g, '').split('/');
  if (parts.length !== 2) return null;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  if (!REPO_SEGMENT_RE.test(owner) || !REPO_SEGMENT_RE.test(repo)) return null;
  if (branch && !isValidBranch(branch)) return null;
  return { owner, repo, branch };
}

function formatRateLimitMessage(resp: Response): string {
  const retryAfter = resp.headers.get('retry-after');
  if (retryAfter) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs) && secs > 0) {
      return `GitHub API rate limit reached. Try again in ~${Math.ceil(secs)}s.`;
    }
  }
  const reset = resp.headers.get('x-ratelimit-reset');
  if (reset) {
    const resetMs = Number(reset) * 1000;
    const diffSec = Math.ceil((resetMs - Date.now()) / 1000);
    if (Number.isFinite(diffSec) && diffSec > 0 && diffSec < 7200) {
      const mins = Math.max(1, Math.ceil(diffSec / 60));
      return `GitHub API rate limit reached. Try again in ~${mins} min.`;
    }
  }
  return 'GitHub API rate limit reached. Try again shortly or configure GITHUB_TOKEN.';
}

async function fetchGitHubJson<T>(
  url: string,
  headers: Record<string, string>,
  cacheTtl: number,
  hasUserToken: boolean,
): Promise<
  | { ok: true; data: T }
  | { ok: false; status: number; error: string }
> {
  let resp: Response;
  try {
    resp = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      cf: { cacheTtl },
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      ok: false,
      status: isTimeout ? 504 : 502,
      error: isTimeout
        ? 'GitHub API request timed out. Please try again.'
        : 'Unable to reach GitHub API.',
    };
  }

  const parsed = (await resp.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!resp.ok) {
    if (resp.status === 401) {
      return {
        ok: false,
        status: 401,
        error: 'GitHub token was rejected (invalid or expired).',
      };
    }
    const status =
      resp.status === 404 ? 404 : resp.status === 403 || resp.status === 429 ? 429 : 502;
    const error =
      resp.status === 404
        ? '__NOT_FOUND__'
        : resp.status === 403 || resp.status === 429
          ? hasUserToken
            ? 'GitHub API rate limit reached or token lacks repository access.'
            : formatRateLimitMessage(resp)
          : parsed?.message || `Upstream GitHub error (${resp.status}).`;
    return { ok: false, status, error };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, status: 502, error: 'Invalid response received from GitHub API.' };
  }

  return { ok: true, data: parsed };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const rawRepo = url.searchParams.get('repo') ?? '';
  const rawBranch = url.searchParams.get('branch')?.trim() || '';
  const rawUserToken = request.headers.get('X-GitHub-Token')?.trim() || '';

  if (rawUserToken && (rawUserToken.length > 256 || /[\r\n\s]/.test(rawUserToken))) {
    return Response.json(
      { ok: false, error: 'Invalid GitHub token format.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store', Vary: 'X-GitHub-Token' } },
    );
  }

  const hasUserToken = Boolean(rawUserToken);
  const errorHeaders = {
    'Cache-Control': 'private, no-store',
    Vary: 'X-GitHub-Token',
  };

  const parsed = parseRepoParam(rawRepo);
  if (!parsed) {
    return Response.json(
      {
        ok: false,
        error:
          'Enter a valid GitHub repository (e.g. owner/repo or https://github.com/owner/repo).',
      },
      { status: 400, headers: errorHeaders },
    );
  }

  const branchOverride = rawBranch || parsed.branch;
  if (branchOverride && !isValidBranch(branchOverride)) {
    return Response.json(
      { ok: false, error: 'Invalid branch name.' },
      { status: 400, headers: errorHeaders },
    );
  }

  const authToken = rawUserToken || env.GITHUB_TOKEN || '';
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Tree-View-Creator-Pages',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  // Never cache private/user-token responses at Cloudflare CDN edge
  const edgeCacheTtl = hasUserToken ? 0 : 120;
  const { owner, repo } = parsed;
  let targetBranch = branchOverride;

  if (!targetBranch) {
    const repoResult = await fetchGitHubJson<GitHubRepoResponse>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      headers,
      edgeCacheTtl,
      hasUserToken,
    );
    if (!repoResult.ok) {
      const msg =
        repoResult.error === '__NOT_FOUND__'
          ? hasUserToken
            ? `Repository "${owner}/${repo}" was not found or your token lacks read access.`
            : `Repository "${owner}/${repo}" was not found or is private. Add an optional Private repo token if needed.`
          : repoResult.error;
      return Response.json(
        { ok: false, error: msg },
        { status: repoResult.status, headers: errorHeaders },
      );
    }
    targetBranch = repoResult.data.default_branch || 'main';
  }

  const treeResult = await fetchGitHubJson<GitHubTreeResponse>(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(targetBranch)}?recursive=1`,
    headers,
    edgeCacheTtl,
    hasUserToken,
  );
  if (!treeResult.ok) {
    const msg =
      treeResult.error === '__NOT_FOUND__'
        ? `Branch "${targetBranch}" was not found in "${owner}/${repo}".`
        : treeResult.error;
    return Response.json(
      { ok: false, error: msg },
      { status: treeResult.status, headers: errorHeaders },
    );
  }

  const treeData = treeResult.data;
  const rawItems = Array.isArray(treeData.tree) ? treeData.tree : [];

  // Normalize entries and guard payload size for smooth browser rendering
  const MAX_ITEMS = 4000;
  const items = rawItems
    .filter((entry) => entry && typeof entry.path === 'string' && (entry.type === 'blob' || entry.type === 'tree'))
    .slice(0, MAX_ITEMS)
    .map((entry) => ({
      path: entry.path,
      type: entry.type === 'tree' ? ('folder' as const) : ('file' as const),
    }));

  return Response.json(
    {
      ok: true,
      owner,
      repo,
      branch: targetBranch,
      truncated: Boolean(treeData.truncated) || rawItems.length > MAX_ITEMS,
      items,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': hasUserToken ? 'private, no-store' : 'public, max-age=120, s-maxage=120',
        Vary: 'X-GitHub-Token',
      },
    },
  );
};

export const onRequest: PagesFunction<Env> = async () => {
  return Response.json(
    { ok: false, error: 'Method not allowed. Use GET.' },
    {
      status: 405,
      headers: {
        Allow: 'GET, HEAD, OPTIONS',
        'Cache-Control': 'private, no-store',
      },
    },
  );
};
