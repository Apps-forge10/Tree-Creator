# 005 — Actual Implements Status Tracker

> **Purpose:** Tracks exact **Working Now (Baseline)** vs **Planned Per-Phase Additions** vs **Pending Items**. Updated strictly after code + build + test verification.

---

## PART 1: ENGLISH — LIVE IMPLEMENTATION LEDGER

### 1. Currently Working Features (100% Verified in Baseline)

| Domain | Feature | Source Proof | Status |
| :--- | :--- | :--- | :--- |
| **Tree Editing** | Add File/Folder (`+ File`, `+ Folder`, `A`, `F`), Quick-Add Path Bar (`/`), Inline Rename (`F2`/`R`/double-click), Drag-and-Drop (`before`/`after`/`inside`/root), Keyboard Reorder (`Alt+Arrows`), Sort A–Z, Expand/Collapse All, 50-step Undo/Redo (`Ctrl+Z`/`Ctrl+Y`) | `/src/App.tsx`, `/src/utils/treeEngine.ts`, `/src/components/TreeRow.tsx` | **WORKING** |
| **Auto-Docs (`+ Docs`)** | Toolbar `+ Docs` button & right-click `Add README & MANIFEST (All)` / `Here` — adds missing `README.md` & `MANIFEST.md` across root and all internal subfolders while skipping `node_modules`, `.venv`, `.git`, `dist`, `build`, etc., with duplicate protection & Undo | `/src/utils/treeEngine.ts` (`addDocsToFolders` L2002–2062), `/src/components/Toolbar.tsx` L227–236, `/src/components/ContextMenu.tsx` L189–193 & L276–280 | **WORKING** |
| **Extension Intelligence** | 180+ listed extensions + compound suffixes (`.d.ts`, `.test.ts`, `.config.*`, `Dockerfile`, `.env.*`, lockfiles) + FNV-1a deterministic fallback colors + 28 category icons + live extension filter chips | `/src/utils/treeEngine.ts` L65–678, `/src/components/TreeRow.tsx` L556–654 | **WORKING** |
| **Multi-Select & Context Menu** | `Ctrl/Cmd+Click`, `Shift+Click`, `Ctrl/Cmd+A`, Batch Bar (`Duplicate`, `Move To…`, `Delete`, `Clear`), `MoveToModal`, viewport-clamped `ContextMenu` | `/src/App.tsx`, `/src/components/MoveToModal.tsx`, `/src/components/ContextMenu.tsx` | **WORKING** |
| **Inline Comments** | Press `M` or click comment icon/row note to annotate any node; persisted in JSON, ASCII, Markdown, HTML, SVG, Bash, PowerShell | `/src/utils/treeEngine.ts` (`setNodeComment`), `/src/components/TreeRow.tsx` | **WORKING** |
| **Exports (9 Outputs)** | Single right-aligned `Export` dropdown: Copy & Download for `ASCII .txt`, `Markdown .md`, `HTML .html`, `SVG .svg`, `JSON .json`, `Bash .sh`, `PowerShell .ps1`, plus `2x PNG` & zero-dep `Skeleton ZIP`, with `Light`/`Dark`/`Minimal` card themes | `/src/components/Toolbar.tsx` L345–513, `/src/utils/exportClient.ts`, `/src/utils/treeEngine.ts` | **WORKING** |
| **Workspaces & Share** | Multi-project `WorkspaceSwitcher` (`New`, `Switch`, `Duplicate`, `Delete`, `localStorage` v2 + v1 migration) + `deflate-raw` `#t=...` Share URL | `/src/components/WorkspaceSwitcher.tsx`, `/src/App.tsx`, `/src/utils/exportClient.ts` | **WORKING** |
| **4-Source Import** | `Starter Templates` (5 templates), `Paste / JSON`, `Local Folder` (`webkitGetAsEntry` / `webkitdirectory`), `GitHub Repo` (`/api/github-tree` + dev fallback) | `/src/components/ImportModal.tsx` | **WORKING** |
| **Theme & Shortcuts** | Light/Dark UI mode (`@custom-variant dark`), `ShortcutsModal` (`?`), accessible ARIA labels | `/src/index.css`, `/src/components/ShortcutsModal.tsx` | **WORKING** |
| **Base CF Functions** | `/api/_middleware.ts`, `/api/health`, `/api/github-tree`, `/api/[[route]].ts` | `/functions/api/*` | **WORKING & EDGE HARDENED** |

---

### 2. Actual Additions Applied After Each Update Phase
- **After Phase 01 (COMPLETE):**
  - Added `/public/_routes.json` (`include: ["/api/*"]`, `exclude: []`) -> verified in `dist/_routes.json`.
  - Added `/public/favicon.svg` and `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` in `/index.html`.
  - Added `/` and `/favicon.svg` `Cache-Control` rules in `/public/_headers` (iframe-safe).
  - Removed leaked `/public/assets/aistudio/Tree_Creator_a58fa798.html` -> verified absent from `dist/assets/`.
