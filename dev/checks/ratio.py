# finds: images bigger than their box (they cover the text below), text smaller than 11px, text lines longer than ~95 chars (too wide to read), cards with extreme aspect (w/h>8 with h>40, or h/w>4 with w<260)
import json,sys,collections
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json')); base.pop('liveMatch',None)
def serve(route): return route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
V=['now','game','matches','predict','squad','desk','training','youth','scout','market','story','fans','diary','stats','trophy','recap','ach','cards','deck']
JS=r"""()=>{const o={small:{},wide:[],box:[]};
const w=document.createTreeWalker(document.querySelector('.view.on'),NodeFilter.SHOW_TEXT);let n;
while((n=w.nextNode())){const t=n.textContent.trim();if(t.length<2)continue;const el=n.parentElement;if(!el||el.closest('svg,.ycard,.pitch,.sr-pitch,.spitch,.mu-pitch,[hidden],.rc-page,.recap-stage'))continue;
const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;const cs=getComputedStyle(el);if(cs.visibility=='hidden')continue;
const fs=parseFloat(cs.fontSize);if(fs<11){const pa=el.parentElement;const k=(pa?String(pa.className).split(' ')[0]:'')+'>'+el.tagName.toLowerCase()+'.'+String(el.className).split(' ')[0]+' '+fs+'px';o.small[k]=(o.small[k]||0)+1;}
const lh=parseFloat(cs.lineHeight)||fs*1.4;const lines=Math.max(1,Math.round(r.height/lh));if(t.length/lines>110&&r.width>800)o.wide.push(el.tagName.toLowerCase()+'.'+String(el.className).split(' ')[0]+' w'+Math.round(r.width)+' chars/line '+Math.round(t.length/lines)+' "'+t.slice(0,30)+'"');}
document.querySelectorAll('.view.on .card').forEach(c=>{const r=c.getBoundingClientRect();if(r.width<5)return;if(r.height>1600)o.box.push('tall '+String(c.className).slice(0,30)+' '+Math.round(r.width)+'x'+Math.round(r.height));});
document.querySelectorAll('.view.on img, .view.on svg').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.height<4||e.closest('.ycard,.pitch,.cab-tro,svg svg'))return;const p=e.parentElement;if(getComputedStyle(p).overflow!='visible')return;const q=p.getBoundingClientRect();if(r.bottom>q.bottom+4||r.right>q.right+4)o.box.push('overflow '+String(p.className).split(' ').slice(0,2).join('.')+' > '+e.tagName+' '+Math.round(r.width)+'x'+Math.round(r.height)+' in '+Math.round(q.width)+'x'+Math.round(q.height));});
return o}"""
W=int(sys.argv[1]) if len(sys.argv)>1 else 1600
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--headless=new','--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':900}); pg.route('**/api/live*',serve)
    pg.goto('http://127.0.0.1:27027/'); pg.wait_for_timeout(3000)
    for v in V:
        pg.evaluate("v=>{var b=document.querySelector('[data-view=\"'+v+'\"]');b&&b.click()}",v); pg.wait_for_timeout(500)
        o=pg.evaluate(JS)
        sm=sorted(o['small'].items(),key=lambda x:-x[1])[:6]
        if sm or o['wide'] or o['box']: print('==',v, 'small:',sum(o['small'].values()), sm); [print('   WIDE',x) for x in o['wide'][:5]]; [print('   BOX',x) for x in o['box']]
