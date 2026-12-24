/* Yagobi — feed-v1 (jacob 12-23 "야고비없이도 다 정상작동해?"): lets OverlayFeed.cs run the page's own match scripts (mod-ovlean.js, mod-infm.js,
   mod-fjcard.js) inside FM27 when no Yagobi window exists, so the in-FM boards say the same things. Stand-ins for a browser, no drawing.
   The host gives __http(method, url, body), __src(name), __note(text), __ids and __saved. Never loaded by a page. */
(function(G){
'use strict';
var T=[],n=0;function add(f,t,e,a){T.push({i:++n,at:Date.now()+(+t||0),f:f,e:e,a:a});return n}
G.setTimeout=function(f,t){return add(f,t,0,[].slice.call(arguments,2))};G.setInterval=function(f,t){return add(f,t,Math.max(+t||0,50),[].slice.call(arguments,2))};
G.clearTimeout=G.clearInterval=function(i){for(var k=0;k<T.length;k++)if(T[k].i===i){T.splice(k,1);return}};
G.__run=function(){var now=Date.now(),L=T.filter(function(q){return q.at<=now}).sort(function(a,b){return a.at-b.at||a.i-b.i});L.forEach(function(q){if(T.indexOf(q)<0)return;if(q.e)q.at=now+q.e;else T.splice(T.indexOf(q),1);try{if(typeof q.f==='function')q.f.apply(null,q.a)}catch(e){__note('timer '+(e&&e.stack||e))}})};
function Res(s,b){this.status=s;this.ok=s>=200&&s<300;this.__b=b}Res.prototype.text=function(){return Promise.resolve(this.__b||'')};Res.prototype.json=function(){try{return Promise.resolve(JSON.parse(this.__b))}catch(e){return Promise.reject(e)}};
G.fetch=function(u,o){var b=__http((o&&o.method)||'GET',String(u),o&&o.body?String(o.body):'');return Promise.resolve(b==null?new Res(404,''):new Res(200,b))};
G.__load=function(src,e){var f=src.replace(/\?.*/,'').slice(1);setTimeout(function(){if(__src(f)){if(e.onload)e.onload()}else if(e.onerror)e.onerror()},1)};
G.AbortController=function(){this.signal={addEventListener:function(){}};this.abort=function(){}};
G.TextEncoder=function(){};G.TextEncoder.prototype.encode=function(s){return{length:unescape(encodeURIComponent(s)).length}};
G.TextDecoder=function(){this.decode=function(){return''}};
G.URLSearchParams=function(s){var m={};String(s||'').replace(/^\?/,'').split('&').forEach(function(p){var q=p.split('=');if(q[0])m[q[0]]=decodeURIComponent(q[1]||'')});this.get=function(k){return k in m?m[k]:null};this.has=function(k){return k in m}};
G.URL=function(u){this.href=u};G.URL.createObjectURL=function(){return''};G.URL.revokeObjectURL=function(){};
})(globalThis);
// Browser stand-ins for the feed: enough of a page for the lean overlay script, no drawing.
(function(G){
var store={};G.localStorage={getItem:function(k){return Object.prototype.hasOwnProperty.call(store,k)?store[k]:null},setItem:function(k,v){store[k]=String(v)},removeItem:function(k){delete store[k]},key:function(i){return Object.keys(store)[i]||null},get length(){return Object.keys(store).length}};G.sessionStorage=G.localStorage;G.__store=store;
function El(t){this.tagName=(t||'div').toUpperCase();this.children=[];this.childNodes=this.children;this.dataset={};this.attrs={};this.innerHTML='';this.textContent='';this.value='';this.style={setProperty:function(){},removeProperty:function(){},getPropertyValue:function(){return''}};this.classList={add:function(){},remove:function(){},toggle:function(){return false},contains:function(){return false}}}
var P=El.prototype;['addEventListener','removeEventListener','remove','focus','blur','click','scrollIntoView','scrollTo','replaceChildren','normalize','setPointerCapture','insertAdjacentHTML','insertAdjacentElement','animate'].forEach(function(k){P[k]=function(){}});
P.appendChild=function(e){this.children.push(e);if(e){e.parentNode=this;e.isConnected=true;if(e.tagName==='SCRIPT'&&e.src)G.__load(String(e.src),e)}return e};P.append=function(){for(var i=0;i<arguments.length;i++)this.appendChild(arguments[i])};P.prepend=P.append;P.insertBefore=function(e){return this.appendChild(e)};P.after=P.before=P.append;P.removeChild=function(e){var i=this.children.indexOf(e);if(i>=0)this.children.splice(i,1);return e};
P.setAttribute=function(k,v){this.attrs[k]=String(v);if(k==='id')ids[v]=this;if(k==='src')this.src=v};P.getAttribute=function(k){return this.attrs[k]==null?null:this.attrs[k]};P.hasAttribute=function(k){return k in this.attrs};P.removeAttribute=function(k){delete this.attrs[k]};P.toggleAttribute=function(){};
P.querySelector=function(){return null};P.querySelectorAll=function(){return[]};P.getElementsByTagName=P.getElementsByClassName=P.querySelectorAll;P.closest=function(){return null};P.matches=function(){return false};P.contains=function(){return false};P.cloneNode=function(){return new El(this.tagName)};
P.getBoundingClientRect=function(){return{x:0,y:0,left:0,top:0,right:0,bottom:0,width:0,height:0}};P.getClientRects=function(){return[]};P.getContext=function(){var c=this;return this.tagName==='CANVAS'&&{drawImage:function(im){c.__b=im&&im.__b||''}}||null};P.toDataURL=function(){return'data:image/png;base64,'+(this.__b||'')};
var ids={};Object.defineProperty(P,'id',{get:function(){return this.attrs.id||''},set:function(v){this.attrs.id=v;ids[v]=this}});P.offsetWidth=P.offsetHeight=P.clientWidth=P.clientHeight=P.scrollHeight=P.scrollTop=0;
String(G.__ids||'').split(',').forEach(function(i){new El('div').id=i});
var de=new El('html'),body=new El('body'),head=new El('head');
G.document={documentElement:de,body:body,head:head,hidden:false,visibilityState:'visible',readyState:'complete',cookie:'',title:'',activeElement:body,fonts:{ready:{then:function(){}},check:function(){return true},load:function(){return{then:function(){},catch:function(){}}},add:function(){}},createElement:function(t){return new El(t)},createElementNS:function(n,t){return new El(t)},createComment:function(){return new El('#c')},createTextNode:function(){return new El('#text')},createDocumentFragment:function(){return new El('frag')},getElementById:function(i){return ids[i]||null},querySelector:function(){return null},querySelectorAll:function(){return[]},getElementsByTagName:function(){return[]},getElementsByClassName:function(){return[]},addEventListener:function(){},removeEventListener:function(){},dispatchEvent:function(){},hasFocus:function(){return false},execCommand:function(){},elementFromPoint:function(){return null}};
G.window=G;G.self=G;G.top=G;G.parent=G;G.addEventListener=function(){};G.removeEventListener=function(){};G.dispatchEvent=function(){return true};G.scrollTo=function(){};G.scrollY=0;G.innerWidth=600;G.innerHeight=400;G.devicePixelRatio=1;G.screen={width:1920,height:1080,availWidth:1920,availHeight:1080};
G.location={search:'?overlay=1',href:'http://127.0.0.1/?overlay=1',pathname:'/',hash:'',origin:'http://127.0.0.1',host:'127.0.0.1',protocol:'http:',reload:function(){},replace:function(){}};
G.history={replaceState:function(){},pushState:function(){},state:null};G.navigator={userAgent:'feed',language:'ko',languages:['ko'],platform:'Win32',hardwareConcurrency:4,clipboard:{},onLine:true};
G.matchMedia=function(){return{matches:false,addEventListener:function(){},removeEventListener:function(){},addListener:function(){}}};G.getComputedStyle=function(){return{getPropertyValue:function(){return''}}};G.requestAnimationFrame=function(f){return G.setTimeout(f,1000)};G.cancelAnimationFrame=function(i){G.clearTimeout(i)};
G.Event=G.CustomEvent=function(t,o){this.type=t;this.detail=o&&o.detail};G.MutationObserver=G.ResizeObserver=G.IntersectionObserver=function(){this.observe=this.disconnect=this.unobserve=function(){}};
G.Element=G.HTMLElement=G.Node=El;G.Image=function(){var e=new El('img'),s='';Object.defineProperty(e,'src',{get:function(){return s},set:function(v){s=String(v);e.__b=typeof __img==='function'&&__img(s)||'';e.naturalWidth=e.naturalHeight=256;G.setTimeout(function(){var f=e.__b?e.onload:e.onerror;if(f)f()},1)}});return e};G.Audio=function(){var e=new El('audio');e.play=function(){return{catch:function(){}}};e.pause=function(){};return e};G.CSS={escape:String,supports:function(){return false}};
if(!G.performance)G.performance={now:function(){return Date.now()},mark:function(){},measure:function(){}};
if(!G.console)G.console={log:function(){},warn:function(){},error:function(){},info:function(){},debug:function(){}};
})(globalThis);
(function(G){
var L=G.localStorage;try{var S=JSON.parse(G.__saved||'{}');Object.keys(S).forEach(function(k){L.setItem(k,S[k])})}catch(e){}
var seen=0;
// One step: due timers, then the match scripts on the newest answer. The 비서 and the minute book move once per answer.
G.__step=function(){
__run();var Y=G.YG,d=Y&&Y.state&&Y.state.data;if(!d)return;
if(d.version!==seen){seen=d.version;try{var w=__http('GET','/api/feed/moments','')||'';if(w!==(L.getItem('yagobi.moments')||''))L.setItem('yagobi.moments',w)}catch(e){}try{Y._feed(d)}catch(e){__note('feed '+(e&&e.stack||e))}}
if(Y.mods.infm)Y.mods.infm.tick(d);else if(!G.__asked){G.__asked=1;__load('/mod-infm.js',{})}
};
G.__keep=function(){var o={},s=G.__store;Object.keys(s).forEach(function(k){if(/^yagobi\./.test(k)&&!/^yagobi\.(cofeed|infm|board|fcfeed|ovcapup|ovflags|diag)/.test(k)&&s[k].length<400000)o[k]=s[k]});return JSON.stringify(o)};
})(globalThis);
