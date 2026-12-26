#!/usr/bin/env python3
"""Read football research packs from Studio HTML without executing its JavaScript."""
import argparse
import collections
import csv
import json
import math
import pathlib
import re
import unicodedata

REGISTRIES = ("PL", "CHAMPIONSHIP", "LEAGUE_ONE", "LEAGUE_TWO")
TARGETS = (20, 24, 24, 24)
TOKEN = re.compile(r'\s*(?:(//[^\n]*|/\*[\s\S]*?\*/)|("(?:\\.|[^"\\])*")|(-?(?:(?:0|[1-9]\d*)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)|([A-Za-z_$][\w$]*)|([{}\[\],:]))')

class LiteralReader:
    """Restricted object/array/string/number parser; rejects duplicate keys and expressions."""
    def __init__(self, source):
        self.source = source
        self.constants = {}
        self.active = set()

    def constant(self, name):
        if name in self.constants:
            return self.constants[name]
        match = re.search(r'\bconst\s+' + re.escape(name) + r'\s*=\s*', self.source)
        if not match or name in self.active:
            raise ValueError(f"Missing or cyclic constant: {name}")
        self.active.add(name)
        try:
            parser = Parser(self.source, match.end(), self)
            result = parser.value()
            if not self.source[parser.offset:].lstrip().startswith(";"):
                raise ValueError(f"Non-literal expression in {name}")
            self.constants[name] = result
            return result
        finally:
            self.active.remove(name)

class Parser:
    def __init__(self, source, offset, reader):
        self.source, self.offset, self.reader = source, offset, reader

    def token(self, consume=True):
        pos = self.offset
        while True:
            m = TOKEN.match(self.source, pos)
            if not m:
                raise ValueError(f"Unsupported token at offset {pos}")
            pos = m.end()
            if not m.group(1):
                break
        if consume:
            self.offset = pos
        if m.group(2): return ("string", json.loads(m.group(2)))
        if m.group(3): return ("number", float(m.group(3)) if any(c in m.group(3) for c in ".eE") else int(m.group(3)))
        if m.group(4): return ("identifier", m.group(4))
        return ("punct", m.group(5))

    def take(self, value):
        if self.token(False) == ("punct", value):
            self.token()
            return True
        return False

    def expect(self, value):
        if not self.take(value):
            raise ValueError(f"Expected {value} at {self.offset}")

    def value(self):
        kind, val = self.token()
        if kind in ("string", "number"):
            return val
        if kind == "identifier":
            if val in ("true", "false", "null"):
                return {"true": True, "false": False, "null": None}[val]
            return self.reader.constant(val)
        if val == "{":
            obj = {}
            while not self.take("}"):
                kind, key = self.token()
                if kind not in ("string", "identifier"):
                    raise ValueError("Invalid object key")
                if key in obj:
                    raise ValueError(f"Duplicate key: {key}")
                self.expect(":")
                obj[key] = self.value()
                if not self.take(","):
                    self.expect("}")
                    break
            return obj
        if val == "[":
            arr = []
            while not self.take("]"):
                arr.append(self.value())
                if not self.take(","):
                    self.expect("]")
                    break
            return arr
        raise ValueError(f"Unexpected token {val}")

def normalize(name):
    return " ".join("".join(c for c in unicodedata.normalize("NFKD", name) if not unicodedata.combining(c)).casefold().split())

def integer(value, maximum):
    return type(value) is int and 0 <= value <= maximum

