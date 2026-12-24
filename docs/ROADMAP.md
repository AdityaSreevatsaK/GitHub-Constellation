# Roadmap and evidence-based project state

**Audit:** 24 December 2026, at master 18fe170603385c65d5391ef60684a882a85bb022. The latest Action code change is the PR #10 merge at 7cc8825590df18b2b2d8ad97a36cdae021ce3e24; later commits change only generated images, documentation, the consumer example and the live gallery test. The previous audit was on 20 December 2026, following the PR #6 merge at 50cfd06218f6d014657236554a09751a82900e8e. This is a dated baseline; inspect current Git and Actions before using it. The README is the sole source of changing owner totals.

## Implemented and verified

| Capability | Verified scope / evidence |
|---|---|
| Three designs, two themes, shared 371-cell model | Core regression, browser and deterministic SVG checks; [PR #6 CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670252), [PR #9 CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51380477437) |
| v1 synthetic fixtures and v2 official collector | Offline validation and live owner GraphQL; no live event-sample collector |
| Owner refresh and split publication | [Owner run 50600623415](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623415), [synthetic run 50600623518](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623518); owner retried after the synthetic publisher advanced master. Scheduled owner refreshes passed on 21, 22 and 23 December: [50767624633](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50767624633), [51019298894](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51019298894), [51291605879](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51291605879) |
| Reusable Action staging, consent and failure preservation | Isolated workspace smoke: [PR #6](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670284), [PR #9](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51380477669) |
| Independent public consumer, hash-locked since 23 December | [Run 51507866587](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51507866587) on 24 December, pinned to the PR #10 merge 7cc8825590df18b2b2d8ad97a36cdae021ce3e24, with Pillow 13.0.0. Earlier runs: [51385368966](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51385368966) on 23 December, pinned to the PR #9 merge 5c60ef6b5e3cc761af878cee04cdbcbd99062b32, [51373747277](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51373747277) on 23 December, pinned to the PR #8 merge 02f5780b6f9df66c9930df854f1fc4e3c5bb2298, and [50604403301](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/50604403301) on 20 December, pinned to PR #5. Each published 12 SVGs and six GIFs. The consumer README has shown the six animated SVGs instead of GIFs since 24 December |
| Live GitHub README playback of GIFs | [Run 50605670240](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670240), 12/12 observed motion checks in the external README; 720px desktop and 324px mobile image widths. Later runs also passed 12/12: [50608282197](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50608282197) on 20 December, and [51422834666](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51422834666) on 23 December after the consumer published the PR #9 images |
| Live GitHub README playback of animated SVGs | [Run 51508644949](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51508644949) on 24 December at commit 9937dd40ced6e27d71801840c8a0412da1805c21, 12/12 observed motion checks in the external README after the consumer published the PR #10 images; 1200x390 SVGs, about 838px desktop and 324px mobile image widths |
| Hosted Python wheel integrity | PR #6 quality gates and isolated Action smoke passed with Linux x64 / CPython 3.11 hash lock; versions unchanged |
| PR #6 production validation | [Master CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008129), [owner refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008049), [synthetic publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008026) all passed |
| Bolder Comet Streaks motion (PR #9) | Merged 23 December at 5c60ef6b5e3cc761af878cee04cdbcbd99062b32. [Master CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382213948), [owner refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382214071) and [synthetic publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382214108) all passed |
| Pillow 13.0.0 upgrade (PR #10) | Merged 23 December at 7cc8825590df18b2b2d8ad97a36cdae021ce3e24. [Master CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424322232), [owner refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424321984) and [synthetic publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424322039) all passed. 43 of 44 Dependabot alerts were fixed |
| Animated SVG gallery check and 24 December evidence (PR #11) | Merged 24 December at 18fe170603385c65d5391ef60684a882a85bb022. [Master CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51509368454) passed, as did the [live gallery check](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51509074405) at the PR head dc46941 |
| MIT licence | Published in repository via PR #4 |

The first post-PR #4 owner publication failed from concurrent master movement; subsequent scheduled refreshes passed. PR #5 corrected that race and production logs verified the retry. See [migration history](MIGRATION.md) and [testing](TESTING.md) for historical evidence.

## Partial, planned and not guaranteed

| Capability | State / boundary |
|---|---|
| Human visual acceptance | Partial: automated GIF and SVG playback passed; human review of labels, contrast and narrow-width legibility remains |
| Python dependency security | Partial: Pillow 12.3.0 had 44 open Dependabot alerts (5 critical, 24 high, 15 medium). The PR #10 upgrade to 13.0.0 fixed 43. Only alert #44, CVE-2026-137940 (medium), remains open: it affects ImageMath, which this project does not use, and has no released fix |
| Token/identity coverage | Repository token and invalid-token refusal verified; other accounts, permission/rate-limit live cases and private-inclusive visibility are not certified |
| Versioned public release | No Git tag existed at the audit. [v0.1.0 notes](RELEASE_NOTES_v0.1.0.md) are prepared; publication needs explicit owner approval. See the [releases page](https://github.com/AdityaSreevatsaK/GitHub-Constellation/releases) for the current state |
| Consumer scheduled refresh | Not enabled at audit; reference workflow is manual and relevant push-triggered |
| Owner profile installation | Not implemented; separate explicit decision |
| Live v1 collector / arbitrary date range / Action as-of input | Not implemented; local official CLI supports as-of only |
| Full supply-chain reproducibility | Partial: pinned Actions and hosted Python wheel hashes; OS/browser packages and portable local environments not fully hash-locked |

HUMAN VISUAL REVIEW: PENDING OWNER FINDINGS

## Priorities (in order)

1. Human review of actual public README in desktop/mobile light/dark presentation, including the still alternatives for reduced motion; preserve all three mechanics and date-grid clarity. Attach dated observations or screenshots. Automated motion evidence is not a human legibility judgement.
2. Review release notes, current tags/releases, licence and security path. If the accepted revision changes Action code after 7cc8825, update the independent consumer pin and rerun it first. Obtain explicit release approval and publish v0.1.0 pre-release at the accepted SHA. See [operations](OPERATIONS.md).
3. Keep CVE-2026-137940 under review and upgrade Pillow once a fix is released. Then update the external reference pin and the [consumer example](../examples/consumer-smoke.yml), and repeat external acceptance.
4. Optional: enable consumer daily refresh only with agreement and after acceptance; improve mobile labels, reduce unnecessary browser provisioning, review Node-runtime deprecation notices for pinned Actions. Broaden platform and token coverage only with evidence and tests.
5. Consider a configurable Action as-of input, restricted-contribution indicator or additional features only if useful and compatible with the data contract. Avoid adding an unrelated dashboard or duplicating Studio experiments.

## Deprecated

Early radial/clustered/calendar-atlas/calendar-trails layouts, Studio draft migration PR and original agent workplan are historical. See [migration](MIGRATION.md). Do not resurrect them as active implementation or pending tasks.

Update this register when verified state changes. Record the revision, date and run links, and distinguish unresolved tests from confirmed defects. Do not copy account totals into this file.

Actions cost-control and housekeeping policy: see [operations](OPERATIONS.md#actions-storage-and-cost-housekeeping). Review actual run and storage evidence after material workflow changes; no paid resources or broad deletion. No obsolete active workflow identified in the 20 December audit.
