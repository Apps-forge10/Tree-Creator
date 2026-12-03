# 001 — Forensic Bug Report, Exact Code Patch Reference & Per-Phase Scope Lock

> **Policy:** Every bug/gap below includes **exact file path, exact line numbers, verbatim current code block proof, exact target patch specification, and strict Phase Scope Lock**.

---

## PART 1: ENGLISH — FORENSIC BUGS & EXACT CODE PATCH REFERENCE

### Bug F-01 [HIGH] — Missing `public/_routes.json` for Cloudflare Pages Functions Routing
- **Exact File:** `/public/_routes.json` (**MISSING**)
- **Proof (`list_dir /public`):**
  ```text
  /public/_headers
  /public/assets/
  ```
- **Problem:** When `functions/` is present without `_routes.json`, Cloudflare Pages evaluates default function routing rather than explicitly restricting Functions execution to `/api/*`. Static requests (`/`, `/assets/*`, `/index.html`) must bypass Workers 100%.
- **Exact Patch Reference (Create `/public/_routes.json`):**
  ```json
  {
    "version": 1,
    "include": ["/api/*"],
    "exclude": []
  }
  ```
- **Locked To:** **Phase 01**

---

### Bug F-02 [HIGH] — Unused Legacy Prototype HTML Leaked into Production Build (`dist/assets/aistudio/`)
- **Exact File:** `/public/assets/aistudio/Tree_Creator_a58fa798.html` (592 lines)
- **Code Block Proof:**
  1. `/public/_headers` lines 6–7:
     ```text
     /assets/*
       Cache-Control: public, max-age=31536000, immutable
     ```
  2. `npm run build` output (`ls -la dist/assets`):
     ```text
     drwxr-xr-x aistudio   -> dist/assets/aistudio/Tree_Creator_a58fa798.html
     ```
  3. `grep -rnE "aistudio|Tree_Creator" src functions index.html` -> **0 matches**.
- **Problem:** An obsolete 592-line prototype HTML file is bundled into `dist/assets/` and served with a 1-year `immutable` CDN cache header.
- **Exact Patch Reference:** Delete `/public/assets/aistudio/Tree_Creator_a58fa798.html` (and `/public/assets/aistudio/`).
- **Locked To:** **Phase 01**

---

### Bug F-03 [HIGH] — Unmatched `/api/*` Routes & Wrong HTTP Methods Fall Through to SPA `index.html` (`200 text/html`)
- **Exact Files:**
  - `/functions/api/[[route]].ts` (**MISSING**)
  - `/functions/api/_middleware.ts` lines 23–33
  - `/functions/api/health.ts` lines 5–20
  - `/functions/api/github-tree.ts` line 65
  - Client dependency proof: `/src/components/ImportModal.tsx` lines 266–276:
    ```ts
    const resp = await fetch(`/api/github-tree?${qs.toString()}`);
    const contentType = resp.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      data = await resp.json();
      if (!resp.ok || !data?.ok) {
        throw new Error(data?.error || `Failed to fetch repository (${resp.status})`);
      }
    } else {
      // Clean static dev fallback when Vite runs without Wrangler Functions
    ```
- **Problem:** Calling any unknown path like `/api/unknown` or calling `POST /api/health` hits `await context.next()` in `_middleware.ts`, finds no handler, and Cloudflare Pages serves `dist/index.html` (`200 text/html`).
- **Exact Patch Reference:**
  1. Create `/functions/api/[[route]].ts`:
     ```ts
     export const onRequest: PagesFunction = async ({ request }) => {
       return Response.json(
         {
           ok: false,
           error: `API endpoint not found: ${new URL(request.url).pathname}`,
         },
         {
           status: 404,
           headers: { 'Cache-Control': 'no-store' },
         },
       );
     };
     ```
  2. In `/functions/api/health.ts` & `/functions/api/github-tree.ts`, export fallback `onRequest` (after `onRequestGet` / `onRequestHead`) returning HTTP `405`:
     ```ts
     export const onRequest: PagesFunction = async () =>
       Response.json(
         { ok: false, error: 'Method not allowed. Use GET.' },
         { status: 405, headers: { Allow: 'GET, HEAD, OPTIONS', 'Cache-Control': 'no-store' } },
       );
     ```
- **Locked To:** **Phase 02**

---

### Bug F-04 [MEDIUM] — CORS Header & `Allow-Methods` Mismatch in `/functions/api/_middleware.ts`
- **Exact File:** `/functions/api/_middleware.ts` lines 5–40
- **Current Code Block Proof (lines 5–33):**
  ```ts
  const API_HEADERS: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };

  export const onRequest: PagesFunction<Env> = async (context) => {
    if (context.request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          ...API_HEADERS,
        },
      });
    }

    try {
      const response = await context.next();
      const headers = new Headers(response.headers);
      for (const [k, v] of Object.entries(API_HEADERS)) {
        if (!headers.has(k)) headers.set(k, v);
      }
  ```
