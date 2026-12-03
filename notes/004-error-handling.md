# 004 — Forensic Error Handling Inventory & Hardening Plan

> **Audit Scope:** Every `try/catch`, `throw`, HTTP error status, timeout, and fallback across `/src` and `/functions` verified via direct source inspection.

---

## PART 1: ENGLISH — CURRENT ERROR HANDLING VS GAPS

### 1. Currently Implemented Error Handling (Exact Source Proof)

| Area | File & Lines | Current Mechanism | Behavior |
| :--- | :--- | :--- | :--- |
| **API Global Boundary** | `/functions/api/_middleware.ts` L23–40 | `try { await context.next(); } catch (err)` | Catches unhandled worker exceptions and returns JSON `{ ok: false, error }` with HTTP `500` + `API_HEADERS`. |
| **GitHub Repo & Token Validation** | `/functions/api/github-tree.ts` + `/src/components/ImportModal.tsx` | `parseRepoParam`, `isValidBranch`, `X-GitHub-Token` format check | Rejects malformed repos/branches/tokens with HTTP `400` JSON or UI `role="alert"` (`Invalid GitHub token format.`). |
| **GitHub API HTTP Errors** | `/functions/api/github-tree.ts` | `if (!resp.ok)` + `.json().catch(() => null)` | Maps GitHub `401` -> `401` (`GitHub token was rejected`), `404` -> `404`, `403`/`429` -> `429`, other errors -> `502`. |
| **Client GitHub Fetch UI** | `/src/components/ImportModal.tsx` | `ghError` state + `role="alert"` banner | Validates repo/branch/token before fetch, throws descriptive `Error` on failure, displays accessible red alert banner. |
| **Client Local Folder Drop** | `/src/components/ImportModal.tsx` L201–227 | `try { ... } finally { setLocalReading(false); }` | Resets loading spinner on drop completion (see Gap E-04 below: no `catch` alert). |
| **localStorage Quota / Parse** | `/src/App.tsx` L120–205, L285–322 | `try/catch` around `getItem`/`setItem`/`JSON.parse` | Safely falls back to legacy migration or default initial tree; ignores storage quota failures silently. |
| **History API Guard** | `/src/App.tsx` L348–352 | `try { window.history.replaceState(...) } catch {}` | Ignores restricted iframe/sandbox history mutations safely. |
| **Share Hash Encode/Decode** | `/src/utils/exportClient.ts` L138–191 | `CompressionStream` fallback + `try/catch` in `decodeShareHash` | Falls back to uncompressed `p.<base64url>` if `CompressionStream` unavailable; returns `null` on bad payloads. |
| **SVG → 2x PNG Canvas** | `/src/utils/exportClient.ts` L81–112 + `/src/App.tsx` L946–955 | Rejects on image/canvas failure; `App.tsx` catches & calls `showToast('PNG export failed', true)` | Clean error toast, revokes blob URL in `finally`. |
| **Skeleton ZIP Export** | `/src/App.tsx` L957–966 | `try { buildSkeletonZip(...) } catch` | Shows red toast `'ZIP export failed'` on failure. |
| **Clipboard Copy Fallback** | `/src/App.tsx` L745–767, L911–932 | `navigator.clipboard` -> `textarea` `execCommand('copy')` | Falls back cleanly and shows `'Copy failed'` red toast if both fail. |
| **JSON / Text Parser** | `/src/utils/treeEngine.ts` L1208–1237, L1977–1991 | `try/catch` around `JSON.parse` & `new URL(...)` | Falls back from JSON to ASCII/path parser; returns `null` on invalid GitHub URLs. |
| **Import & Toast UI** | `/src/App.tsx` L819–822, L1709–1721 | `showToast(msg, true)` + `aria-live="polite"` | Red toast for invalid paste (`'Nothing to import'`), copy/export failures. |

---

### 2. Forensic Error Handling Gaps to Add (With Exact Proof)

