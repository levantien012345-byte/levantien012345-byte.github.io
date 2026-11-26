import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT ?? 43124);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    const stat = statSync(file);
    if (!stat.isFile()) throw new Error("missing");
    let body = readFileSync(file);
    const type = types[extname(file)] ?? "application/octet-stream";
    if (type === "text/html") {
      const html = body.toString("utf8").replace(/(<(?:script|link)\b[^>]*?(?:src|href)=")([^"]+\.(?:js|css))(")/g, "$1$2?_ship=test$3");
      body = Buffer.from(html);
    }
    res.writeHead(200, { "content-type": type });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("missing");
  }
}).listen(port, "127.0.0.1");
