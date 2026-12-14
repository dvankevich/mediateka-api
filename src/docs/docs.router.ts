import { readFileSync } from "node:fs";
import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import type { JsonObject } from "swagger-ui-express";
import { parse } from "yaml";

const DOCS_PATH = "/docs";

const openApiYaml = readFileSync(
  new URL("../../docs/openapi.yaml", import.meta.url),
  "utf8",
);
const openApiDoc = parse(openApiYaml) as JsonObject;

// The generated page links its assets as "./file", which resolves outside
// /docs when the page is opened without a trailing slash.
const pageHtml = swaggerUi
  .generateHTML(openApiDoc, {
    customSiteTitle: "mediateka-api",
    swaggerOptions: { tryItOutEnabled: true },
  })
  .replaceAll('="./', `="${DOCS_PATH}/`);

// Only the files the page loads; swagger-ui-dist also ships a demo index.html
// and other files that must answer 404.
const PAGE_ASSETS = new Set([
  "/swagger-ui.css",
  "/swagger-ui-bundle.js",
  "/swagger-ui-standalone-preset.js",
  "/swagger-ui-init.js",
  "/favicon-32x32.png",
  "/favicon-16x16.png",
]);

function onlyPageAssets(req: Request, _res: Response, next: NextFunction) {
  next(PAGE_ASSETS.has(req.path) ? undefined : "router");
}

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.type("html").send(pageHtml);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("yaml").send(openApiYaml);
});

docsRouter.use(onlyPageAssets, swaggerUi.serve);
