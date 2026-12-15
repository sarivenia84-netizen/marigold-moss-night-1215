// serve.ts — a tiny static file server for the game/ directory.
//
// Purpose: a dev convenience so the entry can be played locally. Run
//   node serve.ts
// from the repo root and open http://localhost:8080 — that serves the
// game/ folder beside this script. Pass `--port <n>` to choose another
// port. It binds to 127.0.0.1 only and is NOT an internet web server;
// it exists purely to make local play of the curio-shop mix-ups easy.

import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, normalize, resolve, sep } from "node:path";

// --- web root: the game/ directory sitting beside this script -----------

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "game");

// --- MIME map ------------------------------------------------------------

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json; charset=utf-8",
  ".bin": "application/octet-stream",
  ".wasm": "application/wasm",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".txt": "text/plain; charset=utf-8",
};

function contentTypeFor(filePath: string): string {
  const dot = filePath.lastIndexOf(".");
  if (dot === -1) return "application/octet-stream";
  return MIME[filePath.slice(dot).toLowerCase()] ?? "application/octet-stream";
}

// --- CLI parsing: optional --port <n>, fallback 8080 ---------------------

function readPort(argv: string[]): number {
  const flag = argv.indexOf("--port");
  if (flag !== -1) {
    const raw = argv[flag + 1];
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 1 && n <= 65535) return n;
  }
  return 8080;
}

// --- request handling -----------------------------------------------------

function sendText(
  res: import("node:http").ServerResponse,
  status: number,
  body: string,
): void {
  res.writeHead(status, {
    "content-type": "text/plain; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
  });
  res.end(body);
}

function handleRequest(
  req: import("node:http").IncomingMessage,
  res: import("node:http").ServerResponse,
): void {
  let pathname: string;
  try {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendText(res, 400, "bad request");
    return;
  }

  if (pathname.endsWith("/")) pathname += "index.html";

  const candidate = resolve(join(root, normalize(pathname)));
  if (candidate !== root && !candidate.startsWith(root + sep)) {
    sendText(res, 403, "forbidden");
    return;
  }

  let stats;
  try {
    stats = statSync(candidate);
  } catch {
    sendText(res, 404, "not found");
    return;
  }
  if (!stats.isFile()) {
    sendText(res, 404, "not found");
    return;
  }

  res.writeHead(200, {
    "content-type": contentTypeFor(candidate),
    "content-length": stats.size,
    "cache-control": "no-store",
  });
  createReadStream(candidate).pipe(res);
}

// --- boot -----------------------------------------------------------------

const port = readPort(process.argv.slice(2));
const server = createServer(handleRequest);
server.listen(port, "127.0.0.1", () => {
  console.log(`game/ is on http://localhost:${port}`);
});