def audit(source):
    reader = LiteralReader(source)
    identities = reader.constant("PL_2627_VERIFIED_IDENTITIES")
    clubs = [{**c, "division": 0} for c in reader.constant("PL_2627_PACK")["clubs"]] + reader.constant("ENGLAND_2627_EFL_CLUBS")
    membership = {c["id"]: c for c in clubs}
    if len(clubs) != 92 or len(membership) != 92:
        raise ValueError("Expected 92 unique club IDs")
    rows, issues, summaries, all_ids = [], [], [], set()
    for division, (prefix, target) in enumerate(zip(REGISTRIES, TARGETS)):
        registry = reader.constant(prefix + "_2627_RESEARCH_PACKS")
        expected = {c["id"] for c in clubs if c["division"] == division}
        if set(registry) != expected or len(registry) != target:
            raise ValueError(f"{prefix}: membership mismatch: {sorted(set(registry)^expected)}")
        for cid, pack in registry.items():
            if cid in all_ids or pack["clubId"] != cid or pack["players"] != 16 or len(pack["data"]) != 16:
                raise ValueError(f"{cid}: invalid squad declaration")
            all_ids.add(cid)
            verified = {x["footballName"]: x for x in identities.get(cid, [])}
            names = set()
            club_rows = []
            for name, raw in pack["data"].items():
                norm = normalize(name)
                if not norm or norm in names:
                    raise ValueError(f"{cid}: duplicate/blank player {name}")
                names.add(norm)
                identity = verified.get(name, {})
                shirt = raw.get("shirt", identity.get("shirt"))
                nationality = raw.get("nationality") or identity.get("nationality")
                position = raw.get("position")
                value = raw.get("marketValueM")
                missing = []
                if not integer(shirt, 99): missing.append("shirt")
                if not nationality: missing.append("nationality")
                if not integer(position, 7): missing.append("position")
                if type(value) not in (int, float) or not math.isfinite(value) or value < 0: missing.append("valuation")
                if missing: issues.append({"club": cid, "player": name, "missing": missing})
                row = {"division": prefix, "club": membership[cid]["name"], "club_id": cid, "player": name,
                       "shirt": shirt, "nationality": nationality, "position": position, "market_value_gbpm": value,
                       "missing": ";".join(missing), "source": pack.get("source"), "snapshot": pack.get("snapshot"),
                       "identity_source": identity.get("source"), "valuation_source": raw.get("marketValueSourceUrl"),
                       "squad_source": raw.get("seasonSquadSourceUrl")}
                rows.append(row); club_rows.append(row)
            summaries.append({"division": prefix, "club": cid, "players": len(club_rows),
                              "missing_fields": dict(collections.Counter(k for row in club_rows for k in row["missing"].split(";") if k)),
                              "goalkeepers": sum(row["position"] == 0 for row in club_rows)})
    cross_club = collections.defaultdict(list)
    for row in rows:
        cross_club[normalize(row["player"])].append({"player": row["player"], "club": row["club"]})
    duplicate_names = [v for v in cross_club.values() if len(v) > 1]
    division_detail = {}
    for prefix in REGISTRIES:
        pool = [r for r in rows if r["division"] == prefix]
        division_detail[prefix] = {"players": len(pool),
                                   "missing_valuations": sum("valuation" in r["missing"].split(";") for r in pool),
                                   "without_player_valuation_url": sum(not r["valuation_source"] for r in pool),
                                   "without_player_squad_url": sum(not r["squad_source"] for r in pool)}
    return rows, {"cross_club_name_matches": duplicate_names, "division_detail": division_detail, "clubs": len(all_ids), "players": len(rows), "division_players": dict(collections.Counter(r["division"] for r in rows)),
                  "missing_fields": dict(collections.Counter(k for issue in issues for k in issue["missing"])),
                  "incomplete_players": len(issues), "clubs_detail": summaries, "issues": issues,
                  "note": "Static source audit only. No live evidence verification, local overrides, game assets or installation changes."}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("html", type=pathlib.Path)
    p.add_argument("--out", type=pathlib.Path, required=True)
    args = p.parse_args()
    rows, report = audit(args.html.read_text(encoding="utf-8"))
    args.out.mkdir(parents=True, exist_ok=True)
    with (args.out / "rosters.csv").open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader(); writer.writerows(rows)
    (args.out / "audit.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k not in ("clubs_detail", "issues")}, indent=2))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
