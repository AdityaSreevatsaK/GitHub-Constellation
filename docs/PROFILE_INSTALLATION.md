# Install the reusable GitHub Action

## Status and boundaries

The composite Action is implemented in action.yml and verified in the owner workflow, isolated workspace smoke and an independent public reference repository. It can collect an official contribution calendar and write SVG/GIF files into the calling workflow's workspace.

It does **not** commit or push files. A consumer workflow must explicitly grant contents: write and publish its own output. The owner's separate profile repository has not been modified or installed.

Any versioned releases are listed on the [releases page](https://github.com/AdityaSreevatsaK/GitHub-Constellation/releases). For a production consumer, pin uses to a reviewed full commit SHA rather than a tag or master. Update that SHA only after reviewing a new release/commit.

## Isolated consumer verification (recommended first)

Use a separate test repository, not your GitHub profile repository. A verified public reference installation is [Constellation-Consumer-Test](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test). Copy [consumer-smoke.yml](../examples/consumer-smoke.yml) to .github/workflows/constellation-smoke.yml on its default branch. The workflow is manual, uses only contents: read, and tests all SVG variants, one GIF, obsolete-variant replacement, token refusal and preservation of previous output. Download the generated-only artifact from the run to inspect it. No repository contents are committed by this workflow.

The sample references a reviewed full commit SHA rather than master. Review and update it once a newer revision has been accepted. It currently pins the PR #12 merge `4e45e5e7631d782422f98e6ea9b6dce467e652a6`, which installs Pillow 13.0.0 from the hash lock. The reference installation passed external generation, rejection, preservation and publication with the repository token on that revision in [run 51530498898](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51530498898) on 24 December 2026. It also passed on earlier revisions, which do not cover the current pin: the PR #5 merge, which predates the hash-locked GIF dependencies added in PR #6, in [run 50604403301](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/50604403301) on 20 December 2026; the PR #8 merge `02f5780b6f9df66c9930df854f1fc4e3c5bb2298` in [run 51373747277](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51373747277); the PR #9 merge `5c60ef6b5e3cc761af878cee04cdbcbd99062b32` in [run 51385368966](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51385368966), both on 23 December 2026; and the PR #10 merge `7cc8825590df18b2b2d8ad97a36cdae021ce3e24` in [run 51507866587](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51507866587) on 24 December 2026. Repeat external acceptance after each change to the reference pin. Other accounts and token scopes still require their own acceptance.

## Optional publication

For a permanent profile or repository, keep generation in a read-only job with checkout credentials disabled, upload only the validated generated files, and create a dependent publisher with contents: write. Download the artifact, enforce the exact expected inventory, validate file types and the dedicated output path, and commit only those files with a non-force push. Do not execute artifact data. Schedule the consumer workflow only after validating its manual run. The project owner and synthetic workflows provide working patterns for this split.

Embed a published asset in your own README, for example:

~~~markdown
![My GitHub Constellation](assets/constellation/comet-night.gif)
~~~

For reduced motion use assets/constellation/comet-night-still.svg. The consumer chooses where to publish the generated files.

## Action inputs and outputs

| Input | Required | Default | Supported values |
|---|---:|---|---|
| token | Yes | None | Token passed securely to the collector |
| username | No | Calling repository owner | Valid GitHub login |
| design | No | comet | comet, cartographer, starforge, all |
| theme | No | night | night, paper, both |
| output-dir | No | constellation | Dedicated relative directory containing only Constellation assets |
| gif | No | true | true or false |
| allow-user-token | No | false | true explicitly permits a non-default token; review visibility before publishing |

Outputs:

- output-dir: validated absolute output directory in the workspace.
- username: validated GitHub login used for collection.

Generation stages a complete set in a unique runner-temporary directory and removes the snapshot afterwards. A successful invocation replaces the dedicated output directory, including obsolete variants; unrelated files or symlinks cause rejection. A failed collection or render leaves prior assets unchanged. Do not run overlapping invocations for the same output directory.

Selecting all designs and both themes creates twelve SVGs and six GIFs. Selecting one design/theme creates the corresponding outputs only. GIF generation installs Python 3.11, Pillow, Playwright and Chromium; set gif: 'false' for SVG-only output.

The Action does not accept a date range or as-of input. The local collector supports --as-of, but that CLI option is not exposed as an Action input.

## Token and visibility

The token must be accepted by GitHub GraphQL for the requested user. The owner workflow has successfully used its repository GITHUB_TOKEN for the owner's API-visible calendar. This does not guarantee that every consumer's token can query every account or expose private contribution counts.

GitHub's [GraphQL documentation](https://docs.github.com/en/graphql/reference/users#contributionscollection) states that private and internal repository contributions require the optional read:user scope. The user must also enable private contribution counts in their GitHub settings. A repository GITHUB_TOKEN is not a user-authorised token with that OAuth scope, so use it for public/API-visible output only. If a consumer needs private-inclusive counts, supply an appropriately authorised user token with read:user through repository or organisation secrets and verify the result. Set allow-user-token: 'true' only after understanding that derived daily counts may be public. Never put a literal token in workflow YAML or command-line arguments.

The Action only needs to read the contribution calendar. Grant contents: write only to a separate publication job if you choose to commit generated files.

## Local CLI alternative

~~~powershell
$env:GH_TOKEN = "YOUR_TOKEN"
node collect-contributions.mjs --username YOUR_GITHUB_USERNAME --out local-output/official.json
node export.mjs --input local-output/official.json --out local-output/images --design all --theme both
py -3 export_gif.py --source local-output/images --out local-output/images
Remove-Item Env:GH_TOKEN
~~~

Keep local-output/ ignored. Never commit the raw snapshot. Node.js 20+ is sufficient for the core CLI; GIF generation additionally requires Python 3.11+, Pillow, Playwright and Chromium.

## Troubleshooting and privacy

Use the repository token by default. Never publish private-derived activity without explicit authorisation. A custom token requires the separate allow-user-token opt-in; it does not imply completeness or change the api_visible label. Rate-limit waits exceeding 30 seconds fail closed rather than retrying early. Collection retries transient failures at most twice after the first attempt. The Action does not commit or push.

## Maintenance

The owner-calendar workflow in GitHub-Constellation updates only that repository's assets and README summary. It does not publish into a consumer's profile. Scheduled GitHub Actions may run later than the configured cron time. A failed collection stops the workflow before replacing the previous committed assets.

The [MIT licence](../LICENSE) is included. Check the [releases page](https://github.com/AdityaSreevatsaK/GitHub-Constellation/releases) for versions and their notes, and pin a reviewed full commit SHA.

The hosted GIF Action supports Linux x64 / Python 3.11 with a hash-verified wheel lock. On unsupported hosted platforms use SVG-only where tested or the portable local CLI. New repositories may use a different Git object format; the public reference's native branch clone verifies the exact triggering revision. See [operations](OPERATIONS.md).
