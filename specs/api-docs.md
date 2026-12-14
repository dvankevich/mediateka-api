# API documentation

Roadmap task: "API documentation". This spec says what the feature must do, not how to build it. Product rules live in `PRD.md`; this spec does not restate them.

## Goal

A developer opens one page served by the app. It shows every endpoint, with what the endpoint accepts, what it returns and which errors it gives. From the same page they can log in as the demo user and send real requests.

## Behavior

### Pages

- `GET /docs` serves a Swagger UI page built from the API description.
- `GET /docs/openapi.yaml` serves the description file itself.
- Both work without a session, in every environment (`development`, `test`, `production`).
- Under `/docs` the app serves only these two, plus the files the page itself loads. Any other path under `/docs`, such as `GET /docs/foo`, returns the usual 404 `{ "message": "Route not found" }`.

### The description file

- The description is an OpenAPI document stored in the repository at `docs/openapi.yaml`. The page and `GET /docs/openapi.yaml` both use this file.
- It describes what the code does today. Where the code differs from a `PRD.md` rule, the description states the current behavior and adds a note naming the PRD rule and saying the behavior will change:
  - Rule 3: duplicate titles for the same user and type are accepted. The note names neither the future error status nor case sensitivity, because `PRD.md` has not decided them; the change that implements rule 3 adds the status to the description.
  - Rule 12: moving a `completed` item to another status clears `rating` and `completedAt`.
  - Rule 15: a page past the last page returns 200 with empty `items`, and so does page 1 of an empty list. The note says rule 15 will make a page past the last page return 404, and that `PRD.md` has not decided whether page 1 of an empty list will too.

### What each endpoint shows

The description covers every endpoint the app serves under `/auth` and `/media`:

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`

The `/docs` endpoints are not in this list. The general part of the description says once that the description can be downloaded as YAML from `/docs/openapi.yaml`.

For each endpoint:

- **Accepts**: path parameters, query parameters and request body, with types, allowed values, limits, defaults and which fields are required. It also states that unknown body fields are rejected with 400.
- **Returns**: the success status and the response body shape.
- **Errors**: every error status a request can cause at the endpoint today (400, 401, 404, 409 where they apply), each with its response body shape. A protected endpoint lists 401. 500 is not listed per endpoint: the general part of the description says once that any endpoint may return 500 with `{ "message": "Internal server error" }`. The same holds for 400 on a body that is not valid JSON: any endpoint returns it, so the general part says it once, with the error under `errors.body`.
- **Examples**: every request body has an example. The 400 validation error body (`message` plus `errors` per field) has an example. The `POST /auth/login` example holds the demo user's credentials from `README.md`, so "Try it out" logs in as the demo user without editing the body. The `POST /auth/register` example uses a different, fictional email, so sending it as is does not return 409.

### Trying requests

- "Try it out" works for every endpoint.
- The page states that the API uses a session cookie: the user calls `POST /auth/login` from the page, and the browser then sends the cookie with every later request from the page. No token field is needed.
- After logging in as the demo user (`README.md` gives the account), the user can call any `/media` endpoint from the page and get the real response.
- The page is the same whatever the database holds. The `POST /auth/login` description says the demo user exists only after `npm run db:reset`; without the seed, the user first calls `POST /auth/register`, which also starts a session, and then calls `/media` from the page.
- The description states that in `production` the session cookie is `Secure`, so logging in from the page needs `https://`. The cookie behavior itself does not change.

### Keeping the description current

- `CLAUDE.md`, section Docs, has a line saying that `docs/openapi.yaml` is updated in the same change whenever an endpoint, its accepted input, its responses or its error statuses change.
- `README.md` has a short section linking to `http://localhost:3000/docs`.

## Out of scope

- An automated check that the description matches the code (contract tests, an OpenAPI linter).
- Generating the description from the Zod schemas.
- API versioning.
- Examples for every response body; only request bodies and the 400 error body get examples.
- Any change to API behavior, including the cookie's `Secure` flag.

## Done when

- `GET /docs` and `GET /docs/openapi.yaml` answer 200 without a session.
- Every endpoint listed above appears on the page with its accepted input, success response and every error status a request can cause there today; the general part of the description mentions 500 and 400 for a body that is not valid JSON once each.
- Logging in as the demo user from the page and then calling `GET /media` from the page returns the demo user's items.
- The notes for rules 3, 12 and 15 are in the description.
- The `CLAUDE.md` line and the `README.md` section exist.

## Open questions

None. All questions were decided with the user on 2026-12-14.
