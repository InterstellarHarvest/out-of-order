"""Read-only package check. Python 3.8+ standard library."""
from pathlib import Path
import argparse, hashlib, json, struct

root = Path(__file__).resolve().parent
args = argparse.ArgumentParser()
mode = args.add_mutually_exclusive_group()
mode.add_argument('--baseline', type=Path, help='Unmodified game checkout')
mode.add_argument('--staged', type=Path, help='Game checkout with all approved assets')
options = args.parse_args()
errors = []

def check(path, expected):
    if not path.is_file():
        errors.append('Missing ' + str(path))
    elif hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        errors.append('SHA-256 mismatch ' + str(path))

lines = (root / 'SHA256SUMS').read_text().splitlines()
indexed = set()
for line in lines:
    digest, path = line.split('  ', 1)
    indexed.add(path)
    check(root / path, digest)
if errors:
    raise SystemExit('\n'.join(errors))

data = json.loads((root / 'manifest.json').read_text())
assets = data['assets']
targets = {r['target']: r['sha256'] for r in assets}
refs = {r['reference']: r['reference_sha256'] for r in assets}
refs.update({r['path']: r['sha256'] for r in data['preserve']})
adds = [r['target'] for r in assets if r['action'] == 'add']
issues = set(data['binding_only']) | {r['issue'] for r in assets}
if (len(assets), len(targets), len(adds), len(issues)) != (22, 22, 8, 19):
    errors.append('Unexpected manifest counts')
for row in assets:
    file = root / row['file']
    if row['file'] not in indexed:
        errors.append('Unlisted asset ' + str(file))
    check(file, row['sha256'])
    if file.exists():
        header = file.read_bytes()[:24]
        if header[:8] != b'\x89PNG\r\n\x1a\n' or list(struct.unpack('>II', header[16:])) != row['size']:
            errors.append('Invalid PNG or dimensions ' + str(file))
if options.baseline:
    for path, digest in refs.items():
        check(options.baseline / path, digest)
    for path in adds:
        if (options.baseline / path).exists():
            errors.append('Addition already exists ' + path)
if options.staged:
    for path, digest in {**refs, **targets}.items():
        check(options.staged / path, digest)
if errors:
    raise SystemExit('\n'.join(errors))
print('OK', len(indexed), 'package files, 19 decisions, 14 replacements, 8 additions, 1 binding-only issue')
if options.baseline or options.staged:
    print('Checked game PNGs at', options.baseline or options.staged, '(bindings and behavior require separate tests)')
