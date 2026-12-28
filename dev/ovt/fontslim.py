# python3 dev/ovt/fontslim.py <in.woff2> <out.woff2> <units per em> [error] : a smaller file with EVERY letter kept. It only redraws the outlines
# on a coarser grid with fewer points, so no name can fall back to another face. nm-k.woff2 was made with "340 8" (288 -> 223 KB, under 0.2 px at 29 px).
import sys,os
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.qu2cuPen import Qu2CuPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
def run(src,out,e1,e2,upm):
    f=TTFont(src); gs=f.getGlyphSet(); k=upm/f['head'].unitsPerEm; new={}
    for n in f.getGlyphOrder():
        p=TTGlyphPen(None); gs[n].draw(Qu2CuPen(Cu2QuPen(TransformPen(p,(k,0,0,k,0,0)),e2),e1,all_cubic=True)); new[n]=p.glyph(dropImpliedOnCurves=True)
    for n,g in new.items():
        f['glyf'][n]=g; a,_=f['hmtx'][n]; g.recalcBounds(f['glyf']); f['hmtx'][n]=(round(a*k),getattr(g,'xMin',0))
    f['head'].unitsPerEm=upm
    for t,ks in (('hhea',('ascent','descent','lineGap')),('OS/2',('sTypoAscender','sTypoDescender','sTypoLineGap','usWinAscent','usWinDescent','sxHeight','sCapHeight')),('post',('underlinePosition','underlineThickness'))):
        for x in ks:
            if hasattr(f[t],x): setattr(f[t],x,round(getattr(f[t],x)*k))
    f.flavor='woff2'; f.save(out); print(out,e1,e2,upm,os.path.getsize(out), sum(len(getattr(g,'coordinates',[])or[]) for g in new.values()),flush=True)
if __name__=='__main__': e=float(sys.argv[4]) if len(sys.argv)>4 else 8; run(sys.argv[1],sys.argv[2],e,e*.625,int(sys.argv[3]))
