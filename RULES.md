# HieuNinhCV — strict rules

Adapted from the AspireApp/Splitser frontend conventions: strict-by-default
mechanically enforced config, rules written first, documented exceptions only.
Splitser-only rules (Temporal determinism, gRPC activity naming, .NET
architecture tests, k3s rollout mechanics) do **not** apply here.

Scope: Next.js 16 static export, frontend-only. No backend, no database, no
.NET/Aspire. `output: 'export'` (`frontend/next.config.ts`) is an invariant —
server runtime, API routes or a DB require an explicit decision first.

## 1. Gates — must pass, exit 0, no bypass

Run inside `frontend/`:

```bash
npm run check   # eslint . && tsc --noEmit && tsx scripts/validate-portfolio.ts && node scripts/check-architecture.mjs
npm run build   # eslint . && tsc --noEmit && next build
```

- `npm run build` is the gate: lint + typecheck run **before** any bundle
  (inside Docker `npm run build` runs them too). Never bypass with
  `next build` alone, `--ignore` flags, or tsconfig/eslint downgrades.
- CI (`.github/workflows/build.yml`) runs the same commands; a red gate
  blocks the image push. `npm ci` only — lockfile is committed.
- Node is pinned: `.nvmrc` = 22, `engines.node >=22`.

## 2. Content: rules first

- Single source of truth: `frontend/src/data/portfolio.json`, typed by
  `frontend/src/data/portfolio.ts`. Edit content there, never hardcode
  portfolio copy in components.
- Any new `experience.company`, contact field, or date change: update
  `EXPECTED` / `EXPECTED_EXP` in `frontend/scripts/validate-portfolio.ts`
  **first**, then `portfolio.json`. The validator fails on unexpected
  companies and on exact phone / `cv_url` / date drift — that is this
  project's architecture test; treat a failure as the rule firing, not as
  noise to silence.
- The JSON import cast in `portfolio.ts` is the one allowed boundary cast,
  and only because `validate-portfolio.ts` verifies the shape before use.

## 3. TypeScript: max strict

`frontend/tsconfig.json` enables, beyond `strict`:
`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters`,
`noFallthroughCasesInSwitch`, `verbatimModuleSyntax`,
`erasableSyntaxOnly`, `forceConsistentCasingInFileNames`.

- No `any`, no `@ts-ignore`/`@ts-nocheck`, no non-null assertion to paper
  over a missing guard. Type-only imports use `import type`.
- Every suppression (`eslint-disable`, `@ts-expect-error`, `as` cast) needs
  a one-line reason above it, same discipline as `.editorconfig`.

## 4. ESLint: type-aware strict + a11y

`frontend/eslint.config.mjs`:

- `typescript-eslint` `strictTypeChecked` with `projectService: true`,
  scoped to `**/*.{ts,tsx}` only.
- `@typescript-eslint/no-floating-promises` (`ignoreVoid: true`) and
  `no-misused-promises` (`checksVoidReturn.attributes: false`) — mirror of
  Splitser. Async work is awaited or explicitly `void`-marked.
- One documented exception: `restrict-template-expressions` allows
  `number` (safe in templates). `string | null | undefined | unknown`
  in templates stays an error — convert with `String(...)` / `?? ''`.
- Accessibility is a gate: jsx-a11y recommended rules are on
  (registered by eslint-config-next core-web-vitals; this config adds the
  rules explicitly and must not re-register the plugin). Interactive
  elements need an accessible name (`aria-label`); decorative icons get
  `aria-hidden`.

## 5. Boundaries

Enforced by `eslint-plugin-boundaries` in the same config. Element
patterns match **directories**:

| element | directory | may depend on |
|---|---|---|
| `data` | `src/data` | `data` only (leaf layer) |
| `component` | `src/components` | `component`, `data` |
| `app` | `src/app` | `app`, `component`, `data` |

- `data` never imports `app` or `components`. Components never import the
  app entry layer. A CSS module lives in the element folder that owns its
  primary consumer (hence `Portfolio.module.css` sits in `components/`).
- Creating a new top-level folder under `src/` requires classifying it in
  `boundaries/elements` in the same change.

