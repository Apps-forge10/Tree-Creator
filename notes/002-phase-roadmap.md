# 002 — A–Z Step-by-Step Phase Roadmap (Cloudflare Pages & Functions)

> **Execution Model:** Sequential, Scope-Locked, Gate-Verified Phases  
> **Current Position:** Ready to start **Phase 01** upon user instruction.

---

## PART 1: ENGLISH — 3-PHASE UPDATE ROADMAP

### Phase 01 — Static Edge Routing, Asset Hygiene & Cache Headers
**Goal:** Ensure `vite build` produces a spotless `dist/` artifact with strict Cloudflare `/api/*` function routing, proper root caching, valid favicon, and zero leaked legacy HTML files.

1. **Step 1.1:** Create `/public/_routes.json` (`version: 1`, `include: ["/api/*"]`, `exclude: []`).
2. **Step 1.2:** Create `/public/favicon.svg` matching the `Tree Creator` brand icon (`#0969da`).
3. **Step 1.3:** Update `/index.html` to include `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`.
4. **Step 1.4:** Update `/public/_headers` to add `/` `Cache-Control: public, max-age=0, must-revalidate` alongside `/index.html` (preserving AI Studio cross-origin iframe embedding — no `X-Frame-Options`).
5. **Step 1.5:** Delete `/public/assets/aistudio/Tree_Creator_a58fa798.html`.
6. **Phase 01 Verification Gate:**
   - Run `npm run build` and verify `dist/_routes.json`, `dist/_headers`, `dist/favicon.svg`, `dist/index.html` exist and `dist/assets/aistudio` does **not** exist.
   - Run `npm test` (15/15) & `npm run lint` (0 errors).
   - Update `/notes/003-phase-completion-log.md` and `/notes/005-actual-implements.md`.

---

### Phase 02 — Cloudflare Pages Functions API Hardening & Error Handling
**Goal:** Guarantee every `/api/*` endpoint handles timeouts, invalid methods, missing routes, malformed JSON, CORS headers, and GitHub rate limits deterministically without ever falling back to SPA `index.html`.

1. **Step 2.1:** Create `/functions/api/[[route]].ts` returning structured JSON `404` for unknown `/api/*` routes.
2. **Step 2.2:** Harden `/functions/api/_middleware.ts` (fix `GET, HEAD, OPTIONS`, attach uniform CORS + `X-Content-Type-Options: nosniff`, default `no-store` only if endpoint did not set `Cache-Control`, structured `500` JSON).
3. **Step 2.3:** Update `/functions/api/health.ts` (preserve `GET`, support `HEAD`, return JSON `405` on unsupported methods).
4. **Step 2.4:** Harden `/functions/api/github-tree.ts` (`8000ms` `AbortSignal.timeout` -> `504`, safe `.json()` parsing -> `502`, rate-limit header inspection -> `429`, `120s` CDN cache on `200 OK`, `..` path traversal guard on branch, `405` method guard).
5. **Step 2.5:** Align `parseGitHubRepoInput` branch validation (`GITHUB_BRANCH_RE` + `..` guard) in `/src/utils/treeEngine.ts`, align static dev fallback timeout/error handling in `/src/components/ImportModal.tsx` (lines 275–320), add unit tests in `/src/utils/treeEngine.test.ts` (and optionally add a `Cloudflare Pages + Functions` starter template in `PROJECT_TEMPLATES` inside `Templates & Import`).
6. **Phase 02 Verification Gate:**
   - Run `npm test` (all pass including new validation tests).
   - Run `npm run lint` (`tsc --noEmit && tsc -p functions/tsconfig.json --noEmit` -> 0 errors).
   - Run `bun build functions/api/_middleware.ts functions/api/health.ts functions/api/github-tree.ts functions/api/[[route]].ts --outdir=/tmp/cf-fn-check --target=browser --format=esm` (0 errors).
   - Update `/notes/003-phase-completion-log.md`, `/notes/004-error-handling.md`, and `/notes/005-actual-implements.md`.

---

### Phase 03 — Manifest, Lockfile Sync, Wrangler Config & Live Verification
**Goal:** Align `package.json`, `bun.lock`, `.dev.vars.example`, `wrangler.toml`, and `.env.example` for seamless Cloudflare Pages CI & local `wrangler pages dev`, then perform full live browser verification.

1. **Step 3.1:** Create `/.dev.vars.example` (`GITHUB_TOKEN=""`).
2. **Step 3.2:** Update `/wrangler.toml` & `/.env.example` with accurate secret/env documentation.
3. **Step 3.3:** Update `/package.json` with `cf:dev`, `cf:deploy`, `cf:verify` scripts (and install `wrangler` if desired, syncing `/bun.lock` via `bun install` so `"name": "react-example"` updates to `"tree-view-creator"`).
4. **Phase 03 Final Verification Gate:**
   - Run `npm run cf:verify` (`npm test && npm run lint && npm run build`).
   - Run `bun build` on all 4 Cloudflare Function files.
   - Restart dev server and run Playwright Chromium verification (`playwright-cli`) testing core Workspace, `+ Docs`, Exports, Shortcuts, Dark/Light mode, and Import Modal with 0 console errors.
   - Finalize `/notes/003-phase-completion-log.md` (`3/3 Phases Complete`) and `/notes/005-actual-implements.md`.

---

## PART 2: বাংলা — ধাপে ধাপে আপডেট রোডম্যাপ (Phase 01 → Phase 03)

- **Phase 01 (স্ট্যাটিক রাউটিং ও অ্যাসেট ক্লিনআপ):** `_routes.json`, `favicon.svg` যোগ করা, `index.html` ও `_headers` আপডেট, এবং অপ্রয়োজনীয় `Tree_Creator_a58fa798.html` সরিয়ে `dist/` বিল্ড যাচাই করা।
- **Phase 02 (Cloudflare Functions API ও এরর হ্যান্ডলিং):** `[[route]].ts` (৪০৪), `_middleware.ts` (সঠিক CORS ও মেথড), `health.ts` (৪০৫ গার্ড), `github-tree.ts` (৮ সেকেন্ড টাইমআউট, safe `.json()`, ২ মিনিট ক্যাশ) এবং `treeEngine.ts` + `ImportModal.tsx`-এর ভ্যালিডেশন ও ইউনিট টেস্ট যাচাই করা।
- **Phase 03 (টুলিং, লকফাইল ও লাইভ ভেরিফিকেশন):** `.dev.vars.example`, `package.json` (`cf:*` স্ক্রিপ্ট), `bun.lock` সিঙ্ক, `wrangler.toml` আপডেট শেষে `npm run cf:verify`, `bun build` এবং লাইভ ব্রাউজার (`playwright-cli`) ভেরিফিকেশন সম্পন্ন করা।
