import tempfile
import unittest
from pathlib import Path
from publish_assets import END, START, filenames, publish


class PublisherTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / "checkout"
        self.stage = Path(self.tmp.name) / "stage"
        self.stage.mkdir()
        (self.root / "assets/stress").mkdir(parents=True)
        (self.root / "assets/real/AdityaSreevatsaK").mkdir(parents=True)

    def fill(self, kind):
        for name in filenames(kind):
            if name.endswith(".gif"):
                (self.stage / name).write_bytes(b"GIF89aexample")
            elif name.endswith(".svg"):
                (self.stage / name).write_text('<svg xmlns="http://www.w3.org/2000/svg" data-source="github_contribution_calendar"/>')
        if kind == "owner":
            text = "Header\n" + START + "\n**Snapshot verified:** 2026-12-09 18:41 UTC. **3,119 API-visible GitHub contributions** across **113 active dates** and **16 consecutive active-day runs**.\n" + END + "\nFooter\n"
            (self.root / "README.md").write_text(text, encoding="utf-8")
            (self.stage / "README.md").write_text(text.replace("3,119", "3,120"), encoding="utf-8")

    def test_synthetic_allowlist(self):
        self.fill("synthetic")
        self.assertEqual(publish("synthetic", self.stage, self.root), 6)
        self.assertEqual({p.name for p in (self.root / "assets/stress").iterdir()}, filenames("synthetic"))

    def test_owner_summary_and_assets(self):
        self.fill("owner")
        self.assertEqual(publish("owner", self.stage, self.root), 19)
        self.assertIn("3,120", (self.root / "README.md").read_text())

    def test_reject_unexpected_and_invalid_before_writes(self):
        self.fill("synthetic")
        (self.stage / "secret.json").write_text("not an asset")
        with self.assertRaises(ValueError):
            publish("synthetic", self.stage, self.root)
        (self.stage / "secret.json").unlink()
        (self.stage / "starforge-paper.gif").write_bytes(b"not a gif")
        with self.assertRaises(ValueError):
            publish("synthetic", self.stage, self.root)
        self.assertEqual(list((self.root / "assets/stress").iterdir()), [])

    def test_reject_readme_changes_outside_summary(self):
        self.fill("owner")
        with (self.stage / "README.md").open("a") as file:
            file.write("Unexpected text")
        with self.assertRaises(ValueError):
            publish("owner", self.stage, self.root)
        self.assertEqual(list((self.root / "assets/real/AdityaSreevatsaK").iterdir()), [])

    def test_reject_symlink_and_missing_asset(self):
        self.fill("synthetic")
        target = self.stage / "comet-night.gif"
        target.unlink()
        with self.assertRaises(ValueError):
            publish("synthetic", self.stage, self.root)
        target.symlink_to(self.stage / "comet-paper.gif")
        with self.assertRaises(ValueError):
            publish("synthetic", self.stage, self.root)
        self.assertEqual(list((self.root / "assets/stress").iterdir()), [])
