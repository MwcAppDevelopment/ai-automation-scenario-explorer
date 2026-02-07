#!/usr/bin/env python3
"""
Checkpoint 1: Data Ingestion
Downloads O*NET and BLS OEWS data, parses them, and loads into SQLite.
"""

import csv
import os
import sqlite3
import sys
import urllib.request
import zipfile
from pathlib import Path

import openpyxl

# --- Configuration ---
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_DIR / "data"
DB_PATH = DATA_DIR / "onet_bls.sqlite"

ONET_URL = "https://www.onetcenter.org/dl_files/database/db_30_1_text.zip"
ONET_ZIP = DATA_DIR / "db_30_1_text.zip"
ONET_DIR = DATA_DIR / "db_30_1_text"

BLS_URL = "https://www.bls.gov/oes/special-requests/oesm24nat.zip"
BLS_ZIP = DATA_DIR / "oesm24nat.zip"
BLS_DIR = DATA_DIR / "oesm24nat"

# O*NET files we need (tab-delimited .txt)
ONET_FILES = {
    "occupation_data": "Occupation Data.txt",
    "task_statements": "Task Statements.txt",
    "task_ratings": "Task Ratings.txt",
    "dwa_reference": "DWA Reference.txt",
    "tasks_to_dwas": "Tasks to DWAs.txt",
}


def download_file(url, dest):
    """Download a file with progress reporting."""
    if dest.exists():
        print(f"  Already downloaded: {dest.name}")
        return
    print(f"  Downloading {url} ...")
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (research-project) Python/3.10",
        "Accept": "*/*",
    })
    with urllib.request.urlopen(req) as response:
        with open(dest, "wb") as f:
            f.write(response.read())
    size_mb = dest.stat().st_size / (1024 * 1024)
    print(f"  Saved {dest.name} ({size_mb:.1f} MB)")


def extract_zip(zip_path, dest_dir):
    """Extract a zip file."""
    if dest_dir.exists() and any(dest_dir.iterdir()):
        print(f"  Already extracted: {dest_dir.name}/")
        return
    print(f"  Extracting {zip_path.name} ...")
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(dest_dir)
    print(f"  Extracted to {dest_dir.name}/")


def read_onet_tsv(filepath):
    """Read an O*NET tab-delimited file, return list of dicts."""
    rows = []
    with open(filepath, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter="\t")
        for row in reader:
            rows.append(row)
    return rows


def create_tables(conn):
    """Create all SQLite tables."""
    conn.executescript("""
        DROP TABLE IF EXISTS occupations;
        DROP TABLE IF EXISTS task_statements;
        DROP TABLE IF EXISTS task_ratings;
        DROP TABLE IF EXISTS dwa_reference;
        DROP TABLE IF EXISTS tasks_to_dwas;
        DROP TABLE IF EXISTS bls_employment;
        DROP TABLE IF EXISTS occupation_employment;

        CREATE TABLE occupations (
            onet_soc_code TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT
        );

        CREATE TABLE task_statements (
            onet_soc_code TEXT NOT NULL,
            task_id TEXT NOT NULL,
            task TEXT NOT NULL,
            task_type TEXT,
            PRIMARY KEY (onet_soc_code, task_id)
        );

        CREATE TABLE task_ratings (
            onet_soc_code TEXT NOT NULL,
            task_id TEXT NOT NULL,
            scale_id TEXT NOT NULL,
            category TEXT,
            data_value REAL,
            n INTEGER,
            recommend_suppress TEXT
        );

        CREATE TABLE dwa_reference (
            dwa_id TEXT PRIMARY KEY,
            dwa_title TEXT NOT NULL,
            element_id TEXT,
            iwa_id TEXT
        );

        CREATE TABLE tasks_to_dwas (
            onet_soc_code TEXT NOT NULL,
            task_id TEXT NOT NULL,
            dwa_id TEXT NOT NULL
        );

        CREATE TABLE bls_employment (
            occ_code TEXT NOT NULL,
            occ_title TEXT,
            o_group TEXT,
            tot_emp INTEGER,
            a_median INTEGER,
            h_median REAL,
            naics TEXT,
            naics_title TEXT,
            PRIMARY KEY (occ_code, naics)
        );

        -- Final joined table: O*NET occupations with BLS employment data
        -- employment_share splits BLS employment evenly among O*NET specializations
        -- sharing the same BLS SOC code, to avoid double-counting
        CREATE TABLE occupation_employment (
            onet_soc_code TEXT NOT NULL,
            bls_soc_code TEXT,
            title TEXT NOT NULL,
            description TEXT,
            employment INTEGER,
            employment_share INTEGER,
            median_annual_wage INTEGER,
            median_hourly_wage REAL,
            PRIMARY KEY (onet_soc_code)
        );

        CREATE INDEX idx_task_statements_occ ON task_statements(onet_soc_code);
        CREATE INDEX idx_task_ratings_occ ON task_ratings(onet_soc_code, task_id);
        CREATE INDEX idx_tasks_to_dwas_occ ON tasks_to_dwas(onet_soc_code);
        CREATE INDEX idx_tasks_to_dwas_dwa ON tasks_to_dwas(dwa_id);
        CREATE INDEX idx_bls_occ ON bls_employment(occ_code);
    """)


