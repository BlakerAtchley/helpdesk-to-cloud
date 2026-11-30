#!/usr/bin/env python3
"""Build a single-file copy of the site: dist/helpdesk-to-cloud.html.

The normal site is index.html plus css/ and js/. This script inlines the stylesheet
and every script, in the same order, so the whole simulator is one HTML file you can
email, put on a USB stick, or host anywhere. Progress still saves in the browser
(localStorage), and the backup/restore buttons in Settings still work.
Python lessons still download Python (Pyodide) from the internet the first time.

Usage:  python3 tools/build-single.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "dist" / "helpdesk-to-cloud.html"


def inline(html: str) -> str:
    def css(m):
        text = (ROOT / m.group(1)).read_text(encoding="utf-8")
        return "<style>\n" + text + "\n</style>"

    def js(m):
        text = (ROOT / m.group(1)).read_text(encoding="utf-8")
        # a literal "</script" inside the code would end the tag early
        text = re.sub(r"</(script)", r"<\\/\1", text, flags=re.IGNORECASE)
        return "<script>\n/* " + m.group(1) + " */\n" + text + "\n</script>"

    html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, html)
    html = re.sub(r'<script src="(js/[^"]+)"></script>', js, html)
    return html


def main() -> None:
    src = (ROOT / "index.html").read_text(encoding="utf-8")
    out = inline(src)
    left = re.findall(r'(?:src|href)="((?:css|js)/[^"]+)"', out)
    if left:
        raise SystemExit("Not inlined: " + ", ".join(left))
    OUT.parent.mkdir(exist_ok=True)
    # The one-file build has no sign-in page beside it: mark it so it never redirects there.
    out = out.replace('data-page="app"', 'data-page="app" data-single="1"', 1)
    OUT.write_text(out, encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} ({len(out.encode()) // 1024} KB)")


if __name__ == "__main__":
    main()
