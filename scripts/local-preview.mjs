import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import leaderboardHandler from "../api/leaderboard.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 4173);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);

    if (url.pathname === "/api/leaderboard") {
      await leaderboardHandler(request, {
        status(code) {
          response.statusCode = code;
          return this;
        },
        json(payload) {
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.end(JSON.stringify(payload));
        }
      });
      return;
    }

    const requestedFile = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const filePath = path.resolve(root, requestedFile);

    if (!filePath.startsWith(root)) {
      response.statusCode = 403;
      response.end("Forbidden");
      return;
    }

    const body = await readFile(filePath);
    response.setHeader("Content-Type", contentTypes[path.extname(filePath)] || "application/octet-stream");
    response.end(body);
  } catch {
    response.statusCode = 404;
    response.end("Not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Local preview running at http://127.0.0.1:${port}`);
});
