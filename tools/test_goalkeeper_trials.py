import tempfile
import unittest
from pathlib import Path
from goalkeeper_trials import variants, export
from test_audit_goalkeepers import fixture

class TrialTests(unittest.TestCase):
    def test_isolation(self):
        data=fixture()
        before=bytes(data)
        result=variants(data,1,1,[0,10,20,49,20])
        self.assertEqual(result["control"],before)
        self.assertNotIn("value-10",result)
        for key,b in result.items():
            changes={i for i,(a,c) in enumerate(zip(before,b)) if a!=c}
            self.assertEqual(len(b),len(before))
            if key.startswith("value"):
                self.assertEqual(changes,{110})
            elif key.startswith("skills"):
                self.assertTrue(changes <= {106,107,108,109})
                self.assertEqual(b[106]&240,before[106]&240)
        self.assertEqual(bytes(data),before)
    def test_rejection(self):
        for team,slot,values in [(0,1,[1]),(1,3,[1]),(1,1,[-1]),(1,1,[50]),(1,1,[])]:
            with self.assertRaises(ValueError):
                variants(fixture(),team,slot,values)
    def test_export(self):
        with tempfile.TemporaryDirectory() as root:
            source=Path(root)/"TEAM.005"
            before=bytes(fixture())
            source.write_bytes(before)
            out=Path(root)/"trial"
            m=export(source,out,1,1,[20])
            self.assertFalse(m["game_tested"])
            self.assertEqual((out/"control"/source.name).read_bytes(),before)
            self.assertEqual(source.read_bytes(),before)
            with self.assertRaises(FileExistsError):
                export(source,out,1,1,[20])
            with self.assertRaises(FileExistsError):
                export(source,Path(root),1,1,[20])
if __name__=="__main__":
    unittest.main()
