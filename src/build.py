import json, re, urllib.parse, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
msgs = json.loads((src / "messages.json").read_text(encoding="utf-8"))
WA = "https://wa.me/201008462144?text="
def url(m): return WA + urllib.parse.quote(m, safe="")
css = "".join((src / f"style{i}.css").read_text(encoding="utf-8") for i in (1, 2))
(root / "assets" / "style.css").write_text(css, encoding="utf-8")
html = "".join((src / f"page{i}.html").read_text(encoding="utf-8") for i in range(1, 8))
def repl(m):
    k = m.group(1)
    if k not in msgs:
        sys.exit("missing message key: " + k)
    return url(msgs[k])
html = re.sub(r"\{\{wa:([a-z0-9\-]+)\}\}", repl, html)
left = re.findall(r"\{\{[^}]+\}\}", html)
if left: sys.exit("unreplaced: %r" % left)
(root / "index.html").write_text(html, encoding="utf-8")
print("index.html bytes:", len(html.encode()), "css bytes:", len(css.encode()))
print("wa links:", html.count("wa.me/201008462144"))