- **Mismatches Found:**
  1. Line 16 advertises `POST`, though all endpoints are read-only (`GET`/`HEAD`/`OPTIONS`).
  2. Lines 25–28 do NOT attach `Access-Control-Allow-Origin: *` on actual `GET` or `500` responses.
  3. Line 27 uses `if (!headers.has(k))` for `Cache-Control`, which works **only** if `API_HEADERS` remains fallback — we should explicitly define `CORS_HEADERS` and apply them to `OPTIONS`, `next()`, and `500` responses uniformly.
- **Exact Patch Reference (`/functions/api/_middleware.ts` lines 5–40):**
  ```ts
  const CORS_HEADERS: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  const SECURITY_HEADERS: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    ...CORS_HEADERS,
  };
  ```
  - Ensure `Cache-Control: no-store` is only added as default if endpoint didn't set its own `Cache-Control` (so `200 OK` on `/api/github-tree` can cache for 120s while errors stay `no-store`).
- **Locked To:** **Phase 02**

---

### Bug F-05 [MEDIUM] — Missing Upstream Timeout, Unsafe `.json()`, Zero Edge Cache, & Branch Regex Drift in `github-tree.ts`
- **Exact Files:**
  - `/functions/api/github-tree.ts` lines 24, 49, 102–166
  - `/src/utils/treeEngine.ts` lines 1961–2000
