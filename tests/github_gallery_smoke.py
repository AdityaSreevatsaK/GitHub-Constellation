"""Live public README evidence; no sign-in or private data required."""
import io
import json
import os
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

URL = "https://github.com/AdityaSreevatsaK/Constellation-Consumer-Test"
DESIGNS = ("Comet Streaks", "Celestial Cartographer", "Starforge")
THEMES = ("night", "paper")
OUT = Path("local-output/github-gallery-evidence")


def changed(a, b):
    with Image.open(io.BytesIO(a)) as first, Image.open(io.BytesIO(b)) as second:
        if first.size != second.size:
            return False
        return ImageChops.difference(first.convert("RGB"), second.convert("RGB")).getbbox() is not None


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
                for name in DESIGNS:
                    for theme in THEMES:
                        alt = f"{name}, {theme} theme, animated contribution calendar"
                        # GitHub can wrap GIFs in an animated-image player containing
                        # both an original hidden image and a visible replacement.
                        player = page.locator("animated-image").filter(has=page.locator(f'img[alt="{alt}"]'))
                        clicked_play = False
                        if player.count() == 1:
                            player.scroll_into_view_if_needed(timeout=30000)
                            button = player.locator('button[data-target="animated-image.playButton"]:visible')
                            if button.count() == 1 and (button.get_attribute("aria-label") or "").lower().startswith("play"):
                                button.click(timeout=10000)
                                clicked_play = True
                                page.mouse.move(0, 0)
                        image = page.locator(f'img[alt="{alt}"]:visible')
                        image.first.scroll_into_view_if_needed(timeout=30000)
                        page.wait_for_function("(alt) => Array.from(document.images).some(i => i.alt === alt && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width > 0 && Number(getComputedStyle(i).opacity) > 0.9)", arg=alt, timeout=30000)
                        visible = [item for item in image.all() if item.evaluate("(i) => i.complete && i.naturalWidth > 0 && Number(getComputedStyle(i).opacity) > 0.9")]
                        if len(visible) != 1:
                            raise RuntimeError(f"Expected exactly one visible playing GIF for {alt}; found {len(visible)}")
                        image = visible[0]
                        dimensions = image.evaluate("(i) => ({width: i.naturalWidth, height: i.naturalHeight, renderedWidth: i.getBoundingClientRect().width, source: i.currentSrc})")
                        key = f"{width}-{scheme}-{name.lower().replace(' ', '-')}-{theme}"
                        first = image.screenshot(path=str(OUT / f"{key}-a.png"), animations="allow")
                        motion = False
                        for index in range(3):
                            page.wait_for_timeout(1100)
                            second = image.screenshot(path=str(OUT / f"{key}-b{index}.png"), animations="allow")
                            if changed(first, second):
                                motion = True
                                break
                        still = page.get_by_role("link", name=f"Still {theme} image", exact=True).count()
                        passed = dimensions["width"] == 720 and dimensions["height"] == 234 and 0 < dimensions["renderedWidth"] <= width and motion and still == 3
                        results.append({"viewport": width, "scheme": scheme, "alt": alt, **dimensions,
                                        "motion_observed": motion, "clicked_github_play": clicked_play, "still_link_count_for_theme": still, "passed": passed})
                        if not passed:
                            failures.append(key)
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
