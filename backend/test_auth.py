"""Auth store and session token checks. Run: python backend/test_auth.py"""

from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))

import auth_store  # noqa: E402
import sessions  # noqa: E402


class AuthTests(unittest.TestCase):
    def setUp(self) -> None:
        os.environ["AUTH_SECRET"] = "test-secret"
        os.environ["REFLOWCARE_DEMO_PASSWORD"] = "reflow-demo"
        self.store = auth_store.AuthStore()
        self.assertEqual(self.store.init(None), "memory")

    def test_seeded_demo_login(self) -> None:
        user = self.store.authenticate("ward.ops@reflowcare.demo", "reflow-demo")
        self.assertIsNotNone(user)
        assert user is not None
        self.assertEqual(user["role"], "ward_ops")
        self.assertTrue(user["demo"])
        self.assertNotIn("password_hash", user)

    def test_wrong_password(self) -> None:
        self.assertIsNone(self.store.authenticate("cfo@reflowcare.demo", "not-the-password"))

    def test_session_keeps_system_code(self) -> None:
        user = {
            "id": "sys-1",
            "email": "gbr.r02@reflowcare.demo",
            "name": "United Kingdom Region 02 Operator",
            "role": "ward_ops",
            "facility_name": "United Kingdom Region 02",
            "iso3": "GBR",
            "bed_count": 4560,
            "demo": True,
            "system_code": "GBR-R02",
        }
        token = sessions.sign_session(user)
        read = sessions.read_session(token)
        self.assertIsNotNone(read)
        assert read is not None
        self.assertEqual(read["system_code"], "GBR-R02")
        self.assertEqual(read["facility_name"], "United Kingdom Region 02")

    def test_signup_and_session_roundtrip(self) -> None:
        created = self.store.create_user(
            email="lead@hospital.test",
            password="correct-horse",
            name="Lead",
            role="pharmacist",
            facility_name="City General",
            iso3="GBR",
            bed_count=120,
        )
        self.assertFalse(created["demo"])
        with self.assertRaises(ValueError):
            self.store.create_user(
                email="lead@hospital.test",
                password="correct-horse",
                name="Lead",
                role="pharmacist",
                facility_name="City General",
                iso3="GBR",
                bed_count=120,
            )
        token = sessions.sign_session(created)
        read = sessions.read_session(token)
        self.assertIsNotNone(read)
        assert read is not None
        self.assertEqual(read["email"], "lead@hospital.test")
        self.assertEqual(read["role"], "pharmacist")
        self.assertIsNone(sessions.read_session(token + "x"))
        self.assertIsNone(sessions.read_session("not-a-token"))


if __name__ == "__main__":
    unittest.main()
