#!/usr/bin/env python3
import sqlite3
import os
import json
from os.path import expanduser, join, exists

CONV_DIR = expanduser("~/.gemini/antigravity/conversations")

REPO_BASENAME_MAP = {
    "profile": "profile",
    "warn": "warn",
    "adhan-api": "adhan",
    "adhan-ce": "adhan-ce",
    "tmo": "tmo",
    "home-stretch-workouts": "home-stretch",
    "civics_128_app": "civics-128",
}


def parse_proto(b):
    fields = {}
    i = 0
    n = len(b)
    while i < n:
        val = 0
        shift = 0
        while i < n:
            byte = b[i]
            i += 1
            val |= (byte & 0x7F) << shift
            shift += 7
            if not (byte & 0x80):
                break
        field_num = val >> 3
        wire_type = val & 7
        if wire_type == 0:
            v = 0
            shift = 0
            while i < n:
                byte = b[i]
                i += 1
                v |= (byte & 0x7F) << shift
                shift += 7
                if not (byte & 0x80):
                    break
            fields.setdefault(field_num, []).append(v)
        elif wire_type == 2:
            length = 0
            shift = 0
            while i < n:
                byte = b[i]
                i += 1
                length |= (byte & 0x7F) << shift
                shift += 7
                if not (byte & 0x80):
                    break
            data = b[i : i + length]
            i += length
            fields.setdefault(field_num, []).append(data)
        elif wire_type == 1:
            i += 8
        elif wire_type == 5:
            i += 4
        else:
            break
    return fields


def extract_workspace_project(cur, tables):
    """Identify projectId strictly from trajectory_metadata_blob workspace URI."""
    if "trajectory_metadata_blob" not in tables:
        return None
    try:
        cur.execute("SELECT data FROM trajectory_metadata_blob")
        row = cur.fetchone()
        if not row or not row[0]:
            return None
        p = parse_proto(row[0])
        candidates = []
        if 7 in p and p[7]:
            candidates.append(p[7][0].decode("utf-8", "ignore"))
        if 1 in p and p[1]:
            p1 = parse_proto(p[1][0])
            if 1 in p1 and p1[1]:
                candidates.append(p1[1][0].decode("utf-8", "ignore"))
        for uri in candidates:
            if not uri.startswith("file:///") or uri.endswith(".json") or uri.endswith(".md"):
                continue
            base = uri.rstrip("/").split("/")[-1]
            if base in REPO_BASENAME_MAP:
                return REPO_BASENAME_MAP[base]
    except Exception:
        pass
    return None


def measure_all():
    if not exists(CONV_DIR):
        return {}

    project_totals = {}
    for f in sorted(os.listdir(CONV_DIR)):
        if not f.endswith(".db"):
            continue
        db = join(CONV_DIR, f)
        try:
            conn = sqlite3.connect(db)
            cur = conn.cursor()
            cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
            tables = [r[0] for r in cur.fetchall()]
        except Exception:
            continue

        proj_id = extract_workspace_project(cur, tables)
        if not proj_id:
            conn.close()
            continue

        total_input = 0
        total_cached = 0
        total_output = 0
        total_calls = 0
        models = set()

        if "gen_metadata" in tables:
            try:
                cur.execute("SELECT idx, data FROM gen_metadata")
                for _, data in cur.fetchall():
                    p = parse_proto(data)
                    if 1 in p:
                        p1 = parse_proto(p[1][0])
                        if 19 in p1:
                            m_name = p1[19][0].decode("utf-8", "ignore")
                            if m_name and m_name != "<synthetic>":
                                models.add(m_name)
                        if 4 in p1:
                            p4 = parse_proto(p1[4][0])
                            inp = p4.get(2, [0])[0]
                            out = p4.get(3, [0])[0]
                            cached = p4.get(5, [0])[0]
                            total_input += inp
                            total_output += out
                            total_cached += cached
                            total_calls += 1
            except Exception:
                pass

        conn.close()
        total_tokens = total_input + total_cached + total_output
        stats = project_totals.setdefault(
            proj_id,
            {
                "calls": 0,
                "input": 0,
                "cached": 0,
                "output": 0,
                "total": 0,
                "models": set(),
                "convs": 0,
            },
        )
        stats["calls"] += total_calls
        stats["input"] += total_input
        stats["cached"] += total_cached
        stats["output"] += total_output
        stats["total"] += total_tokens
        stats["models"].update(models)
        stats["convs"] += 1

    for pid in project_totals:
        project_totals[pid]["models"] = sorted(list(project_totals[pid]["models"]))

    return project_totals


if __name__ == "__main__":
    res = measure_all()
    print(json.dumps(res, indent=2))
