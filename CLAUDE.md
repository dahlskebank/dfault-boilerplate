# CLAUDE.md

## This project

<!-- BOILERPLATE BLOCK: a derived site rewrites this section (what the site is, its domain, its quirks) and deletes this line. -->

**dfault boilerplate**: Daniel Dahl's Eleventy 3 + Bootstrap 5.3 starter. Every new site is a clone of it, detached from this
repo (README.md → "Starting a new site"). Fixes made in a derived site are ported back here by hand, so everything stays generic.

- Public repo (github.com/dahlskebank/dfault-boilerplate), branch `dfault`. Tracked files must never hold server users,
  server paths, credentials or client data.
- Local: Laragon serves `_site/` at `https://bp.test`. The boilerplate itself is never deployed.
- Features, every `site.json` switch, front matter, project layout: README.md. Deploy: docs/deploy.md.
- **This project owns the files it shares with dfault-bare** (`../__boilerplate-bare`, the boilerplate without Bootstrap; the
  list is in `scripts/compare-shared.mjs`). Changed one? Copy it there and run `npm run compare` there. Their comments must be
  true in both. `src/htaccess.njk` and `eleventy.config.js` are half shared: after a fix, check the other project for the same lines.

## Commands

- Dev loop: `npm run watch` (`eleventy --watch`), then open the project's local domain. Laragon (Apache) serves `_site/`,
  so the generated `.htaccess` applies as on the live host. Don't point Daniel at `npm start` or localhost:8080.
- `npm run build`: check:root → lint:css → lint:js → clean (deletes `_site/`) → eleventy → html-validate → check:refs → minify.
  Any failure exits non-zero (stylelint uses 2). It rewrites `_site/`, so while another session is working, build into a scratch folder instead:
  `npx @11ty/eleventy --output=_temp/build-<name>`, then `npx html-validate "_temp/build-<name>/**/*.html"` and
  `node scripts/check-refs.js _temp/build-<name>`. Keep that folder inside the project: html-validate finds
  `.htmlvalidate.json` / `.htmlvalidateignore` from the checked files' folders, so a folder outside it is validated
  with the default rules (hundreds of false errors).
- Single checks: `npm run lint:css`, `npm run lint:js`, `npm run validate` (html-validate on `_site/`), `npm run check:refs`.
- See it on Daniel's phone before it is live: `npm run phone` (run it in the background), then give him the address it prints.
- `npm run bump:patch|minor|major`: bumps the footer version in site.json, plus package.json and package-lock.json.
- Deploy only when Daniel asks. `npm run deploy` = build + `deploy.sh` (lftp `mirror --delete` to production);
  `DRY_RUN=1 ./deploy.sh _site` previews it. lftp hangs in a shell without a terminal (Claude's): use the additive
  `npm run deploy:batch`, then `bash _temp/deploy/upload.sh` (Bash timeout 600000: the pages wait two minutes). See docs/deploy.md.

## Boilerplate conventions

- **High-contrast mode is custom and still in progress.** Don't edit `src/assets/css/high-contrast.css`, or change HC class
  names, logic or behaviour (film grain vs HC included), unless Daniel asks. Other changes must not break HC.
- **CDNs stay** (jsDelivr, cdnjs) with SRI. Versions, URLs and hashes live only in `src/_data/cdn.js`. Self-host a file
  only if we change its contents.
- **Educational comments.** Daniel is learning Eleventy: explain non-obvious Eleventy/Nunjucks/Apache/Bootstrap choices
  where they're made, in the style of the existing comment blocks. Keep comments true when the code changes.
- Bootstrap 5.3 idioms: component CSS variables (`--bs-navbar-*`, `--bs-btn-*` …), `data-bs-theme`, utilities. No Sass.
  Own classes and hooks start with `dd-`.
- `src/_data/site.json` is the one config file. A new switch gets a `_comment_<key>` beside it and a row in the README.
- Site-wide JS: one line in `SITE_WIDE_JS` (eleventy.config.js). Bundled scripts use `window.ddStore`, not `localStorage`.
- Tabs for indentation (.editorconfig). Prettier never formats `.njk` (many aren't HTML: `.htaccess`, robots.txt) or `.md` (hand-formatted); both are in `.prettierignore`.

## Where files go

Top-level folders: `src/` (the only Eleventy input), `scripts/`, `docs/`, `tests/`, `archive/`, `_temp/`,
plus tool dirs (`.vscode/`, `.claude/`, `.superpowers/`). Create these when needed. Root files are config,
entry points, README.md, CLAUDE.md and LICENSE only. Ask before adding anything else to the root.

| What | Where |
|---|---|
| Scratch: downloads, unzipped exports, mockups, screenshots, test output, one-off scripts | `_temp/<topic>/` (ignored) |
| Deploy batch file and deploy logs | `_temp/deploy/` (ignored) |
| Brief: the ask, incl. incoming SPEC / `*-handoff.md` from Claude App or Claude Design | `docs/briefs/<topic>.md` (living) |
| Spec / design doc · implementation plan | `docs/superpowers/specs/…` · `docs/superpowers/plans/…` (superpowers defaults) |
| Review or audit | `docs/reviews/YYYY-MM-DD-<subject>.md` |
| Handoff to a later session (snapshot) · living explainer for another reader | `docs/handoffs/YYYY-MM-DD-<topic>.md` · `docs/handoffs/<subject>.md` |
| Living topic doc (deploy guide, how X works) | `docs/<topic>.md` |
| Design export (Claude Design `design_handoff_*`) | `docs/design/<export-name>/`, unchanged |
| Reference: third-party docs, API notes, client copy | `docs/reference/<source>/` |
| Script whose output is committed | `scripts/<verb-noun>.mjs` |
| Decisions · ideas | `docs/decisions.md` (`## YYYY-MM-DD — decision`, newest first) · `docs/ideas.md` |

- The build stops on anything in the root that isn't on the list in `scripts/check-root.js`.
- Never put docs, plans or scratch inside `src/`: Eleventy builds and publishes almost everything there.
- `_temp/` is disposable. Project-wide Grep/Glob skip it (it's gitignored), so name the path to search it.
  Before a tracked file cites something in `_temp/`, move that thing into `docs/`.
- Move incoming files; don't copy them.
- `docs/` is pushed with the repo. If `git remote -v` points at a public repo, never write server users,
  server paths, credentials or customer data into `docs/`; keep such material in `_temp/` (ignored).
- Orientation for a new session belongs in this file, not in a HANDOFF.md.
- A finished review is saved in `docs/reviews/` (or in the ignored `_temp/reviews/` when it holds material that must not be public); memory may point to it but never replaces it.
- `.data/<project>/`, beside the project folders (on Daniel's machine: `E:/www/.data/<project>/`), is only for files that the running site or its build uses: databases, uploads, logs, caches, runtime config, and media too big for git. Test: does the running site or its build use this file? No → it doesn't go there. See README → Runtime data.
- Backups never go in `.data/`: no `.bak` copies, downloaded exports or archives kept just in case. They go in a backup folder on another disk.
