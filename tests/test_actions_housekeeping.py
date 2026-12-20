"""Offline guards for the reviewed artifact deletion manifest."""
import copy
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from scripts import actions_housekeeping as hk


class HousekeepingTests(unittest.TestCase):
    def setUp(self):
        self.plan = json.loads(Path(".github/housekeeping/approved-artifacts.json").read_text())
        self.item = self.plan["artifacts"][0]
        self.artifact = {k: self.item[k] for k in ("id", "name", "size_in_bytes")}
        self.artifact.update(expired=False, workflow_run={"id": self.item["run_id"]})
        self.run = {"id": self.item["run_id"], "status": "completed", "conclusion": self.item["conclusion"]}

    def test_manifest_valid_and_preserved_ids_excluded(self):
        hk.validate_manifest(self.plan)
        bad = copy.deepcopy(self.plan)
        bad["preserve"].append(self.item["id"])
        with self.assertRaises(ValueError):
            hk.validate_manifest(bad)

    def test_completed_exact_candidate_only(self):
        self.assertTrue(hk.verify_candidate(self.item, self.artifact, self.run))
        for change in ({"status": "in_progress"}, {"conclusion": "cancelled"}, {"id": 1}):
            with self.assertRaises(ValueError):
                hk.verify_candidate(self.item, self.artifact, self.run | change)
        with self.assertRaises(ValueError):
            hk.verify_candidate(self.item, self.artifact | {"size_in_bytes": 1}, self.run)

    def test_absent_or_expired_not_credited(self):
        self.assertFalse(hk.verify_candidate(self.item, None, self.run))
        self.assertFalse(hk.verify_candidate(self.item, self.artifact | {"expired": True}, self.run))

    def test_dry_run_never_deletes(self):
        plan = dict(self.plan, artifacts=[self.item])
        with patch.object(hk, "request", side_effect=[self.artifact, self.run]) as req, patch.object(hk, "inventory", return_value=[]):
            hk.execute(plan)
        self.assertEqual(req.call_count, 2)
        self.assertTrue(all(len(call.args) == 1 for call in req.call_args_list))

    def test_all_candidates_validated_before_deletion(self):
        plan = dict(self.plan, artifacts=self.plan["artifacts"][:2])
        second = plan["artifacts"][1]
        malformed = {"id": second["id"], "name": second["name"], "size_in_bytes": 1,
                     "workflow_run": {"id": second["run_id"]}}
        with patch.object(hk, "request", side_effect=[self.artifact, self.run, malformed, self.run]) as req:
            with self.assertRaises(ValueError):
                hk.execute(plan, True)
        self.assertTrue(all(len(call.args) == 1 for call in req.call_args_list))


if __name__ == "__main__":
    unittest.main()
