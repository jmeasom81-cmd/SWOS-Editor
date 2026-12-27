#!/usr/bin/env python3
"""Create one-variable goalkeeper TEAM experiments in a NEW directory only."""
import argparse
import hashlib
import json
from pathlib import Path
from audit_goalkeepers import inspect

def digest(data):
    return hashlib.sha256(data).hexdigest()

def variants(data, team, slot, values):
    inspect(data)
    count=int.from_bytes(data[:2],"big")
    if not 1<=team<=count or not 1<=slot<=16:
        raise ValueError("Invalid team or player slot")
    p=2+(team-1)*684+76+(slot-1)*38
    if data[p+26]>>5 or not data[p+3:p+26].split(b"\0",1)[0].strip():
        raise ValueError("Selected player is not a named goalkeeper")
    if not values or any(type(v) is not int or not 0<=v<=49 for v in values):
        raise ValueError("Native valuation code must be 0..49")
    result={"control":bytes(data)}
    for v in sorted(set(values)):
        if v==data[p+32]:
            continue
        b=bytearray(data)
        b[p+32]=v
        result[f"value-{v:02d}"]=bytes(b)
    for label,level in (("skills-zero",0),("skills-seven",7)):
        b=bytearray(data)
        b[p+28]=(b[p+28]&240)|level
        for offset in (29,30,31):
            b[p+offset]=level*17
        if b!=data:
            result[label]=bytes(b)
    return result

def export(source, output, team, slot, values):
    source=Path(source).resolve()
    output=Path(output).resolve()
    if not source.name.upper().startswith("TEAM.") or not source.suffix[1:].isdigit():
        raise ValueError("Expected native TEAM.nnn filename")
    data=source.read_bytes()
    trials=variants(data,team,slot,values)
    output.mkdir(parents=False,exist_ok=False)
    manifest={"source_sha256":digest(data),"filename":source.name,
        "team":team,"slot":slot,"game_tested":False,"trials":[]}
    for label,b in trials.items():
        folder=output/label
        folder.mkdir()
        (folder/source.name).write_bytes(b)
        manifest["trials"].append({"label":label,"sha256":digest(b),
            "changed_offsets":[i for i,(a,c) in enumerate(zip(data,b)) if a!=c]})
    (output/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    (output/"READ_ME.txt").write_text("EXPERIMENT ONLY. Never install in the original GAME folder. Use a separate game copy and profile for each trial. Do not open existing careers. Record observed saves, movement anomalies, match conditions and candidate SHA. No trial is game-tested.\n")
    return manifest

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("source",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("--team",type=int,required=True)
    p.add_argument("--slot",type=int,required=True)
    p.add_argument("--values",type=int,nargs="+",required=True)
    a=p.parse_args()
    print(json.dumps(export(a.source,a.output,a.team,a.slot,a.values),indent=2))
if __name__=="__main__":
    main()