def load_onet_data(conn):
    """Load O*NET data into SQLite."""
    print("\nLoading O*NET data...")

    # Occupations
    rows = read_onet_tsv(ONET_DIR / ONET_FILES["occupation_data"])
    conn.executemany(
        "INSERT OR IGNORE INTO occupations (onet_soc_code, title, description) VALUES (?, ?, ?)",
        [(r["O*NET-SOC Code"], r["Title"], r["Description"]) for r in rows],
    )
    count = conn.execute("SELECT COUNT(*) FROM occupations").fetchone()[0]
    print(f"  Occupations: {count}")

    # Task Statements
    rows = read_onet_tsv(ONET_DIR / ONET_FILES["task_statements"])
    conn.executemany(
        "INSERT OR IGNORE INTO task_statements (onet_soc_code, task_id, task, task_type) VALUES (?, ?, ?, ?)",
        [(r["O*NET-SOC Code"], r["Task ID"], r["Task"], r.get("Task Type", "")) for r in rows],
    )
    count = conn.execute("SELECT COUNT(*) FROM task_statements").fetchone()[0]
    print(f"  Task Statements: {count}")

    # Task Ratings
    rows = read_onet_tsv(ONET_DIR / ONET_FILES["task_ratings"])
    conn.executemany(
        """INSERT INTO task_ratings
           (onet_soc_code, task_id, scale_id, category, data_value, n, recommend_suppress)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        [
            (
                r["O*NET-SOC Code"],
                r["Task ID"],
                r["Scale ID"],
                r.get("Category", ""),
                float(r["Data Value"]) if r.get("Data Value") else None,
                int(r["N"]) if r.get("N") and r["N"] not in ("", "n/a", "N/A") else None,
                r.get("Recommend Suppress", ""),
            )
            for r in rows
        ],
    )
    count = conn.execute("SELECT COUNT(*) FROM task_ratings").fetchone()[0]
    print(f"  Task Ratings: {count}")

    # DWA Reference
    rows = read_onet_tsv(ONET_DIR / ONET_FILES["dwa_reference"])
    conn.executemany(
        "INSERT OR IGNORE INTO dwa_reference (dwa_id, dwa_title, element_id, iwa_id) VALUES (?, ?, ?, ?)",
        [(r["DWA ID"], r["DWA Title"], r.get("Element ID", ""), r.get("IWA ID", "")) for r in rows],
    )
    count = conn.execute("SELECT COUNT(*) FROM dwa_reference").fetchone()[0]
    print(f"  DWA Reference entries: {count}")

    # Tasks to DWAs crosswalk
    rows = read_onet_tsv(ONET_DIR / ONET_FILES["tasks_to_dwas"])
    conn.executemany(
        "INSERT INTO tasks_to_dwas (onet_soc_code, task_id, dwa_id) VALUES (?, ?, ?)",
        [(r["O*NET-SOC Code"], r["Task ID"], r["DWA ID"]) for r in rows],
    )
    count = conn.execute("SELECT COUNT(*) FROM tasks_to_dwas").fetchone()[0]
    print(f"  Task-to-DWA links: {count}")


def load_bls_data(conn):
    """Load BLS OEWS data from Excel into SQLite."""
    print("\nLoading BLS OEWS data...")

    # Find the Excel file
    xlsx_files = list(BLS_DIR.rglob("*.xlsx"))
    if not xlsx_files:
        print("  ERROR: No .xlsx files found in BLS download")
        sys.exit(1)

    xlsx_path = xlsx_files[0]
    print(f"  Reading {xlsx_path.name} ...")

    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    # Use the first sheet (main data)
    ws = wb.worksheets[0]

    # Read header row
    rows_iter = ws.iter_rows(values_only=True)
    header = [str(h).strip() if h else "" for h in next(rows_iter)]

    # Build column index
    col_idx = {name: i for i, name in enumerate(header)}

    required = ["OCC_CODE", "OCC_TITLE", "O_GROUP", "TOT_EMP", "A_MEDIAN", "H_MEDIAN", "NAICS", "NAICS_TITLE"]
    for col in required:
        if col not in col_idx:
            print(f"  WARNING: Column '{col}' not found. Available: {list(col_idx.keys())[:20]}")

    def safe_int(val):
        if val is None or str(val).strip() in ("", "*", "**", "#"):
            return None
        try:
            return int(float(str(val).replace(",", "")))
        except (ValueError, TypeError):
            return None

    def safe_float(val):
        if val is None or str(val).strip() in ("", "*", "**", "#"):
            return None
        try:
            return float(str(val).replace(",", ""))
        except (ValueError, TypeError):
            return None

    insert_count = 0
    for row in rows_iter:
        if row is None or all(c is None for c in row):
            continue

        occ_code = str(row[col_idx["OCC_CODE"]]).strip() if row[col_idx.get("OCC_CODE", 0)] else ""
        if not occ_code or occ_code == "None":
            continue

        naics = str(row[col_idx.get("NAICS", 0)]).strip() if col_idx.get("NAICS") is not None and row[col_idx["NAICS"]] else ""

        conn.execute(
            """INSERT OR IGNORE INTO bls_employment
               (occ_code, occ_title, o_group, tot_emp, a_median, h_median, naics, naics_title)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                occ_code,
                str(row[col_idx["OCC_TITLE"]]).strip() if row[col_idx.get("OCC_TITLE", 0)] else "",
                str(row[col_idx["O_GROUP"]]).strip() if row[col_idx.get("O_GROUP", 0)] else "",
                safe_int(row[col_idx["TOT_EMP"]]),
                safe_int(row[col_idx["A_MEDIAN"]]),
                safe_float(row[col_idx["H_MEDIAN"]]),
                naics,
                str(row[col_idx.get("NAICS_TITLE", 0)]).strip() if col_idx.get("NAICS_TITLE") is not None and row[col_idx["NAICS_TITLE"]] else "",
            ),
        )
        insert_count += 1

    wb.close()
    count = conn.execute("SELECT COUNT(*) FROM bls_employment").fetchone()[0]
    print(f"  BLS rows loaded: {count}")

    # Show how many are detailed-level, cross-industry
    detailed = conn.execute(
        "SELECT COUNT(*) FROM bls_employment WHERE o_group = 'detailed' AND naics = '000000'"
    ).fetchone()[0]
    print(f"  Detailed-level, cross-industry occupations: {detailed}")


