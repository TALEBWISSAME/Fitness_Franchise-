"""Read-only SR28/SQL comparison. No database connection or SQL execution."""
import argparse
import csv
from decimal import Decimal
import hashlib
from pathlib import Path
import re
import zipfile

EXPECTED_SHA256 = "8308fd1d224ef1e5331093748007180da01a7ac713cbac6a1f5bc2a03e1ee70a"
NUTRIENTS = (208, 203, 205, 204)


def verify(archive, migrations):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != EXPECTED_SHA256:
        raise ValueError("Archive SHA256 differs from the verified USDA SR28 release")
    with zipfile.ZipFile(archive) as source:
        names = {name.lower(): name for name in source.namelist()}
        descriptions = {}
        for line in source.read(names["food_des.txt"]).decode("latin-1").splitlines():
            row = line.split("^")
            descriptions[int(row[0].strip("~"))] = row[2].strip("~")
        nutrients = {}
        for line in source.read(names["nut_data.txt"]).decode("latin-1").splitlines():
            row = line.split("^")
            food_id, nutrient = int(row[0].strip("~")), int(row[1].strip("~"))
            if nutrient in NUTRIENTS:
                nutrients.setdefault(food_id, {})[nutrient] = Decimal(row[2])
    checked, incomplete = 0, 0
    for script in sorted(migrations.glob("seed_food_catalog*.sql")):
        text = script.read_text(encoding="utf-8-sig")
        # The original seed includes recipe_key; the later seeds do not.
        fields_start = 4 if "state,recipe_key,calories" in text else 3
        for line in text.splitlines():
            if not re.match(r"^\(\d+,", line):
                continue
            row = next(csv.reader([line[1:line.rfind(")")]], delimiter=",", quotechar="'", doublequote=True))
            food_id = int(row[0])
            values = [None if value == "NULL" else Decimal(value) for value in row[fields_start:fields_start + 4]]
            if food_id == 1000001:
                assert values == [None] * 4, "Internal fromage blanc reference must remain unknown"
                assert "aucune référence USDA SR28 équivalente vérifiée" in row[-2]
                incomplete += 1
                continue
            assert food_id in descriptions, f"Unknown USDA ID {food_id} in {script.name}"
            assert descriptions[food_id] in row[-2], f"Source description mismatch for {food_id}"
            expected = [nutrients.get(food_id, {}).get(nutrient) for nutrient in NUTRIENTS]
            assert values == expected, f"Nutrient mismatch for {food_id}: SQL {values}, USDA {expected}"
            checked += 1
    return checked, incomplete


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    checked, incomplete = verify(args.archive, root / "database" / "migrations")
    print(f"Verified {checked} USDA references / {checked * 4} nutrient values; {incomplete} explicit incomplete internal reference; no database used.")
