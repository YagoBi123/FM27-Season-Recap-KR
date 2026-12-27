'use strict';

// Compile the overlay stylesheet only. html.overlay hides all siblings of
// #ovRoot, but #ovRoot can render arbitrary combinations of chat/coach, goals,
// reports, player rows, kits and shop effects. Never use CSS coverage from a
// handful of snapshots as a removal list. Start from the full source and
// exclude only positive desktop-specific roots. New namespaces default to keep.
const rooms = new Set([
  // season review, training, transfer desk, youth / intake, scouting
  'rvx trn wr yd ik sq ycab yr2 yt succ sc twh',
  // hub, desk, today, journal, records, history, finances
  'today bf kpi rw pc gn an as ds dy ca lm fin yc2 lx mu dl lc lp yn lgb hm cg cc2 lr',
  // archive, room navigation and standalone mini
  'ra gl now mini mnl'
].join(' ').split(' '));

function roomBranch(selector) {
  // Match the first compound only. Do not treat :not(), :is(), attribute
  // substrings or the right-hand side of a sibling combinator as evidence.
  const match = /^(?:#view-([a-z0-9_-]+)|\.([a-z0-9]+)-[a-z0-9_-]+)/.exec(selector.trim());
  return !!match && (match[1] ? match[1] !== 'mini' : rooms.has(match[2]));
}

function discard(selector) {
  // ft-pop-a-v1: the full-time popup (.mra…, ft-calm-v1 .fe…) is built by the main window and the mini only; the overlay entry never draws it
  if (!/[@\\]|\/\*/.test(selector) && !(selector.includes(',') && /[(['"]/.test(selector)) && selector.split(',').every(x => /\.(?:mra|fe)(?:-[a-z0-9]+)?(?![a-z0-9_-])/.test(x))) return true;
  if (/[@\\+~]|\/\*|#ov|\.ov|\.ysk-|\.sk-|\.ysw-|\.sbx-|\.gxp-|\.cap-|\.gs-|\.gw-/.test(selector)) return false;
  // A comma inside a functional pseudo/quoted value is not a selector
  // separator. Leave those lists intact rather than approximating the grammar.
  if (selector.includes(',') && /[(['"]/.test(selector)) return false;
  return selector.split(',').every(roomBranch);
}

module.exports = function overlayCss(css) {
  // Lexical block scanner. Strings, escapes and comments can contain braces.
  // Keep @font-face, @property, @keyframes and unknown blocks verbatim. Only
  // descend into known groups, and preserve source order and declaration text.
  const tokens = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|[{};'"]/g;
  let head = 0, depth = 0, start = 0, keep = true, token;
  const result = [];
  const groups = [];
  while ((token = tokens.exec(css))) {
    const [s] = token, i = token.index;
    if (s === '"' || s === "'") throw Error('app.css: unclosed string');
    if (depth) {
      if (s === '{') { depth++; keep = true; } // CSS nesting: retain parent
      if (s === '}' && --depth === 0) {
        if (keep) result.push(css.slice(start, tokens.lastIndex));
        head = tokens.lastIndex;
      }
      continue;
    }
    if (s.startsWith('/*') && !css.slice(head,i).trim()) {
      // Standalone comments only. Keep license notices and source hints.
      if (/^\/\*[!#@]|@license|copyright/i.test(s)) result.push(s);
      head = tokens.lastIndex;
    } else if (s === '{') {
      const prefix = css.slice(head, i).trimStart();
      if (!prefix || prefix.includes('/*') && !prefix.includes('*/')) throw Error('app.css: unsupported prelude');
      if (/^@(media|container|supports)\b/i.test(prefix)) {
        result.push(prefix + '{');
        groups.push(prefix);
        head = tokens.lastIndex;
      } else {
        start = i - prefix.length;
        depth = 1;
        keep = !discard(prefix);
      }
    } else if (s === ';') {
      result.push(css.slice(head, tokens.lastIndex));
      head = tokens.lastIndex;
    } else if (s === '}') {
      if (!groups.pop() || css.slice(head, i).trim()) throw Error('app.css: unexpected close');
      result.push('}');
      head = tokens.lastIndex;
    }
  }
  if (depth || groups.length || css.slice(head).trim()) throw Error('app.css: truncated block');
  return result.join('\n') + '\n';
};
