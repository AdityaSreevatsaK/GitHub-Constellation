"""Validate generated-only artifacts before copying into a trusted checkout.

This publisher uses the standard library only and never executes artifact data.
The workflow commits only its fixed output paths after this command succeeds.
"""
import argparse
from pathlib import Path
import re
import shutil
import stat
import xml.etree.ElementTree as ET

DESIGNS = ("comet", "cartographer", "starforge")
THEMES = ("night", "paper")
START = "<!-- CONSTELLATION_SUMMARY_START -->"
END = "<!-- CONSTELLATION_SUMMARY_END -->"
SUMMARY = re.compile(r"\n\*\*Snapshot verified:\*\* \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC\. \*\*[\d,]+ API-visible GitHub contributions\*\* across \*\*\d+ active dates\*\* and \*\*\d+ consecutive active-day runs\*\*\.\n")
MAX_FILE = 20 * 1024 * 1024


def filenames(kind):
    gifs = {f"{d}-{t}.gif" for d in DESIGNS for t in THEMES}
    if kind == "synthetic":
        return gifs
    if kind != "owner":
        raise ValueError("Unknown publication kind")
    return gifs | {f"{d}-{t}-{v}.svg" for d in DESIGNS for t in THEMES
                   for v in ("still", "animated")} | {"README.md"}


def checked_readme(text):
    if text.count(START) != 1 or text.count(END) != 1:
        raise ValueError("Invalid README markers")
    prefix, tail = text.split(START)
    if END not in tail:
        raise ValueError("Unordered README markers")
    summary, suffix = tail.split(END)
    if not SUMMARY.fullmatch(summary):
        raise ValueError("Invalid README summary format")
    return prefix, suffix


def regular(path, max_size=MAX_FILE):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or not 0 < info.st_size <= max_size:
        raise ValueError(f"Unsafe artifact file: {path.name}")


def destination(root, relative):
    current = root
    for part in relative.parts[:-1]:
        current = current / part
        if current.is_symlink() or not current.is_dir():
            raise ValueError(f"Unsafe destination directory: {current}")
    target = root / relative
    if target.is_symlink() or (target.exists() and not target.is_file()):
        raise ValueError(f"Unsafe destination file: {target}")
    return target


def publish(kind, stage, root):
    stage, root = Path(stage), Path(root)
    if stage.is_symlink() or not stage.is_dir():
        raise ValueError("Invalid staging directory")
    expected = filenames(kind)
    if {p.name for p in stage.iterdir()} != expected:
        raise ValueError("Unexpected or incomplete artifact inventory")
    base = Path("assets/real/AdityaSreevatsaK" if kind == "owner" else "assets/stress")
    moves = []
    for name in sorted(expected):
        source = stage / name
        regular(source)
        target = destination(root, Path(name) if name == "README.md" else base / name)
        if name == "README.md":
            if checked_readme(source.read_text(encoding="utf-8")) != checked_readme(target.read_text(encoding="utf-8")):
                raise ValueError("README changed outside generated summary")
        elif name.endswith(".svg"):
            svg = ET.parse(source).getroot()
            if svg.tag != "{http://www.w3.org/2000/svg}svg" or svg.attrib.get("data-source") != "github_contribution_calendar":
                raise ValueError("Invalid official SVG")
        else:
            with source.open("rb") as stream:
                if stream.read(6) not in (b"GIF87a", b"GIF89a"):
                    raise ValueError("Invalid GIF signature")
        moves.append((source, target))
    # Every artifact is validated before the first write. If any write fails,
    # the workflow stops before git add/commit, leaving master unchanged.
    for source, target in moves:
        shutil.copyfile(source, target)
    return len(moves)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=("owner", "synthetic"))
    parser.add_argument("stage", type=Path)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    args = parser.parse_args()
    print(f"Validated and copied {publish(args.kind, args.stage, args.root)} publication files")