| ID | File & Exact Line Proof | Missing Error Handling / Risk | Status & Fix Applied |
| :--- | :--- | :--- | :--- |
| **E-01** | `/functions/api/[[route]].ts` | Mistyped `/api/*` paths fell through to `dist/index.html` (`200 text/html`) instead of JSON `404`. | **IMPLEMENTED (Phase 02):** Added catch-all returning `{ ok: false, error: 'API endpoint not found: ...' }` with HTTP `404` + `no-store`. |
| **E-02** | `/functions/api/health.ts` & `/functions/api/github-tree.ts` | Non-`GET` methods (e.g., `POST /api/health`) fell through to `index.html`. | **IMPLEMENTED (Phase 02):** Added `onRequestHead` on `/api/health` and fallback `onRequest` returning HTTP `405` JSON + `Allow: GET, HEAD, OPTIONS`. |
| **E-03** | `/functions/api/github-tree.ts` | Upstream `fetch()` lacked `AbortSignal.timeout`, `200 OK` `.json()` lacked `.catch(() => null)`, and rate-limit headers were unused. | **IMPLEMENTED (Phase 02):** Added `fetchGitHubJson` (`AbortSignal.timeout(8000)` -> `504`), safe `.json()` -> `502`, `formatRateLimitMessage` (`retry-after` / `x-ratelimit-reset`), `120s` cache on `200`. |
| **E-04** | `/src/components/ImportModal.tsx` | 1) `handleLocalDrop` had no `catch` alert. 2) Static dev fallback `fetch()` lacked timeout/JSON guards & `branchInput` parity. | **IMPLEMENTED (Phase 02):** Added `localError` state + `try/catch` + `role="alert"` banner; added `AbortSignal.timeout` + safe `.json()` + `branchInput` parity guard. |
| **E-05** | `/src/App.tsx` | `decodeShareHash` returning `null` for corrupted `#t=...` links failed silently. | **IMPLEMENTED (Phase 02):** Shows `showToast('Invalid or corrupted share link', true)` and clears invalid `#t=...` hash cleanly. |
| **E-06** | `/src/main.tsx` L5 | `<App />` has no top-level React `ErrorBoundary`. | *(Optional hardening deferred)* Normal runtime works cleanly; keep outside Phase 02 scope lock unless explicitly requested. |

---

## PART 2: বাংলা — এরর হ্যান্ডলিং ইনভেন্টরি ও আপডেট প্ল্যান

### ১. বর্তমানে অ্যাপে যা যা Error Handling আছে (প্রমাণসহ)
- **সার্ভার/Functions (Phase 02 আপডেটেড):** `_middleware.ts`-এ গ্লোবাল `500` JSON + ইউনিফর্ম CORS; `[[route]].ts`-এ অজানা `/api/*`-এ JSON `404`; `health.ts` ও `github-tree.ts`-এ `405` গার্ড; এবং `github-tree.ts`-এ ৮ সেকেন্ড `AbortSignal.timeout` (`504`), safe `.json()` (`502`), ও `retry-after`/`x-ratelimit-reset` রেট-লিমিট হিন্ট।
- **ক্লায়েন্ট UI (Phase 02 আপডেটেড):** `ImportModal.tsx`-এ GitHub ও Local Folder উভয় ট্যাবে `role="alert"` এরর অ্যালার্ট, ফোল্ডার ড্রপ `try/catch`, ও টাইমআউট গার্ড; `App.tsx`-এ নষ্ট `#t=...` শেয়ার লিংকে `'Invalid or corrupted share link'` টোস্ট, `localStorage` কোটা ফলব্যাক, ক্লিপবোর্ড ও `PNG`/`ZIP` এক্সপোর্ট টোস্ট।

### ২. বাকি থাকা ঐচ্ছিক আইটেম
- **E-06 (ঐচ্ছিক):** `src/main.tsx`-এ মিনিমাল React `ErrorBoundary` (বর্তমান অ্যাপে প্রয়োজন না হলে মূল UI স্পর্শ না করাই উত্তম)।
