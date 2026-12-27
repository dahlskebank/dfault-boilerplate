# Handoff: deploys can leave cut-off JS/CSS on the live site

> **Status, 2026-12-27 (v1.7.0):** done. How it works now: `docs/deploy.md`, "The pages go last". Different from
> the suggestion below: the check is `npm run check:upload` and asks with Chrome's own `Accept-Encoding`, because plain
> `gzip` missed the cut copies later the same day.

Written 2026-12-27, after a deploy of iliveagain.com. At that point nothing in this repo had been changed.

## Task

Make both deploy paths (`scripts/deploy-batch.mjs` and `deploy.sh`) safe from the problem below, and make the
check after a deploy able to see it.

## What happened

iliveagain.com got the deploy tools from this repo and was uploaded with the additive sftp batch. The upload was
correct: every file on the server had the same sha256 as the local one. The live site was still broken for about
13 minutes, because browsers received the changed JS and CSS cut to the **old** file's length:

| File (`?v=v1.0.5`) | Old size | New size | Sent to browsers |
|---|---|---|---|
| animations.js | 11559 | 11569 | 11559 |
| scene.js | 5149 | 5206 | 5149 |
| splash-gate.js | 1159 | 1179 | 1159 |
| audio.js | 1100 | 1099 | 1100 |
| site.css | 6191 | 6300 | 6191 |

- Files that kept their size were fine.
- Plain `curl` got complete files under the same address about 3 minutes after the upload. Requests with
  `Accept-Encoding: gzip`, which is what browsers send, still got the cut ones. So the gzip copy was cached
  separately, and the cut version stuck.
- These files are sent with `max-age` 1 year, so a visitor's browser may keep a cut copy too.
- The first page load came within about a minute of the upload. It was an automated test, not a visitor.
- Fixed by changing `?v=` to v1.0.6 and uploading only the HTML. The JS and CSS on the server were already right.

**Likely cause, not confirmed with the host:** the web server remembers a file's size for a short while. When a file
is overwritten in place, it sends the new content with the old length, and the gzip cache stores that under the new
`?v=` address.

## Suggested fix

1. **Upload in two steps, pages last.** Everything except pages (`.html`, and `.php` in PHP projects), wait about
   2 minutes, then the pages. Nobody asks for the new `?v=` addresses before the pages that name them are live.
   2 minutes is a guess with some margin; measure it if you can.
   - `deploy-batch.mjs`: two batch files, or one with a wait in it. Keep the leak check on everything.
   - `deploy.sh`: first a `mirror --reverse` without `--delete` and without pages, then the wait, then today's full
     mirror. `--delete` belongs only in the last pass. The preview must still never upload anything.
2. **Check what browsers get.** Fetch each changed JS and CSS file with its real `?v=` and
   `Accept-Encoding: gzip`, and compare it byte for byte with the local file. Run this only after the pages are up:
   checking too early can itself cause the cut copy.
3. **Update the docs.** `docs/deploy.md`, and step 5 plus the box at the top of `~/.claude/commands/dd-deploy.md`.
   Their `curl` check doesn't ask for gzip, so it misses this.

The check that found it (run from the project root, `_site` = the built folder):

```bash
SITE=https://example.com; DIR=_site; V=v1.0.6
for f in assets/js/bundle.js assets/css/site.css; do
  curl -s --compressed -H 'Accept-Encoding: gzip' "$SITE/$f?v=$V" | cmp -s - "$DIR/$f" && echo "ok   $f" || echo "CUT  $f"
done
```

## Watch out for

- **Recovery is different here.** `?v=` comes from two places. `build.cacheBust` is the build time, so a rebuild
  gives a new address. The `| v` filter in `eleventy.config.js` is a hash of the file's content, so a rebuild or a
  version bump gives the **same** address, and a cut copy stays: the file itself has to change. Write that recovery
  step in `docs/deploy.md`.
- **Not looked into:** whether the HTML itself can be cut for the first minute. It is sent with `max-age=0`, so it
  should recover by itself.
- **Upload to a temporary name and rename** is an alternative, but it may serve the old file under the new address,
  which then also gets cached. Test before choosing it.
- **lftp hangs in Claude's shell.** Daniel runs `deploy.sh` himself, in Git Bash.
- **This repo is public:** no server users or paths in tracked files.

## Done when

- [ ] A test upload where a JS file changes size gives the complete gzip file straight after the deploy finishes.
- [ ] `DRY_RUN=1 ./deploy.sh _site` still changes nothing.
- [ ] The shared files are copied to dfault-bare and `npm run compare` is clean.
- [ ] iliveagain.com has the new `deploy-batch.mjs` and `deploy.sh`. It differs in two ways that must stay: it
      deploys `public/` instead of `_site/`, and its `deploy.sh` excludes `assets/audio/*`.
- [ ] Other sites with their own copy of these files are listed for Daniel, so he can decide which to update.
