"""Löst Merge-Konflikte in vue3/src/locales/*.json, indem beide Seiten vereinigt werden.

Aufruf während eines Merges mit Konflikten (im Repo-Root):
    python3 docs/redesign/tools/merge_locales.py
Nimmt für jede konfliktbehaftete Locale-Datei die Schlüssel aus „ours“ (Stage 2) und „theirs“ (Stage 3),
bei gleichem Schlüssel gewinnt „theirs“, schreibt sortiert zurück und markiert die Datei als gelöst.
"""
import json
import subprocess


def git(*args):
    return subprocess.run(['git', *args], check=True, capture_output=True, text=True).stdout


def main():
    conflicted = [p for p in git('diff', '--name-only', '--diff-filter=U').splitlines()
                  if p.startswith('vue3/src/locales/') and p.endswith('.json')]
    for path in conflicted:
        ours = json.loads(git('show', f':2:{path}'))
        theirs = json.loads(git('show', f':3:{path}'))
        merged = dict(sorted({**ours, **theirs}.items()))
        with open(path, 'w', encoding='utf-8') as f:
            f.write(json.dumps(merged, ensure_ascii=False, indent=2))
        git('add', path)
        print(f'{path}: {len(merged)} Schlüssel, gelöst')
    if not conflicted:
        print('keine Konflikte in Locale-Dateien')


if __name__ == '__main__':
    main()
