"""Publish a validated generation without losing a concurrent disjoint refresh."""
import argparse
from pathlib import Path
import subprocess
from publish_assets import filenames, checked_readme, publish

BASES = {"owner": "assets/real/AdityaSreevatsaK", "synthetic": "assets/stress"}
MESSAGES = {
    "owner": "chore(calendar): refresh API-visible owner constellation imagery",
    "synthetic": "chore(previews): regenerate six Constellation GIFs",
}


def paths(kind):
    return {name if name == "README.md" else f"{BASES[kind]}/{name}"
            for name in filenames(kind)}


def git(root, *args, check=True):
    return subprocess.run(["git", *args], cwd=root, check=check,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          text=True)


def output(root, *args):
    return git(root, *args).stdout.strip()


def ancestor(root, older, newer):
    result = git(root, "merge-base", "--is-ancestor", older, newer, check=False)
    if result.returncode not in (0, 1):
        raise RuntimeError("Cannot establish publication ancestry")
    return result.returncode == 0


def compatible(root, kind, base, tip):
    if base == tip:
        return
    if not ancestor(root, base, tip):
        raise RuntimeError("Generation base is not an ancestor of master; regenerate")
    other = "synthetic" if kind == "owner" else "owner"
    changed = set(git(root, "diff", "--name-only", "--no-renames", "-z", base, tip).stdout.split("\0")) - {""}
    if not changed <= paths(other):
        raise RuntimeError("Master changed source or same-kind outputs; regenerate")
    if "README.md" in changed:
        before = git(root, "show", f"{base}:README.md").stdout
        after = git(root, "show", f"{tip}:README.md").stdout
        if checked_readme(before) != checked_readme(after):
            raise RuntimeError("README changed outside generated summary; regenerate")


def remote_tip(root):
    # Fetch a bounded recent history; fail closed if the original revision
    # is outside it rather than assuming compatibility.
    git(root, "fetch", "--no-tags", "--depth=32", "origin", "refs/heads/master")
    return output(root, "rev-parse", "FETCH_HEAD")


def publish_git(kind, stage, root, attempts=3):
    root, stage = Path(root).resolve(), Path(stage).resolve()
    if stage == root or root in stage.parents:
        raise ValueError("Stage must be outside the checkout")
    if output(root, "status", "--porcelain"):
        raise RuntimeError("Publication requires a clean checkout")
    base = output(root, "rev-parse", "HEAD")
    previous_commit = None
    for attempt in range(attempts):
        tip = remote_tip(root)
        if previous_commit and ancestor(root, previous_commit, tip):
            print("Previous publication reached master")
            return
        compatible(root, kind, base, tip)
        git(root, "checkout", "--detach", tip)
        publish(kind, stage, root)
        git(root, "add", "--", *sorted(paths(kind)))
        diff = git(root, "diff", "--cached", "--quiet", check=False)
        if diff.returncode == 0:
            print("Generated assets already current")
            return
        if diff.returncode != 1:
            raise RuntimeError("Cannot inspect staged publication")
        git(root, "commit", "-m", MESSAGES[kind])
        previous_commit = output(root, "rev-parse", "HEAD")
        result = git(root, "push", "origin", "HEAD:master", check=False)
        if result.returncode == 0:
            print("Published validated assets")
            return
        # Retry only when master actually moved. Authentication, branch
        # protection and other stationary failures remain visible.
        observed = remote_tip(root)
        if observed == tip:
            raise RuntimeError("Publication push failed without master advancing")
        if ancestor(root, previous_commit, observed):
            print("Publication reached master")
            return
        compatible(root, kind, base, observed)
        print(f"Master advanced with compatible changes; attempt {attempt + 1}/{attempts}")
    raise RuntimeError("Publication contention exceeded bounded attempts; regenerate")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=tuple(BASES))
    parser.add_argument("stage", type=Path)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    args = parser.parse_args()
    publish_git(args.kind, args.stage, args.root)
