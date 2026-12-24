# Testing and verification

See [development](DEVELOPMENT.md) for setup and local commands. The executable workflow files are authoritative; verify their current contents before reporting results.

| Suite | Coverage |
|---|---|
| tests/test_engine.mjs | v1/v2 parsing, 371 cells, date boundaries, validation, deduplication, intensity and deterministic SVG |
| tests/test_motion.mjs | Comet adjacency/week wrap, design distinction, timing, stills and reduced-motion coverage |
| tests/test_official.mjs | GraphQL windows, response identity/coverage, validation, retries and rate limits |
| tests/test_action.mjs | Invalid flags/identity, token consent, unsafe paths, symlinks, inventory and staged replacement |
| tests/test_readme.mjs | Official-only summary, counts/timestamp and marker safety |
| tests/test_gif.py | 16-second loop, malformed frames, coalescing, dimensions and motion |
| tests/test_publish_assets.py | Exact artifact inventory, malformed/missing files, symlinks, README summary boundaries |
| tests/test_publish_git.py | Real local Git remotes: disjoint concurrent refresh, same-kind/source conflict refusal and push-time retry |
| tests/test_actions_housekeeping.py | Manifest/protected IDs, exact completed-run eligibility, dry-run and validation before deletion |
| tests/browser_smoke.py | Offline synthetic gallery at 390px and 1280px, designs/themes, compare, pause, keyboard focus and overflow |
| tests/github_gallery_smoke.py | Live external GitHub README: each design's animated SVG, visibility, frame changes, 1200×390 dimensions and fallback links |

## Quality gate and reproducibility

~~~powershell
node --test tests/test_engine.mjs tests/test_motion.mjs tests/test_official.mjs tests/test_action.mjs tests/test_readme.mjs
py -3 -m unittest tests/test_gif.py tests/test_publish_assets.py tests/test_publish_git.py tests/test_actions_housekeeping.py -v
py -3 tests/browser_smoke.py
node export.mjs
node export.mjs --input fixtures/streak-demo.json --out assets/stress --label "SYNTHETIC STREAK STRESS TEST"
git diff --exit-code -- 'assets/*.svg' 'assets/stress/*.svg'
~~~

The Node suite has no npm dependencies. Python setup is in development; hosted CI uses the Linux x64 wheel hash lock. Publisher tests need Git. Do not require personal credentials for offline tests.

CI checks 24 synthetic SVGs (root and stress) separately from 12 official SVGs. The owner pipeline validates six official 720×234 GIFs, multiple frames, exactly 16,000ms and provenance; synthetic generation separately checks six stress GIFs. Full official generation has 18 image assets; owner publication additionally carries the README (19 files). Do not recursively count all SVGs as synthetic.

## Integration and operational evidence (audited 24 December 2026)

