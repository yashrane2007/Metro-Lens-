import { defineConfig } from "vite";
export default defineConfig({
  build: { outDir: "dist/client" },
  server: { allowedHosts: true },
  plugins: [
    {
      name: "api",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          try {
            const { handleApi } = await import("./server/api.js");
            const chunks = [];
            for await (const c of req) chunks.push(c);
            const r = await handleApi(
              new Request(
                new URL(req.url, "http://" + req.headers.host),
                {
                  headers: req.headers,
                  method: req.method,
                  body: chunks.length ? Buffer.concat(chunks) : undefined,
                },
              ),
              process.env,
            );
            res.writeHead(r.status, Object.fromEntries(r.headers));
            res.end(Buffer.from(await r.arrayBuffer()));
          } catch {
            res.writeHead(503);
            res.end('{"error":"Live services unavailable"}');
          }
        });
      },
    },
  ],
});
