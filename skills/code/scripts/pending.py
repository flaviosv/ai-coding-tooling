#!/usr/bin/env python3
"""Validate a code skill pending.md (slices table, items table, Done table, and the progress.md beside it) and compute the next free numbers.

Tables are found by their "## " heading: the first items-header table is the items table, the one under the Done heading is the Done table, and any other items-header table is a side table (e.g. "Future Features").

Usage:
  pending.py check <pending.md>   exit 0 when consistent, 1 with one line per violation
  pending.py next  <pending.md>   prints "item=<N> slice=<NNN>"

The headers used before the rename ("Increment") are still accepted, so older files stay valid.
"""
import re
import sys
from pathlib import Path

LANGS = {
    "en-US": {
        "header": ["#", "Item", "Status", "Depends on", "Slice", "Details"],
        "reserved": ["Slices", "Increments", "Items", "Done Items"],
        "done_heading": "Done Items",
        "inc_header": ["Slice Number", "Title", "Status"],
        "inc_statuses": ["Open", "In Progress", "Done"],
        "open": ["Open", "Researching", "Researched", "Planning", "Planned", "Implementing"],
        "moved": ["Done", "Rejected"],
        "closed": {"Done": "done", "Declined": "declined", "Rejected": "rejected"},
        "progress_heading": "Slice",
        "legacy_progress_heading": "Increment",
        "progress_types": ["decision", "done", "change", "customization", "addition"],
    },
    "pt-BR": {
        "header": ["#", "Item", "Estado", "Depende de", "Slice", "Detalhe"],
        "reserved": ["Slices", "Incrementos", "Itens", "Itens Feitos"],
        "done_heading": "Itens Feitos",
        "inc_header": ["Número do Slice", "Título", "Estado"],
        "inc_statuses": ["Aberto", "Em Andamento", "Feito"],
        "open": ["Aberto", "Em Pesquisa", "Pesquisado", "Em Planejamento", "Planejado", "Desenvolvimento"],
        "moved": ["Feito", "Rejeitado"],
        "closed": {"Feito": "feito", "Recusado": "recusado", "Rejeitado": "rejeitado"},
        "progress_heading": "Slice",
        "legacy_progress_heading": "Incremento",
        "progress_types": ["decisão", "feito", "mudança", "customização", "adição"],
    },
}
DETAILS_MAX = 200
ENTRY_MAX = 200
PROGRESS_FILE = "progress.md"
NONE = "—"
LEGACY_CELLS = {"Increment": "Slice", "Increment Number": "Slice Number", "Incremento": "Slice", "Número do Incremento": "Número do Slice"}
SECTION = re.compile(r"^## (\d+) — (.+?)(?: \(([^()]+)\))?\s*$")
SLICE_DIR = re.compile(r"^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*$")
PROGRESS_SECTION = re.compile(r"^## (\S+) (\d{3}) — (.+?)\s*$")
PROGRESS_ENTRY = re.compile(r"^- (\d{4}-\d{2}-\d{2}) · (\S+) · (.+)$")


def cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def read_rows(lines, start):
    rows = []
    for n, line in enumerate(lines[start + 2:], start + 3):
        if not line.startswith("|"):
            break
        rows.append((n, cells(line)))
    return rows


