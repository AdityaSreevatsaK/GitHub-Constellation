"""Live public README evidence; no sign-in or private data required."""
import io
import json
import os
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit
from PIL import Image, ImageChops
from playwright.sync_api import Error as PlaywrightError, sync_playwright

URL = "https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test"
DESIGNS = {"Comet Streaks": "comet", "Celestial Cartographer": "cartographer", "Starforge": "starforge"}
THEMES = ("night", "paper")
SVG_SIZE = (1200, 390)
OUT = Path("local-output/github-gallery-evidence")


def changed(a, b):
    with Image.open(io.BytesIO(a)) as first, Image.open(io.BytesIO(b)) as second:
        if first.size != second.size:
            return False
        return ImageChops.difference(first.convert("RGB"), second.convert("RGB")).getbbox() is not None


def file_name(url):
    # Compare names only: GitHub may rewrite the host, path prefix or query.
    return PurePosixPath(unquote(urlsplit(url).path)).name


def capture_variant(page, alt, key):
    # Scroll synchronously on the current DOM, not a locator that waits for a
    # stable element while GitHub hydrates/replaces the README.
    # Retry only transient detachment, never a failed motion/dimension check.
    for attempt in range(3):
        try:
            page.wait_for_function("(alt) => Array.from(document.images).some(i => i.alt === alt)", arg=alt, timeout=30000)
            page.evaluate("""(alt) => {
              const matches = Array.from(document.images).filter(i => i.alt === alt);
              const img = matches.find(i => i.getBoundingClientRect().width > 0) || matches[0];
              img.scrollIntoView({block: 'center', inline: 'nearest'});
            }""", alt)
            image = page.locator(f'img[alt="{alt}"]:visible')
            page.wait_for_function("(alt) => Array.from(document.images).some(i => i.alt === alt && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width > 0 && Number(getComputedStyle(i).opacity) > 0.9)", arg=alt, timeout=30000)
            visible = [item for item in image.all() if item.evaluate("(i) => i.complete && i.naturalWidth > 0 && Number(getComputedStyle(i).opacity) > 0.9")]
            if len(visible) != 1:
                raise RuntimeError(f"Expected exactly one visible image for {alt}; found {len(visible)}")
            image = visible[0]
            dimensions = image.evaluate("(i) => ({width: i.naturalWidth, height: i.naturalHeight, renderedWidth: i.getBoundingClientRect().width, source: i.dataset.canonicalSrc || i.currentSrc})")
            first = image.screenshot(path=str(OUT / f"{key}-a.png"), animations="allow")
            motion = False
            # Cartographer and Starforge hold still for up to 2.9s at the end of
            # each 16s loop, so the samples must span longer than that.
            for index in range(3):
                page.wait_for_timeout(1100)
                second = image.screenshot(path=str(OUT / f"{key}-b{index}.png"), animations="allow")
                if changed(first, second):
                    motion = True
                    break
            return dimensions, motion
        except PlaywrightError as exc:
            message = str(exc).lower()
            if attempt == 2 or not any(term in message for term in ("not attached", "detached", "not connected")):
                raise
            print(f"Retrying transient image DOM replacement ({attempt + 1}/2): {alt}")
            page.wait_for_timeout(500)
    raise RuntimeError("Unreachable gallery retry state")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    results = []
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width, scheme in ((1280, "light"), (390, "dark")):
            page = browser.new_page(viewport={"width": width, "height": 850}, color_scheme=scheme,
                                    reduced_motion="no-preference", device_scale_factor=1)
            try:
                response = page.goto(URL, wait_until="domcontentloaded", timeout=60000)
                if response is None or response.status != 200:
                    raise RuntimeError(f"GitHub page HTTP {response.status if response else 'unknown'}")
                for name, slug in DESIGNS.items():
                    for theme in THEMES:
                        alt = f"{name}, {theme} theme, animated contribution calendar"
                        key = f"{width}-{scheme}-{name.lower().replace(' ', '-')}-{theme}"
                        expected_file = f"{slug}-{theme}-animated.svg"
                        dimensions, motion = capture_variant(page, alt, key)
                        still = page.get_by_role("link", name=f"Still {theme} image", exact=True).count()
                        checks = {
                            "source": file_name(dimensions["source"]) == expected_file,
                            "dimensions": (dimensions["width"], dimensions["height"]) == SVG_SIZE,
                            "rendered width": 0 < dimensions["renderedWidth"] <= width,
                            "motion": motion,
                            "still links": still == 3,
                        }
                        failed = [check for check, ok in checks.items() if not ok]
                        results.append({"viewport": width, "scheme": scheme, "alt": alt, "expected_file": expected_file, **dimensions,
                                        "motion_observed": motion, "still_link_count_for_theme": still, "passed": not failed})
                        if failed:
                            failures.append(f"{key}: failed {', '.join(failed)}; expected {expected_file}, got {dimensions['source']}")
                page.screenshot(path=str(OUT / f"{width}-{scheme}-page.png"), full_page=True, animations="allow")
            except Exception as exc:
                failures.append(f"{width}-{scheme}: {type(exc).__name__}: {str(exc)[:1200]}")
                page.screenshot(path=str(OUT / f"{width}-{scheme}-failure.png"), animations="allow")
            finally:
                page.close()
        browser.close()
    (OUT / "results.json").write_text(json.dumps({"results": results, "failures": failures}, indent=2), encoding="utf-8")
    print(json.dumps({"results": results, "failures": failures}, indent=2))
    if failures or len(results) != 12:
        raise SystemExit("Live README image playback check incomplete or failed")


if __name__ == "__main__":
    main()
