"""Check the public piano sample and the software page against the approved release."""
import hashlib
import json
import re
import sys
import tarfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile


EXCERPT = "Piano-Textbook-Excerpt.pdf"
SAMPLE_ZIP = "Piano-Course-Introduction.zip"
BUY = "Get the complete course"
PRIVATE_DOWNLOADS = {"Piano-Course-Complete.zip", "Piano-Course.apk", "Piano-Course.html", "Piano-practice-pack.zip",
                     "Piano-Reading-Theory-and-Performance.pdf", "Six-Songs-at-the-Piano.pdf", "Piano-Fingering-Guide.pdf"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def release_digest(directory, files):
    # The release builder uses a sorted GNU tar with normalized file permissions and timestamps.
    digest = hashlib.sha256()

    class Sink:
        write = staticmethod(digest.update)

    with tarfile.open(fileobj=Sink(), mode="w|", format=tarfile.GNU_FORMAT) as archive:
        for path in files:
            entry = tarfile.TarInfo(path.relative_to(directory).as_posix())
            entry.size = path.stat().st_size
            entry.mode = 0o644
            with path.open("rb") as stream:
                archive.addfile(entry, stream)
    return digest.hexdigest()


class Links(HTMLParser):
    def __init__(self, path, card=False):
        super().__init__()
        self.links = []
        self.card = card
        self.inside = not card
        self.anchor = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.card and tag == "article" and attrs.get("id") == "piano-course":
            self.inside = True
        if self.inside and tag == "a" and "href" in attrs:
            self.anchor = [attrs["href"], "", attrs.get("id")]

    def handle_data(self, data):
        if self.anchor is not None:
            self.anchor[1] += data

    def handle_endtag(self, tag):
        if tag == "a" and self.anchor is not None:
            self.links.append(tuple(self.anchor))
            self.anchor = None
        if self.card and tag == "article":
            self.inside = False


def check_publication(directory, baseurl):
    release = json.loads(Path("_data/piano_course.json").read_text())
    access = json.loads(Path("_data/piano_access.json").read_text())
    excerpt_sha256 = access["excerpt_sha256"]
    require(re.fullmatch(r"[a-f0-9]{64}", excerpt_sha256), "Missing approved excerpt digest.")
    require(access["release_sha256"] == release["archive_sha256"], "Course and access releases differ.")
    require(release.get("mode") == "introduction", "Only the introduction release may be published.")
    course = directory / "software/piano"
    files = sorted(path for path in course.rglob("*") if path.is_file())
    require(len(files) == release["files"] and release_digest(course, files) == release["site_sha256"],
            "The published piano files differ from the approved introduction release.")
    require(not any(path.name in PRIVATE_DOWNLOADS for path in directory.rglob("*")),
            "A complete-course download is present in the public site.")
    allowed_pdfs = {EXCERPT, "introduction/book.pdf"}
    pdfs = {path.relative_to(course).as_posix() for path in files if path.suffix.lower() == ".pdf"}
    require(pdfs == allowed_pdfs, "Only the excerpt and its introduction reader alias may be published.")
    for path in pdfs:
        with (course / path).open("rb") as stream:
            require(hashlib.file_digest(stream, "sha256").hexdigest() == excerpt_sha256, "Unexpected public piano PDF.")
    archives = {path.relative_to(course).as_posix() for path in files
                if path.suffix.lower() in {".zip", ".gz", ".zst", ".tar", ".apk", ".aab", ".7z", ".xz"}}
    require(archives == {SAMPLE_ZIP}, "Unexpected downloadable course package.")
    with ZipFile(course / SAMPLE_ZIP) as package:
        names = [Path(name) for name in package.namelist()]
        require(not any(path.name in PRIVATE_DOWNLOADS or path.suffix.lower() in {".apk", ".zip", ".aab"} for path in names),
                "Unexpected complete course content inside the introduction ZIP.")
        excerpts = [name for name in names if name.suffix.lower() == ".pdf"]
        require(excerpts == [Path("Piano-Introduction") / EXCERPT], "The introduction ZIP must contain one excerpt PDF.")
        with package.open(excerpts[0].as_posix()) as stream:
            require(hashlib.file_digest(stream, "sha256").hexdigest() == excerpt_sha256, "Unexpected PDF in the introduction ZIP.")
    data = (course / "introduction/data.js").read_text()
    require(data.startswith("window.COURSE="), "The introduction player is missing its course data.")
    sample, _ = json.JSONDecoder().raw_decode(data.removeprefix("window.COURSE="))
    require(sample.get("introduction") is True and len(sample["lessons"]) == 8 and len(sample["pages"]) == 19
            and len(sample["studies"]) == 2 and len(sample["atlas"]) == 1 and not sample["songs"],
            "The public player must contain the eight-lesson introduction.")

    portal = release["checkout_url"]
    if portal is not None:
        require(isinstance(portal, str) and re.fullmatch(r"https://(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,63}(?:/[A-Za-z0-9._~/-]*)?", portal),
                "The course portal must be a permanent public HTTPS URL.")
        target = urlsplit(portal)
        require(not any(part in {".", ".."} for part in target.path.split("/"))
                and not target.hostname.endswith((".localhost", ".internal", ".local")),
                "The course portal must be a permanent public HTTPS URL.")
    landing = Links(course / "index.html").links
    require([href for href, _, _ in landing] == ["overview.html"], "The course root must link to the public overview.")
    overview = Links(course / "overview.html").links
    require([href for href, text, ident in overview if text.strip() == BUY or ident == "course-checkout"] ==
            ([portal] if portal else []), "The sample overview has an inconsistent purchase link.")
    card = Links(directory / "software/index.html", card=True).links
    require(len(card) == (4 if portal else 3), "The public course card has unexpected links.")
    expected_paths = ["overview.html", "introduction/index.html"]
    for (href, _, _), name in zip(card, expected_paths):
        require(href == baseurl.rstrip("/") + "/software/piano/" + name,
                "The software page must link to this site's course overview and free lessons.")
    require([href for href, text, _ in card if text.strip() == BUY] == ([portal] if portal else []),
            "The software page and introduction must use the same course portal.")
    prefix = baseurl.rstrip("/")
    require(card[2][0] == prefix + "/piano/account/", "The course card must link to course access.")
    account = directory / "piano/account/index.html"
    deletion = directory / "piano/delete-account/index.html"
    privacy = directory / "privacy/piano-course/index.html"
    for path in (account, deletion, privacy):
        require(path.is_file(), "Missing Piano account, deletion or privacy page.")
        require("rgrinnovatellc@gmail.com" in path.read_text(), "Missing publisher contact.")
        require('class="edit-page-toolbar"' not in path.read_text(), "Author toolbar must not cover Piano reader pages.")
        require('class="piano-reader"' in path.read_text(), "Piano reader pages need their contrast and focus styles.")
    account_links = Links(account).links
    deletion_links = Links(deletion).links
    require([href for href, _, ident in account_links if ident == "piano-account-portal"] ==
            ([access["account_url"]] if access["account_url"] else []), "Unexpected account portal.")
    require([href for href, _, ident in deletion_links if ident == "piano-delete-portal"] ==
            ([access["deletion_url"]] if access["deletion_url"] else []), "Unexpected deletion portal.")
    require([href for href, _, ident in account_links if ident == "piano-play-listing"] ==
            ([access["play_url"]] if access["play_url"] else []), "Unexpected Play listing.")
    require(all(prefix + path in [href for href, _, _ in account_links]
                for path in ("/privacy/piano-course/", "/piano/delete-account/")),
            "Missing Piano privacy or deletion navigation.")
    if access["status"] == "preview":
        require(not portal and not access["account_url"] and not access["deletion_url"] and not access["play_url"],
                "Preview release must not enable purchases, sign-in or a Play listing.")
        require("Purchases are not open yet." in account.read_text()
                and 'data-piano-release-state="preview"' in privacy.read_text(),
                "Preview must explain that accounts and the connected privacy policy are not ready.")
    else:
        require(access["status"] == "ready" and portal == access["account_url"], "Invalid live release status.")
        require(access["deletion_url"] == portal.rstrip("/") + "/delete-account", "Deletion must use the shared service.")
        require('data-piano-release-state="ready"' in privacy.read_text(), "Live release needs its approved policy.")
    print("Public introduction, shared-account links, privacy status and deletion navigation verified.")


if __name__ == "__main__":
    try:
        check_publication(Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "")
    except (OSError, ValueError, KeyError) as error:
        sys.exit(str(error))
