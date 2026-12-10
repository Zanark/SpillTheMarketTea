import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "frontend", "market-tea-web", process.env.MARKET_TEA_BUILD_DIR || "out");
const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
const port = Number(process.env.PORT || 4173);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain", ".ico": "image/x-icon" };
const server = createServer(async (request, response) => {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end(); return;
    }
    let path = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (prefix && path === prefix) { response.writeHead(308, { Location: prefix + "/" }).end(); return; }
    if (prefix && !path.startsWith(prefix + "/")) { response.writeHead(404).end("Not found"); return; }
    path = prefix ? path.slice(prefix.length) : path;
    const file = resolve(root, "." + path);
    const inside = relative(root, file);
    if (inside.startsWith(".." + sep) || inside === ".." || inside.includes(":") || path.includes("\\")) {
      response.writeHead(403).end("Forbidden"); return;
    }
    let target = file;
    if ((await stat(target)).isDirectory()) target = join(target, "index.html");
    const body = await readFile(target);
    response.writeHead(200, { "Content-Type": types[extname(target)] || "application/octet-stream", "Cache-Control": "no-store" });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      response.end(await readFile(join(root, "404.html")).catch(() => "Not found"));
    } else {
      console.error("Static preview request failed:", error.message);
      response.writeHead(500).end("Static preview failed");
    }
  }
});
server.listen(port, "127.0.0.1", () => console.log(`Static preview ready at http://127.0.0.1:${port}${prefix}/`));
