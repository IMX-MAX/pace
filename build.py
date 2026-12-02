#!/usr/bin/env python3
"""Inline CSS/JS/fonts/icons into self-contained HTML files in dist/."""
import base64, math, re, pathlib

ROOT = pathlib.Path(__file__).parent
SRC, DIST, ICONS = ROOT / "src", ROOT / "dist", ROOT / "tabler" / "icons"
CSS = ["tokens", "base", "components", "shell", "pages", "reno", "landing", "landing2"]
JS = ["spring", "kit", "charts", "shell"]
TOAST_ICONS = ["check", "info-circle", "sparkles", "alert-triangle", "copy", "trash", "dots", "folder", "message-circle", "file-text", "x", "circle-check", "clock", "lock", "calendar", "camera", "receipt", "alert-circle", "bolt", "arrow-right", "photo", "link", "circle-dashed", "circle-dot", "hourglass", "plus", "home", "droplet", "hammer", "paint", "ruler", "tool", "send"]


def spring_linear(k, c, m, dur_ms, n=48):
    x, v, t, dt, out = 0.0, 0.0, 0.0, 1 / 2000, []
    step = dur_ms / 1000 / n
    for i in range(n + 1):
        target_t = i * step
        while t < target_t:
            a = (-k * (x - 1) - c * v) / m
            v += a * dt
            x += v * dt
            t += dt
        out.append(1.0 if i == n else round(x, 4))
    return "linear(" + ", ".join(f"{p:g}" for p in out) + ")"


def icon(name, filled, size):
    path = ICONS / ("filled" if filled else "outline") / f"{name}.svg"
    if not path.exists():
        path = ICONS / "outline" / f"{name}.svg"
    svg = path.read_text()
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S).strip()
    svg = re.sub(r'\s(width|height|class)="[^"]*"', "", svg)
    return svg.replace("<svg", f'<svg class="ti" width="{size}" height="{size}" aria-hidden="true"', 1)


def icons_in(html):
    def rep(mo):
        attrs = mo.group(1)
        name = re.search(r'data-i="([^"]+)"', attrs).group(1)
        size = re.search(r'data-s="(\d+)"', attrs)
        return icon(name, "data-f" in attrs, size.group(1) if size else 16)
    return re.sub(r"<i ([^>]*data-i=[^>]*)></i>", rep, html)


def logo():
    svg = (ROOT / "assets" / "whirl-mark.svg").read_text().strip()
    return svg.replace('fill="#141414"', 'fill="currentColor" class="logo" aria-hidden="true"').replace(' width="180" height="182"', "")


def build():
    css = "\n".join((SRC / "css" / f"{n}.css").read_text() for n in CSS)
    font = base64.b64encode((ROOT / "assets" / "InterVariable.woff2").read_bytes()).decode()
    css = css.replace("{{font:InterVariable.woff2}}", f"data:font/woff2;base64,{font}")
    css = re.sub(r"\{\{spring:([\d.]+):([\d.]+):([\d.]+):(\d+)\}\}",
                 lambda m: spring_linear(*map(float, m.groups())), css)
    icon_map = ",".join(f'"{n}":{icon(n, True, 16)!r}' for n in TOAST_ICONS)
    js = f"window.WhirlIcons={{{icon_map}}};\n" + "\n".join((SRC / "js" / f"{n}.js").read_text() for n in JS)
    DIST.mkdir(exist_ok=True)
    for page in SRC.glob("*.html"):
        html = page.read_text()
        html = re.sub(r"<!-- @partial:([\w-]+)(?::(\w+))? -->", lambda m: (SRC / "partials" / f"{m.group(1)}.html").read_text()
                      .replace(f'data-nav="{m.group(2)}"', f'data-nav="{m.group(2)}" aria-current="true"'), html)
        html = html.replace("<!-- @css -->", f"<style>\n{css}\n</style>")
        html = html.replace("<!-- @js -->", f"<script>\n{js}\n</script>")
        html = re.sub(r"<!-- @script:(\S+) -->",
                      lambda m: f"<script>\n{(SRC / 'js' / (m.group(1) + '.js')).read_text()}\n</script>", html)
        html = re.sub(r"<!-- @vendor:([\w.-]+) -->", lambda m: f"<script>\n{(ROOT / 'vendor' / m.group(1)).read_text()}\n</script>", html)
        html = html.replace("{{logo}}", logo())
        html = html.replace("{{pace-logo}}", (ROOT / "assets" / "pace-logo.svg").read_text().strip().replace("<svg ", '<svg class="pace-logo" role="img" aria-label="Pace" ', 1))
        html = html.replace("{{pace}}", (ROOT / "assets" / "pace-mark.svg").read_text().strip().replace("<svg ", '<svg class="pace-mark" aria-hidden="true" ', 1))
        html = re.sub(r"\{\{icon:([\w-]+)\}\}", lambda m: icon(m.group(1), True, 16), html)
        html = icons_in(html)
        (DIST / page.name).write_text(html)
        print(f"built {page.name}: {len(html) // 1024} KB")


if __name__ == "__main__":
    build()
