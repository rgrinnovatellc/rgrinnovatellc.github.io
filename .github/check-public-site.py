"""Check site sources for credentials and generated output for private files."""
import os
import re
import subprocess
import sys
from pathlib import Path


VCS = {".git", ".github", ".gitmodules", ".gitignore", ".gitattributes", ".gitconfig",
       ".git-credentials", ".hg", ".svn", ".bzr", "CVS"}
PRIVATE_NAMES = {"id_rsa", "id_dsa", "id_ecdsa", "id_ed25519", "id_ecdsa_sk", "id_ed25519_sk",
                 "key.properties", "keystore.properties", ".envrc"}
PRIVATE_EXTENSIONS = {".key", ".ppk", ".jks", ".keystore", ".bks", ".p8", ".p12", ".pkcs12", ".pfx"}
CONFIG_EXTENSIONS = {".pem", ".crt", ".cer", ".conf", ".cnf", ".config", ".cfg", ".ini", ".json",
                     ".yaml", ".yml", ".toml", ".properties"}
PRIVATE_HEADER = re.compile(rb"-----BEGIN (?:[A-Z0-9-]+ )*PRIVATE KEY(?: BLOCK)?-----|PuTTY-User-Key-File-")


CREDENTIAL = re.compile(
    rb"[^A-Za-z0-9_](?:ghp_([A-Za-z0-9]{36})|github_pat_([A-Za-z0-9_]{82})"
    rb"|(?:[sr]k_(?:test|live)|whsec)_([A-Za-z0-9]{24,99}))(?=[^A-Za-z0-9_])"
)


def contains_secret(path):
    inspect_headers = path.suffix.lower() in CONFIG_EXTENSIONS or path.name.lower() in {"config", "credentials"}
    with path.open("rb") as stream:
        if b"\x00" in stream.peek(8192)[:8192]:
            return False
        # Keep both boundary bytes and the longest supported token across reads.
        tail = b"\n"
        while True:
            chunk = stream.read(65536)
            window = tail + (chunk or b"\n")
            if inspect_headers and PRIVATE_HEADER.search(window):
                return True
            for match in CREDENTIAL.finditer(window):
                payload = next(value for value in match.groups() if value)
                if len(set(payload)) >= 6:
                    return True
            if not chunk:
                return False
            tail = window[-256:]


def verify_source():
    # Read the working copies of tracked files and newly added, nonignored sources.
    files = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"])
    failures = []
    for filename in files.split(b"\0"):
        if not filename:
            continue
        path = Path(os.fsdecode(filename))
        if path.is_symlink() or any(parent.is_symlink() for parent in path.parents):
            continue
        try:
            if path.is_file() and contains_secret(path):
                failures.append(path)
        except OSError:
            failures.append(path)
    return failures


def forbidden_name(relative):
    name = relative.name.lower()
    return (relative.name in VCS or name in PRIVATE_NAMES or name == ".env" or name.startswith(".env.")
            or name.endswith(".env") or relative.suffix.lower() in PRIVATE_EXTENSIONS
            or (len(relative.parts) == 1 and name in {"makefile", "readme", "readme.md", "readme.html"})
            or (relative.parts[0].lower() == "cv" and relative.suffix.lower() == ".tex"))


def verify(directory):
    failures = []
    if directory.is_symlink() or not directory.is_dir():
        return [directory]

    def visit(folder):
        try:
            with os.scandir(folder) as entries:
                for entry in entries:
                    path = Path(entry.path)
                    relative = path.relative_to(directory)
                    if forbidden_name(relative) or entry.is_symlink():
                        failures.append(relative)
                    elif entry.is_dir(follow_symlinks=False):
                        visit(path)
                    elif not entry.is_file(follow_symlinks=False):
                        failures.append(relative)
                    elif contains_secret(path):
                        failures.append(relative)
        except OSError as error:
            failures.append(Path(error.filename).relative_to(directory))

    visit(directory)
    return failures


if __name__ == "__main__":
    failures = verify_source() if sys.argv[1] == "--source" else verify(Path(sys.argv[1]))
    for path in sorted(failures):
        print(ascii(str(path)), file=sys.stderr)
    sys.exit(bool(failures))
