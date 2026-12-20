# mediateka-api: Product Requirements

## Product

A REST API where each user keeps a personal list of books, movies, series and games they plan to consume, are consuming, or have finished, with an optional rating for finished ones. There is no frontend; clients talk to the API over HTTP with a session cookie. It is a learning project with fictional data.

Each user is a separate person with their own personal list (confirmed by the customer). Which client will use the API: see open questions.

## Features

- **Accounts**: register, log in, log out, read the current user. Session in an httpOnly cookie.
- **Media list**: create, read one, update, delete media items, all scoped to the current user.
- **Listing**: paginated list of the user's items, optionally filtered by status and type, newest first or sorted by rating.

## Business rules

Rules marked **not implemented** are decided but the code does not follow them yet.

### Media items

1. Every item belongs to one user. A user sees and changes only their own items; another user's item behaves as if it does not exist (404).
2. An item has a title (1–100 characters after trimming), a type (`book`, `movie`, `series`, `game`) and a status (`planned`, `in_progress`, `completed`; default `planned`).
3. Titles are unique per user and type: the same user may have "Dune" as a book and as a movie, but not two "Dune" books. **Not implemented.**
4. Any status may change to any other status, including `planned` straight to `completed`.

### Completion and rating

5. A rating is an integer from 1 to 5.
6. A rating can be set only while the item is `completed` (or in the same request that makes it `completed`). Otherwise the request is rejected with 400 on `rating`.
7. A rating is optional for completed items.
8. `completedAt` is set by the server when an item becomes `completed`; clients cannot set it.
9. An item that is already `completed` keeps its `completedAt` on later updates; a provided rating replaces the old one.
10. Completing an item again after it was reopened sets a new `completedAt`.
11. A completed item's rating cannot be removed while it stays `completed`.
12. Moving a `completed` item to another status keeps its rating and `completedAt`. **Not implemented**: the code currently clears both.

### Listing

13. Items are ordered newest first (by creation time, then id). On request, they are sorted by rating instead, highest or lowest first (highest when no direction is given). Items without a rating come last in both directions; items with the same rating, and items without a rating, stay newest first among themselves. Items can be filtered by status and by one type; the filters combine.
14. `perPage` is 1–100, default 20; `page` starts at 1.
15. A page past the last page returns 404. **Not implemented**: the code currently returns 200 with empty `items`.

### Accounts and sessions

16. Email is unique and stored lowercase. Password is at least 8 characters.
17. Login with a wrong email or password returns the same 401 message, in about the same time.
18. A session lasts 7 days from login and is not extended on use. A user can have many sessions. Logout ends only the current session.
19. There is no password change, account deletion or admin role.

## Open questions

- Which client will use the API (learning project only, or a real frontend)?
- What feature or rule comes next?
- Rule 3: is title uniqueness case-sensitive, and does "Dune" equal "dune"? What error status for a duplicate (409?)
- Rule 12: when a reopened item keeps its rating and is completed again without a rating, is the kept rating preserved or cleared?
- Rule 12: what should a non-completed item that kept a rating show, and may it be changed while not completed?
- Rule 15: does an empty list (no items at all) return 404 for page 1, or 200 with empty `items`?

## Rules found in the code

Rules the code enforces, found by reading it on 2026-12-20 at commit `533e0aa`. Line numbers drift as the code changes: confirm each location before relying on it. The PRD column names the matching business rule; **not in PRD** marks behavior no rule above decides yet; **conflicts** marks code that breaks a rule above.

### Media items

| #   | Rule in the code                                                                                                                       | Where                                                                          | PRD              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------- |
| C1  | Every `/media` route requires a valid session; without one the answer is 401 `Unauthorized`.                                           | `src/media/media.router.ts:14`, `src/middleware/authenticate.ts:40-44`         | not in PRD       |
| C2  | Every media query filters by `userId`; a missing or another user's item answers 404 `Media item not found` on read, update and delete. | `src/media/media.service.ts:51`, `:79-88`, `:113-117`, `:132-138`              | 1                |
| C3  | Title is trimmed, then must be 1–100 characters.                                                                                       | `src/media/media.schema.ts:7`                                                  | 2                |
| C4  | Type is one of the `MediaType` enum values; status is one of `MediaStatus`, default `planned`.                                         | `src/media/media.schema.ts:4-5`, `:14`; `prisma/schema.prisma:11-22`, `:46`    | 2                |
| C5  | Titles are not unique: no constraint or check exists.                                                                                  | `prisma/schema.prisma:42-55`                                                   | conflicts with 3 |
| C6  | Any status may change to any other status; no transition check exists.                                                                 | `src/media/completion-rule.ts:20`                                              | 4                |
| C7  | Unknown body fields answer 400, one `Unrecognized key` error per field.                                                                | `src/media/media.schema.ts:11`, `:19`; `src/middleware/error-handler.ts:13-23` | not in PRD       |
| C8  | An update body must contain at least one field; `{}` answers 400.                                                                      | `src/media/media.schema.ts:25-29`                                              | not in PRD       |
| C9  | Title and type can both be changed by an update.                                                                                       | `src/media/media.schema.ts:20-21`, `src/media/media.service.ts:118`            | not in PRD       |
| C10 | The `:id` param must be an integer from 1 to 2147483647; anything else answers 400, not 404.                                           | `src/media/media.schema.ts:51-53`                                              | not in PRD       |
| C11 | Responses never include `userId`.                                                                                                      | `src/media/media.service.ts:15-24`                                             | not in PRD       |
| C12 | Create answers 201 with the item; delete answers 204 with no body.                                                                     | `src/media/media.controller.ts:46`, `:64`                                      | not in PRD       |
| C13 | Deleting a user deletes their sessions and media items (no endpoint does it yet).                                                      | `prisma/schema.prisma:37`, `:50`                                               | not in PRD       |

