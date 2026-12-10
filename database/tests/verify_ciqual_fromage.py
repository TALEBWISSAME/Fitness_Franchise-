"""Read-only verification against the ANSES Ciqual 2020 archive. No DB access.

python database/tests/verify_ciqual_fromage.py --archive path/to/XML_2020_07_07.zip
Source: https://zenodo.org/records/4770600/files/XML_2020_07_07.zip
The published Windows-1252 XML contains unescaped '<' signs in unrelated rows;
read individual COMPO blocks without changing any source nutrient values.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import zipfile
from decimal import Decimal

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--archive', type=Path, required=True)
args = parser.parse_args()
assert hashlib.sha256(args.archive.read_bytes()).hexdigest() == 'e6374c1cd241da825503c7d4f797d36e6c0f0cd4faa5e4db6f1f175a9d7b85da'
with zipfile.ZipFile(args.archive) as archive:
    foods = archive.read('alim_2020_07_07.xml').decode('windows-1252')
    composition = archive.read('compo_2020_07_07.xml').decode('windows-1252')

def field(block, name):
    match = re.search(r'<' + name + r'>\s*(.*?)\s*</' + name + '>', block, re.S)
    return match.group(1).strip() if match else None

food = next(block for block in re.findall(r'<ALIM>(.*?)</ALIM>', foods, re.S) if field(block, 'alim_code') == '19646')
assert field(food, 'alim_nom_fr') == 'Fromage blanc nature, 3% MG environ'
expected = {'328': '76.9', '25000': '8.03', '31000': '3.46', '40000': '3.26'}
actual = {field(block, 'const_code'): field(block, 'teneur') for block in re.findall(r'<COMPO>(.*?)</COMPO>', composition, re.S) if field(block, 'alim_code') == '19646' and field(block, 'const_code') in expected}
for key, value in expected.items():
    assert Decimal(actual[key].replace(',', '.')) == Decimal(value), (key, actual[key], value)
sql = (Path(__file__).resolve().parents[1] / 'migrations/seed_food_catalog_ciqual.sql').read_text(encoding='utf-8')
assert re.search(r"2000001,'Fromage blanc nature, 3% MG environ',NULL,76\.9,8\.03,3\.46,3\.26", sql)
print(json.dumps({'food': 19646, 'internalId': 2000001, 'checkedValues': 4, 'values': expected, 'result': 'PASS'}, indent=2))
