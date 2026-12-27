/*
 * ============================================================
 *  COMPARE THE SHARED FILES  —  scripts/compare-shared.mjs
 * ============================================================
 *  There are two boilerplates: dfault-boilerplate (with Bootstrap) and
 *  dfault-bare (without). The files in SHARED below are the same in
 *  both, and dfault-boilerplate OWNS them: a fix is made there first and
 *  then copied. This shows what has drifted apart.
 *
 *  Run via:  npm run compare
 *       or:  node scripts/compare-shared.mjs [FOLDER]
 *
 *  FOLDER is the project to compare with. Default: ../__boilerplate, the
 *  first boilerplate as a neighbour of this project. It works in a site
 *  made from either of them too, and then shows how far behind it is.
 *
 *  It changes nothing. And a difference is information, not an error (exit
 *  0): a site may have changed a file on purpose. It isn't a part of
 *  `npm run build`, because another PC doesn't have the other folder.
 * ============================================================
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SHARED = [
	// Build, checks and deploy
	"scripts/bump-version.js",
	"scripts/check-js.js",
	"scripts/check-upload.mjs",
	"scripts/check-refs.js",
	"scripts/check-root.js",
	"scripts/clean.js",
	"scripts/compare-shared.mjs",
	"scripts/deploy-batch.mjs",
	"scripts/minify.js",
	"scripts/serve-phone.mjs",
	"scripts/site-data.js",
	"deploy.sh",
	"docs/deploy.md",
	".env.example",
	// Config
	".editorconfig",
	".gitignore",
	".htmlvalidate.json",
	".npmrc",
	".prettierignore",
	".prettierrc.json",
	".stylelintignore",
	"stylelint.config.mjs",
	// Files for robots and browsers, and the data they use
	"src/robots.njk",
	"src/sitemap.njk",
	"src/llms.njk",
	"src/security.txt.njk",
	"src/site.webmanifest.njk",
	"src/_data/aiBots.js",
	"src/_data/build.js",
	// The scrollbar
	"src/assets/css/scrollbar.css",
];

// Much of the code in these is the same in both boilerplates, but the files as
// a whole can't be. No script can judge that, so it only reminds you.
export const BY_HAND = ["src/htaccess.njk", "eleventy.config.js"];

// The text of a file, or null. Git may write Windows line endings (CRLF) on
// one PC and not on another, and that is no difference.
const read = (dir, file) => {
	const full = path.join(dir, file);
	return fs.existsSync(full) ? fs.readFileSync(full, "utf8").replaceAll("\r\n", "\n") : null;
};

// compareShared("here", "there") → [{ file, status }], one for every shared file.
export function compareShared(here, there) {
	return SHARED.map((file) => {
		const [a, b] = [read(here, file), read(there, file)];
		let status = a === b ? "same" : "differs";
		if (a === null) status = "missing here";
		else if (b === null) status = "missing there";
		return { file, status };
	});
}

/* --- The command ---------------------------------------------
 *  Only when this file is run, not when a test imports it. */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
	const there = path.resolve(here, process.argv[2] || "../__boilerplate");

	if (!fs.existsSync(there)) {
		console.error(`compare: there is no folder ${there}`);
		console.error("  Give the folder of dfault-boilerplate: node scripts/compare-shared.mjs path/to/it");
		process.exit(1);
	}
	if (fs.realpathSync(there) === fs.realpathSync(here)) {
		console.log("compare: this is dfault-boilerplate itself, the owner of the shared files. Run it in the other project.");
		process.exit(0);
	}

	const found = compareShared(here, there).filter((r) => r.status !== "same");
	const forward = (p) => p.replaceAll("\\", "/");
	console.log(`compare: ${SHARED.length - found.length} of ${SHARED.length} shared files are the same as in ${forward(there)}`);
	for (const { file, status } of found) {
		console.log(`\n  ${status}  ${file}`);
		if (status === "differs") console.log(`    git diff --no-index "${forward(path.join(there, file))}" "${file}"`);
	}
	console.log(`\nLook at these yourself, they are only partly the same: ${BY_HAND.join(", ")}`);
}
