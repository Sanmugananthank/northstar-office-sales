"""Reproduce Northstar Office results from the portfolio CSV using only Python and SQLite."""

import csv
import sqlite3
from datetime import date, timedelta
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGIONS = ("Asia Pacific", "Europe", "North America")
PRODUCTS = ("Chairs", "Desks", "Storage")
WEEKS = [(date(2026, 7, 20) + timedelta(weeks=i)).isoformat() for i in range(8)]


def load(db):
    """Require the complete weekly grid before calculating any comparisons."""
    db.execute("""
        CREATE TABLE sales (
            week TEXT NOT NULL, period TEXT NOT NULL, region TEXT NOT NULL,
            product TEXT NOT NULL, orders INTEGER NOT NULL,
            grossRevenueUsd INTEGER NOT NULL, discountUsd INTEGER NOT NULL,
            revenueUsd INTEGER NOT NULL, costUsd INTEGER NOT NULL,
            targetRevenueUsd INTEGER NOT NULL,
            PRIMARY KEY (week, region, product),
            CHECK (grossRevenueUsd - discountUsd = revenueUsd),
            CHECK (orders > 0 AND revenueUsd > 0 AND costUsd >= 0
                   AND targetRevenueUsd > 0 AND discountUsd >= 0)
        )
    """)
    fields = [column[1] for column in db.execute("PRAGMA table_info(sales)")]
    with (ROOT / "data" / "weekly_sales.csv").open(newline="", encoding="utf-8") as source:
        reader = csv.reader(source)
        if next(reader) != fields:
            raise ValueError("CSV columns differ from the expected schema")
        for week, period, region, category, *amounts in reader:
            expected = "previous" if week in WEEKS[:4] else "current"
            if period != expected:
                raise ValueError(f"Unexpected period for {week}")
            db.execute("INSERT INTO sales VALUES (?,?,?,?,?,?,?,?,?,?)",
                       (week, period, region, category, *map(int, amounts)))
    keys = set(db.execute("SELECT week, region, product FROM sales"))
    if keys != set(product(WEEKS, REGIONS, PRODUCTS)):
        raise ValueError("Incomplete or unexpected week, region or product")
    db.executescript((ROOT / "analysis" / "sales.sql").read_text(encoding="utf-8"))


def main():
    db = sqlite3.connect(":memory:")
    load(db)
    start, gross, discounts, cost, delta, end = db.execute(
        "SELECT * FROM profit_bridge"
    ).fetchone()
    contributions = db.execute("SELECT SUM(profit_change) FROM segment_performance").fetchone()[0]
    if start + gross + discounts + cost != end or contributions != delta:
        raise ValueError("Profit changes do not reconcile")
    expected = [(5157, 1111395, 460241), (5940, 1176355, 419140)]
    actual = db.execute(
        "SELECT orders, net_revenue, gross_profit FROM period_kpis ORDER BY start_date"
    ).fetchall()
    if actual != expected:
        raise ValueError("Source totals differ from the dashboard snapshot")
    print("Checks passed for 72 rows, 8 weeks and 9 segments.")
    for view in ("period_kpis ORDER BY start_date", "profit_bridge", "segment_performance"):
        result = db.execute("SELECT * FROM " + view)
        print()
        print(" | ".join(col[0] for col in result.description))
        for row in result:
            print(" | ".join(f"{v:.2f}" if isinstance(v, float) else str(v) for v in row))
    db.close()


if __name__ == "__main__":
    main()
