"""Fügt Redesign-Übersetzungen sortiert in vue3/src/locales/en.json und de.json ein.

Aufruf: python3 docs/redesign/tools/i18n_add.py '{"rd_key": ["English", "Deutsch"], ...}'
Bestehende Schlüssel werden überschrieben. Die Dateien bleiben alphabetisch sortiert
(wie von Weblate gepflegt), damit Upstream-Merges möglichst konfliktfrei bleiben.
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LOCALES = os.path.join(ROOT, 'vue3', 'src', 'locales')


def update(lang_index, filename, entries):
    path = os.path.join(LOCALES, filename)
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    for key, values in entries.items():
        data[key] = values[lang_index]
    data = dict(sorted(data.items()))
    with open(path, 'w', encoding='utf-8') as f:
        f.write(json.dumps(data, ensure_ascii=False, indent=2))


def main():
    entries = json.loads(sys.argv[1])
    for k, v in entries.items():
        if not (isinstance(v, list) and len(v) == 2):
            raise SystemExit(f'{k}: erwartet [en, de]')
    update(0, 'en.json', entries)
    update(1, 'de.json', entries)
    print(f'{len(entries)} Schlüssel geschrieben')


if __name__ == '__main__':
    main()