| Check | Evidence / scope |
|---|---|
| Initial migration baseline | [44329856067](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/44329856067), 18 Nov; historical test counts must not be used as current counts |
| PR #4 quality + smoke | [48377718673](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/48377718673), [48377718535](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/48377718535) |
| PR #5 production race recovery | [50600623415](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623415), [50600623518](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50600623518); both succeeded, owner logged compatible change and retry |
| External consumer acceptance, 20 December (PR #5 pin) | [50604403301](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/50604403301); separate repo, read-only token, all variants, obsolete replacement, invalid token opt-in/refusal, checksums unchanged on failure, independent publication |
| PR #6 exact-head quality and lock | [50605670252](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670252), [50605670284](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670284), commit 2de9c6c39ed12e4763a4c1739ae135e718fb8844 |
| PR #6 post-merge production | [50606008129](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008129), [50606008049](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008049), [50606008026](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50606008026); quality gate and both split publishers passed |
| PR #8 exact-head quality and smoke | [50608282232](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50608282232), [50608282186](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50608282186), commit 9fcb69d8842c425dd310ccfc36f4c69925dbd545 |
| PR #9 exact-head quality and smoke | [51380477437](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51380477437), [51380477669](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51380477669), commit d573889eab599dbfec8a7855e9aa2bac1727db01 |
| PR #9 post-merge production, 23 December | [51382213948](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382213948), [51382214071](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382214071), [51382214108](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51382214108); quality gate and both split publishers passed at 5c60ef6b5e3cc761af878cee04cdbcbd99062b32 |
| PR #10 exact-head quality and smoke | [51422834887](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51422834887), [51422834935](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51422834935), commit 8e35fce6ece4c294e00d3bed9fb90c135eec0ac6 |
| PR #10 post-merge production, 23 December | [51424322232](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424322232), [51424321984](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424321984), [51424322039](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424322039); quality gate and both split publishers passed at 7cc8825590df18b2b2d8ad97a36cdae021ce3e24 |
| PR #12 exact-head quality and smoke | [51519236772](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51519236772), [51519236712](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51519236712), commit 411c98110a4d33cb90c9cac6d15b034d5648228e; Node 55/55, Python 21/21, offline browser smoke and isolated Action smoke passed |
| PR #12 post-merge production, 24 December | [51520483855](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483855), [51520483914](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483914), [51520483870](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483870); quality gate and both split publishers passed at 4e45e5e7631d782422f98e6ea9b6dce467e652a6 |
| Activity levels in the published owner images, 24 December | Checked at master 2e12481ddef9e76ec9dd646017789ee35db14fcd: 2025-12-26 (2 contributions) moved from the fourth tier to the first. The fourth tier holds only 2026-12-17 (1,374), 2026-12-15 (1,049), 2026-12-20 (869) and 2026-12-21 (845), the four supernova days. This supports, but does not prove, the inference that GitHub grades levels relative to the requested range |
| Scheduled owner refreshes, 21 to 23 December | [50767624633](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50767624633), [51019298894](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51019298894), [51291605879](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51291605879) |
| External consumer acceptance, 23 December | [51373747277](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51373747277) pinned to the PR #8 merge 02f5780b6f9df66c9930df854f1fc4e3c5bb2298; [51385368966](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51385368966) pinned to the PR #9 merge 5c60ef6b5e3cc761af878cee04cdbcbd99062b32. Both passed the same generation, refusal, preservation and publication checks with the hash-locked Action |
| External consumer acceptance, 24 December (PR #10 pin) | [51507866587](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51507866587) pinned to the PR #10 merge 7cc8825590df18b2b2d8ad97a36cdae021ce3e24; Pillow 13.0.0 installed from the hash lock. SVG-only and GIF generation, stale-variant replacement, both invalid-token refusals, preservation of prior output, the full 18-image check and publication passed |
| External consumer acceptance, 24 December (PR #12 pin) | [51530498898](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51530498898) pinned to the PR #12 merge 4e45e5e7631d782422f98e6ea9b6dce467e652a6; Pillow 13.0.0 installed from the hash lock. SVG-only and GIF generation, stale-variant replacement, both invalid-token refusals, preservation of prior output, the full 18-image check and publication passed |
| Live GitHub gallery, GIFs | [50605670240](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670240); six GIFs at 1280/light and 390/dark, all 12 passed, rendered widths 720/324px, changing pixels, three still links per theme; [evidence artifact](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50605670240/artifacts/17358231184) (retention limited). Later runs also passed all 12: [50608282197](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/50608282197) on 20 December at the PR #8 head, and [51422834666](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51422834666) on 23 December at commit 8e35fce6ece4c294e00d3bed9fb90c135eec0ac6, after the consumer published the PR #9 images |
| Live GitHub gallery, animated SVGs, 24 December (PR #10 images) | [51508644949](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51508644949) at commit 9937dd40ced6e27d71801840c8a0412da1805c21, after the consumer published the PR #10 images; six 1200×390 SVGs at 1280/light and 390/dark, all 12 passed, rendered widths about 838/324px, changing pixels, three still links per theme; [evidence artifact](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51508644949/artifacts/17736624114) (retention limited). Covers the PR #10 images only |
| Live GitHub gallery, animated SVGs, 24 December (PR #12 images) | [51530979265](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51530979265) at master 2e12481ddef9e76ec9dd646017789ee35db14fcd, after the consumer published the PR #12 images; six 1200×390 SVGs at 1280/light and 390/dark, all 12 passed, rendered widths about 838/324px, changing pixels, three still links per theme; [evidence artifact](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51530979265/artifacts/17745826864) (retention limited) |

The isolated-workspace smoke uses this source repo's token; the external consumer uses a separate repository token. The live browser test expects the consumer README to show the animated SVGs, so it does not cover GIF playback. The GIF gallery runs above used an earlier version that checked 720×234 GIFs. The test does not bypass the rendered README or merely check raw file bytes.

## What is not proved

- Automated frame differences are evidence of observed playback at tested viewport/theme combinations, not human judgement of legibility, accessibility or all browser behaviours. Native GIFs do not automatically honour reduced-motion; verify still links.
- Live API success for one account/token does not certify every account, private contribution completeness or live rate limits. The offline tests simulate error paths.
- A passing PR does not establish post-merge scheduled operation. Verify exact revision, workflow event, job conclusions, published commit and inventory. Generated commits may not trigger downstream CI.
- A wheel hash lock covers Python packages for the declared platform, not browser/OS binaries or all local environments.

Never report skipped checks as passed. For failures and recovery see [operations](OPERATIONS.md); for historical failures see [migration](MIGRATION.md).