def build_crosswalk(conn):
    """Join O*NET occupations with BLS employment data."""
    print("\nBuilding O*NET → BLS crosswalk...")

    # Strategy: truncate O*NET code (XX-XXXX.XX) to BLS code (XX-XXXX)
    # Use cross-industry (NAICS=000000), detailed-level data
    conn.execute("""
        INSERT OR IGNORE INTO occupation_employment
            (onet_soc_code, bls_soc_code, title, description, employment,
             employment_share, median_annual_wage, median_hourly_wage)
        SELECT
            o.onet_soc_code,
            b.occ_code,
            o.title,
            o.description,
            b.tot_emp,
            NULL,
            b.a_median,
            b.h_median
        FROM occupations o
        LEFT JOIN bls_employment b
            ON SUBSTR(o.onet_soc_code, 1, 7) = b.occ_code
            AND b.naics = '000000'
            AND b.o_group = 'detailed'
    """)

    total = conn.execute("SELECT COUNT(*) FROM occupation_employment").fetchone()[0]
    matched = conn.execute("SELECT COUNT(*) FROM occupation_employment WHERE employment IS NOT NULL").fetchone()[0]
    unmatched = conn.execute("SELECT COUNT(*) FROM occupation_employment WHERE employment IS NULL").fetchone()[0]

    print(f"  Total O*NET occupations in crosswalk: {total}")
    print(f"  Matched with BLS employment data: {matched}")
    print(f"  Unmatched (no BLS data): {unmatched}")

    # For unmatched, try broader SOC codes (some O*NET specializations map to broad groups)
    unmatched_codes = conn.execute(
        "SELECT onet_soc_code FROM occupation_employment WHERE employment IS NULL"
    ).fetchall()

    updated = 0
    for (onet_code,) in unmatched_codes:
        bls_base = onet_code[:7]  # XX-XXXX
        # Try broad group: XX-XXX0
        broad_code = bls_base[:6] + "0"
        result = conn.execute(
            "SELECT tot_emp, a_median, h_median FROM bls_employment WHERE occ_code = ? AND naics = '000000' AND o_group = 'broad'",
            (broad_code,),
        ).fetchone()
        if result and result[0] is not None:
            conn.execute(
                """UPDATE occupation_employment
                   SET employment = ?, median_annual_wage = ?, median_hourly_wage = ?, bls_soc_code = ?
                   WHERE onet_soc_code = ?""",
                (result[0], result[1], result[2], broad_code, onet_code),
            )
            updated += 1

    if updated:
        print(f"  Additional matches via broad SOC codes: {updated}")

    final_matched = conn.execute("SELECT COUNT(*) FROM occupation_employment WHERE employment IS NOT NULL").fetchone()[0]
    final_unmatched = conn.execute("SELECT COUNT(*) FROM occupation_employment WHERE employment IS NULL").fetchone()[0]
    print(f"  Final matched: {final_matched}")
    print(f"  Final unmatched: {final_unmatched}")

    # Compute employment_share: split BLS employment evenly among O*NET specializations
    # sharing the same BLS SOC code, to avoid double-counting in aggregate stats
    conn.execute("""
        UPDATE occupation_employment
        SET employment_share = CAST(
            employment * 1.0 / (
                SELECT COUNT(*)
                FROM occupation_employment oe2
                WHERE oe2.bls_soc_code = occupation_employment.bls_soc_code
                  AND oe2.employment IS NOT NULL
            ) AS INTEGER
        )
        WHERE employment IS NOT NULL
    """)

    dedup_total = conn.execute("SELECT SUM(employment_share) FROM occupation_employment WHERE employment_share IS NOT NULL").fetchone()[0]
    raw_total = conn.execute("SELECT SUM(employment) FROM occupation_employment WHERE employment IS NOT NULL").fetchone()[0]
    print(f"\n  Raw employment total (with double-counting): {raw_total:,}")
    print(f"  De-duplicated employment total (employment_share): {dedup_total:,}")


