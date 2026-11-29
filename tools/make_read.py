"""Fabrique « Frusy Read » : Frusy Regular avec les contre-formes de Frusy Line (le rond du o, du e, du a…)
découpées dedans, pour que le texte courant reste lisible.
Usage : python3 make_read.py <frusy.ttf> <frusy-line-calee.ttf> <sortie.ttf>"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from shapely.geometry import Polygon
from shapely.ops import unary_union
from array import array

reg, line = TTFont(sys.argv[1]), TTFont(sys.argv[2])
rg, lg = reg['glyf'], line['glyf']
lnames = set(line.getGlyphOrder())

def contours(g, glyf):
    coords, ends, flags = g.getCoordinates(glyf)
    out, s = [], 0
    for e in ends:
        out.append((list(coords[s:e + 1]), list(flags[s:e + 1]))); s = e + 1
    return out

def poly(pts):
    p = Polygon(pts)
    return p if p.is_valid else p.buffer(0)

n = 0
for name in reg.getGlyphOrder():
    if name not in lnames: continue
    r, l = rg[name], lg[name]
    if r.numberOfContours <= 0 or l.numberOfContours <= 0: continue
    rc, lc = contours(r, rg), contours(l, lg)
    shape = unary_union([poly(c) for c, _ in rc if len(c) >= 3])
    inner = shape.buffer(-14)
    if inner.is_empty: continue
    add = [(c, f) for c, f in lc if len(c) >= 3 and inner.contains(poly(c)) and poly(c).area < .4 * shape.area]
    if not add: continue
    allc = rc + [(c[::-1], f[::-1]) for c, f in add]
    pts, fl, ends = [], [], []
    for c, f in allc:
        pts += c; fl += f; ends.append(len(pts) - 1)
    r.coordinates = GlyphCoordinates(pts)
    r.flags = array('B', [x & 1 for x in fl])
    r.endPtsOfContours = ends
    r.numberOfContours = len(ends)
    r.program = r.program.__class__(); r.program.fromBytecode(b'')
    r.recalcBounds(rg)
    n += 1
for rec in reg['name'].names:
    if rec.nameID in (1, 4, 6, 16):
        rec.string = {1: 'Frusy Read', 4: 'Frusy Read', 6: 'FrusyRead', 16: 'Frusy Read'}[rec.nameID]
reg.save(sys.argv[3])
print('ok', n, 'glyphes')