- **After Phase 02 (COMPLETE):**
  - Added `/functions/api/[[route]].ts` (`404` JSON catch-all for unknown `/api/*` routes).
  - Hardened `/functions/api/_middleware.ts` (`GET, HEAD, OPTIONS`, uniform CORS across `OPTIONS`/`next()`/`500`, conditional `no-store`) and `/functions/api/health.ts` (`HEAD` + `405` fallback).
  - Hardened `/functions/api/github-tree.ts` (`isValidBranch`, `8000ms` `AbortSignal.timeout` -> `504`, safe `.json()` -> `502`, rate-limit wait hint, `120s` edge cache on `200 OK`, `405` fallback).
  - Aligned `parseGitHubRepoInput` branch validation in `/src/utils/treeEngine.ts` + tests in `/src/utils/treeEngine.test.ts`; added `localError` drop handler, `branchInput` parity, and timeout/safe-JSON fetch guards in `/src/components/ImportModal.tsx`; added invalid share-link toast & hash cleanup in `/src/App.tsx`.
- **After Phase 03 (COMPLETE):**
  - Created `/.dev.vars.example` (`GITHUB_TOKEN=""`) for local Wrangler testing.
  - Added `"cf:dev"`, `"cf:deploy"`, `"cf:verify"` scripts to `/package.json`.
  - Synced `/bun.lock` root workspace name to `"tree-view-creator"` (`bun install --frozen-lockfile --dry-run` PASS).
  - Documented `wrangler pages secret put GITHUB_TOKEN` in `/wrangler.toml` and `/.env.example`.
  - Verified full `npm run cf:verify`, `bun build` (4 Functions modules), `dist/` artifact cleanliness, and live Playwright smoke check (0 errors).
- **After Option-B Update (COMPLETE):**
  - Added compact collapsible `Private repo token (optional)` `type="password"` input inside `/src/components/ImportModal.tsx` (`GitHub Repo` tab), held strictly in RAM and automatically wiped when the modal closes (zero `localStorage` / `sessionStorage` / URL share persistence).
  - Updated `/functions/api/github-tree.ts` to prioritize request header `X-GitHub-Token` over optional `env.GITHUB_TOKEN` fallback, validate token format, return HTTP `401` on rejected tokens, and enforce `Cache-Control: private, no-store`, `Vary: X-GitHub-Token`, and `cf: { cacheTtl: 0 }` on tokenized requests while keeping `120s` edge caching for unauthenticated public repos.
  - Updated `/functions/api/_middleware.ts` to allow `X-GitHub-Token` in `Access-Control-Allow-Headers` and disable wildcard `Access-Control-Allow-Origin: *` whenever `X-GitHub-Token` is sent or requested.

---

### 3. Remaining Pending Work Summary
1. ~~Execute **Phase 01** (Static Edge Routing, Favicon, Cache Headers, Cleanup)~~ — **DONE**
2. ~~Execute **Phase 02** (Cloudflare Pages Functions Hardening & Error Handling)~~ — **DONE**
3. ~~Execute **Phase 03** (Manifest, Lockfile Sync, Wrangler Config & Final Verification)~~ — **DONE**
4. ~~Execute **Option-B** (Hybrid RAM-Only Private Repo Token & Strict Non-Cached Isolation)~~ — **DONE**

**Status:** **100% Cloudflare Pages & Functions Production Ready.**

---

## PART 2: বাংলা — প্রকৃত ইমপ্লিমেন্টেশন ট্র্যাকার

- **বর্তমানে সচল ফিচার:** ট্রি এডিটিং, `+ Docs` (`README.md` + `MANIFEST.md` অটো-অ্যাড), ১৮০+ ফাইল এক্সটেনশন ও ডায়নামিক কালার/আইকন, মাল্টি-সিলেক্ট ও কনটেক্সট মেনু, ইনলাইন কমেন্ট (`M`), ৯ ফরম্যাটের এক্সপোর্ট (`TXT`, `MD`, `HTML`, `SVG`, `JSON`, `SH`, `PS1`, `PNG`, `ZIP`), মাল্টি-ওয়ার্কস্পেস ও শেয়ার লিংক (`#t=...`), ৪ ধরনের ইম্পোর্ট (টেমপ্লেট, পেস্ট, লোকাল ফোল্ডার, পাবলিক + অপশনাল প্রাইভেট GitHub রেপো), লাইট/ডার্ক থিম এবং হার্ডেনড Cloudflare Pages Functions (`/api/*`) — সবই **১০০% সচল**।
- **Phase 01–03 ও Option-B সব সম্পন্ন:** স্ট্যাটিক রাউটিং/ক্যাশ/ফ্যাভিকন/ক্লিনআপ (`Phase 01`), Functions API হার্ডেনিং ও error handling (`Phase 02`), `package.json`/`bun.lock`/`.dev.vars.example`/`wrangler.toml` সিঙ্ক (`Phase 03`), এবং `ImportModal`-এ অপশনাল RAM-only প্রাইভেট GitHub টোকেন (`Option-B`: `X-GitHub-Token` হেডার, CDN `no-store` ও `env.GITHUB_TOKEN` ফলব্যাক) সম্পূর্ণ যাচাইসহ শেষ হয়েছে।
