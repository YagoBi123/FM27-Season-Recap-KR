import json, subprocess
from playwright.sync_api import sync_playwright
subprocess.run(['python3','/tmp/rc/mkmatch.py','live'],capture_output=True)
init="window.chrome=window.chrome||{};window.chrome.webview={postMessage:function(){},addEventListener:function(){}};localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.coach',JSON.stringify({tone:'mz',size:'max',monthly:false}));localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,when:'match'}))"
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':900,'height':500}); pg.add_init_script(init)
    pg.goto('http://127.0.0.1:27027/?overlay=1'); pg.wait_for_timeout(3500)
    print(pg.evaluate("[].map.call(document.querySelectorAll('.ov-coach'),function(e){var p=e.querySelector('p');return e.className+' | '+getComputedStyle(p).color+' | '+p.innerHTML.slice(0,200)})"))
    pg.locator('#ovRoot').screenshot(path='/tmp/ovc.png')
subprocess.run(['python3','/tmp/rc/mkmatch.py','none'],capture_output=True)
