# Architecture and engineering invariants

## System overview

GitHub Constellation has two independent data paths that share one calendar model and three renderers:

~~~text
Synthetic v1 fixtures
    -> engine.mjs
    -> preview.html interactive gallery
    -> deterministic SVG exports
    -> optional Playwright + Pillow GIF exports

Authenticated GitHub GraphQL
    -> official_calendar.mjs
    -> validated v2 official-calendar snapshot
    -> engine.mjs
    -> SVG exports
    -> optional 16-second GIF exports
    -> reusable composite Action or owner-calendar workflow
         -> public preview assets + README summary
~~~

The offline renderer needs no token or network. The official collector requires an authenticated GraphQL request. The interactive preview page currently loads only the two synthetic v1 fixtures. It is not a live-data dashboard.

## Source layout

| Path | Responsibility |
|---|---|
| engine.mjs | Parses both input contracts, maps dates to 371 cells, derives active days/streaks, renders the three SVG designs |
| official_calendar.mjs | GraphQL query, two-window collection, response validation and v2 snapshot normalisation |
| collect-contributions.mjs | Secure-environment CLI for official data; writes a local snapshot |
| export.mjs | Deterministic offline SVG exporter |
| export_gif.py | Captures SVG animation frames in Chromium and encodes a native GIF with Pillow |
| preview.html | Interactive synthetic-fixture gallery, comparison, pause and keyboard inspector |
| validate-action.mjs | Validates identity, design, theme, GIF flag, token consent and workspace path |
| action-output.mjs, publish-action.mjs | Dedicated output inventory, symlink checks, staged replacement/rollback |
| publish_assets.py, publish_git.py | Validate publication artifacts and bounded non-force Git race recovery |
| action.yml | Composite Action that collects official data and exports SVG plus optional GIF |
| update_readme_stats.mjs | Updates one marked README summary using a validated official snapshot |
| fixtures/ | Synthetic contract-v1 inputs |
| assets/ | Synthetic still/animated SVGs and stress GIFs |
| assets/real/AdityaSreevatsaK/ | Public owner preview assets from API-visible official data |
| tests/ | Node, Python and Chromium smoke tests |
| .github/workflows/ | Quality gate, generation/publication, isolated consumer smoke and live GitHub gallery check |
| requirements-gif-linux-x64.lock, requirements-gif.txt | Hosted Python wheel hash lock and portable local version pins |
| examples/consumer-smoke.yml | SHA-pinned read-only consumer example |

There is no package.json or npm dependency tree. Core JavaScript uses Node built-ins. Hosted GIF generation uses Python 3.11 on Linux x64, Pillow, Playwright and greenlet, with a wheel hash lock; Chromium and OS packages are provisioned separately. Local CLI uses portable version pins.

## Data contracts and shared model

The engine dispatches by schema version:

- Contract v1: event-sample data, aggregated into mixed recorded activity units. The synthetic fixtures use this path.
- Contract v2: official GitHub contribution-calendar data, with daily contribution counts and GitHub-defined contribution levels.

Both are converted to a shared 53-column by seven-row Sunday-first model (371 cells). A source date maps to the same cell in every design and theme. One active date creates one calendar star regardless of event count. Streaks are based on adjacent dates, not visual proximity.

Contract-v1 intensity uses mixed activity-unit bands: 1, 2-3, 4-6 and 7+. Official data uses the GitHub contribution-level quartiles and a separate official legend. Never mix the two legends or metrics.

For v2, the collector treats the GraphQL date as canonical, checks weekday/date agreement and requires a complete contiguous range. The range starts on the Sunday 52 weeks before the week containing the as-of date and ends on that date. The resulting snapshot contains 365 to 371 dates, with the remaining grid cells marked as future.

## Rendering designs

- **Comet Streaks:** only consecutive active dates are joined by motion. Isolated days remain stars. Weekend adjacency is handled without a false diagonal.
- **Celestial Cartographer:** a bright scan beam crosses the year in 13 seconds while the telescope turns and sights along it. The beam leans back by one column so that it meets every date in chronological order; each active date flashes, pops in size and sends out a small ring as it is charted. The current month's label is lit, so the scan also reads clearly over empty weeks. The calendar remains visible.
- **Starforge:** glowing sparks with short tails leave a pulsing forge in volleys, two per second, and fly for 1.6 seconds to true active-day cells, with a small flash on landing. At most 130 ordinary days get a spark; a busier calendar sends sparks to an even selection of its active days, but every active date remains visible.

Star radius follows the real count on a logarithmic scale; cell colour still follows the contribution level. The shared model also selects supernova days: at least half of the best day's count and at least 10, highest first, at most five, with ties going to the earlier date. All three designs use that one list:

- **Comet Streaks:** the flare and shockwave start when a comet head is centred on the date. A supernova outside every run blooms without a comet.
- **Celestial Cartographer:** the telescope and scan beam lock on as the beam reaches the date, then survey rings open.
- **Starforge:** a supernova day always gets a heavy spark, in addition to the 130-spark cap for ordinary days.

A settled supernova star fits inside one calendar slot. Bursts, rings and embers are drawn under the stars, fade out completely and are hidden by reduced motion, like every other moving effect; stills keep the gold stars. In Celestial Cartographer and Starforge the supernova stars stay fully gold for the whole loop. In Comet Streaks they dim briefly while their comet approaches. Bursts on close dates are staggered slightly so that each one can be read. The best supernova day is labelled in the strip under the lattice, joined to its star through the gutter beside its column, so the label never covers a date. The SVG description lists the supernova dates and counts.