def print_summary(conn):
    """Print summary statistics."""
    print("\n" + "=" * 60)
    print("SUMMARY STATISTICS")
    print("=" * 60)

    occ_count = conn.execute("SELECT COUNT(*) FROM occupations").fetchone()[0]
    print(f"\nO*NET Occupations: {occ_count}")

    task_count = conn.execute("SELECT COUNT(*) FROM task_statements").fetchone()[0]
    print(f"Task Statements: {task_count}")

    dwa_count = conn.execute("SELECT COUNT(*) FROM dwa_reference").fetchone()[0]
    print(f"Detailed Work Activities (DWAs): {dwa_count}")

    task_dwa_links = conn.execute("SELECT COUNT(*) FROM tasks_to_dwas").fetchone()[0]
    print(f"Task-to-DWA links: {task_dwa_links}")

    # Unique DWAs actually linked to tasks
    linked_dwas = conn.execute("SELECT COUNT(DISTINCT dwa_id) FROM tasks_to_dwas").fetchone()[0]
    print(f"Unique DWAs linked to tasks: {linked_dwas}")

    # Employment stats (using employment_share to avoid double-counting)
    matched = conn.execute("SELECT COUNT(*) FROM occupation_employment WHERE employment IS NOT NULL").fetchone()[0]
    total_emp = conn.execute("SELECT SUM(employment_share) FROM occupation_employment WHERE employment_share IS NOT NULL").fetchone()[0]
    print(f"\nOccupations with BLS employment data: {matched}")
    print(f"Total employment covered (de-duplicated): {total_emp:,}" if total_emp else "Total employment covered: N/A")

    # Assuming 2,080 hours/year (40 hrs/week × 52 weeks)
    if total_emp:
        total_hours = total_emp * 2080
        print(f"Total annual labor hours: {total_hours:,}")
        print(f"  (~{total_hours / 1e9:.1f} billion hours)")

    # Top 10 occupations by employment_share
    print(f"\nTop 10 occupations by employment (de-duplicated share):")
    top10 = conn.execute(
        """SELECT title, employment_share, median_annual_wage, bls_soc_code,
                  (SELECT COUNT(*) FROM occupation_employment oe2
                   WHERE oe2.bls_soc_code = oe.bls_soc_code AND oe2.employment IS NOT NULL) as n_sharing
           FROM occupation_employment oe
           WHERE employment_share IS NOT NULL
           ORDER BY employment_share DESC
           LIMIT 10"""
    ).fetchall()
    for title, emp, wage, bls, n_sharing in top10:
        wage_str = f"${wage:,}" if wage else "N/A"
        share_note = f" (1/{n_sharing} of {bls})" if n_sharing > 1 else ""
        print(f"  {emp:>10,}  {wage_str:>10}  {title}{share_note}")

    # Coverage: occupations with tasks and DWAs
    occ_with_tasks = conn.execute(
        "SELECT COUNT(DISTINCT onet_soc_code) FROM task_statements"
    ).fetchone()[0]
    occ_with_dwas = conn.execute(
        "SELECT COUNT(DISTINCT onet_soc_code) FROM tasks_to_dwas"
    ).fetchone()[0]
    print(f"\nOccupations with task statements: {occ_with_tasks}")
    print(f"Occupations with DWA links: {occ_with_dwas}")

    # DWAs per occupation stats
    dwa_per_occ = conn.execute(
        """SELECT onet_soc_code, COUNT(DISTINCT dwa_id) as n_dwas
           FROM tasks_to_dwas GROUP BY onet_soc_code"""
    ).fetchall()
    if dwa_per_occ:
        counts = [r[1] for r in dwa_per_occ]
        print(f"\nDWAs per occupation: min={min(counts)}, max={max(counts)}, "
              f"mean={sum(counts)/len(counts):.1f}, median={sorted(counts)[len(counts)//2]}")

    # Task importance/frequency coverage (overall means use category='n/a')
    importance_count = conn.execute(
        "SELECT COUNT(*) FROM task_ratings WHERE scale_id = 'IM' AND category = 'n/a'"
    ).fetchone()[0]
    relevance_count = conn.execute(
        "SELECT COUNT(*) FROM task_ratings WHERE scale_id = 'RT' AND category = 'n/a'"
    ).fetchone()[0]
    print(f"\nTask importance ratings (overall mean): {importance_count}")
    print(f"Task relevance ratings (overall mean): {relevance_count}")

    print("\n" + "=" * 60)


