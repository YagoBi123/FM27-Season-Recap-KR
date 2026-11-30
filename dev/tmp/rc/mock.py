import re
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1700,'height':1000}, device_scale_factor=1)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3500)
    kill="document.querySelectorAll('.celebrate,.tw-ov,.ik,.sum-card,.wn-ov,.toast,.note').forEach(x=>x.remove())"
    pg.evaluate(kill); pg.keyboard.press('Escape')
    pg.keyboard.press('3'); pg.wait_for_timeout(900)
    pg.evaluate("[...document.querySelectorAll('#subs .sub')].find(b=>/스쿼드/.test(b.textContent)).click()"); pg.wait_for_timeout(1200); pg.evaluate(kill)
    import base64
    pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{var p=getComputedStyle(e).position; if((p==='sticky'||p==='fixed') && !e.closest('.view')) e.style.visibility='hidden'})")
    raw=pg.locator('#view-squad .pitch').screenshot(type='jpeg', quality=85)
    pitch='<img style="display:block;width:100%;border-radius:12px" src="data:image/jpeg;base64,'+base64.b64encode(raw).decode()+'">'; print(len(raw))
    pg.evaluate("[...document.querySelectorAll('#subs .sub')].find(b=>/카드/.test(b.textContent)).click()"); pg.wait_for_timeout(1200); pg.evaluate(kill)
    pg.evaluate("var t=[...document.querySelectorAll('#view-cards button')].find(b=>/스페셜 카드/.test(b.textContent)); if(t) t.click()"); pg.wait_for_timeout(1000)
    cards=pg.evaluate("[...document.querySelectorAll('#view-cards .ycard:not(.empty)')].filter(e=>!/t-base/.test(e.className)).slice(0,40).map(e=>e.outerHTML.replace(/(class=\"ycard[^\"]*?) sm/, '$1'))")
    cards=sorted(cards, key=lambda h: -int((re.search(r'ycard r(\d)',h) or [0,'0'])[1]))
    print(len(cards))
    # ---- mock A: season deck
    A = """
    <div class="rvx-top"><div><b>🃏 시즌 덱</b><span>시안 · 카드 앨범 안의 새 탭 · 내 카드로 베스트 11을 짜요</span></div>
      <div class="rvx-seasons"><button class="on">2028/29 덱</button><button>2027/28</button><button>+ 새 덱</button></div></div>
    <div class="rvx-kpis"><div class="rvx-k"><small>팀 OVR</small><b>74</b><span>11장 평균</span></div><div class="rvx-k"><small>시너지</small><b>+6</b><span>발동 4개</span></div>
      <div class="rvx-k"><small>덱 점수</small><b>80</b><span>OVR 74 + 시너지 6</span></div><div class="rvx-k"><small>덱 등급</small><b>A</b><span>S까지 5점</span></div>
      <div class="rvx-k"><small>스페셜 카드</small><b>9장</b><span>★4 이상 3장</span></div><div class="rvx-k"><small>역대 최고 덱</small><b>83</b><span>2027/28</span></div></div>
    <div class="rvx-grid g2" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)">
      <div class="rvx-col"><div class="card rvx-card"><h3>내 덱 · 4-2-3-1<small>자리를 누르면 그 포지션 카드 목록 · <b style="color:var(--acc)">자동으로 채우기</b></small></h3>PITCH</div></div>
      <div class="rvx-col">
        <div class="card rvx-card"><h3>시너지<small>카드 조합으로 발동 · 기록에서만 계산</small></h3>
          <ul class="rvx-todo">
            <li><i>🧱</i><div><b>철벽 라인 +2</b> — 수비 4명 중 ★3 이상 카드 3장</div></li>
            <li><i>🌱</i><div><b>젊은 피 +2</b> — 21세 이하 선수 카드 3장 이상</div></li>
            <li><i>🖤</i><div><b>인폼 트리오 +1</b> — 인폼 카드 3장</div></li>
            <li><i>🎯</i><div><b>제 자리 +1</b> — 11명 모두 자기 포지션</div></li>
            <li style="opacity:.5"><i>🔒</i><div><b>베테랑 리더 +1</b> — 31세 이상 주전 카드 1장 더 필요</div></li>
            <li style="opacity:.5"><i>🔒</i><div><b>골든 프런트 +2</b> — 공격 3명 모두 ★4 이상</div></li>
          </ul></div>
        <div class="card rvx-card"><h3>바꿀 만한 카드<small>넣으면 덱 점수가 오르는 순서</small></h3><div class="ps-cards">@@K0@@@@K1@@@@K2@@</div>
          <p class="rvx-note">Walker 카드를 LB 자리에 넣으면 덱 점수 80 → 82 · 리캡 이미지에 "시즌 덱" 한 장 추가</p></div>
      </div></div>"""
    for i in range(3): A=A.replace('@@K%d@@'%i, '<span>'+cards[i+3].replace('class="ycard','class="ycard sm')+'</span>')
    A=A.replace('PITCH',pitch)
    pg.evaluate("h=>{document.querySelectorAll('.view').forEach(v=>v.hidden=true); var v=document.getElementById('view-review'); v.hidden=false; v.style.display='block'; v.style.paddingTop='8px'; v.innerHTML='<style>.yc-big .yc-st span,.yc-big .yc-st i{white-space:nowrap}.yc-big .yc-st{grid-template-columns:max-content max-content;justify-content:center}header,.top,.topbar{position:static!important}</style>'+h; window.scrollTo(0,0);}", A)
    pg.wait_for_timeout(600); pg.locator('#view-review').screenshot(path='/home/claude/out/시안_카드/시안1_시즌_덱.png')
    # ---- mock B: hall of fame
    def shelf(season, sub, idxs, cap):
        return '<div class="card rvx-card"><h3>'+season+'<small>'+sub+'</small></h3><div style="display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap"><div style="text-align:center"><div class="yc-big" style="display:inline-block">'+cards[idxs[0]]+'</div><div style="margin-top:8px;font-weight:900">👑 시즌 대표 카드</div><div class="rvx-note" style="margin:2px 0 0">'+cap+'</div></div><div style="display:grid;grid-template-columns:repeat(4,auto);gap:10px">'+''.join('<span>'+cards[i].replace('class="ycard','class="ycard sm')+'</span>' for i in idxs[1:9])+'</div></div></div>'
    B = """
    <div class="rvx-top"><div><b>🏛️ 명예의 전당</b><span>시안 · 시즌이 끝나면 그 시즌 대표 카드와 덱이 영구 보관돼요</span></div>
      <div class="rvx-seasons"><button class="on">전체</button><button>대표 카드만</button><button>시즌 덱만</button></div></div>
    <div class="rvx-kpis"><div class="rvx-k"><small>보관된 시즌</small><b>3시즌</b><span>2026/27부터</span></div><div class="rvx-k"><small>대표 카드</small><b>3장</b><span>시즌마다 1장</span></div>
      <div class="rvx-k"><small>전당 선수</small><b>19명</b><span>시즌 덱에 든 선수</span></div><div class="rvx-k"><small>최다 헌액</small><b>Perkins</b><span>3시즌 연속</span></div>
      <div class="rvx-k"><small>역대 최고 덱</small><b>83</b><span>2027/28</span></div><div class="rvx-k"><small>가장 귀한 카드</small><b>💎 1장</b><span>전설 등급</span></div></div>
    <div class="rvx-grid g2"><div class="rvx-col">S1S3</div><div class="rvx-col">S2
      <div class="card rvx-card"><h3>이렇게 쌓여요</h3><ul class="rvx-how"><li><b>시즌 종료</b> 그 시즌 가장 귀한 카드 1장이 대표 카드로 뽑혀요 (직접 바꿀 수 있어요)</li><li><b>시즌 덱</b> 마지막에 짜 둔 덱 11장이 함께 보관돼요</li><li><b>결산 연동</b> 시즌 결산 "수상 · 업적 · 카드" 화면과 지난 시즌 결산에서도 보여요</li><li><b>팀을 옮겨도</b> 같은 세이브 안에서는 그대로 남아요</li></ul></div></div></div>"""
    B=B.replace('S1',shelf('2028/29 · 레이턴 오리엔트','프리미어 리그 4위 · 덱 점수 80',[0,3,4,5,6,7,8,9,10],'그 시즌 가장 귀한 카드')).replace('S2',shelf('2027/28 · 레이턴 오리엔트','챔피언십 우승 · 덱 점수 83',[1,11,12,13,14,15,16,17,18],'그 시즌 가장 귀한 카드')).replace('S3',shelf('2026/27 · 레이턴 오리엔트','리그 원 2위 승격 · 덱 점수 71',[2,19,20,21,22,23,24,25,26],'그 시즌 가장 귀한 카드'))
    pg.evaluate("h=>{var v=document.getElementById('view-review'); v.innerHTML=v.querySelector('style').outerHTML+h; window.scrollTo(0,0)}", B)
    pg.wait_for_timeout(600); pg.locator('#view-review').screenshot(path='/home/claude/out/시안_카드/시안2_명예의_전당.png')
