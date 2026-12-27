/* 야고비 · 골 장면 영상 (mod-goalfilm.js, goal-film-v1; jacob 12-28 "사진으로 나올꺼면 영상으로나오던지")
 *   DLL(GoalFilm)이 우리 골 몇 초 전부터 FM 3D 화면을 작은 그림 여러 장으로 남긴다 (/img/film/<골 사진 이름>, "YGF1").
 *   여기서 경기가 끝난 뒤(또는 처음 볼 때) 한 번 mp4로 묶어 돌려보낸다. 그 뒤로는 mp4만 남는다.
 * 부를 때만 불러온다. 타이머 없음, FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.goalfilm) return;
  const url = n => '/img/film/' + String(n).split('/').map(encodeURIComponent).join('/');

  // ── the DLL's pictures ───────────────────────────────────────
  function unpack(buf) {
    const v = new DataView(buf); if (buf.byteLength < 20 || v.getUint32(0) !== 0x59474631) return null;
    const F = { w: v.getInt32(8, true), h: v.getInt32(12, true), goal: v.getInt32(16, true), fr: [] }; let at = 20;
    for (let i = v.getInt32(4, true); i > 0 && at + 8 <= buf.byteLength; i--) {
      const len = v.getInt32(at + 4, true); if (len <= 0 || at + 8 + len > buf.byteLength) break;
      F.fr.push({ t: v.getInt32(at, true), jpg: new Blob([new Uint8Array(buf, at + 8, len)], { type: 'image/jpeg' }) }); at += 8 + len;
    }
    return F.fr.length > 4 ? F : null;
  }

  // ── mp4 ──────────────────────────────────────────────────────
  const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], u16 = n => [n >>> 8 & 255, n & 255], str = s => [...s].map(c => c.charCodeAt(0)), zero = n => new Array(n).fill(0);
  const box = (kind, ...parts) => { const b = parts.flat(); return [...u32(b.length + 8), ...str(kind), ...b]; };
  const MAT = [...u32(65536), ...zero(12), ...u32(65536), ...zero(12), ...u32(0x40000000)];
  function mp4(F, codec, S) {   // one track, times in ms; the pictures lie behind the header in one piece
    const n = S.length, end = S[n - 1].t + 70, dur = S.map((s, i) => (i + 1 < n ? S[i + 1].t : end) - s.t), total = end - S[0].t, avc = codec.startsWith('avc1');
    const entry = box(avc ? 'avc1' : 'vp09', zero(6), u16(1), zero(16), u16(F.w), u16(F.h), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), [255, 255],
      avc ? box('avcC', [...F.desc]) : box('vpcC', u32(0x1000000), [0, 31, 0x82, 2, 2, 2], u16(0)));
    const head = at => [...box('ftyp', str('isom'), u32(512), str('isomiso2' + (avc ? 'avc1' : 'vp09') + 'mp41')), ...box('moov',
      box('mvhd', u32(0), u32(0), u32(0), u32(1000), u32(total), u32(65536), u16(256), zero(10), MAT, zero(24), u32(2)),
      box('trak', box('tkhd', u32(3), u32(0), u32(0), u32(1), u32(0), u32(total), zero(16), MAT, u16(F.w), u16(0), u16(F.h), u16(0)),
        box('mdia', box('mdhd', u32(0), u32(0), u32(0), u32(1000), u32(total), u16(0x55c4), u16(0)), box('hdlr', u32(0), u32(0), str('vide'), zero(12), str('Yagobi'), [0]),
          box('minf', box('vmhd', u32(1), zero(8)), box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))),
            box('stbl', box('stsd', u32(0), u32(1), entry), box('stts', u32(0), u32(n), dur.map(d => [...u32(1), ...u32(d)]).flat()),
              box('stss', u32(0), u32(S.filter(s => s.key).length), S.map((s, i) => s.key ? u32(i + 1) : []).flat()),
              box('stsc', u32(0), u32(1), u32(1), u32(n), u32(1)), box('stsz', u32(0), u32(0), u32(n), S.map(s => u32(s.b.length)).flat()), box('stco', u32(0), u32(1), u32(at)))))))];
    const at = head(0).length + 8, size = S.reduce((a, s) => a + s.b.length, 0);
    return new Blob([new Uint8Array([...head(at), ...u32(size + 8), ...str('mdat')]), ...S.map(s => s.b)], { type: 'video/mp4' });
  }
  async function encode(F) {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    let cfg = null;
    for (const codec of ['avc1.4d401f', 'avc1.42e01f', 'vp09.00.31.08']) {
      const c = { codec, width: F.w, height: F.h, bitrate: 2500000, framerate: 15, latencyMode: 'quality', ...(codec.startsWith('avc1') ? { avc: { format: 'avc' } } : {}) };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch (_) { }
    }
    if (!cfg) return null;
    const S = []; let bad = null;
    const enc = new VideoEncoder({ output: (c, m) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); S.push({ t: Math.round(c.timestamp / 1000), key: c.type === 'key', b }); if (m?.decoderConfig?.description) { const d = m.decoderConfig.description; F.desc = d.buffer ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d); } }, error: er => { bad = er; } });
    enc.configure(cfg);
    for (let i = 0; i < F.fr.length && !bad; i++) {
      const pic = await createImageBitmap(F.fr[i].jpg), v = new VideoFrame(pic, { timestamp: F.fr[i].t * 1000 });
      enc.encode(v, { keyFrame: i % 30 === 0 }); v.close(); pic.close();
      while (enc.encodeQueueSize > 4 && !bad) await new Promise(r => setTimeout(r, 4));
    }
    if (!bad) await enc.flush(); if (enc.state !== 'closed') enc.close();
    if (bad) throw bad;
    return S.length > 4 && (!cfg.codec.startsWith('avc1') || F.desc) ? mp4(F, cfg.codec, S.sort((a, b) => a.t - b.t)) : null;
  }

  // The names of the last goals with a film, so a page can say so without asking for the film itself.
  const KEY = 'yagobi.gfilms', names = () => { try { const L = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(L) ? L : []; } catch (_) { return []; } };
  function has(n) { const L = names(); if (!L.includes(n)) try { localStorage.setItem(KEY, JSON.stringify([...L, n].slice(-60))); } catch (_) { } }
  // One window at a time makes an mp4, and nobody makes the same one twice.
  const lock = job => navigator.locks ? navigator.locks.request('yagobi-goalfilm', job) : job();
  async function read(n) { const r = await fetch(url(n), { cache: 'no-store' }); return !r.ok ? null : /mp4/.test(r.headers.get('content-type') || '') ? { mp4: await r.blob() } : { raw: await r.arrayBuffer() }; }
  /** The goal's film as an mp4 blob; null = this goal has none. */
  async function get(n) {
    const a = await read(n); if (a) has(n); if (!a || a.mp4) return a && a.mp4;
    return lock(async () => {
      const b = await read(n); if (!b || b.mp4) return b && b.mp4;
      const F = unpack(b.raw), film = F && await encode(F);
      if (film) await fetch('/api/goal/film?n=' + encodeURIComponent(n), { method: 'POST', headers: { 'Content-Type': 'video/mp4' }, body: film }).catch(() => { });
      return film;
    });
  }
  /** After the match: its goals one after another. */
  async function sweep(names) { for (const n of names) try { await get(n); } catch (er) { console.warn('[goal-film]', er); } }
  Y.mods.goalfilm = { get, sweep, names, _: { unpack, encode, mp4 } };
})();
