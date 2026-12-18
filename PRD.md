# mediateka-api: Product Requirements

## Product

A REST API where each user keeps a personal list of books, movies, series and games they plan to consume, are consuming, or have finished, with an optional rating for finished ones. There is no frontend; clients talk to the API over HTTP with a session cookie. It is a learning project with fictional data.

Who it is for and which client will use it: see open questions.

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

- Who is the product for, and which client will use the API (learning project only, or a real frontend)?
- What feature or rule comes next?
- Rule 3: is title uniqueness case-sensitive, and does "Dune" equal "dune"? What error status for a duplicate (409?)
- Rule 12: when a reopened item keeps its rating and is completed again without a rating, is the kept rating preserved or cleared?
- Rule 12: what should a non-completed item that kept a rating show, and may it be changed while not completed?
- Rule 15: does an empty list (no items at all) return 404 for page 1, or 200 with empty `items`?
