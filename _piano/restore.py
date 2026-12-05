"""Reconstruct a piano web release from a pinned archive and a Zstandard update."""
import argparse
from hashlib import sha256
from pathlib import Path
import subprocess
import tarfile
from tempfile import TemporaryDirectory


def digest(path):
    with path.open('rb') as stream:
        h = sha256()
        for chunk in iter(lambda: stream.read(1 << 20), b''):
            h.update(chunk)
        return h.hexdigest()


def canonical_tar(directory, target):
    # File contents and relative paths alone define the reconstruction base.
    # Different extraction dates, directory owners and umasks give the same tar.
    with tarfile.open(target, 'w', format=tarfile.GNU_FORMAT) as archive:
        for path in sorted(directory.rglob('*')):
            if path.is_symlink():
                raise ValueError(f'Unexpected link in course assets: {path}')
            if path.is_file():
                entry = tarfile.TarInfo(path.relative_to(directory).as_posix())
                entry.size = path.stat().st_size
                entry.mode = 0o644
                with path.open('rb') as stream:
                    archive.addfile(entry, stream)


def unpack(source, directory):
    with tarfile.open(source) as archive:
        for member in archive:
            if not member.isfile() and not member.isdir():
                raise ValueError('Unexpected course archive entry: ' + member.name)
            archive.extract(member, directory, filter='data')


def restore(base, patch, expected_base, expected_patch, expected_site, destination):
    if digest(base) != expected_base or digest(patch) != expected_patch:
        raise ValueError('The piano base archive or content update failed its SHA-256 check.')
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        previous, current = work / 'previous', work / 'current'
        unpack(base, previous)
        base_tar, site_tar = work / 'base.tar', work / 'site.tar'
        canonical_tar(previous, base_tar)
        subprocess.run(['zstd', '-q', '-d', '--long=29', '--patch-from=' + str(base_tar), patch, '-o', site_tar], check=True)
        if digest(site_tar) != expected_site:
            raise ValueError('The restored piano website differs from the verified release.')
        unpack(site_tar, current)
        if not all((current / name).is_file() for name in ('index.html', 'overview.html', 'Piano-Introduction.html')):
            raise ValueError('Incomplete piano website.')
        destination.mkdir(parents=True, exist_ok=True)
        subprocess.run(['rsync', '-a', '--delete', str(current) + '/', str(destination) + '/'], check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('update', type=Path)
    parser.add_argument('base_sha256')
    parser.add_argument('update_sha256')
    parser.add_argument('site_sha256')
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    restore(args.base, args.update, args.base_sha256, args.update_sha256, args.site_sha256, args.destination)
