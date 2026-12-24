/* Yagobi — 🗣 문장 엔진 (mod-words.js): one way for every made-up voice (기자, 상대 팬, 신문 한 줄, 비서) to pick a line.
   Same format as 가판대 (mod-outlets.js), so lines move between the two unchanged:
   · a line is "tag+tag|text" (or just "text"); '!' before a tag negates it. Lines whose tags all hold are candidates,
     the most specific group first (widened until there are three to choose from).
   · a line used on the same channel in its last 40 picks is skipped; the same issue (id) keeps its pick, so a screen
     opened again reads the same.
   · {key} fills from vars; {key:이/가} adds the particle that fits the word (Korean 받침, English names by ending).
   Memory: localStorage 'yagobi.words.mem' {iss:{chan|id:{slot:hash}}, used:{chan:[hash]}}, 200 issues kept.
   Nothing here touches the game; it is text only. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.words) return;
  var esc = Y.esc;
  function seedOf(s) { try { return Y.seedOf(String(s)); } catch (e) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; } }
  function jo(w, a, b) { w = String(w || ''); var c = w.charCodeAt(w.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; if (/[0-9]$/.test(w)) return /[013678]$/.test(w) ? a : b; return /(?:[lmn]|ng)$/i.test(w) ? a : b; }
  function ok(spec, t) { if (!spec) return true; var a = spec.split('+'); for (var i = 0; i < a.length; i++) { var x = a[i], neg = x.charAt(0) === '!'; if (neg) x = x.slice(1); if (!!(t && t[x]) === neg) return false; } return true; }
  var MEMK = 'yagobi.words.mem', MEM = null, memT = 0;
  function mem() { if (MEM) return MEM; try { MEM = JSON.parse(localStorage.getItem(MEMK) || '{}') || {}; } catch (e) { MEM = {}; } MEM.iss = MEM.iss || {}; MEM.used = MEM.used || {}; return MEM; }
  function memSave() { clearTimeout(memT); memT = setTimeout(function () { try { var M = mem(), ks = Object.keys(M.iss); if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(function (k) { delete M.iss[k]; }); localStorage.setItem(MEMK, JSON.stringify(M)); } catch (e) { } }, 400); }
  function hsh(s) { return seedOf(s).toString(36) + String(s).length.toString(36); }
  function parse(x) { x = String(x); var i = x.indexOf('|'), sp = i > 0 && /^[!a-zA-Z0-9+]+$/.test(x.slice(0, i)) ? x.slice(0, i) : '', tx = sp ? x.slice(i + 1) : x; return { sp: sp, n: sp ? sp.split('+').length : 0, t: tx, h: hsh(tx) }; }
  // o = { chan: 'press.whistle', id: 'issue id (a match, a day)', seed: number, tags: {W:1, derby:1, …}, keep: false }
  function picker(o) {
    o = o || {}; var k = String(o.chan || 'misc'), t = o.tags || {}, M = mem(), id = k + '|' + String(o.id || ''), n = 0, seed = +o.seed || seedOf(id);
    var iss = o.keep === false ? {} : (M.iss[id] = M.iss[id] || {}), used = M.used[k] = M.used[k] || [], inIssue = {};
    return function (list) {
      var slot = 's' + n++; if (!list || !list.length) return '';
      var C = list.map(parse).filter(function (c) { return ok(c.sp, t); });
      if (!C.length) C = [parse(String(list[list.length - 1]).replace(/^[!a-zA-Z0-9+]+\|/, ''))];
      var had = iss[slot]; if (had) { var hit = C.filter(function (c) { return c.h === had; })[0]; if (hit) { inIssue[hit.h] = 1; return hit.t; } }
      var mx = Math.max.apply(null, C.map(function (c) { return c.n; })), G = C.filter(function (c) { return c.n === mx; });
      for (var lv = mx - 1; G.length < 3 && lv >= 0; lv--) G = G.concat(C.filter(function (c) { return c.n === lv; }));
      var fresh = G.filter(function (c) { return used.indexOf(c.h) < 0 && !inIssue[c.h]; }); if (!fresh.length) fresh = G.filter(function (c) { return !inIssue[c.h]; }); if (!fresh.length) fresh = G;
      var pick = fresh[(seed + n * 7 + slot.length) % fresh.length];
      iss[slot] = pick.h; inIssue[pick.h] = 1; used.push(pick.h); if (used.length > 40) used.splice(0, used.length - 40); memSave();
      return pick.t;
    };
  }
  // {key} and {key:이/가}; raw = no HTML escaping (for plain text such as a toast or a stored headline)
  function fill(t, V, raw) {
    V = V || {};
    return String(t).replace(/\{([a-zA-Z0-9]+)(?::([^/}]*)\/([^}]*))?\}/g, function (m, k, a, b) {
      var v = V[k]; if (v == null) return m; v = String(v);
      return (raw ? v : esc(v)) + (a != null ? jo(v, a, b) : '');
    }).replace(/(\d+-\d*[036])로(?=[\s,])/g, '$1으로');   // sc-ro-v1: '1-0로 졌어요' → '1-0으로'
  }
  // one line in one call: say({chan, id, tags, seed}, list, vars, raw)
  function say(o, list, V, raw) { return fill(picker(o)(list), V, raw); }
  Y.words = { picker: picker, fill: fill, jo: jo, ok: ok, say: say, seed: seedOf };
  Y.mods.words = Y.words;
})();