def parse(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    tables, inc_tables = [], []
    heading = None
    for i, line in enumerate(lines):
        if line.startswith("## "):
            heading = line[3:].strip()
        if not line.startswith("|"):
            continue
        row = [LEGACY_CELLS.get(c, c) for c in cells(line)]
        for lang, spec in LANGS.items():
            if row == spec["header"]:
                kind = "items" if not tables else "done" if heading == spec["done_heading"] else "side"
                tables.append({"line": i, "lang": lang, "heading": heading, "kind": kind, "rows": read_rows(lines, i)})
            elif row == spec["inc_header"]:
                inc_tables.append((i, lang))
    inc_rows = read_rows(lines, inc_tables[0][0]) if len(inc_tables) == 1 else []
    sections = {}
    for n, line in enumerate(lines, 1):
        m = SECTION.match(line)
        if m:
            sections.setdefault(int(m.group(1)), []).append((n, m.group(2), m.group(3)))
    return tables, sections, inc_tables, inc_rows


def structure_error(tables):
    if not tables or sum(t["kind"] == "done" for t in tables) > 1:
        return f"expected one items table, at most one Done table and any side tables, found {len(tables)} tables with the items header"
    other = next((t["lang"] for t in tables if t["lang"] != tables[0]["lang"]), None)
    if other:
        return f"the items table is in {tables[0]['lang']} but another table is in {other}"
    return None


def side_table_errors(tables, spec):
    errors, seen = [], []
    for t in tables:
        if t["kind"] != "side":
            continue
        name, where = t["heading"], f"line {t['line'] + 1}"
        if not name:
            errors.append(f"{where}: side table has no '## <name>' heading above it")
        elif name in spec["reserved"] or SECTION.match(f"## {name}"):
            errors.append(f"{where}: side table name '{name}' is reserved or looks like an item section; rename it")
        elif name in seen:
            errors.append(f"{where}: more than one side table named '{name}'")
        seen.append(name)
    return errors


def slice_folders(root):
    found = {}
    for d in root.iterdir():
        m = SLICE_DIR.match(d.name)
        if d.is_dir() and m:
            found.setdefault(m.group(1), []).append(d.name)
    return found


def check_progress(path, lang, incs):
    spec = LANGS[lang]
    errors = []
    seen = []
    current = None
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if line.startswith("## "):
            m = PROGRESS_SECTION.match(line)
            if not m or m.group(1) not in (spec["progress_heading"], spec["legacy_progress_heading"]):
                errors.append(f"{PROGRESS_FILE} line {n}: section must be '## {spec['progress_heading']} NNN — <slug>'")
                current = None
                continue
            code, slug = m.group(2), m.group(3)
            current = code
            if code in seen:
                errors.append(f"{PROGRESS_FILE} line {n}: more than one section for slice {code}")
            elif seen and code < seen[-1]:
                errors.append(f"{PROGRESS_FILE} line {n}: sections must be in ascending slice order")
            seen.append(code)
            if code not in incs:
                errors.append(f"{PROGRESS_FILE} line {n}: slice {code} has no folder '{code}-<slug>/' next to pending.md")
            elif f"{code}-{slug}" not in incs[code]:
                errors.append(f"{PROGRESS_FILE} line {n}: slug '{slug}' differs from folder '{incs[code][0]}'")
        elif current and line.strip():
            m = PROGRESS_ENTRY.match(line)
            if not m:
                errors.append(f"{PROGRESS_FILE} line {n}: entry must be '- YYYY-MM-DD · <type> · <text>'")
            elif m.group(2) not in spec["progress_types"]:
                errors.append(f"{PROGRESS_FILE} line {n}: type '{m.group(2)}' is not one of: {', '.join(spec['progress_types'])}")
            elif len(m.group(3)) > ENTRY_MAX:
                errors.append(f"{PROGRESS_FILE} line {n}: text has {len(m.group(3))} characters, max {ENTRY_MAX}; shorten it or point to the file")
    return errors


def check_slices(inc_tables, inc_rows, lang, incs, rows):
    spec = LANGS[lang]
    if not inc_tables:
        return [f"no slices table; add '| {' | '.join(spec['inc_header'])} |' above the items table, one row per slice"]
    if len(inc_tables) != 1:
        return [f"expected exactly one slices table, found {len(inc_tables)}"]
    if inc_tables[0][1] != lang:
        return [f"slices table is in {inc_tables[0][1]} but the items table is in {lang}"]
    _, *working = spec["open"]
    working.remove(spec["open"][2])
    closed = list(spec["closed"])
    statuses = spec["inc_statuses"]
    errors = []
    seen = []
    for line, row in inc_rows:
        where = f"line {line}"
        if len(row) != 3:
            errors.append(f"{where}: expected 3 cells in the slices table, found {len(row)}")
            continue
        code, title, status = row
        if not re.fullmatch(r"\d{3}", code):
            errors.append(f"{where}: Slice Number must be 3 digits, found '{code}'")
            continue
        where = f"line {line} (slice {code})"
        if code in seen:
            errors.append(f"{where}: duplicate slice number")
        elif seen and code < seen[-1]:
            errors.append(f"{where}: slices must be in ascending order")
        seen.append(code)
        if code not in incs and status != statuses[0]:
            errors.append(f"{where}: no folder '{code}-<slug>/' next to pending.md")
        if not title:
            errors.append(f"{where}: Title is empty")
        if status not in statuses:
            errors.append(f"{where}: Status '{status}' is not one of: {', '.join(statuses)}")
            continue
        items = [r for _, r in rows if len(r) == 6 and r[4] == code]
        if status == statuses[0]:
            for r in items:
                if r[2] in working:
                    errors.append(f"{where}: is {status} but item #{r[0]} is {r[2]}; set the slice to {statuses[1]}")
        elif status == statuses[2]:
            for r in items:
                if r[2] not in closed:
                    errors.append(f"{where}: is {status} but item #{r[0]} is {r[2]}; close the item or move it to another slice")
    for code in sorted(incs):
        if code not in seen:
            errors.append(f"slice {code} has a folder but no row in the slices table")
    return errors


def check(path):
    errors = []
    tables, sections, inc_tables, inc_rows = parse(path)
    broken = structure_error(tables)
    if broken:
        return [broken]
    lang = tables[0]["lang"]
    spec = LANGS[lang]
    errors += side_table_errors(tables, spec)
    suffix_of = spec["closed"]
    statuses = spec["open"] + list(suffix_of)
    incs = slice_folders(path.parent)
    for code, names in incs.items():
        if len(names) > 1:
            errors.append(f"slice {code} has more than one folder: {', '.join(sorted(names))}")
    rows = [r for t in tables if t["kind"] != "side" for r in t["rows"]]
    errors += check_slices(inc_tables, inc_rows, lang, incs, rows)
    listed = {row[0] for _, row in inc_rows}
    all_rows = [r for t in tables for r in t["rows"]]

    numbers = []
    last = {}
    tagged = [(line, row, t["kind"], k) for k, t in enumerate(tables) for line, row in t["rows"]]
    for line, row, kind, k in tagged:
        in_done = kind == "done"
        where = f"line {line}"
        if len(row) != 6:
            errors.append(f"{where}: expected 6 cells, found {len(row)}")
            continue
        num, item, status, depends, inc, details = row
        if not re.fullmatch(r"[1-9]\d*", num):
            errors.append(f"{where}: '#' must be a positive integer, found '{num}'")
            continue
        n = int(num)
        where = f"line {line} (#{n})"
        if n in numbers:
            errors.append(f"{where}: duplicate item number")
        if n < last.get(k, 0):
            errors.append(f"{where}: rows must be in ascending '#' order")
        last[k] = n
        numbers.append(n)
        if not item:
            errors.append(f"{where}: Item is empty")
        if status not in statuses:
            errors.append(f"{where}: Status '{status}' is not one of: {', '.join(statuses)}")
        elif status in spec["moved"] and not in_done:
            errors.append(f"{where}: Status is {status}; move the row to the Done table below the items table, creating it if missing")
        elif status not in spec["moved"] and in_done:
            errors.append(f"{where}: only {' and '.join(spec['moved'])} items belong in the Done table, found '{status}'")
        if depends != NONE:
            deps = [d.strip() for d in depends.split(",")]
            if not all(re.fullmatch(r"[1-9]\d*", d) for d in deps):
                errors.append(f"{where}: Depends on must be item numbers ('3' or '3, 5') or '{NONE}', found '{depends}'")
        if inc != NONE:
            if not re.fullmatch(r"\d{3}", inc):
                errors.append(f"{where}: Slice must be a 3-digit number or '{NONE}', found '{inc}'")
            elif inc not in incs and inc not in listed:
                errors.append(f"{where}: Slice {inc} has no row in the slices table")
        if not details:
            errors.append(f"{where}: Details is empty")
        elif len(details) > DETAILS_MAX:
            errors.append(f"{where}: Details has {len(details)} characters, max {DETAILS_MAX}; move the rest to the section")

        found = sections.get(n)
        if not found:
            errors.append(f"{where}: no section '## {n} — {item}'")
            continue
        if len(found) > 1:
            errors.append(f"{where}: {len(found)} sections numbered {n}")
        _, title, suffix = found[0]
        if title != item:
            errors.append(f"{where}: Item '{item}' differs from section title '{title}'")
        expected = suffix_of.get(status)
        if suffix != expected:
            want = f"'({expected})'" if expected else "no status suffix"
            errors.append(f"{where}: section title must have {want} for status '{status}'")

    for line, row in all_rows:
        if len(row) == 6 and row[3] != NONE and re.fullmatch(r"[1-9]\d*", row[0]):
            for d in (x.strip() for x in row[3].split(",")):
                if d.isdigit() and int(d) not in numbers:
                    errors.append(f"line {line} (#{row[0]}): depends on item {d}, which is not in the table")
                if d == row[0]:
                    errors.append(f"line {line} (#{row[0]}): depends on itself")

    for n, found in sections.items():
        if n not in numbers:
            errors.append(f"line {found[0][0]}: section {n} has no row in the table")

    progress = path.parent / PROGRESS_FILE
    if progress.is_file():
        errors += check_progress(progress, lang, incs)
    return errors


def next_numbers(path):
    tables, sections, _, inc_rows = parse(path)
    used = {int(r[0]) for t in tables for _, r in t["rows"] if r and r[0].isdigit()} | set(sections)
    incs = slice_folders(path.parent)
    item = max(used, default=0) + 1
    listed = {row[0] for _, row in inc_rows if re.fullmatch(r"\d{3}", row[0])}
    inc = max((int(c) for c in set(incs) | listed), default=0) + 1
    return item, f"{inc:03d}"


def main(argv):
    if len(argv) != 3 or argv[1] not in ("check", "next"):
        print(__doc__.strip(), file=sys.stderr)
        return 2
    path = Path(argv[2])
    if not path.is_file():
        print(f"not a file: {path}", file=sys.stderr)
        return 2
    if argv[1] == "next":
        item, inc = next_numbers(path)
        print(f"item={item} slice={inc}")
        return 0
    errors = check(path)
    for e in errors:
        print(e)
    if not errors:
        print("ok")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
