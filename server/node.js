import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleApi } from "./api.js";
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
  "/api",
  express.text({ type: "application/json", limit: "2500kb" }),
  async (req, res) => {
    const headers = new Headers();
    for (const name of ["origin", "content-type"])
      if (req.get(name)) headers.set(name, req.get(name));
    const request = new Request(
      req.protocol + "://" + req.get("host") + req.originalUrl,
      {
        method: req.method,
        headers,
        body: req.method === "POST" ? req.body : undefined,
      },
    );
    const response = await handleApi(request, process.env);
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
  },
);
const directory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../dist/client",
);
app.use(express.static(directory));
app.get(/.*/, (_req, res) => res.sendFile(path.join(directory, "index.html")));
app.listen(Number(process.env.PORT || 8080), "0.0.0.0");
