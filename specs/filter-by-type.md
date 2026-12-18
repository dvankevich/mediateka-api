# Filter the media list by type

Roadmap task: "Filter the media list by type". This spec says what the feature must do, not how to build it. Product rules live in `PRD.md`; this spec does not restate them. Behavior decided with the user on 2026-12-18.

## Goal

A client asks `GET /media` for only the current user's items of one type (`book`, `movie`, `series` or `game`), and combines that with the existing status filter, sorting and paging.

## Behavior

Done when:

- `GET /media` without `type` returns the same items in the same order as today.
- `GET /media?type=<type>` returns only items of that type. One request filters by one type, the same way `status` filters by one status.
- `type` accepts exactly the type values from PRD rule 2. The match is case-sensitive: `Book` is not `book`.
- An unknown `type` value (for example `comic` or `Book`) or an empty one (`type=`) returns 400 with the error on `type`, in the same `{ message, errors: { field: [...] } }` shape as an invalid `status`. No items are returned.
- `type` given more than once in one request (for example `type=book&type=movie`) returns 400 with the error on `type`. No items are returned.
- When `type` and other query parameters are invalid in one request (for example `type=comic&status=done`), one 400 response lists the errors of every invalid field.
- `type` combines with `status`, `sort` / `order` and `page` / `perPage`. An item is returned only when it matches every filter given. For example, `type=book&status=completed&sort=rating` returns completed books ordered by rating.
- `totalItems` and `totalPages` count only the items that match all given filters.
- Unknown query parameters with other names are still ignored, as today.
- `docs/openapi.yaml` describes `type`, its allowed values, that it combines with the other parameters, and the 400 for an unknown, empty or repeated value.
- `PRD.md` rule 13 and the "Listing" feature line describe filtering by type next to filtering by status.

## Edge cases

- **No items of that type**, or none matching `type` together with `status`: 200 with empty `items`, `totalItems` 0, the same response as an empty list today.
- **Page past the last page** of the filtered list: same response as today without the filter (PRD rule 15 is not part of this task).
- **Filter with sorting by rating, and no rated items among the matches**: the order is the default, newest first, as the sort-by-rating spec already defines for this case.

## Out of scope

- Several types in one request, and excluding a type (for example "everything except games").
- Item counts per type.
- Sorting by type.
- Searching or filtering by title.
- Changes to PRD rule 3 (title uniqueness), rule 12 (rating after leaving `completed`) and rule 15 (page past the last page).

## Open questions

None. All questions were decided with the user on 2026-12-18.
