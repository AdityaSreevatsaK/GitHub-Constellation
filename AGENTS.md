# Agent instructions: GitHub Constellation

Mandatory entry point for any human or AI agent maintaining this repository. These are durable project rules, not a frozen description of the current branch. No previous chat is required.

## 1. Establish live state before substantial work

Begin read-only. Identify the requested scope, relevant repository and authority to make changes. A substantial task includes implementation, refactoring, documentation reconciliation, debugging, dependency changes, release or deployment work.

1. Confirm repository root, remotes, default branch, current branch and exact HEAD. The expected upstream is AdityaSreevatsaK/GitHub-Constellation; historically its default is master, but verify rather than assume.
2. Inspect staged, unstaged and untracked changes. Preserve existing user work, including generated files. Never discard changes, reset, clean or force-push to obtain a tidy tree.
3. When possible fetch the remote, inspect recent commits and compare the working branch with the actual default branch. Identify automated asset-only commits separately from source changes.
4. Inspect open and recently merged PRs, issues, branch protection/rulesets if relevant, releases/tags, workflow definitions, exact-head CI runs and latest operational runs. Read failing step logs rather than guessing. Recheck remote heads before writes, merges or publication.
5. Read the current source, configuration, fixtures, tests and relevant docs. Check dependency files and artifact inventories. Locate the existing implementation before proposing a replacement.
6. Classify each relevant capability: **implemented and verified** (evidence for the stated revision/scope), **implemented but unverified**, **partial**, **planned**, or **deprecated**. Explicitly identify unknowns. Do not treat a passing unit test as proof of live operation, a workflow file as proof of a run, or an old PR as proof of current deployment.
7. Reconcile conflicts, then implement the smallest coherent change. Update stale documentation in the same change.

Local inspection example (adjust default branch name after verification):

~~~powershell
git rev-parse --show-toplevel
git remote -v
git branch -vv
git rev-parse HEAD
git status --short --branch
git diff
git diff --cached
git ls-files --others --exclude-standard
git fetch origin --prune
git log -12 --oneline --decorate
git diff --stat origin/master...HEAD
git log -5 --stat
~~~

For API/connector-only sessions, inspect branch refs, commit/tree, compare results, file contents and workflow runs through the available interface. Do not claim to have checked the user's local working tree. State unavailable evidence or permissions. Do not invent a clean working tree, a tag, a successful test, an enabled schedule or a future action.

**Evidence hierarchy:** current source/configuration establishes intended behaviour; tests and exact-revision execution establish observed behaviour; Git history explains changes; documentation and old discussions provide context. Resolve discrepancies explicitly. A failed newer run outweighs a previous success for the affected behaviour. Historical notes are not a live backlog.

## 2. Documentation navigation and ownership

| Document | Authoritative scope |
|---|---|
| [README](README.md) | Public overview, gallery, quick start and automated snapshot summary |
| [Architecture](docs/ARCHITECTURE.md) | Components, workflows, interfaces and invariants |
| [Data contract](docs/DATA_CONTRACT.md), [data sources](docs/DATA_SOURCES.md) | Schemas, provenance, validation and visibility |
| [Development](docs/DEVELOPMENT.md), [testing](docs/TESTING.md) | Setup, commands, test boundaries and dated evidence |
| [Operations](docs/OPERATIONS.md) | Refresh, publication, troubleshooting and release procedure |
| [Installation](docs/PROFILE_INSTALLATION.md) | Action consumer guidance |
| [Migration](docs/MIGRATION.md) | Historical vision, decisions and failures; not current status |
| [Roadmap](docs/ROADMAP.md) | Single current-state and outstanding-work register |
| [Security](SECURITY.md), [contributing](CONTRIBUTING.md) | Privacy, reporting and contribution policy |

Read the relevant source and tests alongside these docs. The old [agent workplan](docs/AGENT_WORKPLAN.md) is superseded. Use the roadmap for priorities. Do not duplicate changing totals or maintain competing backlogs.

## 3. Product and data invariants

Build original, recognisable, profile-ready GitHub contribution-calendar artwork. The calendar is the subject, not a decorative starfield. Preserve the 53-week × seven-day Sunday-first grid, one star per active date and matching date positions across all designs/themes.

- **Comet Streaks:** motion only across truly consecutive active dates; singletons remain stars; no false diagonal over week boundaries.
- **Celestial Cartographer:** small observatory outside the grid reveals source-backed dates chronologically.
- **Starforge:** bounded sparks travel to their true destination cells; particle limits must not remove active dates.
- Keep night/paper themes, 16-second motion, useful final frames, accessible SVG labels, keyboard inspection and still alternatives. Native GIFs cannot themselves honour browser reduced-motion preferences; provide still links and respect the gallery's reduced-motion settings.
- Preserve v1 mixed recorded activity units versus v2 official daily contribution counts/levels. The checked-in v1 samples are synthetic; blank v1 dates do not prove zero contribution. No invented events, repository names or shifted dates.
- Official values are API-visible, not certified private-inclusive. Never replace failed official collection with synthetic or partial output.

