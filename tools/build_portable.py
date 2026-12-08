"""Build the offline SolarView download from the app's source files."""

import base64
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "download" / "SolarView.html"
WEBP_PATH = re.compile(r"assets/[a-z0-9-]+\.webp")
SCRIPT_TAG = re.compile(r'^  <script src="([a-z0-9-]+\.js)" defer></script>\n', re.MULTILINE)
STYLESHEET_TAG = '<link rel="stylesheet" href="styles.css">'


def embed_asset_references(source, assets):
    return WEBP_PATH.sub(lambda match: assets[match.group()], source)


def build():
    assets = {
        path.relative_to(ROOT).as_posix(): "data:image/webp;base64,"
        + base64.b64encode(path.read_bytes()).decode("ascii")
        for path in sorted((ROOT / "assets").glob("*.webp"))
    }
    body_images = {Path(path).stem: url for path, url in assets.items() if path != "assets/starfield.webp"}
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = embed_asset_references((ROOT / "styles.css").read_text(encoding="utf-8"), assets)
    scripts = SCRIPT_TAG.findall(html)
    if not scripts or STYLESHEET_TAG not in html:
        raise SystemExit("The SolarView script or stylesheet tags in index.html could not be found.")

    html = SCRIPT_TAG.sub("", html)
    html = embed_asset_references(html, assets)
    html = html.replace(STYLESHEET_TAG, f"<style>\n{css}</style>", 1)
    embedded_scripts = [
        f'  <script type="application/json" id="bundledImages">\n{json.dumps(body_images, indent=2)}\n  </script>'
    ]
    for filename in scripts:
        source = (ROOT / filename).read_text(encoding="utf-8")
        embedded_scripts.append(f"  <script>\n{source}</script>")
    html = html.replace("</body>", "\n".join(embedded_scripts) + "\n</body>", 1)

    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8").rstrip()
    notice = f"<!-- Generated with python3 tools/build_portable.py.\n\n{license_text}\n-->"
    html = html.replace("<!doctype html>", f"<!doctype html>\n{notice}", 1)
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(html.encode("utf-8"))
    print(f"Built {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
