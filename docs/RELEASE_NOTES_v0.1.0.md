# v0.1.0 pre-release candidate

This is a draft release note, not a published tag or release.

## Included
- Three distinct calendar animation designs with night/paper themes, native 16-second GIFs and still SVG alternatives.
- Official API-visible GraphQL calendar and distinct synthetic examples.
- Reusable composite Action with input validation, bounded collection retries, safe staging and opt-in custom tokens.
- Daily owner refresh, read-only generation and isolated non-force publication with bounded disjoint-race recovery.
- MIT licence, Action commit pins, and Linux x64 CPython 3.11 Python wheel hash lock (pending CI).
- Verified independent public consumer: https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test.

## Scope
The supported hosted GIF runner is Linux x64 / Ubuntu with Python 3.11. Other platforms may use portable local version pins but are not covered by the hosted wheel hash lock. Browser and OS packages are not covered by it. Counts are API-visible, not certified private-inclusive. No personal access token is needed for the verified public example. No profile installation is performed.

## Before publishing
- Confirm release-validation CI, native GIF publication and live README evidence.
- Have a human check the actual desktop and mobile README for legibility and reduced-motion alternatives.
- Record the accepted revision, update the independent consumer pin and rerun against it.
- Publish an explicitly approved v0.1.0 pre-release at the accepted revision; use a full reviewed SHA for installation.
