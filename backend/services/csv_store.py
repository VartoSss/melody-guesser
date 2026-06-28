import csv
from pathlib import Path
from typing import Any

DATA_DIR = Path("data")


def _ensure_dir() -> None:
    DATA_DIR.mkdir(exist_ok=True)


def read_csv(filename: str) -> list[dict[str, str]]:
    path = DATA_DIR / filename
    if not path.exists():
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def write_csv(filename: str, rows: list[dict[str, Any]], fieldnames: list[str]) -> None:
    _ensure_dir()
    path = DATA_DIR / filename
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def read_kv(filename: str) -> dict[str, str]:
    rows = read_csv(filename)
    return {row["key"]: row["value"] for row in rows}


def write_kv(filename: str, data: dict[str, str]) -> None:
    rows = [{"key": k, "value": v} for k, v in data.items()]
    write_csv(filename, rows, ["key", "value"])
