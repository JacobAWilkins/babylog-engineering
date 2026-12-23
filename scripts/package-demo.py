"""Build, exercise and archive only known demo outputs. Run from repository root."""
import hashlib
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

release = Path('release')
media = release / 'media'
dist = Path('dist-demo')
subprocess.run(['npm', 'run', 'test:demo'], check=True)


def archive(filename, entries):
    contents = {}
    for name, path in entries:
        if path.is_symlink() or not path.is_file():
            raise ValueError('Expected a regular file')
        data = path.read_bytes()
        if any(marker in data for marker in [
            b'FICTIONAL_PRIVATE_CANARY', b'VITE_SUPABASE', b'/Users/',
            b'BEGIN PRIVATE KEY', b'supabase.co', b'service_role'
        ]):
            raise ValueError('Unexpected private reference')
        contents[name] = data
    output = release / filename
    with ZipFile(output, 'w') as package:
        for name, data in sorted(contents.items()):
            package.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    with ZipFile(output) as package:
        if package.testzip() or {n: package.read(n) for n in package.namelist()} != contents:
            raise ValueError('Archive verification failed')
    print(filename, len(contents), 'files, SHA-256', hashlib.sha256(output.read_bytes()).hexdigest())


static = [(p.relative_to(dist).as_posix(), p) for p in dist.rglob('*') if p.is_file()]
if len(static) != 3 or any(not re.fullmatch(r'index\.html|assets/index-[\w-]+\.(css|js)', n)
                           for n, _ in static):
    raise ValueError('Unexpected static output')
archive('babylog-demo.zip', static)
screens = ['desktop-dashboard', 'mobile-dashboard', 'history', 'analytics', 'lab-pending', 'lab-conflict']
assets = [media / (name + '.png') for name in screens]
assets += [Path('docs/demo') / (name + '.svg') for name in ['isolation', 'receipts']]
if (media / 'walkthrough.webm').exists():
    assets.append(media / 'walkthrough.webm')
archive('babylog-media.zip', [(p.name, p) for p in assets])