The project belongs to the wider GitHub Visualisations Lab, but is independently maintained. Do not modify Studio, other visualisation repositories, the coordination repository, the public consumer or the owner's actual profile without task-specific authority.

## 4. Engineering and security

Core Node ESM renderer uses built-ins, no npm installation. See architecture for the module map. Local Node 20+ and Python 3.11+ are documented; hosted Node 22 / CPython 3.11 / Ubuntu x64 GIF builds use the committed Python wheel hash lock. Keep portable local pins separate. Browser/OS dependencies are not covered by the Python lock. Do not silently broaden supported platforms.

Use the repository token by default; custom tokens require explicit consent and may expose private-derived daily counts. Never commit tokens, raw snapshots, credentials or private repository identities. Keep local-output and private-data ignored. Do not log authentication headers or raw GraphQL errors. No paid APIs, trackers, remote fonts or runtime CDNs without explicit approval.

The Action only writes a dedicated output directory in the caller workspace. Reject unsafe paths, symlinks, unexpected contents and invalid options. Stage complete output before replacement, preserve prior assets on failure and avoid concurrent writes to the same directory. The Action is not a security sandbox for arbitrary caller code.

Separate read-only generation from write-enabled publication. Transfer only validated generated assets, never execute artifacts, keep allowlists and README marker protection. Use bounded non-force recovery for disjoint publisher races; fail closed for source/same-kind changes. See operations for recovery.

## 5. Implementation and validation workflow

1. Select a focused feature branch from the verified base; do not overwrite unrelated commits. Keep changes reviewable. Use existing modules and tests instead of parallel implementations.
2. Add regression coverage for changed behaviour. Run the applicable commands in [DEVELOPMENT](docs/DEVELOPMENT.md) and [TESTING](docs/TESTING.md); preserve deterministic SVG output unless visual changes are intended. Run the full quality gate for substantial changes.
3. For workflows, inspect the exact-head push/PR checks, relevant integration jobs, and post-merge operational runs. For dependency changes, verify the hash-locked Action in an independent consumer, not only local tests. For visual changes, inspect actual rendered README evidence and human legibility where required. Reconcile latest master if automated refresh advances it.
4. Update the appropriate authoritative documents, links and dated evidence in the same PR. Preserve the automated README summary block and bot-generated assets unless the task explicitly changes their generator. Move superseded decisions into migration history; do not rewrite failures as successes.
5. Do not merge, publish tags/releases, change repository settings, force-push or modify the separate profile without explicit authorisation. No release tag should be inferred from a draft release-note file. A new run being queued is not completion.
6. Report concrete changed files, branch/commit/PR, evidence, tests actually run (local versus Actions), skipped checks, current limitations, owner actions and next priorities. If an action is unavailable, state the blocker and finish independent work; do not promise background execution.

Documentation-only changes still require checking relative links, commands against source, status claims against live evidence and preservation of the generated summary. Update the roadmap's audit date only after actual inspection.

## 6. Standing coordination responsibility

At the start of substantial work, consult the owner's authorised private engineering coordination register for the current assignment, dependencies, overlap and relevant handover, if accessible. Reconcile it with live source evidence; it is not a source-code or release authority.

After every material change (architecture, contract, dependency, CI/publication result, incident resolution, milestone, blocker or release), the assigned agent must synchronise the relevant coordination records before closing the task. Record the observed source revision, PR and CI links, verification scope, consumer compatibility, remaining risks and next action. Read the register's current rules and schema first, preserve other agents' changes, and use its normal reviewed update procedure. Routine generated-image refreshes alone do not require a curated record update.

Keep private coordination details, credentials, internal policies and restricted links out of this public repository, its PRs and workflow logs. Synchronisation does not confer cross-repository access or authorise unrelated changes. If access or publication is blocked, report the exact blocker and the outstanding synchronisation; never claim it occurred. This is a task-completion responsibility, not a background monitoring service.

## 7. Actions housekeeping and zero-cost operation

At substantial task start and closure, inspect relevant workflow definitions, run history, artefact sizes/expiry, caches, concurrency, and active PR/deployment dependencies. Preserve required checks, in-flight handoffs, rollback data and release/incident evidence. Keep existing run history when linked by documentation or needed for audit; remove only demonstrably obsolete resources with owner-authorised scope and actual verification. Never delete a workflow just because it is infrequently used.

Prefer no upload for routine tests; 1 day for disposable CI artefacts and same-run publication handoffs whose durable outputs are in Git; 7 days for diagnostics/deployment evidence, longer only with documented justification. Do not cache dependencies by default; justify measured savings, key scope and eviction. Avoid duplicate branch/PR builds; cancel superseded PR checks, not an active publisher. Do not weaken tests, hash integrity, least privilege or auditability to save storage.

Use the [operations runbook](docs/OPERATIONS.md) and reviewed housekeeping manifest for narrowly scoped deletion. Default to audit, check exact IDs, status and current dependency before apply, record confirmed reclaimed bytes and unknowns. Never count expiry or failed deletes as confirmed reclamation. No paid runners, paid storage, budget increases, new secrets or routine cleanup cron. Synchronise material housekeeping outcomes with the authorised private coordination register.
