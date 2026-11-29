"""Ajoute les accents français aux polices Frusy (qui affichent é comme e).
Usage : python3 accents.py <entrée.ttf> <sortie.ttf> <filled|line>"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.geometry.polygon import orient

src, dst, style = sys.argv[1:4]
font = TTFont(src)
glyf, hmtx, gs = font['glyf'], font['hmtx'], font.getGlyphSet()
cmap = font.getBestCmap()
W = 30  # épaisseur du trait de la version Line

def mark(kind):
    """Forme de l'accent, centrée en x=0, posée sur y=0 (cédille : sous y=0)."""
    if kind == 'acute':   g = LineString([(-60, 0), (60, 140)]).buffer(62)
    elif kind == 'grave': g = LineString([(60, 0), (-60, 140)]).buffer(62)
    elif kind == 'circ':  g = LineString([(-115, 0), (0, 120), (115, 0)]).buffer(52)
    elif kind == 'dier':  g = unary_union([Point(-95, 60).buffer(68), Point(95, 60).buffer(68)])
    elif kind == 'ced':   g = LineString([(10, 0), (-55, -150)]).buffer(48)
    if style == 'line': g = g.difference(g.buffer(-W))
    return g

def bottom(kind):
    return {'ced': 0}.get(kind, None)

def draw_poly(pen, geom, dx, dy):
    polys = geom.geoms if isinstance(geom, MultiPolygon) else [geom]
    for p in polys:
        p = orient(p, sign=-1.0)  # extérieur horaire (TrueType)
        rings = [p.exterior] + list(p.interiors)
        for r in rings:
            pts = list(r.coords)[:-1]
            pen.moveTo((round(pts[0][0] + dx), round(pts[0][1] + dy)))
            for x, y in pts[1:]:
                pen.lineTo((round(x + dx), round(y + dy)))
            pen.closePath()

def bounds(name):
    g = glyf[name]; g.recalcBounds(glyf); return g.xMin, g.yMin, g.xMax, g.yMax

TABLE = {
 'é': ('e', 'acute'), 'è': ('e', 'grave'), 'ê': ('e', 'circ'), 'ë': ('e', 'dier'),
 'à': ('a', 'grave'), 'â': ('a', 'circ'), 'ä': ('a', 'dier'),
 'î': ('ı', 'circ'), 'ï': ('ı', 'dier'),
 'ô': ('o', 'circ'), 'ö': ('o', 'dier'),
 'ù': ('u', 'grave'), 'û': ('u', 'circ'), 'ü': ('u', 'dier'),
 'ç': ('c', 'ced'), 'ÿ': ('y', 'dier'),
 'É': ('E', 'acute'), 'È': ('E', 'grave'), 'Ê': ('E', 'circ'), 'Ë': ('E', 'dier'),
 'À': ('A', 'grave'), 'Â': ('A', 'circ'), 'Î': ('I', 'circ'), 'Ï': ('I', 'dier'),
 'Ô': ('O', 'circ'), 'Ù': ('U', 'grave'), 'Û': ('U', 'circ'), 'Ü': ('U', 'dier'), 'Ç': ('C', 'ced'),
}
order = font.getGlyphOrder()
for ch, (base_ch, kind) in TABLE.items():
    if ord(base_ch) not in cmap: continue
    base = cmap[ord(base_ch)]
    x0, y0, x1, y1 = bounds(base)
    m = mark(kind)
    mx0, my0, mx1, my1 = m.bounds
    dx = (x0 + x1) / 2
    dy = (y1 + 55) if kind != 'ced' else (y0 + 20)
    if kind != 'ced': dy -= my0
    name = 'acc_' + format(ord(ch), '04X')
    pen = TTGlyphPen(gs)
    gs[base].draw(pen)
    draw_poly(pen, m, dx, dy)
    glyf[name] = pen.glyph()
    hmtx[name] = hmtx[base]
    if name not in order: order.append(name)
    for t in font['cmap'].tables:
        if t.isUnicode() or t.platformID == 3: t.cmap[ord(ch)] = name
font.setGlyphOrder(order)
font['maxp'].numGlyphs = len(order)
font.save(dst)
print('ok', dst)
