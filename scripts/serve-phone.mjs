/*
 * ============================================================
 *  THE SITE ON A REAL PHONE  —  scripts/serve-phone.mjs
 * ============================================================
 *  A phone can't open the local copy: only this PC has the site's domain
 *  in its hosts file. So this serves _site/ on the home network and prints
 *  the address to type on the phone. Both must be on the same network.
 *
 *  Run via:  npm run phone                     stop with Ctrl+C
 *       or:  node scripts/serve-phone.mjs [--port=1234]
 *
 *  It serves whatever is in _site/ right now: build, then reload the phone.
 *
 *  Not the same as Apache: no https, and nothing from .htaccess (redirects,
 *  headers). The error pages do work. Google Analytics is left out, so
 *  testing never counts as a visit.
 *
 *  Every device on the Wi-Fi can reach this, so nothing outside _site/ may
 *  ever get out. See find().
 * ============================================================
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSiteData } from "./site-data.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// A browser won't run a script or use a stylesheet without the right type.
const TYPES = {
	".html": "text/html; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".json": "application/json",
	".txt": "text/plain; charset=utf-8",
	".xml": "application/xml",
	".webmanifest": "application/manifest+json",
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".webp": "image/webp",
	".avif": "image/avif",
	".ico": "image/x-icon",
	".woff": "font/woff",
	".woff2": "font/woff2",
	".mp4": "video/mp4",
	".webm": "video/webm",
	".mp3": "audio/mpeg",
	".pdf": "application/pdf",
};

// Every site gets a port of its own, made from the letters of its address.
// The phone remembers things (light or dark, the cookie answer) per address
// AND port, so two sites on the same port would mix them up.
export const portFor = (url) => 2100 + [...url].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 900, 0);

export function serve({ site = "_site", host = "0.0.0.0", port = 0 } = {}) {
	const home = path.resolve(ROOT, site);
	const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();
	const errorPage = (status) => ({ status, file: path.join(home, `${status}.html`) });

	// "/about/?x=1" → { status: 200, file: "…\_site\about\index.html" }
	function find(address) {
		let url;
		try {
			url = decodeURIComponent(address.split("?")[0]);
		} catch {
			return { status: 400 }; // a broken "%"
		}
		// "..%2f" only becomes "../" when it is decoded, so what counts is where
		// the finished path ends up.
		const file = path.resolve(home, `.${path.sep}${url}${url.endsWith("/") ? "index.html" : ""}`);
		if (!file.startsWith(home + path.sep)) return errorPage(404);
		if (path.basename(file).startsWith(".ht")) return errorPage(403);
		return isFile(file) ? { status: 200, file } : errorPage(404);
	}

	const server = http.createServer((req, res) => {
		try {
			const { status, file } = find(req.url);
			const known = file && isFile(file); // a site may have no 403.html
			const type = known ? TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" : TYPES[".txt"];
			let body = known ? fs.readFileSync(file) : `${status}`;
			if (/^text\/(html|javascript)/.test(type)) body = `${body}`.replaceAll("https://www.googletagmanager.com/gtag/", "/no-analytics-here/");
			// no-cache: a reload always gets the newest build.
			res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-cache" });
			res.end(body);
		} catch {
			// Mostly: _site/ is being built right now.
			res.writeHead(503, { "Content-Type": TYPES[".txt"] });
			res.end("Not ready. Try again.");
		}
	});
	return new Promise((resolve, reject) => {
		server.on("error", reject);
		server.listen(port, host, () => resolve(server));
	});
}

// Only when it is run, not when a test imports it.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const asked = process.argv.find((arg) => arg.startsWith("--port="));
	const port = asked ? +asked.slice(7) : portFor(loadSiteData().url);
	try {
		await serve({ port });
	} catch (error) {
		console.error(error.code === "EADDRINUSE" ? `Port ${port} is taken. Is npm run phone already running?` : error.message);
		process.exit(1);
	}
	// 169.254.x.x is what Windows gives a network card without a network.
	const cards = Object.values(os.networkInterfaces()).flat().filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254."));
	console.log("Type this on the phone (same network):");
	for (const { address } of cards) console.log(`  http://${address}:${port}/`);
	console.log("Stop with Ctrl+C.");
}
