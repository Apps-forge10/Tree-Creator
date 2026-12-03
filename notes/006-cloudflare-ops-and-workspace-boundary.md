# 006 — Cloudflare Pages Operations & Workspace/Task Boundary Guide

> **Purpose:** Clarifies Cloudflare Pages build/deploy settings, runtime secret handling, AI Studio iframe constraints, and the strict boundary ensuring **no Settings modal** is added.

---

## PART 1: ENGLISH — CLOUDFLARE OPS & ARCHITECTURE BOUNDARY

### 1. Cloudflare Pages Dashboard Build Settings (Exact Values)
When connecting this repository to **Cloudflare Pages**:
- **Production branch:** `main` (or your active default branch)
- **Framework preset:** `Vite` (or `None`)
- **Build command:** `npm run build` *(or `bun run build` once `bun.lock` is synced in Phase 03)*
- **Build output directory:** `dist`
- **Functions directory:** `functions` *(auto-detected by Cloudflare Pages at repo root)*
- **Node.js version:** `22` *(auto-read from `/.nvmrc` and `package.json` `engines.node >= 20.19.0`)*

### 2. Environment Variables & Secrets Separation
| Variable | Where Configured | Scope | Rule |
| :--- | :--- | :--- | :--- |
| `APP_NAME` | `/wrangler.toml` (`[vars]`) | Non-secret Pages var | Already set to `"Tree View Creator"` |
| `GITHUB_TOKEN` (Fallback) / `X-GitHub-Token` (UI Priority) | User private repos: RAM-only inside `ImportModal` -> `X-GitHub-Token` header (`private, no-store`, zero CDN cache). Public quota scaling (optional): Cloudflare Secret `GITHUB_TOKEN` | Server-side Workers (`env.GITHUB_TOKEN`) or per-request `X-GitHub-Token` | User token overrides `env`; **NEVER** persist user token in `localStorage`/`VITE_` or allow wildcard CORS when token header is present |
| `GEMINI_API_KEY`, `APP_URL` | AI Studio environment only (`/.env.example`) | AI Studio runtime | Unused in app; keep documented in `/.env.example` without adding client UI |

### 3. Strict UI Boundary: Zero Settings Modal (Task / Workspace First)
- Verified in `/src/components/`: **There is no Settings modal**, and **none will be added**.
- All user-facing configuration stays naturally inside **Task & Workspace controls**:
  - **Workspace management:** `WorkspaceSwitcher` (`Projects` dropdown inside the workspace header).
  - **Appearance & Card Theme:** Toolbar Light/Dark toggle + Export dropdown `Card theme` (`Light` / `Dark` / `Minimal`).
  - **Import behavior:** `Ignore .git, node_modules, dist, build folders` checkboxes + collapsible `Private repo token (optional)` inside `ImportModal` (`Local Folder` & `GitHub Repo` tabs).
  - **Cloudflare Pages Starter (Optional Phase 02 Addition):** If desired, a `"Cloudflare Pages + Functions"` project template sits inside `Templates & Import` -> `Starter Templates` (Workspace/Task creation), never in a separate settings modal.

### 4. Critical Hosting Compatibility Rule (`_headers`)
- AI Studio previews the running applet inside a cross-origin `<iframe>`.
- Therefore `/public/_headers` **must NOT** set `X-Frame-Options: DENY` or `X-Frame-Options: SAMEORIGIN`. Keep `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

---

## PART 2: বাংলা — ক্লাউডফ্লেয়ার অপারেশন ও ওয়ার্কস্পেস সীমারেখা

- **Cloudflare Pages ড্যাশবোর্ড সেটিংস:** Build command = `npm run build`, Output directory = `dist`, Functions directory = `functions` (অটো ডিটেক্ট), Node version = `22` (`.nvmrc`)।
- **সিক্রেট ম্যানেজমেন্ট:** `GITHUB_TOKEN` কখনোই `VITE_` দিয়ে ফ্রন্টএন্ডে দেওয়া যাবে না — প্রোডাকশনে Cloudflare Secrets-এ এবং লোকাল `wrangler pages dev`-এর জন্য `.dev.vars`-এ রাখতে হবে।
- **কোনো Settings Modal যোগ হবে না:** অ্যাপের সব প্রজেক্ট/ওয়ার্কস্পেস অপশন (`WorkspaceSwitcher`, টুলবার থিম, এক্সপোর্ট কার্ড থিম, ইম্পোর্ট ফিল্টার) সরাসরি Workspace এবং Task-এর ভেতরেই থাকবে।
- **AI Studio iframe সুরক্ষা:** `public/_headers`-এ কখনোই `X-Frame-Options: DENY` যোগ করা হবে না, যাতে প্রিভিউ iframe না ভেঙে যায়।