- **Current Code Block Proof (`/functions/api/github-tree.ts` lines 102–139 & 160–166):**
  ```ts
  const repoResp = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { headers }, // <-- NO AbortSignal.timeout!
  );
  // ...
  const repoData = (await repoResp.json()) as GitHubRepoResponse; // <-- Uncaught if non-JSON!
  // ...
  const treeResp = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(targetBranch)}?recursive=1`,
    { headers }, // <-- NO AbortSignal.timeout!
  );
  // ...
  const treeData = (await treeResp.json()) as GitHubTreeResponse; // <-- Uncaught if non-JSON!
  // ...
  headers: {
    'Cache-Control': 'no-store', // <-- Burns GitHub 60 req/hr quota on identical repo fetches!
  }
  ```
- **And Branch Regex Drift Proof (`/src/utils/treeEngine.ts` lines 1984–1988):**
  ```ts
  if (!branch && parts[2] === 'tree' && parts[3]) {
    branch = parts.slice(3).join('/');
  }
  if (!GITHUB_SEGMENT_RE.test(owner) || !GITHUB_SEGMENT_RE.test(repo)) return null;
  return { owner, repo, branch }; // <-- No BRANCH_RE check unlike github-tree.ts line 49!
  ```
- **Exact Patch Reference:**
  1. In `/functions/api/github-tree.ts`:
     - Add `fetchGitHubJson<T>(url, headers, timeoutMs = 8000)` wrapping `fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs), cf: { cacheTtl: 120, cacheEverything: false } })` + distinguishing `TimeoutError`/`AbortError` -> HTTP `504` `{ ok: false, error: 'GitHub API request timed out. Please try again.' }`.
     - Guard all `.json()` parsing with `await resp.json().catch(() => null)` -> return `502` on invalid upstream JSON.
     - Surface `retry-after` / `x-ratelimit-reset` hint in 429 message when present.
     - Set `'Cache-Control': 'public, max-age=120, s-maxage=120'` on `200 OK` responses (and `no-store` on all errors).
  2. In `/src/utils/treeEngine.ts` lines 1961–2000:
     - Add `const GITHUB_BRANCH_RE = /^[A-Za-z0-9_./-]{1,120}$/;` and validate `branch` (plus reject `..` traversal in branch names in both `treeEngine.ts` and `github-tree.ts`).
- **Locked To:** **Phase 02**

---

### Bug F-06 [MEDIUM] — Missing Favicon (`public/favicon.svg`) & Missing `/` Root Rule in `public/_headers`
- **Exact Files:**
  - `/index.html` lines 1–18 (no `<link rel="icon">`)
  - `/public/favicon.svg` (**MISSING**)
  - `/public/_headers` lines 1–10:
    ```text
    /*
      X-Content-Type-Options: nosniff
      Referrer-Policy: strict-origin-when-cross-origin
      Permissions-Policy: camera=(), microphone=(), geolocation=()

    /assets/*
      Cache-Control: public, max-age=31536000, immutable

    /index.html
      Cache-Control: public, max-age=0, must-revalidate
    ```
- **Problem:** Requests to `/favicon.ico` fall back to SPA `index.html`; `/` lacks explicit `Cache-Control: public, max-age=0, must-revalidate`. (Crucially: **do NOT add `X-Frame-Options`**, keeping AI Studio iframe embedding intact.)
- **Exact Patch Reference:**
  - Create `/public/favicon.svg` (crisp folder-tree vector icon).
  - Add `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` in `/index.html` line 6.
  - Add `/` block matching `/index.html` in `/public/_headers`.
- **Locked To:** **Phase 01**

---

### Bug F-07 [MEDIUM] — Package Scripts, `bun.lock` Workspace Name Drift, & Missing `.dev.vars.example`
- **Exact Files:**
  - `/package.json` lines 10–17
  - `/bun.lock` line 6: `"name": "react-example",` (vs `package.json` line 2: `"name": "tree-view-creator"`)
  - `/.dev.vars.example` (**MISSING** — needed by `wrangler pages dev` for local `GITHUB_TOKEN`)
  - `/.env.example` lines 1–14
  - `/wrangler.toml` lines 1–6
- **Exact Patch Reference:**
  - Create `/.dev.vars.example` with `GITHUB_TOKEN=""`.
  - Update `/package.json` scripts to add `"cf:dev"`, `"cf:deploy"`, `"cf:verify"`.
  - Sync `/bun.lock` workspace name (`tree-view-creator`) cleanly (`bun install`).
  - Document `wrangler pages secret put GITHUB_TOKEN` cleanly in `/wrangler.toml` & `/.env.example`.
- **Locked To:** **Phase 03**

---

### Exact Per-Phase Scope Lock Summary

| Phase | Locked Files IN SCOPE | Strictly OUT OF SCOPE (Untouched) |
| :--- | :--- | :--- |
| **Phase 01** (Static Edge & Cleanup) | Create `/public/_routes.json`, `/public/favicon.svg`; Update `/index.html`, `/public/_headers`; Delete `/public/assets/aistudio/Tree_Creator_a58fa798.html` | `src/*`, `functions/*`, `package.json`, `wrangler.toml`, `metadata.json` |
| **Phase 02** (Functions API & Hardening) | Create `/functions/api/[[route]].ts`; Update `/functions/api/_middleware.ts`, `/functions/api/health.ts`, `/functions/api/github-tree.ts`; Update `parseGitHubRepoInput` (+ optional Cloudflare starter template) in `/src/utils/treeEngine.ts` + tests in `/src/utils/treeEngine.test.ts` + static fallback timeout in `/src/components/ImportModal.tsx` | `Toolbar.tsx`, `TreeRow.tsx`, `ContextMenu.tsx`, `WorkspaceSwitcher.tsx`, `MoveToModal.tsx`, `ShortcutsModal.tsx`, `App.tsx` core UI/workspace state, `exportClient.ts` |
| **Phase 03** (Tooling, Lockfile & Final Audit) | Create `/.dev.vars.example`; Update `/package.json`, `/bun.lock`, `/wrangler.toml`, `/.env.example`; Update `/notes/003-phase-completion-log.md` & `/notes/005-actual-implements.md` | All runtime UI components, `vite.config.ts` `DISABLE_HMR` guard, `metadata.json` |

---

## PART 2: বাংলা — ফরেনসিক বাগ রিপোর্ট, কোড প্রুফ ও স্কোপ লক

- প্রতিটি সমস্যার **সঠিক ফাইল পাথ, লাইন নম্বর, আসল কোড ব্লক এবং পরবর্তী প্যাচ কোড** ওপরের সেকশনে প্রমাণসহ দেওয়া আছে:
  1. **Phase 01 (স্ট্যাটিক রাউটিং ও ক্লিনআপ):** `public/_routes.json` ও `public/favicon.svg` তৈরি, `index.html` ও `public/_headers` আপডেট, এবং অব্যবহৃত `public/assets/aistudio/Tree_Creator_a58fa798.html` ডিলিট।
  2. **Phase 02 (Cloudflare Functions API হার্ডেনিং):** `functions/api/[[route]].ts` (৪০৪ JSON catch-all) তৈরি; `_middleware.ts`, `health.ts`, `github-tree.ts` আপডেট (CORS, ৪0৫ গার্ড, ৮ সেকেন্ড টাইমআউট `504`, safe `.json()`, ২ মিনিট ক্যাশ), এবং `treeEngine.ts` ও `ImportModal.tsx`-এর regex/timeout ম্যাচিং।
  3. **Phase 03 (টুলিং, লকফাইল ও ফাইনাল ভেরিফিকেশন):** `.dev.vars.example` তৈরি, `package.json` (`cf:dev`, `cf:deploy`, `cf:verify`), `bun.lock` (`react-example` → `tree-view-creator` সিঙ্ক), `wrangler.toml` ও `.env.example` আপডেট।
- **শর্ত লক (Scope Lock):** কোনো Settings modal যোগ করা হবে না এবং অ্যাপের কোনো বিদ্যমান ফিচার, শর্টকাট, `+ Docs`, এক্সপোর্ট বা ওয়ার্কস্পেস স্টোরেজ ভাঙা বা সরানো হবে না।
