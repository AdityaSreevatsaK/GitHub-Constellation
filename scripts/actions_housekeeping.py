"""Repository-scoped, manifest-reviewed artifact housekeeping; no paid resources."""
import argparse
import json
import os
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

REPOSITORY = "AdityaSreevatsaK/GitHub-Constellation"
NAMES = {"owner-calendar-output", "synthetic-gif-output",
         "constellation-consumer-preview", "github-readme-gallery-evidence"}


def validate_manifest(plan):
    if plan["repository"] != REPOSITORY:
        raise ValueError("Wrong repository")
    ids = set()
    preserve = set(plan["preserve"])
    for item in plan["artifacts"]:
        if (type(item["id"]) is not int or item["id"] <= 0
                or item["id"] in ids or item["id"] in preserve
                or item["name"] not in NAMES
                or type(item["run_id"]) is not int or item["run_id"] <= 0
                or type(item["size_in_bytes"]) is not int or item["size_in_bytes"] <= 0
                or item["conclusion"] not in ("success", "failure")
                or not item["reason"]):
            raise ValueError("Invalid or protected artifact candidate")
        ids.add(item["id"])


def verify_candidate(item, artifact, run):
    if artifact is None or artifact.get("expired"):
        return False
    if (artifact["id"] != item["id"] or artifact["name"] != item["name"]
            or artifact["size_in_bytes"] != item["size_in_bytes"]
            or artifact["workflow_run"]["id"] != item["run_id"]
            or run is None or run["id"] != item["run_id"]
            or run["status"] != "completed"
            or run["conclusion"] != item["conclusion"]):
        raise ValueError(f"Artifact or run changed: {item['id']}; re-review")
    return True


def request(path, method="GET"):
    if os.environ.get("GITHUB_REPOSITORY") != REPOSITORY:
        raise RuntimeError("Refusing request outside the canonical repository")
    url = f"https://api.github.com/repos/{REPOSITORY}/{path}"
    req = Request(url, method=method, headers={
        "Authorization": "Bearer " + os.environ["GH_TOKEN"],
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    })
    try:
        with urlopen(req, timeout=30) as response:
            if method == "DELETE":
                if response.status != 204:
                    raise RuntimeError(f"Unexpected deletion HTTP {response.status}")
                return True
            return json.load(response)
    except HTTPError as exc:
        if exc.code == 404:
            return None
        raise RuntimeError(f"{method} {path} failed: HTTP {exc.code}") from None


def inventory(kind, key):
    values = []
    for page in range(1, 101):
        result = request(f"actions/{kind}?per_page=100&page={page}")
        if result is None:
            raise RuntimeError(f"{kind} inventory inaccessible")
        batch = result[key]
        values.extend(batch)
        if len(batch) < 100:
            if len(values) != result["total_count"]:
                raise RuntimeError(f"{kind} inventory changed during scan")
            return values
    raise RuntimeError(f"{kind} inventory exceeded pagination bound")


def execute(plan, apply=False):
    validate_manifest(plan)
    ready = []
    for item in plan["artifacts"]:
        artifact = request(f"actions/artifacts/{item['id']}")
        if artifact is None or artifact.get("expired"):
            print(f"Absent or expired: {item['id']}; no deletion credited")
            continue
        run = request(f"actions/runs/{item['run_id']}")
        if verify_candidate(item, artifact, run):
            ready.append(item)
    print(f"Reviewed candidates present: {len(ready)}; bytes={sum(x['size_in_bytes'] for x in ready)}")
    reclaimed = 0
    deleted = 0
    if apply:
        for item in ready:
            if request(f"actions/artifacts/{item['id']}", "DELETE"):
                reclaimed += item["size_in_bytes"]
                deleted += 1
                print(f"Deleted artifact {item['id']}: {item['size_in_bytes']} bytes; {item['reason']}")
            else:
                print(f"Artifact {item['id']} disappeared; no deletion credited")
    print(f"Confirmed deleted={deleted}; reclaimed_bytes={reclaimed}; apply={apply}")
    artifacts = inventory("artifacts", "artifacts")
    active = [a for a in artifacts if not a["expired"]]
    print(f"Remaining live artifacts={len(active)}; bytes={sum(a['size_in_bytes'] for a in active)}")
    # Inspect caches without assuming a cache is obsolete. No cache deletions
    # are authorised by this artifact manifest.
    try:
        caches = inventory("caches", "actions_caches")
        print(f"Caches={len(caches)}; bytes={sum(c['size_in_bytes'] for c in caches)}")
        for cache in caches:
            print(json.dumps({k: cache.get(k) for k in ("id", "ref", "size_in_bytes", "last_accessed_at")}))
    except RuntimeError as exc:
        print(f"Cache inventory unavailable: {exc}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=Path(".github/housekeeping/approved-artifacts.json"))
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    execute(json.loads(args.manifest.read_text(encoding="utf-8")), args.apply)
