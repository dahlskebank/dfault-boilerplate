/*
 * ============================================================
 *  ROOT CHECK  —  scripts/check-root.js   (npm run check:root)
 * ============================================================
 *  Runs first in `npm run build` and stops it if there is a stray
 *  file or folder in the project root: a screenshot, a notes file, a
 *  forgotten test. CLAUDE.md says what goes where, but a rule only
 *  helps if somebody remembers it. (On a derived site, a test
 *  screenshot was committed and pushed to GitHub.)
 *
 *  It asks git what is there: tracked files, plus new files that
 *  .gitignore doesn't cover. Those are what a commit can pick up.
 *  Ignored files (node_modules/, _site/, .env, .htpasswd*, Thumbs.db …)
 *  can't be committed by accident, so they never stop the build and
 *  don't have to be on the list.
 *
 *  `npm run watch` doesn't run this, so it never gets in the way
 *  while you write.
 *
 *  Something new that really belongs in the root (a tool's config,
 *  a project's own top-level folder): add it to the list below.
 * ============================================================
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");

const BELONGS = new Set([
	// folders (_temp only for its README.md; the rest of it is ignored)
	"src", "scripts", "docs", "tests", "archive", "_temp", ".vscode", ".github", ".claude",
	// entry points
	"README.md", "CLAUDE.md", "LICENSE",
	// config
	"package.json", "package-lock.json", "eleventy.config.js", "stylelint.config.mjs", "deploy.sh",
	".editorconfig", ".gitattributes", ".gitignore", ".npmrc", ".nvmrc", ".prettierrc.json", ".prettierignore",
	".stylelintignore", ".htmlvalidate.json", ".htmlvalidateignore", ".env.example",
]);

let listed;
try {
	// -z = names separated by a NUL character, unquoted, so "blåbær.png" stays readable.
	listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
		cwd: ROOT,
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
		stdio: ["ignore", "pipe", "ignore"],
	});
} catch {
	console.warn("check-root: SKIPPED, git gave no answer (not installed, or this folder isn't a repo yet)");
	process.exit(0);
}

// "docs/deploy.md" → "docs". existsSync: a file you just moved out of the root is still in git's index until the next commit.
const names = new Set(listed.split("\0").filter(Boolean).map((file) => file.split("/")[0]));
const strays = [...names].filter((name) => !BELONGS.has(name) && fs.existsSync(path.join(ROOT, name)));
if (strays.length) {
	console.error(`check-root: ${strays.length} stray item(s) in the project root: ${strays.join(", ")}`);
	console.error("  Scratch, screenshots and logs go in _temp/, documents in docs/. If it belongs here, add it to scripts/check-root.js");
	process.exit(1);
}
console.log("check-root: nothing stray in the project root");
