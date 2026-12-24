# GitHub Constellation v0.1.0 (pre-release)

GitHub Constellation turns a year of GitHub contributions into animated star maps for a README. It keeps the familiar calendar of 53 weeks by seven days, with one star for each active date. This is the first pre-release, so inputs and output may change before a stable version.

## What is included

- **Three designs:** Comet Streaks, Celestial Cartographer and Starforge, each in night and paper themes.
- **Three formats:** animated SVGs, still SVGs and 16-second GIFs.
- **A reusable GitHub Action** that writes the images to a dedicated folder in your workflow's workspace. It does not commit or push anything.
- **Official data:** daily counts come from GitHub's GraphQL contribution calendar. If collection fails, the Action stops and does not substitute sample data.
- **Safe replacement:** a complete set of images is prepared before your existing ones are replaced. If collection or rendering fails, the existing images are left unchanged.
- **Token consent:** any token other than the workflow's own is refused unless you set `allow-user-token: 'true'`.
- **Locked GIF dependencies:** Pillow 13.0.0 and the other Python packages are installed from a list of verified hashes.
- **MIT licence.**

## Installation

Follow the [installation guide](https://github.com/AdityaSreevatsaK/GitHub-Constellation/blob/master/docs/PROFILE_INSTALLATION.md) and try the Action in a separate test repository first. [Constellation-Consumer-Test](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test) is a working example.

Pin the Action to a full commit SHA that you have reviewed, not to a branch or tag. The revision tested in the independent repository is:

~~~yaml
uses: AdityaSreevatsaK/GitHub-Constellation@7cc8825590df18b2b2d8ad97a36cdae021ce3e24
~~~

The Action code in v0.1.0 is unchanged from that revision. Later changes affect only documentation, generated images, the example workflow and a test.

## Supported platform

GIF output is supported on Linux x64 GitHub-hosted Ubuntu runners, using Python 3.11. The Action stops with an error if GIFs are requested on another platform. SVG output does not need Python, but the Action has been tested only on Ubuntu.

## What was tested

| Check | What it covers |
|---|---|
| [Quality gate](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51509368454) at `18fe170` | Rendering, data validation, Action safety, GIF and publishing tests, an offline browser check of the sample gallery, and reproducible sample SVGs |
| [Independent repository](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51507866587), pinned to `7cc8825` | All 12 SVGs and six GIFs generated and published using the repository's own token, refusal of an invalid token, and existing images kept after a failure |
| [Live playback](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51508644949) at `9937dd4` | The six animated SVGs in that repository's README on GitHub, at a desktop width in light mode and a mobile width in dark mode; motion seen in all 12 cases |
| Owner [calendar refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424321984) and [sample GIF publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51424322039) at `7cc8825` | This repository's own images generated and published with Pillow 13.0.0 |

The playback check detects movement. It does not judge legibility, contrast or labels.

HUMAN VISUAL REVIEW: PENDING OWNER FINDINGS

## Known limitations

- **Private contributions:** counts are those the GitHub API shows to the token in use. They are not certified to include private contributions.
- **Accounts and tokens:** other accounts, custom tokens and other token scopes have not been verified.
- **Reduced motion:** GIFs cannot respond to a reduced-motion setting. Link to the still SVGs as the motionless alternative.
- **Open Pillow advisory:** as of 24 December 2026, CVE-2026-137940 (Dependabot alert #44, medium severity) had no released fix. It affects Pillow's ImageMath module, which this project does not use.
- **Outside the hash lock:** the browser used to make GIFs and the operating system packages are not covered. Neither are local installations.
