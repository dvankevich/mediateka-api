# Sort the media list by rating

Roadmap task: "Sort the media list by rating". This spec says what the feature must do, not how to build it. Product rules live in `PRD.md`; this spec does not restate them. Behavior decided with the user on 2026-12-17.

## Goal

A client asks `GET /media` for the current user's items ordered by rating, highest first or lowest first, and pages through that order together with the existing status filter.

## Behavior

Done when:

- `GET /media` without a sort request returns items in today's order: newest first, by creation time, then id (PRD rule 13).
- The client can request sorting by rating and choose the direction: highest rating first, or lowest rating first.
- Items without a rating come after all rated items, in both directions.
- Items with the same rating keep the default order among themselves: newest first, by creation time, then id. Items without a rating are ordered the same way among themselves. This tie order does not depend on the chosen direction.
- Sorting by rating combines with the `status` filter and with `page` / `perPage`. Each page is a slice of the one full sorted order, so the same request on an unchanged list returns the same items on the same page.
- An invalid sort value (an unknown field or an unknown direction) returns 400 with the error on that query parameter, in the same `{ message, errors: { field: [...] } }` shape as an invalid `status`. No items are returned.
- Unknown query parameters with other names are still ignored, as today.
- `docs/openapi.yaml` describes the new query input, its allowed values, the order of unrated items, the tie order and the 400 for an invalid value.

## Edge cases

- **No rated items** (for example, `status=planned`, where items currently never have a rating): sorting by rating returns the same order as the default, newest first, in both directions.
- **All items share one rating**: the order is the default, newest first, in both directions.
- **Empty list**: same response as today without sorting.
- **Page past the last page**: same response as today without sorting (PRD rule 15 is not part of this task).
- **Rated and unrated items split across a page boundary**: the last rated items end one page and the unrated items continue on the next; no item appears twice or is skipped across pages of one unchanged list.

## Out of scope

- Sorting by any other field (`title`, `completedAt`, `updatedAt`), and oldest-first order by creation time.
- Sorting by several fields chosen by the client.
- Changes to PRD rule 12 (rating after leaving `completed`) and rule 15 (page past the last page).
- Filtering by type (a separate roadmap task).

## Open questions

- **Query parameter names and values**: how the client asks for the sort and the direction (names, allowed values). This is a public API decision, not yet made.
- **Direction default**: if the client asks for sorting by rating without a direction, is that a 400 or does one direction apply by default, and which?
- **PRD rule 13**: it says "Only filtering by status is supported". How should it read once sorting by rating exists, and is it updated in the same change?
- **Interaction with PRD rule 12**: once rule 12 is implemented, a non-completed item may keep its rating. Does sorting by rating order such items by that kept rating, or treat them as unrated? (This also depends on the rule 12 open questions in `PRD.md`.)