SVG output is self-contained and uses a 1200 by 390 viewBox. Native GIF output defaults to 720 by 234, two frames per second, a 16-second loop and one shared palette of up to 256 colours. The GIF encoder coalesces identical frames while retaining their durations, then verifies encoded duration and visible motion.

## Official collection and automation

official_calendar.mjs sends two sequential GraphQL requests to api.github.com/graphql. The first requests the first 364 days of the 53-week calendar window but only its first 14 days are kept; the second requests and supplies the remaining days. Each request stays below a one-year range, and the long first range keeps GitHub's levels for the early days on a similar scale to the rest. Each attempt has a 20-second timeout. The collector validates returned login, ISO dates, weekday, non-negative integer counts, contribution-level consistency, duplicates and complete coverage. Missing or malformed days fail closed. Transient failures and explicit rate-limit responses receive up to three attempts per window; waits above 30 seconds fail closed.

collect-contributions.mjs reads GH_TOKEN or GITHUB_TOKEN from the environment. It writes the v2 snapshot to a local path, normally local-output/, which is ignored by Git. The token and raw snapshot are not committed.

action.yml validates the username, design, theme and relative output path before collection. It writes only within the checked-out workspace, exports static and animated SVGs, and optionally installs Python 3.11, Pillow, Playwright and Chromium to create GIFs. It does not commit or push output. The calling workflow owns publication and requires contents: write only if it wants to commit assets.

The owner-calendar workflow is guarded to this repository. It runs on a daily UTC schedule, manual dispatch and selected master-branch source changes. It collects the owner's API-visible calendar, exercises the local composite Action, validates twelve SVGs and six 16-second GIFs, refreshes the marked README summary, and commits only the public preview assets and README. It does not modify the separate profile repository or commit the raw snapshot.

update_readme_stats.mjs accepts only a valid v2 snapshot and exactly one ordered marker pair. It derives counts from the same daily data used for rendering. It never writes the raw calendar payload to README.

## Workflows

| Workflow | Trigger | Purpose |
|---|---|---|
| tests.yml | master pushes, pull requests, manual | Node regression, Python GIF/publisher regression, synthetic gallery smoke and SVG reproducibility |
| generate-gifs.yml | relevant master changes or manual | Regenerate six synthetic stress GIFs |
| owner-calendar.yml | daily schedule, manual, selected master source changes | Refresh owner official assets and README totals |
| consumer-smoke.yml | relevant PRs, manual | Read-only isolated workspace integration |
| github-gallery-smoke.yml | relevant PRs, manual | Live public consumer README frame/dimension checks and seven-day evidence |
| actions-housekeeping.yml | reviewed manifest push to master, manual audit/apply | Repo-only exact-ID artefact cleanup and cache inventory |

The exact latest run status must be checked in GitHub Actions before reporting it. Workflow YAML is not evidence of successful execution.

## Security boundaries

- Tokens exist only in Action environment variables or local shell environment.
- No raw official snapshot or private repository names are published.
- Owner and synthetic generation use contents: read and checkout without persisted credentials. Separate publishers use contents: write only after generation succeeds. They accept fixed asset inventories, validate them with a standard-library script, and push without force. The composite Action itself does not push.
- Action output paths are relative, checked against workspace traversal and symlinks.
- SVG/HTML labels and links are escaped or validated by the renderer.
- GitHub documents that private/internal contributions require the optional read:user scope and the account's private-contribution visibility setting. The owner workflow uses repository GITHUB_TOKEN, not a user-authorised token with that scope, so its output must be treated as public/API-visible. The collector does not currently query hasAnyRestrictedContributions and cannot detect omitted private activity. Do not overstate completeness.

## Known limitations

1. Live consumer README GIF playback passed automated desktop/mobile checks on 20 and 23 December. The consumer README now shows animated SVGs, whose live playback passed automated desktop/mobile checks on 24 December, first for the PR #10 images and then for the PR #12 images. Live playback of the GIFs made since PR #12 has not been checked. A human visual review on 24 December covered only the desktop light view; the [roadmap](ROADMAP.md) lists the remaining views. Broader browser/theme coverage also remains outstanding. Native GIFs cannot honour reduced-motion preferences directly; static SVGs remain available.
2. The owner Action and workflow are tested in this repository. A clean external public consumer passed end-to-end acceptance of the PR #12 merge on 24 December, after passing on earlier revisions. Other account/token configurations and private-inclusive visibility remain unverified.
3. The collector fails closed after bounded retries; waits longer than 30 seconds are not attempted.
4. The browser gallery is synthetic-only. Real account previews are generated through the CLI/Action pipeline.
5. MIT licence included. Any versioned releases are listed on the [releases page](https://github.com/AdityaSreevatsaK/GitHub-Constellation/releases).

The consumer-hardening implementation uses action-output.mjs and publish-action.mjs to verify a complete staged inventory and replace a dedicated workspace output directory, rolling back on replacement failure. The default token is required unless the consumer opts in to a different token; derived counts retain api_visible provenance. Publication permission separation is implemented; external public consumer checks first passed in run 50604403301; [testing](TESTING.md) records the later runs.

The separate public consumer repository calls the upstream Action by reviewed SHA, with no vendored renderer. It publishes its own validated images; the upstream owner workflow never writes there. See [operations](OPERATIONS.md) for concurrency, publication boundaries and recovery.