### Completion and rating

| #   | Rule in the code                                                                                                              | Where                                       | PRD               |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ----------------- |
| C14 | Rating is an integer from 1 to 5; `null` is rejected, so a rating cannot be removed by any request.                           | `src/media/media.schema.ts:9`, `:15`, `:23` | 5, 11             |
| C15 | A rating sent while the resulting status is not `completed` answers 400 on `rating`.                                          | `src/media/completion-rule.ts:22-31`        | 6                 |
| C16 | Any status other than `completed` clears `rating` and `completedAt`.                                                          | `src/media/completion-rule.ts:32`           | conflicts with 12 |
| C17 | An item that is already `completed` keeps its `completedAt`; a sent rating replaces the old one, otherwise the old one stays. | `src/media/completion-rule.ts:35-41`        | 9, 11             |
| C18 | An item that becomes `completed` gets `completedAt` = now; the rating is optional.                                            | `src/media/completion-rule.ts:43`           | 7, 8, 10          |
| C19 | Clients cannot send `completedAt`: it is not in the body schemas, so it answers 400 as an unknown field.                      | `src/media/media.schema.ts:11-24`           | 8                 |
| C20 | An item created as `completed` has `completedAt` equal to `createdAt`.                                                        | `src/media/media.service.ts:94-102`         | not in PRD        |

### Listing

| #   | Rule in the code                                                                                              | Where                                                              | PRD               |
| --- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------- |
| C21 | Default order is `createdAt` desc, then `id` desc.                                                            | `src/media/media.service.ts:52-55`                                 | 13                |
| C22 | `sort=rating` puts rating first, `desc` when `order` is absent, unrated items last in both directions.        | `src/media/media.service.ts:56-59`                                 | 13                |
| C23 | `sort` accepts only `rating`; `order` accepts `asc` or `desc`; `order` without `sort` answers 400 on `order`. | `src/media/media.schema.ts:35-36`, `:40-49`                        | not in PRD        |
| C24 | `status` and `type` filters combine; each takes one value.                                                    | `src/media/media.schema.ts:33-34`, `src/media/media.service.ts:51` | 13                |
| C25 | `page` is an integer ≥ 1, default 1; `perPage` is 1–100, default 20.                                          | `src/media/media.schema.ts:37-38`                                  | 14                |
| C26 | A page past the last answers 200 with empty `items`; an empty list has `totalPages` 0.                        | `src/media/media.service.ts:60-76`                                 | conflicts with 15 |
| C27 | Unknown query keys are ignored.                                                                               | `src/media/media.schema.ts:31`                                     | not in PRD        |

### Accounts and sessions

| #   | Rule in the code                                                                                                                                 | Where                                                                                               | PRD        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ---------- |
| C28 | Email must be a valid address and is lowercased before storage and lookup.                                                                       | `src/auth/auth.schema.ts:3`                                                                         | 16         |
| C29 | Register requires a password of at least 8 characters; login accepts any non-empty password.                                                     | `src/auth/auth.schema.ts:7`, `:12`                                                                  | 16         |
| C30 | A taken email answers 409 `Email is already taken`.                                                                                              | `src/auth/auth.service.ts:47-53`                                                                    | not in PRD |
| C31 | Register logs the user in: it creates a session, sets the cookie and answers 201.                                                                | `src/auth/auth.service.ts:45`, `src/auth/auth.controller.ts:15-17`                                  | not in PRD |
| C32 | A wrong email or password answers 401 `Invalid email or password`; an unknown email is still compared against a dummy hash to keep timing equal. | `src/auth/auth.service.ts:11-14`, `:58-68`                                                          | 17         |
| C33 | A session lasts 7 days from creation; the cookie `maxAge` matches; use does not extend it.                                                       | `src/auth/auth.service.ts:9`, `:32`, `:77-96`; `src/middleware/authenticate.ts:24-29`               | 18         |
| C34 | An expired session is deleted when it is next used, and the request answers 401.                                                                 | `src/auth/auth.service.ts:91-94`                                                                    | not in PRD |
| C35 | Logout needs no valid session: it deletes the current session if any, clears the cookie and always answers 204.                                  | `src/auth/auth.router.ts:11`, `src/auth/auth.controller.ts:29-36`, `src/auth/auth.service.ts:73-75` | 18         |
| C36 | Only the SHA-256 hash of a session token is stored.                                                                                              | `src/auth/auth.service.ts:27-30`, `src/helpers/hash-token.ts:3-5`                                   | not in PRD |
| C37 | The session cookie is `httpOnly`, `sameSite=lax`, path `/`, and `secure` only in production.                                                     | `src/middleware/authenticate.ts:12-17`                                                              | not in PRD |
