"""Builds the Moon Studios logo as pure vector paths (no fonts needed to open the files).
MOON: Jost Light, as on the site. The second O keeps its ring and holds a half-lit moon (day on the right).
studios: Bricolage Grotesque 500, tracked out to exactly the width of MOON.
Usage (from the project root): pip install fonttools brotli uharfbuzz, then python brand/logo/make_logo.py brand/logo
Writes the four SVGs. The PNGs and the sheet were exported from them with headless Chrome."""
import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path('/home/honey_badger/Code/Lab/moonStudios/portFolio/node_modules/@fontsource-variable')
OUT = Path(sys.argv[1])
GAP = float(sys.argv[2]) if len(sys.argv) > 2 else 0.8  # space between ring and moon, in ring thicknesses

COLORS = {
    'dark': {'word': '#ece4cf', 'moon': '#c9b98f', 'studios': '#c9b98f'},   # for dark backgrounds (the site)
    'light': {'word': '#070912', 'moon': '#8a7445', 'studios': '#6b5f45'},  # for white paper, invoices, light pages
}


def static_font(path, axes):
    f = instantiateVariableFont(TTFont(path), axes)
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    data = buf.getvalue()
    return TTFont(io.BytesIO(data)), data


def shape(data, text):
    font = hb.Font(hb.Face(data))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {'kern': True, 'liga': False})
    return [(i.codepoint, p.x_advance) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]


def glyph_path(tt, gid, x, y, scale):
    gs = tt.getGlyphSet()
    name = tt.getGlyphOrder()[gid]
    pen = SVGPathPen(gs)
    gs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))  # font y is up, SVG y is down
    return pen.getCommands()


def bounds(tt, gid):
    gs = tt.getGlyphSet()
    pen = BoundsPen(gs)
    gs[tt.getGlyphOrder()[gid]].draw(pen)
    return pen.bounds  # xMin, yMin, xMax, yMax in font units


def contour_bounds(tt, gid):
    """bounds of each contour of a glyph (the O has two: outside and the counter)"""
    gs = tt.getGlyphSet()
    rec = RecordingPen()
    gs[tt.getGlyphOrder()[gid]].draw(rec)
    out, cur = [], []
    for op, pts in rec.value:
        cur.append((op, pts))
        if op in ('closePath', 'endPath'):
            bp = BoundsPen(None)
            for o, p in cur:
                getattr(bp, o)(*p)
            out.append(bp.bounds)
            cur = []
    return sorted(out, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)


jost, jost_data = static_font(FONTS / 'jost/files/jost-latin-wght-normal.woff2', {'wght': 300})
bric, bric_data = static_font(FONTS / 'bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2', {'wght': 500})

# ---- MOON, in font units (upm 1000), baseline at y=0, tracking -0.015em as on the site
TRACK = -15
moon_glyphs = shape(jost_data, 'MOON')
x = 0
placed = []
for gid, adv in moon_glyphs:
    placed.append((gid, x))
    x += adv + TRACK
word_left = bounds(jost, placed[0][0])[0] + placed[0][1]
word_right = bounds(jost, placed[-1][0])[2] + placed[-1][1]
cap = bounds(jost, placed[0][0])[3]  # M's top: cap height

# the moon O: its counter, and a half disc inside it lit from the right
o_gid, o_x = placed[2]
outer, inner = contour_bounds(jost, o_gid)[:2]
ring = inner[0] - outer[0]  # ring thickness at the sides
cx = o_x + (inner[0] + inner[2]) / 2
cy = (inner[1] + inner[3]) / 2
r = min(inner[2] - inner[0], inner[3] - inner[1]) / 2 - GAP * ring

# ---- studios: size as a share of MOON's cap height, tracked to span MOON's ink exactly
S_SIZE = 0.22  # studios font size / MOON font size
st = shape(bric_data, 'studios')
first_l = bounds(bric, st[0][0])[0]
last_r = bounds(bric, st[-1][0])[2]
natural = sum(a for _, a in st[:-1]) + last_r - first_l  # ink width with no tracking, in Bricolage units
track = ((word_right - word_left) / S_SIZE - natural) / (len(st) - 1)
st_top = max(bounds(bric, g)[3] for g, _ in st)  # ascender of d / t
GAP_BELOW = 0.15 * cap  # MOON baseline to the top of studios' ascenders
st_base = GAP_BELOW + st_top * S_SIZE  # in MOON units, y down positive


def build(theme, mark_only=False):
    c = COLORS[theme]
    parts = []
    if mark_only:
        # the moon O alone: ring + half disc, centred on its own square
        ox0, oy0, ox1, oy1 = outer
        size = max(ox1 - ox0, oy1 - oy0)
        pad = size * 0.06
        vb = (o_x + (ox0 + ox1) / 2 - size / 2 - pad, -((oy0 + oy1) / 2) - size / 2 - pad, size + 2 * pad, size + 2 * pad)
        parts.append(f'<path fill="{c["word"]}" d="{glyph_path(jost, o_gid, o_x, 0, 1)}"/>')
    else:
        for i, (gid, gx) in enumerate(placed):
            parts.append(f'<path fill="{c["word"]}" d="{glyph_path(jost, gid, gx, 0, 1)}"/>')
        sx = word_left - first_l * S_SIZE
        for gid, adv in st:
            parts.append(f'<path fill="{c["studios"]}" d="{glyph_path(bric, gid, sx, st_base, S_SIZE)}"/>')
            sx += (adv + track) * S_SIZE
        bottom = st_base - min(bounds(bric, g)[1] for g, _ in st) * S_SIZE
        pad = cap * 0.04
        vb = (word_left - pad, -cap * 1.012 - pad, word_right - word_left + 2 * pad, cap * 1.012 + bottom + 2 * pad)
    # day side on the right, the terminator straight down the middle
    parts.append(f'<path fill="{c["moon"]}" d="M{cx:.1f} {-cy - r:.1f}A{r:.1f} {r:.1f} 0 0 1 {cx:.1f} {-cy + r:.1f}Z"/>')
    vbs = ' '.join(f'{v:.1f}' for v in vb)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vbs}" role="img" aria-label="Moon Studios">\n' + '\n'.join(parts) + '\n</svg>\n', vb


OUT.mkdir(parents=True, exist_ok=True)
for theme in COLORS:
    suffix = '' if theme == 'dark' else '-on-light'
    svg, vb = build(theme)
    (OUT / f'moon-studios-logo{suffix}.svg').write_text(svg)
    svg, _ = build(theme, mark_only=True)
    (OUT / f'moon-studios-mark{suffix}.svg').write_text(svg)
print(f'ring {ring:.0f}u, moon r {r:.0f}u, studios tracking {track / 1000:.3f}em, logo aspect {vb[2] / vb[3]:.3f}')
