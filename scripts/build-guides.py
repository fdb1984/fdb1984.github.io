"""Build the independent guide publication. No app routes or assets are copied."""
from pathlib import Path
from shutil import copyfile
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
import re

ROOT = Path(__file__).resolve().parents[1]
GUIDES = ROOT / "gidsen"
DEST = ROOT / "dist"
SITE = "https://gidsen.debruinstudio.nl"

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.canonicals = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("rel") == "canonical":
            self.canonicals.append(values["href"])
        for attr in ("href", "src"):
            if attr in values:
                self.urls.append(values[attr])

def build():
    if DEST.exists() and any(DEST.iterdir()):
        raise ValueError("Build requires an empty output directory")
    for source in GUIDES.rglob("*"):
        if not source.is_file() or source.suffix not in {".html",".jpg",".webp",".css",".svg",".js",".png"}:
            continue
        if source.resolve()!=source or source.stat().st_size>25*1024*1024:
            raise ValueError(source)
        target=DEST/source.relative_to(GUIDES)
        target.parent.mkdir(parents=True,exist_ok=True)
        if source.suffix==".html":
            data=source.read_text().replace("https://debruinstudio.nl/gidsen/",SITE+"/").replace("/gidsen/","/")
            if "/homescreen/" in data or "/droneatlas/" in data or "/#apps" in data:
                raise ValueError("Unexpected app reference "+str(source))
            target.write_text(data)
        else:
            copyfile(source,target)
    urls=[]
    for page in sorted(DEST.rglob("index.html")):
        route="/"+page.relative_to(DEST).as_posix()[:-len("index.html")]
        parser=Links()
        parser.feed(page.read_text())
        if parser.canonicals != [SITE+route]:
            raise ValueError((route,parser.canonicals))
        urls.append(SITE+route)
        for link in parser.urls:
            parsed=urlsplit(link)
            if parsed.netloc and parsed.netloc!="gidsen.debruinstudio.nl":
                continue
            if not parsed.path.startswith("/"):
                continue
            target=DEST/parsed.path.lstrip("/")
            if parsed.path.endswith("/"):
                target=target/"index.html"
            if not target.is_file():
                raise ValueError(f"{route} links to missing {link}")
    if len(urls)<33:
        raise ValueError("Incomplete guide build")
    data=ET.Element("urlset",xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for url in urls:
        ET.SubElement(ET.SubElement(data,"url"),"loc").text=url
    ET.ElementTree(data).write(DEST/"sitemap.xml",encoding="utf-8",xml_declaration=True)
    (DEST/"robots.txt").write_text("User-agent: *\nAllow: /\nSitemap: "+SITE+"/sitemap.xml\n")
    (DEST/"_headers").write_text("https://debruinstudio-gidsen.pages.dev/*\n  X-Robots-Tag: noindex\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n")
    (DEST/"404.html").write_text('<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pagina niet gevonden</title><link rel="stylesheet" href="/gidsen.css"><main><h1>Pagina niet gevonden</h1><a href="/">Alle keuzehulpen</a></main></html>')
    print(f"Checked {len(urls)} independent guide URLs, canonicals and local resources.")
if __name__=="__main__":
    build()
