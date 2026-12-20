# Roadmap and evidence-based project state

**Audit:** 20 December 2026, following PR #6 merge at 50cfd06218f6d014657236554a09751a82900e8e. This is a dated baseline; inspect current Git and Actions before using it. The README is the sole source of changing owner totals.

## Implemented and verified

| Capability | Verified scope / evidence |
|---|---|
| Three designs, two themes, shared 371-cell model | Core regression, browser and deterministic SVG checks; [PR #6 CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670252) |
| v1 synthetic fixtures and v2 official collector | Offline validation and live owner GraphQL; no live event-sample collector |
| Owner refresh and split publication | [Owner run 50600623415](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623415), [synthetic run 50600623518](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623518); owner retried after the synthetic publisher advanced master |
| Reusable Action staging, consent and failure preservation | [Isolated workspace smoke](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670284) |
| Independent public consumer | [Run 50604403301](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/50604403301), pinned to PR #5; 12 SVGs and six GIFs published |
| Live GitHub README playback | [Run 50605670240](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670240), 12/12 observed motion checks in the external README; 720px desktop and 324px mobile image widths |
| Hosted Python wheel integrity | PR #6 quality gates and isolated Action smoke passed with Linux x64 / CPython 3.11 hash lock; versions unchanged |
| PR #6 production validation | [Master CI](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008129), [owner refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008049), [synthetic publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008026) all passed |
| MIT licence | Published in repository via PR #4 |

The first post-PR #4 owner publication failed from concurrent master movement; subsequent scheduled refreshes passed. PR #5 corrected that race and production logs verified the retry. See [migration history](MIGRATION.md) and [testing](TESTING.md) for historical evidence.

## Partial, planned and not guaranteed

| Capability | State / boundary |
|---|---|
| Human visual acceptance | Partial: automated playback passed; human review of labels, contrast and narrow-width legibility remains |
| Hash-locked external consumer | Partial: PR #6 isolated Action passed; external reference still uses PR #5 at this audit; update to reviewed PR #6-or-later SHA and rerun |
| Token/identity coverage | Repository token and invalid-token refusal verified; other accounts, permission/rate-limit live cases and private-inclusive visibility are not certified |
| Versioned public release | Planned: draft [v0.1.0 notes](RELEASE_NOTES_v0.1.0.md); no published release/tag verified at audit |
| Consumer scheduled refresh | Not enabled at audit; reference workflow is manual and relevant push-triggered |
| Owner profile installation | Not implemented; separate explicit decision |
| Live v1 collector / arbitrary date range / Action as-of input | Not implemented; local official CLI supports as-of only |
| Full supply-chain reproducibility | Partial: pinned Actions and hosted Python wheel hashes; OS/browser packages and portable local environments not fully hash-locked |

## Priorities (in order)

1. Pin the external reference installation to the accepted hash-locked revision. Verify all 18 assets and negative tests again.
2. Human review of actual public README in desktop/mobile light/dark presentation; preserve all three mechanics and date-grid clarity. Attach dated observations or screenshots. Automated motion evidence is not a human legibility judgement.
3. Review release notes, current tags/releases, licence and security path. Obtain explicit release approval and publish v0.1.0 pre-release at the accepted SHA. See [operations](OPERATIONS.md).
4. Optional: enable consumer daily refresh only with agreement and after acceptance; improve mobile labels, reduce unnecessary browser provisioning, review Node-runtime deprecation notices for pinned Actions. Broaden platform and token coverage only with evidence and tests.
5. Consider a configurable Action as-of input, restricted-contribution indicator or additional features only if useful and compatible with the data contract. Avoid adding an unrelated dashboard or duplicating Studio experiments.

## Deprecated

Early radial/clustered/calendar-atlas/calendar-trails layouts, Studio draft migration PR and original agent workplan are historical. See [migration](MIGRATION.md). Do not resurrect them as active implementation or pending tasks.

Update this register when verified state changes. Record the revision, date and run links, and distinguish unresolved tests from confirmed defects. Do not copy account totals into this file.

Actions cost-control and housekeeping policy: see [operations](OPERATIONS.md#actions-storage-and-cost-housekeeping). Review actual run and storage evidence after material workflow changes; no paid resources or broad deletion. No obsolete active workflow identified in the 20 December audit.
