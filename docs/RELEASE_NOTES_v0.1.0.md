# GitHub Constellation v0.1.0 (pre-release)

GitHub Constellation turns a year of GitHub contributions into animated star maps for a README. It keeps the familiar calendar of 53 weeks by seven days, with one star for each active date. This is the first pre-release, so inputs and output may change before a stable version.

## What is included

**Three designs**, each in night and paper themes:

- **Comet Streaks:** comets fly along runs of consecutive active days.
- **Celestial Cartographer:** a scan beam crosses the year while a telescope follows it, and each active date flashes as it is charted.
- **Starforge:** sparks fly in volleys from a pulsing forge and land on active dates.

**What the stars show:**

- **Star size** follows the day's real contribution count. Tile colour follows GitHub's own activity level.
- **Supernova days:** the biggest days of the year burst open and settle as large gold stars. A day qualifies with at least half of the best day's count and at least 10 contributions, up to five days.
- **Best-day label:** the best supernova day is labelled with its count and date.

**Output and safety:**

- **Three formats:** animated SVGs, still SVGs and 16-second GIFs with up to 256 colours.
- **A reusable GitHub Action** that writes the images to a dedicated folder in your workflow's workspace. It does not commit or push anything.
- **Official data:** daily counts come from GitHub's GraphQL contribution calendar. If collection fails, the Action stops and does not substitute sample data.
- **Safe replacement:** a complete set of images is prepared before your existing ones are replaced. If collection or rendering fails, the existing images are left unchanged.
- **Token consent:** any token other than the workflow's own is refused unless you set `allow-user-token: 'true'`.
- **Locked GIF dependencies:** Pillow 13.0.0 and the other Python packages are installed from a list of verified hashes.
- **MIT licence.**

## Installation

Follow the [installation guide](https://github.com/AdityaSreevatsaK/GitHub-Constellation/blob/master/docs/PROFILE_INSTALLATION.md) and try the Action in a separate test repository first. [Constellation-Consumer-Test](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test) is a working example.

Pin the Action to a full commit SHA that you have reviewed, not to a branch or tag. The reviewed revision for v0.1.0 is:

~~~yaml
uses: AdityaSreevatsaK/GitHub-Constellation@4e45e5e7631d782422f98e6ea9b6dce467e652a6
~~~

The Action code in v0.1.0 is unchanged from that revision. Later changes affect only documentation, generated images and the example workflow.

## Supported platform

GIF output is supported on Linux x64 GitHub-hosted Ubuntu runners, using Python 3.11. The Action stops with an error if GIFs are requested on another platform. SVG output does not need Python, but the Action has been tested only on Ubuntu.

## What was tested

All results are from 24 December 2026.

| Check | What it covers | Result |
|---|---|---|
| [Quality gate](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483855) at `4e45e5e` | Rendering, data validation, Action safety, GIF and publishing tests, an offline browser check of the sample gallery, and reproducible sample SVGs | Passed |
| [Isolated Action check](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51519236712) at `411c981`, whose files are identical to `4e45e5e` | All 12 SVGs and one GIF generated in a clean workspace, refusal of an invalid token, and existing images kept after a failure | Passed |
| Owner [calendar refresh](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483914) and [sample GIF publication](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51520483870) at `4e45e5e` | This repository's own images generated and published | Passed |
| [Independent repository](https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test/actions/runs/51530498898), pinned to `4e45e5e` | All 12 SVGs and six GIFs generated and published using the repository's own token, refusal of an invalid token, and existing images kept after a failure | Passed |
| Automated [live playback check](https://github.com/AdityaSreevatsaK/GitHub-Constellation/actions/runs/51530979265) on GitHub | Movement of the six animated SVGs in the independent repository's README, after the run above published them, at a desktop width in light mode and a mobile width in dark mode | Passed |

The playback check detects movement. It does not judge legibility, contrast or labels.

**Human visual review (partial):** on 24 December 2026 the owner looked at the independent repository's README on a desktop, in the light theme, using Microsoft Edge on Windows. The owner's words were: "I can see all of it. they look good". The desktop dark theme, mobile views in either theme and the still image links were not checked.

## Known limitations

**Images:**

- **Narrow screens:** small text, including the best-day label, is not readable when an image is shown 324 pixels wide, as on a phone. This was measured during development and is not part of the human visual review. The owner has accepted it for this pre-release.
- **Busy weeks:** Celestial Cartographer's rings overlap when many nearby days are active.
- **Starforge labels:** sparks briefly cross labels in flight.
- **GIF motion:** GIFs run at two frames per second, so they show fewer frames of each burst than the animated SVGs.
- **GIF playback on GitHub:** live playback of the current GIFs has not been checked, because the live check covers only the animated SVGs. The GIFs did pass their checks for dimensions, frames and 16-second duration when they were generated.
- **Reduced motion:** GIFs cannot respond to a reduced-motion setting. Link to the still SVGs as the motionless alternative.

**Data:**

- **Activity levels:** GitHub appears to grade levels relative to the date range requested. The year is collected in two overlapping requests, so levels at the two ends of the year may still be graded on slightly different scales. Daily counts and star sizes are not affected.
- **Private contributions:** counts are those the GitHub API shows to the token in use. They are not certified to include private contributions.
- **Accounts and tokens:** other accounts, custom tokens and other token scopes have not been verified.

**Dependencies:**

- **Open Pillow advisory:** as of 24 December 2026, CVE-2026-137940 (Dependabot alert #44, medium severity) had no released fix. It affects Pillow's ImageMath module, which this project does not use.
- **Outside the hash lock:** the browser used to make GIFs and the operating system packages are not covered. Neither are local installations.
