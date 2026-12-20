# Operations, incident recovery and release

This is a runbook, not a live status dashboard. Verify repository state using [AGENTS](../AGENTS.md), and dated evidence in [ROADMAP](ROADMAP.md) and [TESTING](TESTING.md).

## Hosted operation

- Canonical upstream: [GitHub-Constellation](https://github.com/AdityaSreevatsaK/GitHub-Constellation), historically master. No server, paid service, deployment secret or npm install is required.
- Owner preview: [owner-calendar.yml](../.github/workflows/owner-calendar.yml) runs daily at 02:23 UTC (07:53 IST), manually and on selected master source pushes. GitHub scheduling can be delayed. It updates this repository only.
- Synthetic previews: [generate-gifs.yml](../.github/workflows/generate-gifs.yml) on selected master changes or manual dispatch.
- Both use read-only generation, isolated output artifacts, and a separate write-enabled publisher guarded to the upstream/default branch. Artifact retention is short; rerun generation if artifacts expire.
- Consumer reference: [Constellation-Consumer-Test](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test) is a separate public repository, not the owner's profile. Its workflow calls a reviewed upstream SHA, validates the 18-image inventory, publishes images with a separate job, and embeds them in its README. Its schedule is not enabled at the audit; verify current configuration before changing.
- Live gallery smoke: [github-gallery-smoke.yml](../.github/workflows/github-gallery-smoke.yml) uses the public consumer README, uploads screenshots and JSON evidence; no account login is required.

## Check or recover a refresh

1. Inspect latest workflow run, triggering SHA/event, job steps and logs. Compare current default branch to generation base; check published commit and expected file inventory.
2. If GraphQL collection fails, check identity, token permission and complete date coverage. Network/rate failures receive bounded retries (three attempts per window, 20s timeout each, waits at most 30s). Do not substitute synthetic data or guess missing counts. A new generation against current master is preferred to stale artifacts.
3. For GIF failures, check Linux x64 / Python 3.11, the committed wheel lock and actual installation error. Do not replace verified hashes with unverified values or disable hash checks to pass CI. Check Playwright Chromium provisioning and output dimensions/duration.
4. For publication failure, inspect artifact inventory, source markers, README marker format, and Git push result. [publish_assets.py](../publish_assets.py) validates only generated files; [publish_git.py](../publish_git.py) fetches bounded recent history and retries non-force pushes up to three times if master changed only the *other* generator's exact allowlisted paths. Owner and synthetic changes can coexist; same-kind, source, non-summary README edits, missing ancestry and stationary permission failures stop. Regenerate from latest master; never force-push or reuse stale output to bypass refusal.
5. If consumer checkout fails on a 64-character revision, inspect the actual Git object format. The reference installation uses a native public branch clone with exact triggering SHA verification (not a relaxed branch-only checkout); authenticated push is limited to publication. Do not assume SHA-1 everywhere or change upstream Action pins without review.
6. If GIFs look static on GitHub, distinguish raw GIF validity from the rendered animated-image player. Inspect visible image, native Play control, reduced-motion preference, viewport and frame changes. The browser test handles duplicate hidden images. Still SVG links are the motionless alternative; automated playback is not a human legibility check.

For source-only changes, do not manually edit generated image files. Update renderer/fixtures and regenerate affected assets. Preserve raw snapshot privacy and the automated README marker block.

## Release checklist

- Inspect current tags/releases, default branch, open PRs, exact-head CI and latest production runs. Do not infer a release from an existing markdown file.
- Verify external reference on the accepted hash-locked revision; preserve SHA-pinned examples and record the tested revision/run. Review real desktop/mobile gallery and accessibility with a human.
- Confirm MIT licence, security reporting, supported platform and source/visibility caveats. Review [draft release notes](RELEASE_NOTES_v0.1.0.md).
- With explicit owner approval, create v0.1.0 pre-release at the accepted commit using GitHub's release interface if the connected API cannot create releases. Do not use moving master as a production consumer pin or claim that release publication happened before verifying it.
- After publication, verify tag target, release page and consumer installation guidance. Keep profile installation a separate decision.

Do not enable new schedules, broaden permissions, configure secrets, modify the user's profile or publish a release simply because the roadmap mentions it.
