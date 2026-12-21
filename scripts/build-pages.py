"""Build the static site for Cloudflare Pages with python3 scripts/build-pages.py.

Use dist as the output directory in a clean checkout. Never publish the
repository root, test fixtures or deployment configuration.
"""
from pathlib import Path
from shutil import copyfile
from subprocess import check_output
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SUFFIXES = {
    ".html", ".js", ".css", ".svg", ".png", ".jpg", ".jpeg", ".gif",
    ".webp", ".avif", ".ico", ".woff", ".woff2", ".json", ".txt", ".xml",
    ".webmanifest", ".pdf",
}
REQUIRED = {
    "index.html", "404.html", "robots.txt", "sitemap.xml", "app-ads.txt",
    "gidsen/index.html", "gidsen/rekenen.js", "gidsen/gidsen.css",
}


def public_file(path):
    if path.parts[0] in {"scripts", "tests", "dist", "node_modules"}:
        return False
    if any(part.startswith(".") for part in path.parts):
        return False
    return path.suffix.lower() in SUFFIXES or str(path) in {"_headers", "_redirects"}


def build(root, tracked):
    files = set()
    for path in tracked:
        if not public_file(path):
            continue
        source = root / path
        if not source.is_file() or source.resolve() != source:
            raise ValueError(f"Expected regular file: {path}")
        if source.stat().st_size > 25 * 1024 * 1024:
            raise ValueError(f"File exceeds the Pages limit: {path}")
        files.add(path.as_posix())
    missing = REQUIRED - files
    if missing:
        raise ValueError(f"Missing required site files: {sorted(missing)}")
    if len(files) > 20000:
        raise ValueError("Too many files for the Pages free plan")

    locations = ElementTree.parse(root / "sitemap.xml").findall("{*}url/{*}loc")
    if not locations:
        raise ValueError("Empty sitemap")
    for loc in locations:
        url = urlsplit((loc.text or "").strip())
        if url.scheme != "https" or url.netloc != "debruinstudio.nl":
            raise ValueError(f"Unexpected sitemap URL: {loc.text}")
        path = unquote(url.path).lstrip("/")
        if not path or path.endswith("/"):
            path += "index.html"
        if path not in files and path + ".html" not in files:
            raise ValueError(f"Missing sitemap target: {path}")

    output = root / "dist"
    if output.is_symlink() or (output.exists() and any(output.iterdir())):
        raise ValueError("Use a clean checkout with no previous dist output")
    for name in sorted(files):
        target = output / name
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(root / name, target)
    print(f"Built {len(files)} files. Checked {len(locations)} sitemap URLs.")


if __name__ == "__main__":
    tracked_files = check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
    build(ROOT, (Path(name) for name in tracked_files if name))
