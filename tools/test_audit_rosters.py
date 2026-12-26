import unittest
from audit_rosters import LiteralReader, audit, integer, normalize

class ParserTests(unittest.TestCase):
    def test_mixed_key_styles_and_decimal(self):
        a = LiteralReader('const P={"A":{shirt:1,marketValueM:.6},"B":{shirt:2,marketValueM:0}}; const R={data:P};')
        self.assertEqual(len(a.constant("R")["data"]), 2)
        self.assertEqual(a.constant("P")["A"]["marketValueM"], .6)
        self.assertEqual(a.constant("P")["B"]["marketValueM"], 0)
    def test_comments_and_apostrophe(self):
        a = LiteralReader('const P={/* note */"Jake O\'Brien":{shirt:3}, "Other":{shirt:4}};')
        self.assertEqual(len(a.constant("P")), 2)
    def test_duplicate_key(self):
        with self.assertRaises(ValueError):
            LiteralReader('const P={a:1,a:2};').constant("P")
    def test_expressions_rejected(self):
        with self.assertRaises(ValueError):
            LiteralReader('const P={a:1}; const Q=P.foo;').constant("Q")
    def test_cycles_rejected(self):
        with self.assertRaises(ValueError):
            LiteralReader('const P=Q; const Q=P;').constant("P")
    def test_invalid_membership_rejected(self):
        with self.assertRaises(ValueError):
            audit('const PL_2627_VERIFIED_IDENTITIES={}; const PL_2627_PACK={clubs:[]}; const ENGLAND_2627_EFL_CLUBS=[];')
    def test_codes(self):
        self.assertTrue(integer(0,7))
        self.assertFalse(integer(True,7))
        self.assertFalse(integer(8,7))
        self.assertEqual(normalize("José  Silva"), "jose silva")

if __name__ == '__main__':
    unittest.main()
