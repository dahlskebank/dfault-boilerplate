/*
 * ============================================================
 *  ROOT CHECK  —  scripts/check-root.js   (npm run check:root)
 * ============================================================
 *  Runs first in `npm run build` and stops it if there is a stray
 *  file or folder in the project root: a screenshot, a log, a
 *  forgotten test. CLAUDE.md says what goes where, but a rule only
 *  helps if somebody remembers it. (On cybabes.org a test picture
 *  was committed and pushed to GitHub.)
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

const BELONGS = new Set([
	// folders
	"src", "scripts", "docs", "tests", "archive", "_temp", "_site", "node_modules", ".cache",
	".git", ".vscode", ".claude", ".superpowers", ".worktrees",
	// entry points
	"README.md", "CLAUDE.md", "CLAUDE.local.md", "LICENSE",
	// config
	"package.json", "package-lock.json", "eleventy.config.js", "stylelint.config.mjs", "deploy.sh",
	".editorconfig", ".gitignore", ".npmrc", ".prettierrc.json", ".prettierignore", ".stylelintignore",
	".htmlvalidate.json", ".htmlvalidateignore", ".env", ".env.example", ".deploy.lock",
]);

const strays = fs.readdirSync(path.join(__dirname, "..")).filter((name) => !BELONGS.has(name));
if (strays.length) {
	console.error(`check-root: problem, ${strays.length} thing(s) in the project root that don't belong there: ${strays.join(", ")}`);
	console.error("  Scratch, screenshots and logs go in _temp/, documents in docs/. If it belongs here, add it to scripts/check-root.js");
	process.exit(1);
}
console.log("check-root: nothing stray in the project root");