Folder *inventory* is enforced by `frontend/scripts/check-architecture.mjs`
(the `FolderStructureTests` analogue; included in `npm run check` and CI):

- `src/` contains exactly the three layer directories (`app`, `components`,
  `data`) — no loose files, no unclassified folders. (Boundaries alone cannot
  see unclassified folders; this test is what catches them.)
- `src/data` holds only `portfolio.ts` + `portfolio.json`.
- `src/components` is flat: `.tsx` / `.module.css` files only, no subfolders.
- `src/app` is routes only: the fixed file set in the script, no subdirectories
  (non-route folders such as `app/components` are forbidden — components live
  in `src/components`).
- `scripts/` holds only the two gate scripts.

Evolving the structure means updating these allowlists deliberately, in the
same change as the move (rules first, on purpose).

## 6. SEO

Single-page static portfolio. Enforced by `check-architecture.mjs` rules
R6–R10 (part of `npm run check` and CI):

- **Metadata once, from `src/data/site.ts`.** `layout.tsx` declares
  `metadataBase`, title, description, canonical (`/`), Open Graph and Twitter
  card from `SITE_URL` / `SITE_TITLE` / `SITE_DESCRIPTION`. Bounds: title
  10–60 chars, description 50–160 chars, URL an https origin with no path.
  `page.tsx` must not redeclare metadata.
- **Social image generated, not stored.** `app/opengraph-image.tsx` renders
  the 1200×630 OG image at build time; no image binary in the repo.
- **Crawl files are code.** `app/robots.ts` allows all agents and points at
  the sitemap; `app/sitemap.ts` contains exactly the canonical URL. Both are
  part of the R4 app inventory — deleting them fails the architecture test.
- **JSON-LD derived from data.** `page.tsx` renders a schema.org `Person`
  (name, jobTitle, email, url, sameAs, address, knowsAbout) built from
  `portfolio.json`. Never hardcode person data in markup; edit the JSON.
- **Headings:** exactly one `<h1>` in `src/`, levels never skip within a file
  (`h1` → `h2` section titles → `h3` entries). Section titles are real `<h2>`
  elements, not styled `<div>`s. (Going multi-page requires revisiting R8
  deliberately — one h1 *per route* — together with R4.)
- **External links:** every `target="_blank"` anchor carries `rel="noopener"`.

## 7. Secrets and environment

- Never commit `.env*` (gitignored; an `.env.example` with placeholder
  values is the only allowed exception) and never copy secret values into
  repo, docs or chat output. Inspect read-only first; confirm with the
  user before any production or cluster change.
- This is a static export: every `NEXT_PUBLIC_*` value is baked into the
  public bundle. Nothing secret may ever go through env into this app.

## 8. Deploy

- Build from `frontend/Dockerfile` (static `out/` served by nginx on
  port 3000). Deployed image tag = **git short SHA, never `:latest`**
  (CI pushes the immutable SHA tag to GHCR; the zot/k3s image follows the
  same tag rule).
- This repo contains **no** Kubernetes manifests. Deployment manifests for
  this service live outside the repo, next to it:
  `../hieuninhcv-frontend-deployment.yaml`, `../hieuninhcv-frontend-service.yaml`,
  `../kustomization.yaml`. Changing the cluster is outward-facing —
  confirm with the user first.
- **CV PDF** — served statically from `frontend/public/cv.pdf` at `/cv.pdf`
  by this service's nginx (no storage backend, no proxy). `bio.cv_url` in
  `portfolio.json` is exactly `/cv.pdf`. Updating the CV: replace the file
  and redeploy (enforced by arch rule R12).

## 9. Working discipline

- Trust code over docs: if README/AGENTS conflicts with the code, fix the
  docs in the same change.
- Keep deliberate trade-off comments (`shortcut: …`, boundary-cast notes)
  when editing nearby code; add one when you introduce a limit.
- GitNexus gates in `AGENTS.md` still apply in full (impact analysis
  before editing a symbol, `detect_changes` before committing, stop on
  HIGH/CRITICAL). This file does not restate them.
- Legacy `.NET/Aspire` scaffolding (`HieuNinhCV.AppHost`, `.slnx`) is dead
  material: do not build on it or resurrect backend pieces from it.