def main():
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # Step 1: Download
    print("Step 1: Downloading data...")
    download_file(ONET_URL, ONET_ZIP)
    download_file(BLS_URL, BLS_ZIP)

    # Step 2: Extract
    print("\nStep 2: Extracting archives...")
    extract_zip(ONET_ZIP, ONET_DIR)
    extract_zip(BLS_ZIP, BLS_DIR)

    # Verify O*NET files exist
    for key, filename in ONET_FILES.items():
        filepath = ONET_DIR / filename
        if not filepath.exists():
            # Try looking in subdirectories
            found = list(ONET_DIR.rglob(filename))
            if found:
                ONET_FILES[key] = str(found[0].relative_to(ONET_DIR))
                print(f"  Found {filename} at {ONET_FILES[key]}")
            else:
                print(f"  ERROR: Cannot find {filename}")
                print(f"  Contents of {ONET_DIR}:")
                for p in sorted(ONET_DIR.rglob("*"))[:30]:
                    print(f"    {p.relative_to(ONET_DIR)}")
                sys.exit(1)

    # Step 3: Load into SQLite
    print(f"\nStep 3: Loading into SQLite ({DB_PATH.name})...")
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")

    create_tables(conn)
    load_onet_data(conn)
    conn.commit()

    load_bls_data(conn)
    conn.commit()

    # Step 4: Build crosswalk
    build_crosswalk(conn)
    conn.commit()

    # Step 5: Summary
    print_summary(conn)

    conn.close()
    print(f"\nDatabase saved to: {DB_PATH}")
    print(f"Database size: {DB_PATH.stat().st_size / (1024*1024):.1f} MB")


if __name__ == "__main__":
    main()
