"""Real local Git remotes exercise compatible and incompatible publisher races."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import publish_git as pg
from publish_assets import START, END, filenames


def summary(count):
    return f"Header\n{START}\n**Snapshot verified:** 2026-12-20 02:23 UTC. **{count} API-visible GitHub contributions** across **113 active dates** and **16 consecutive active-day runs**.\n{END}\nFooter\n"


class PublicationGitTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        folder = Path(self.tmp.name)
        self.remote, self.root, self.peer, self.stage = [folder / n for n in ("remote", "root", "peer", "stage")]
        self.stage.mkdir()
        pg.git(folder, "init", "--bare", "--initial-branch=master", str(self.remote))
        pg.git(folder, "clone", str(self.remote), str(self.root))
        self.configure(self.root)
        for kind in pg.BASES:
            for name in filenames(kind):
                target = self.root / (name if name == "README.md" else f"{pg.BASES[kind]}/{name}")
                target.parent.mkdir(parents=True, exist_ok=True)
                if name == "README.md":
                    target.write_text(summary("3,119"))
                elif name.endswith(".gif"):
                    target.write_bytes(b"GIF89aold")
                else:
                    target.write_text('<svg xmlns="http://www.w3.org/2000/svg" data-source="github_contribution_calendar"/>')
        (self.root / "source.txt").write_text("original")
        pg.git(self.root, "add", ".")
        pg.git(self.root, "commit", "-m", "initial")
        pg.git(self.root, "push", "origin", "HEAD:master")
        pg.git(folder, "clone", str(self.remote), str(self.peer))
        self.configure(self.peer)

    def configure(self, root):
        pg.git(root, "config", "user.name", "Test")
        pg.git(root, "config", "user.email", "test@example.invalid")

    def stage_kind(self, kind):
        for path in pg.paths(kind):
            src = self.root / path
            dest = self.stage / src.name
            if src.name == "README.md":
                dest.write_text(summary("3,120"))
            elif src.suffix == ".gif":
                dest.write_bytes(b"GIF89anew")
            else:
                dest.write_bytes(src.read_bytes())

    def peer_commit(self, path, contents):
        (self.peer / path).write_bytes(contents)
        pg.git(self.peer, "add", "--", path)
        pg.git(self.peer, "commit", "-m", "concurrent change")
        pg.git(self.peer, "push", "origin", "HEAD:master")

    def test_other_publisher_can_advance_master(self):
        self.stage_kind("owner")
        other = "assets/stress/comet-night.gif"
        self.peer_commit(other, b"GIF89aconcurrent")
        pg.publish_git("owner", self.stage, self.root)
        self.assertEqual((self.root / other).read_bytes(), b"GIF89aconcurrent")
        self.assertIn("3,120", (self.root / "README.md").read_text())
        self.assertEqual(pg.output(self.root, "rev-parse", "HEAD"), pg.remote_tip(self.root))

    def test_synthetic_accepts_only_generated_readme_update(self):
        self.stage_kind("synthetic")
        self.peer_commit("README.md", summary("3,121").encode())
        pg.publish_git("synthetic", self.stage, self.root)
        self.assertIn("3,121", (self.root / "README.md").read_text())

    def test_source_change_is_not_overwritten(self):
        self.stage_kind("owner")
        self.peer_commit("source.txt", b"changed")
        with self.assertRaisesRegex(RuntimeError, "regenerate"):
            pg.publish_git("owner", self.stage, self.root)
        self.assertEqual(pg.remote_tip(self.root), pg.output(self.peer, "rev-parse", "HEAD"))

    def test_same_kind_update_is_not_overwritten(self):
        self.stage_kind("owner")
        self.peer_commit("README.md", summary("3,125").encode())
        with self.assertRaisesRegex(RuntimeError, "same-kind"):
            pg.publish_git("owner", self.stage, self.root)

    def test_non_summary_readme_change_is_not_overwritten(self):
        self.stage_kind("synthetic")
        self.peer_commit("README.md", summary("3,121").replace("Header", "Different header").encode())
        with self.assertRaisesRegex(RuntimeError, "outside generated summary"):
            pg.publish_git("synthetic", self.stage, self.root)

    def test_race_between_fetch_and_push_recovers(self):
        self.stage_kind("owner")
        original = pg.git
        injected = False

        def race(root, *args, **kwargs):
            nonlocal injected
            if Path(root) == self.root and args[0] == "push" and not injected:
                injected = True
                self.peer_commit("assets/stress/comet-night.gif", b"GIF89arace")
            return original(root, *args, **kwargs)

        with patch.object(pg, "git", side_effect=race):
            pg.publish_git("owner", self.stage, self.root)
        self.assertTrue(injected)
        self.assertEqual((self.root / "assets/stress/comet-night.gif").read_bytes(), b"GIF89arace")
        self.assertIn("3,120", (self.root / "README.md").read_text())
