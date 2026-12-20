# mediateka-api

REST API for a personal media list (books, movies, series, games). Express 5, Prisma 7 + SQLite, Zod 4, TypeScript run natively by Node 24 (no build step). Feature modules in `src/auth/` and `src/media/` follow router → controller → service; services call `prisma` directly.

## Docs

- `PRD.md`: product scope, business rules and open questions. Read it before changing any behavior of `/media` or `/auth`, and when a rule in the code looks odd. Some rules there are marked **not implemented**: the code does not match them yet.
- `ROADMAP.md`: planned tasks in priority order. Read it when choosing the next task or when asked what to work on next.
- `docs/openapi.yaml`: the OpenAPI description served at `/docs`. Read it before changing code that touches HTTP requests, routes or data formats, and when debugging an API error. Every API change updates this file in the same change: a new, changed or removed endpoint, its accepted input, its responses or its error statuses.
- `specs/`: one spec per feature. Read the feature's spec before you implement or change that feature.

## Checks

Run all three before reporting a change as done:

```sh
npm run typecheck
npm run lint
npm run format:check
```

All three passed on a clean tree on 2026-12-13. There are no tests yet and no `test` script.

## Reuse before you write

Helpers:

- `validate({ body, query, params })` in `src/middleware/validate.ts`: parses with Zod. The body replaces `req.body`; parsed query and params go to `res.locals.query` / `res.locals.params`. Type them in the controller with `Response<unknown, Locals>` as in `src/media/media.controller.ts:11-12`.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`: protect a route, then read the current user.
- `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in `src/middleware/authenticate.ts`: all session cookie handling.
- `hashToken` in `src/helpers/hash-token.ts`: SHA-256 of a session token. Only the hash is stored.
- `applyCompletionRule` in `src/media/completion-rule.ts`: the single place that derives `status`, `rating` and `completedAt`. Every create and update of a media item goes through it.
- `mediaSelect` in `src/media/media.service.ts`: the response shape of a media item. Responses never include `userId`.

Schemas:

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` (exported), `titleSchema` (module-private), `mediaIdParamsSchema` for any `:id` param, plus `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`.
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema` (`emailSchema` is module-private).
- Enum values come from `generated/prisma/enums.ts`, not hand-written lists.
- Bodies use `z.strictObject` (unknown keys → 400). Query schemas use `z.object` (unknown keys ignored).

Errors:

- HTTP errors: `throw createError(status, message)` from `http-errors`; `src/middleware/error-handler.ts` formats them.
- A field-level 400: `throw new ZodError([...])` with a `path`, as `src/media/completion-rule.ts:24-30` does. The response becomes `{ message, errors: { field: [...] } }`.
- Express 5 forwards rejected promises to the error handler: async handlers just throw.

## Pitfalls

- Node 24 is required (`.nvmrc`, `engine-strict`), but the default `node` on this machine is v22. Run `nvm use` before `npm run dev` or anything that executes `.ts` files.
- Relative imports end in `.ts`. `erasableSyntaxOnly` is on: no TS `enum`, `namespace` or constructor parameter properties.
- `createError(400, ...)` is rendered as a whole-body error (`errors.body`), because the handler assumes every HttpError 400 comes from `express.json()` (`src/middleware/error-handler.ts:59-63`). For a field error, throw a `ZodError` instead.
- Every media query filters by `userId`. Another user's item answers 404 with the same message as a missing one, never 403.
- `generated/prisma/` is gitignored and produced by `prisma generate` (part of `npm run setup`). After a `schema.prisma` change, the client and a new migration are both needed.
- `npm run db:reset` wipes `dev.db`. The seed is not idempotent: it only works on an empty database.
- `npm run format` rewrites files; use `format:check` to verify.
- `vitest.global-setup.ts` deletes and re-migrates `test.db` on every run, and seeds nothing.
