# Project roadmap and live status

**Last repository audit:** 20 December 2026. This roadmap is a maintained snapshot, not a substitute for inspecting the current branch, code and Actions state. The README owns the automatically refreshed contribution totals; do not duplicate changing counts here.

## Current state

All ten scheduled owner refreshes from 10 through 19 December succeeded, most recently [50463585698](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50463585698). The initial post-PR #4 owner publication [48378628776](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/48378628776) lost a non-force push race to the synthetic publisher. Both split jobs subsequently succeeded. The isolated workspace consumer smoke [48377718535](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/48377718535) passed. Independent installation passed in [Constellation-Consumer-Test run 50604403301](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/50604403301), with all 18 assets published. PR #5 publication race recovery also succeeded in [owner run 50600623415](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623415) alongside [synthetic run 50600623518](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623518). Live GitHub-hosted playback remains to be confirmed.

### Implemented and verified

- Standalone repository migrated from GitHub-Activity-Studio. The original Studio PR #1 was closed as superseded, not merged.
- Three distinct designs: Comet Streaks, Celestial Cartographer and Starforge, each with night and paper themes.
- Shared 371-cell calendar model and separate event-sample v1 and official-calendar v2 parsers.
- Offline synthetic gallery, deterministic SVG export and optional native GIF export.
- Authenticated official GitHub GraphQL collector with two date windows and strict completeness/identity/date/count/level validation.
- Reusable composite Action with validated input and safe workspace output paths.
- Owner-only daily preview workflow, including real Action smoke, twelve SVGs, six 16-second GIFs and README count/timestamp refresh.
- CI currently covers 47 Node tests, five Python GIF tests, Chromium desktop/mobile smoke and SVG reproducibility.
- The live GitHub profile repository has not been modified. MIT licence selected; no release tag or stable Action version has been published.

### Partially verified

- GitHub-hosted GIF playback: the native files are generated and their timing/motion are checked, but actual playback in the rendered README has not been visually confirmed.
- Consumer Action: a clean public external repository has passed generation, rejection, preservation and publication with its read-only repository token. Private-inclusive visibility and other account/token configurations remain unverified.
- Private contribution completeness: GitHub requires optional read:user scope and the user's private-contribution visibility setting for private/internal counts. The current owner workflow uses repository GITHUB_TOKEN and is public/API-visible only. The collector does not yet query hasAnyRestrictedContributions to detect omitted activity.

### Not implemented

- Installation or automated commits in the owner's separate profile repository.
- Extended live rate-limit acceptance beyond offline regression tests.
- A versioned public Action release/tag.
- Configurable Action as-of date or arbitrary date range. The local collector supports --as-of only.

### Deprecated or historical

- Early radial, clustered, calendar-atlas and calendar-trails experiments were rejected because they weakened recognition of the familiar GitHub calendar. They remain in Studio history, not this standalone renderer.
- docs/AGENT_WORKPLAN.md is superseded by this roadmap and AGENTS.md.
- Studio's draft PR and branch are migration provenance only.

## Priority 0: visual verification on GitHub

- Inspect all six official GIFs in the actual GitHub README at desktop and narrow widths, and in light/dark GitHub themes.
- Confirm the calendar remains recognisable, labels legible and animation motion visible in GitHub's image proxy.
- If the proxy suppresses or alters playback, keep GIF as the animation format and static SVG as the reduced-motion fallback; document the observed behaviour.

**Done when:** a human has inspected the live rendered README and recorded the result with date and screenshots or a concise evidence note.

## Priority 1: consumer Action acceptance

- Completed external repository acceptance on 20 December 2026; the public reference installation is [Constellation-Consumer-Test](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test).
- Verify the public/API-visible query with a repository GITHUB_TOKEN and document when a user-provided token is required.
- Test account mismatch, invalid token, missing permission, rate-limit, timeout and failed collection. Confirm old output is not overwritten.
- Confirm the Action creates only the requested SVG/GIF files and never commits or pushes by itself.
- Consider adding a supported as-of input only if it has a clear consumer use case.

**Done when:** a fresh consumer can follow the guide, generate assets, and publish them only through their own explicitly authorised workflow.

## Priority 2: collector resilience and security hardening

- Add bounded retry/backoff for transient HTTP failures and GitHub rate-limit responses, without logging tokens or raw sensitive errors.
- Add tests for retry limits, rate-limit headers, timeout and cancellation.
- Review third-party Action references and pin dependencies to immutable SHAs where practical.
- Review Action path validation and output collision behaviour before broader adoption.

**Done when:** failures are bounded, actionable, tested offline and never replace a valid previous preview.

## Priority 3: visual polish and accessibility

- Inspect all designs at real README width and on mobile.
- Review low/high contribution-level distinction in both themes, contrast, text sizing, static final frames and reduced-motion output.
- Keep the three mechanics recognisably different without obscuring the 53x7 grid.
- Add visual regression evidence if it can be maintained without fragile snapshots.

**Done when:** all designs are legible at embed size, accessible and factually aligned to the same dates.

## Priority 4: public release decision

- MIT licence selected; verify the licence file and distribution notices before release.
- Select a stable Action version/tag and document a SHA-pinned consumer example.
- Confirm SECURITY.md reporting path and contributor expectations.
- Publish a release only after explicit owner approval.

**Done when:** licence, version, docs and examples agree, and the owner approves release.

## Change-management rule

At the start of each task, inspect Git status, branch, recent commits, current source, tests and latest Actions. Reclassify each relevant milestone from evidence. Update this roadmap only when the implementation or verification state actually changes. Do not treat a plan, prior chat or workflow YAML as proof of completion.

## Consumer-hardening branch acceptance

Merged in PR #3: bounded retries, dedicated output directory validation, staging and rollback on replacement failure, unique temporary snapshots, strict GIF flags and opt-in for non-default tokens. Regression tests passed before merge. This release-governance change adds Action SHA pins, tested direct dependency version pins, separate read-only generation/write-enabled publisher jobs, and a consumer-smoke workflow and external example. Production split workflows have run successfully. Independent external installation and publication race recovery passed in production. The release-validation branch adds hash-verified Linux x64 CPython 3.11 Python dependencies and an automated live README browser evidence check; confirm their CI before claiming acceptance. Browser/OS packages are outside the Python lock. Human visual legibility review and a versioned release remain.
