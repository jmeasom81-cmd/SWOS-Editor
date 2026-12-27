#!/usr/bin/env python3
"""Read-only SWOS TEAM goalkeeper evidence collector. No game files are written."""
import argparse
import collections
import hashlib
import json
from pathlib import Path

def inspect(data):
    if len(data)<2:
        raise ValueError("Truncated TEAM header")
    count=int.from_bytes(data[:2],"big")
    if not 1<=count<=300 or len(data)!=2+684*count:
        raise ValueError("Unexpected TEAM file geometry")
    def name(b):
        return b.split(b"\0",1)[0].decode("latin-1").strip()
    keepers=[]
    histogram=collections.Counter()
    for i in range(count):
        t=2+i*684
        for j in range(16):
            p=t+76+j*38
            r=data[p:p+38]
            if r[26]>>5 != 0 or not name(r[3:26]):
                continue
            skills=[r[28]&15,r[29]>>4,r[29]&15,r[30]>>4,r[30]&15,r[31]>>4,r[31]&15]
            histogram[r[32]]+=1
            keepers.append(dict(club=name(data[t+5:t+24]),division=data[t+25],
                slot=j+1,player=name(r[3:26]),value_code=r[32],skills=skills,
                passing_upper=r[28]>>4,raw_record_hex=r.hex()))
    return dict(sha256=hashlib.sha256(data).hexdigest(),team_count=count,
        keeper_count=len(keepers),nonzero_skill_keepers=sum(any(k["skills"]) for k in keepers),
        value_histogram=dict(sorted(histogram.items())),keepers=keepers,
        warning="Raw bytes only. Value codes are not verified goalkeeper ability scores.")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("team",type=Path)
    args=parser.parse_args()
    print(json.dumps(inspect(args.team.read_bytes()),indent=2))
if __name__=="__main__":
    main()
