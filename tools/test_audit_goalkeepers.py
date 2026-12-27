import unittest
from audit_goalkeepers import inspect

def fixture():
    b=bytearray(686)
    b[:2]=bytes([0,1])
    b[7:11]=b"TEST"
    for j in range(3):
        p=78+j*38
        b[p+3:p+7]=b"KEEP"
        b[p+32]=10+j
    b[78+28]=0xA0
    b[116+29]=0x12
    b[154+26]=7<<5
    return b

class AuditTests(unittest.TestCase):
    def test_records(self):
        b=fixture()
        before=bytes(b)
        r=inspect(b)
        self.assertEqual(r["keeper_count"],2)
        self.assertEqual(r["nonzero_skill_keepers"],1)
        self.assertEqual(r["value_histogram"],{10:1,11:1})
        self.assertEqual(r["keepers"][0]["passing_upper"],10)
        self.assertEqual(r["keepers"][1]["skills"],[0,1,2,0,0,0,0])
        self.assertEqual(r["keepers"][0]["club"],"TEST")
        self.assertEqual(len(r["sha256"]),64)
        self.assertEqual(bytes(b),before)
    def test_bad_geometry(self):
        for b in (b"",b"\0\0",fixture()[:-1],fixture()+b"x"):
            with self.subTest(length=len(b)):
                with self.assertRaises(ValueError):
                    inspect(b)
if __name__=="__main__":
    unittest.main()
