# 지금 흐름 v2 (jacob 2026-12-02 "이 부분도 더 다듬어바"): one clean mirrored table under the gauge.
# Header: 상대 crest+name (left) · our name+crest (right). Each row on ONE line: their number | label over a bar split
# from the centre (theirs grows left in grey, ours grows right in our colour) | our number. Own classes (m2-*), so the
# compact layout's 2-column .mgm-s grid can no longer push rows out of line.  Also: bigger 만든 기회 dots.
# Run AFTER momentum/apply.py:  python apply2.py app.js app.css   (idempotent)
import sys, re
JS, CSS = sys.argv[1], sys.argv[2]
s = open(JS, encoding='utf-8').read()
if 'class="m2-r"' not in s:
    a = re.search(r"    var row = function \(lab, a, b, f\) \{ var t = a \+ b, w = [^\n]*\n", s)
    assert a, 'row not found'
    s = s[:a.start()] + ("    var row = function (lab, a, b, f, pc) { var mx = Math.max(a, b), wu = pc ? a : mx > 0 ? Math.round(a / mx * 100) : 0, wt = pc ? b : mx > 0 ? Math.round(b / mx * 100) : 0;\n"
      "      return '<div class=\"m2-r\"><b class=\"t' + (b > a ? ' ld' : '') + '\">' + (f ? f(b) : b) + '</b><div class=\"m2-c\"><em>' + lab + '</em><span class=\"m2-tr\"><span class=\"l\"><i style=\"width:' + wt + '%\"></i></span><span class=\"r\"><i style=\"width:' + wu + '%\"></i></span></span></div><b class=\"u' + (a > b ? ' ld' : '') + '\">' + (f ? f(a) : a) + '</b></div>'; };\n") + s[a.end():]
    old = re.search(r"\+ '<div class=\"mgm-s\"><div class=\"mgm-th\">.*?\+ '</div></div></div>';", s)
    assert old, 'rows block not found (run momentum/apply.py first)'
    new = ("+ '<div class=\"m2\"><div class=\"m2-h\"><span class=\"t\">' + mcLogo(mineHome ? m.awayLogo : m.homeLogo, mineHome ? m.away : m.home) + '<b>' + esc((mineHome ? m.away : m.home) || '상대') + '</b></span><span class=\"u\"><b>' + esc((mineHome ? m.home : m.away) || '우리') + '</b>' + mcLogo(mineHome ? m.homeLogo : m.awayLogo, mineHome ? m.home : m.away) + '</span></div>'"
           " + row('슈팅', sU, sT) + row('기회', cU, cT) + row('xG', xU, xT, function (x) { return num(x, 2); }) + row('점유', po, 100 - po, function (x) { return x + '%'; }, 1) + '</div></div></div>';")
    s = s[:old.start()] + new + s[old.end():]
open(JS, 'w', encoding='utf-8').write(s)
c = open(CSS, encoding='utf-8').read(); M = '/* momentum-v2 */'
if M not in c:
    open(CSS, 'a', encoding='utf-8').write('\n' + M + '''
.m2 { display: flex; flex-direction: column; gap: 6px; border-top: 1px solid rgba(var(--ov,255,255,255),.1); padding-top: 7px; min-width: 0; }
.m2-h { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 800; color: var(--muted); }
.m2-h span { display: inline-flex; align-items: center; gap: 5px; min-width: 0; } .m2-h b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.m2-h .u { color: var(--acc-t, var(--acc)); } .m2-h .mtc-crest { width: 16px !important; height: 16px !important; flex: none; font-size: 9px; }
.m2-r { display: grid; grid-template-columns: 42px minmax(0,1fr) 42px; align-items: end; gap: 8px; font-variant-numeric: tabular-nums; }
.m2-r > b { font-size: 13px; font-weight: 800; color: var(--muted); line-height: 11px; white-space: nowrap; }
.m2-r > b.t { text-align: left; } .m2-r > b.u { text-align: right; }
.m2-r > b.u.ld { color: var(--acc-t, var(--acc)); font-weight: 900; } .m2-r > b.t.ld { color: #e2e8f0; font-weight: 900; }
.m2-c { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.m2-c em { font-style: normal; font-size: 10px; font-weight: 800; color: var(--muted); text-align: center; line-height: 1; }
.m2-tr { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; height: 7px; }
.m2-tr > span { display: flex; overflow: hidden; background: rgba(var(--ov,255,255,255),.08); }
.m2-tr > .l { justify-content: flex-end; border-radius: 4px 0 0 4px; } .m2-tr > .r { border-radius: 0 4px 4px 0; }
.m2-tr i { display: block; height: 100%; transition: width .6s ease; } .m2-tr .l i { background: #94a3b8; } .m2-tr .r i { background: var(--acc); }
.mgm-th { display: none !important; }
/* 만든 기회: bigger, clearer dots */
.ccd { height: 18px !important; gap: 4px !important; } .ccd > i { width: 11px !important; height: 11px !important; }
.ccd > b { font-size: 11px; font-weight: 900; } .ccd .z { opacity: .35; }
''')
print('ok')

# v2b (jacob photo 16:56): in the short row view the gauge and the table sit side by side (they did not fit on top of
# each other in 150-176px and spilled), and the 상대/우리 labels no longer sit on the "기울어요" line.
c = open(CSS, encoding='utf-8').read(); M2 = '/* momentum-v2b */'
if M2 not in c:
    open(CSS, 'a', encoding='utf-8').write('\n' + M2 + '''
.mgm-who { margin-top: 12px !important; } .mgm-l { bottom: calc(1.3em + 15px) !important; }
.mtc-flowrow.two:has(.msr-w) .mgm-b { display: grid !important; grid-template-columns: minmax(0,.85fr) minmax(0,1.25fr); align-items: center; column-gap: 14px; }
.mtc-flowrow.two:has(.msr-w) .m2 { border-top: 0; padding-top: 0; border-left: 1px solid rgba(var(--ov,255,255,255),.1); padding-left: 12px; gap: 4px; }
.mtc-flowrow.two:has(.msr-w) .m2-c { gap: 2px; } .mtc-flowrow.two:has(.msr-w) .m2-r > b { font-size: 12px; } .mtc-flowrow.two:has(.msr-w) .m2-r { grid-template-columns: 36px minmax(0,1fr) 36px; gap: 6px; }
.mtc-flowrow.two:has(.msr-w) .mgm-g { max-width: 190px; }
''')
print('ok2')
