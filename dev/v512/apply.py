import re, sys
A='/home/claude/src_ai/SeasonRecapAI/live/'
def rep(s, old, new, count=1):
    assert s.count(old)==count, (old[:70], s.count(old)); return s.replace(old,new)
js=open(A+'app.js',encoding='utf-8').read(); n0=len(js)
assert 'renderScout' not in js
data=open('/tmp/claude-0/scout/data.js',encoding='utf-8').read(); mod=open('/tmp/claude-0/scout/scout.js',encoding='utf-8').read(); nav=open('/tmp/claude-0/scout/nav.js',encoding='utf-8').read()
anchor="  setInterval(function () { if (state.data && state.fails === 0) setLive('on'); }, 5000);\n"
js=rep(js, anchor, data+mod+open('/tmp/claude-0/scout/youth.js',encoding='utf-8').read()+nav+anchor)
js=rep(js, "['scout', '🔍 스카우트 비교'], ", "['report', '📬 월간 보고'], ['scout', '🔍 스카우트 비교'], ")
js=rep(js, "body = tab === 'dev' ? youthDevTab(d) : ", "body = tab === 'report' ? youthReportTab(d) : tab === 'dev' ? youthDevTab(d) : ")
js=rep(js, "      + sellOrKeepCard(d, p)\n", "      + youthStyleCard(d, p) + sellOrKeepCard(d, p)\n")
js=rep(js, "['desk', renderDesk, '영입 데스크를'], ", "['desk', renderDesk, '영입 데스크를'], ['scout', renderScout, '스카우팅을'], ")
js=rep(js, "    if (view === 'recap') { try { rcFit(); } catch (e) { } }\n  }", "    if (view === 'recap') { try { rcFit(); } catch (e) { } }\n    try { navFold(true); } catch (e) { }\n  }")
js=rep(js, "    $('subs').hidden = mode !== 'live'; if ($('rsubs')) $('rsubs').hidden = mode !== 'report';", "    $('subs').hidden = mode !== 'live'; if ($('pins')) $('pins').hidden = mode !== 'live'; if ($('rsubs')) $('rsubs').hidden = mode !== 'report';")
js=rep(js, "      else { done(); head = e; shown = 0; e.textContent = nm; }\n    });\n    done();\n  }", "      else { done(); head = e; shown = 0; e.textContent = nm; }\n    });\n    done();\n    try { navFold(false); } catch (e) { }\n  }")

# patch notes: everything since the last public version (v5.10.2) stays, the v5.12 items lead
js=rep(js, "var WHATSNEW = { id: '5.11.8', big: true, title: 'Data Lab · 유소년 육성 보드 · 새 현황', fixes: '', items: [\n",
 "var WHATSNEW = { id: '5.12.0', big: true, title: '스카우팅 · 접히는 메뉴 · 유소년 월간 보고', fixes: '', items: [\n"
 + '["scout", "🔭 스카우팅", "영입 명단을 자리별로 줄 세우기 · 키워드로 찾기 · 비교 · 영입 보드", "scout", "", ["왼쪽 메뉴 영입 묶음에 \\"스카우팅\\"이 생겼어요 (단축키 S)", "게임의 영입 명단(쇼트리스트)에 넣은 선수를 그대로 읽어 와요. 따로 옮겨 적을 필요가 없어요", "추천 순위: 포메이션 자리마다 1순위 후보를 경기장 그림에 보여 주고, 자리를 누르면 그 자리 순위가 나와요", "즉시 전력 · 미래 주전 · 되팔기 중 목적을 고르면 점수 기준이 바뀌어요. 역할도 직접 고를 수 있어요", "키워드로 찾기: 스피드 스타, 볼 위닝 미드필더 같은 특징으로 걸러 봐요", "비교: 후보끼리, 또는 우리 주전과 나란히 놓고 봐요", "영입 보드: 관찰 중 → 스카우팅 중 → 협상 중 → 영입 완료로 옮기며 관리해요", "보이는 능력치와 기록만 써요. 스카우트 리포트가 쌓일수록 정확해져요"]],\n'
 + '    ["nav", "🗂️ 접히는 메뉴 · 자주 쓰는 화면", "메뉴가 5묶음으로 접혀요 · ☆로 자주 쓰는 화면 고정", "now", "", ["왼쪽 메뉴가 오늘 · 선수단 · 영입 · 기록 · 즐길 거리 5묶음으로 정리됐어요", "묶음 이름을 누르면 펼쳐지고, 보고 있는 화면의 묶음은 저절로 열려요", "메뉴 이름 옆 ☆를 누르면 아래 \\"자주 쓰는 화면\\"에 고정돼요", "단축키는 접혀 있어도 그대로 돼요"]],\n'
 + '    ["yrep", "📬 유소년 월간 보고", "달마다 아카데미 보고서 · 닮은 스타일 · 어울리는 역할", "youth", "report", ["유소년 → 📬 월간 보고 탭이 생겼어요", "달이 바뀌면 그달의 성장 · 정체 · 주목할 선수를 보고서로 정리하고, 지난 보고서도 다시 볼 수 있어요", "성장 노트에 어울리는 역할 · 특징 · 닮은 스타일 카드가 붙었어요"]],\n    ')

