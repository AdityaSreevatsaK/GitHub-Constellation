# Data sources, provenance and privacy

Source truth is a core product requirement. Every displayed day and metric must be traceable to its input contract.

## 1. Synthetic event samples

The repository contains two synthetic contract-v1 fixtures:

- fixtures/demo-activity.json: ten isolated example events on ten dates, with no consecutive-date streaks.
- fixtures/streak-demo.json: 69 invented example events across 65 active dates, used to demonstrate dense calendars and true consecutive-date runs.

These fixtures are for design, testing and the local browser gallery. They are not the owner's GitHub history. Keep synthetic labels visible in generated assets and README galleries.

Contract-v1 source github is accepted by the parser for an externally supplied event sample, but this repository does not currently contain a live GitHub event collector. Event counts are mixed recorded activity units, not official contribution totals.

A missing event means no event was supplied. It does not establish that GitHub recorded zero contributions that day.

## 2. Official GitHub contribution calendar

The implemented official collector queries GitHub GraphQL at https://api.github.com/graphql. It requests the selected user's contributionsCollection.contributionCalendar, including daily date, weekday, contributionCount and contributionLevel. The response is normalised into contract v2, not event contract v1.

The collection window is a 53-week display: Sunday 52 weeks before the week containing the as-of date through the as-of date. The collector makes two sequential GraphQL requests, each under one year:

| Request | Requested range | Accepted slice |
|---|---|---|
| 1 | First 364 days of the window | First 14 days only |
| 2 | Day 15 through the as-of date | The whole range |

Days outside an accepted slice, including GraphQL week padding, are ignored: they need a valid date but are not otherwise checked and never count as coverage. Every accepted day is fully validated.

The first request is long because GitHub appears to compute contributionLevel relative to the requested range. This is an inference from published output, not documented GitHub behaviour: when the first 14 days were requested alone, a day with 2 contributions was FOURTH_QUARTILE, while days with 2 contributions later in the same calendar were FIRST_QUARTILE. Levels are still GitHub's own and are never recalculated.

Known limit: the two ranges are not identical, so their scales may still differ slightly. The first excludes the as-of date's own Sunday-first week (one to seven days), and the second excludes the first 14 days. A very large day in either gap affects only one scale.

Validation rejects:

1. Missing or different user identity.
2. GraphQL errors or missing calendar structures.
3. Invalid ISO dates or weekday/date disagreement.
4. Negative, non-integer or excessive daily counts.
5. Unknown contribution levels or zero/count-level contradictions.
6. Duplicate dates, missing dates or unexpected coverage.
7. Invalid or future as-of dates.
8. A snapshot whose displayed total does not match the daily counts when parsed by the renderer.

The GraphQL request has a 20-second timeout per attempt. Failures stop the collection. Transient HTTP/network failures and explicit rate-limit errors receive up to three attempts per window with bounded backoff; waits above 30 seconds fail closed. There is no stale-cache fallback. Do not claim otherwise.

The collector uses GitHub's returned calendar date as canonical. Do not convert it through local time and shift a day. It validates weekday against the UTC calendar date.

## 3. What API-visible means

The snapshot visibility is explicitly api_visible. The number is the sum of daily contributionCount values returned for that authenticated query and selected account. It is not independently certified as the complete private-plus-public total.

GitHub's [GraphQL ContributionsCollection reference](https://docs.github.com/en/graphql/reference/users#contributionscollection) states that contributions from private and internal repositories are included only with the optional read:user scope. GitHub also documents that restricted-contribution indicators are available only when the user has enabled private contribution counts.

The current owner workflow passes the repository GITHUB_TOKEN. That token is not a user-authorised token carrying the optional read:user scope, so the current owner preview must be treated as public/API-visible activity, not a verified private-inclusive total. The collector does not request hasAnyRestrictedContributions and cannot independently detect whether hidden activity was omitted. For private-inclusive collection, the user must enable private contribution counts and provide a suitable user-authorised token with read:user through a secret. Verify the actual result before describing it as private-inclusive.

No private repository names are queried or stored. The public preview does reveal the daily activity counts returned by the API for the owner. Consider this when changing publication behaviour.

## 4. Authentication and secrets

- Local CLI reads GH_TOKEN first, then GITHUB_TOKEN.
- Composite Action receives a required token input and passes it to the collector as GH_TOKEN.
- The owner workflow uses the repository's GITHUB_TOKEN secret.
- Never hardcode a token, print request headers, save credentials in snapshots or expose raw GraphQL error bodies.
- Do not commit local-output/ or private-data/ contents.
- The Action needs no repository write permission for collection or rendering. A calling workflow needs contents: write only if it chooses to commit generated assets.
- The owner generation job has contents: read and does not persist checkout credentials. A separate publisher receives only a fixed inventory of generated assets and the README, validates them with the standard library, and receives contents: write. GitHub does not enforce path-level limits on that token permission.

## 5. Visual semantics

| Source | Meaning | Intensity |
|---|---|---|
| Contract v1 | Recorded events in the supplied sample | Mixed activity-unit bands: 1, 2-3, 4-6, 7+ |
| Contract v2 | API-visible GitHub daily contribution counts | GitHub contribution levels: none and first through fourth quartile |

Do not use one source's legend for the other. A synthetic fixture must never be used as a fallback for an official query failure. The date position and number of active stars must remain identical across all three designs for the same snapshot.

## 6. Publication and reproducibility

- The owner workflow publishes SVG/GIF previews and a count/timestamp summary, not the raw v2 JSON snapshot.
- The README summary is derived from the validated snapshot used by the same workflow run.
- Test fixtures and unit tests must remain offline and must not contain credentials.
- A failed collection must not overwrite the previous public preview.
- Keep provenance visible in SVG metadata and descriptions.
- If adding support for another account, explain the selected token and visibility semantics without exposing private repository details.
