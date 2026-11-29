"""Cale Frusy Line sur Frusy Regular (mêmes chasses, glyphes centrés pareil)
pour pouvoir superposer le contour noir de Line sur le remplissage de Regular.
Usage : python3 align_line.py <frusy.ttf> <frusy-line.ttf> <sortie.ttf>"""
import sys
from fontTools.ttLib import TTFont
reg, line = TTFont(sys.argv[1]), TTFont(sys.argv[2])
rg, lg = reg['glyf'], line['glyf']
rc, lc = reg.getBestCmap(), line.getBestCmap()
done = set()
for u, ln in lc.items():
    if u not in rc or ln in done: continue
    done.add(ln)
    rn = rc[u]
    aR = reg['hmtx'][rn][0]
    g = lg[ln]
    if g.numberOfContours > 0:
        r = rg[rn]
        if r.numberOfContours != 0:
            r.recalcBounds(rg); g.recalcBounds(lg)
            dx = round(((r.xMin + r.xMax) - (g.xMin + g.xMax)) / 2)
            g.coordinates.translate((dx, 0))
            g.recalcBounds(lg)
        line['hmtx'][ln] = (aR, g.xMin)
    else:
        line['hmtx'][ln] = (aR, line['hmtx'][ln][1])
line.save(sys.argv[3])
print('ok')