# patch-note pictures: only the ones this release shows (old unused ones dropped: ~250KB lighter), plus the three new
import base64
i=js.index('  var WN_IMG = {\n'); j=js.index('\n  };\n', i)
keep=[l for l in js[i:j].split('\n')[1:] if l.strip().split(':')[0] in ('dev','now','pop','lab')]
assert len(keep)==4, len(keep)
keep=[l.rstrip().rstrip(',') for l in keep]
for k in ('scout','nav','yrep'):
    keep.append('    %s: "data:image/webp;base64,%s"' % (k, base64.b64encode(open('/tmp/rc/wn_%s.webp'%k,'rb').read()).decode()))
js=js[:i]+'  var WN_IMG = {\n'+',\n'.join(keep)+js[j:]

# a menu order saved before v5.12 names groups that no longer exist: fall back to the new default order (names, icons, hidden stay)
js=rep(js, "    c.order.forEach(function (k) { if (keys.indexOf(k) >= 0 && res.indexOf(k) < 0) res.push(k); });\n",
 "    var stale = c.order.some(function (k) { return String(k).indexOf('g:') === 0 && keys.indexOf(k) < 0; });\n    if (!stale) c.order.forEach(function (k) { if (keys.indexOf(k) >= 0 && res.indexOf(k) < 0) res.push(k); });\n")
open(A+'app.js','w',encoding='utf-8').write(js)
h=open(A+'index.html',encoding='utf-8').read()
old=h[h.index('    <p class="sub-group">팀</p>'):h.index('  </nav>\n  <nav class="subs" id="rsubs"')]
B=dict((m.group(1), m.group(0)) for m in re.finditer(r'    <button type="button" class="sub" data-view="(\w+)">.*?</button>\n', old))
assert len(B)==18, len(B)
B['scout']='    <button type="button" class="sub" data-view="scout"><i>🔭</i><span>스카우팅</span><kbd>S</kbd></button>\n'
groups=[('오늘',['now','predict','story']),('선수단',['squad','youth','lab']),('영입',['scout','desk','market']),('기록',['stats','records','ach','trophy']),('즐길 거리',['diary','recap','cards','deck','fans','club'])]
assert sorted(sum((g[1] for g in groups),[]))==sorted(B)
new=''.join('    <p class="sub-group">%s</p>\n'%g+''.join(B[k] for k in ks) for g,ks in groups)
h=h.replace(old,new)
h=rep(h,'  </nav>\n  <nav class="subs" id="rsubs"','  </nav>\n  <nav class="pins" id="pins" aria-label="자주 쓰는 화면"></nav>\n  <nav class="subs" id="rsubs"')
h=rep(h,'<p class="side-tip">숫자키 1~9·0, Y·D·R·C·V·H로 바로 이동</p>','<p class="side-tip">숫자키 1~9·0, S·Y·D·L·R·C·K·V·H로 바로 이동 · ☆로 자주 쓰는 화면 고정</p>')
h=rep(h,'  <section class="view" id="view-desk"></section>\n','  <section class="view" id="view-desk"></section>\n  <section class="view" id="view-scout"></section>\n')
open(A+'index.html','w',encoding='utf-8').write(h)
print('app.js', n0, '->', len(js))
