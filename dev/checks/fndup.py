# fn-dup-v1 (12-11): finds two `function name(` declarations in the SAME function scope of one file.
# The second one silently replaces the first (hoisting), e.g. mod-ledger `shot` printed 'false' and mod-pnote `num` threw.
# usage: python3 dev/checks/fndup.py <live folder> [<live folder> ...]   → exit 1 when any duplicate is found
import sys, os, re, glob

PRE_REGEX = set('(,=:[!&|?{};+-*%<>~^')
KW_REGEX = {'return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do'}


def scan(src):
    i, n = 0, len(src)
    stack = []            # one entry per '{': True when it opens a function body
    scopes = [{}]         # name -> line, per function scope (0 = file)
    pending = 0           # 'function' seen, waiting for its body '{'
    paren = 0
    pending_paren = None
    last = ''             # last significant char or word, for regex detection
    dups = []
    line = 1
    while i < n:
        c = src[i]
        if c == '\n':
            line += 1; i += 1; continue
        if c in ' \t\r':
            i += 1; continue
        if src.startswith('//', i):
            j = src.find('\n', i); i = n if j < 0 else j; continue
        if src.startswith('/*', i):
            j = src.find('*/', i + 2); j = n if j < 0 else j + 2
            line += src.count('\n', i, j); i = j; continue
        if c in '\'"`':
            q = c; j = i + 1
            while j < n and src[j] != q:
                if src[j] == '\\': j += 1
                elif q == '`' and src.startswith('${', j):
                    # skip a template expression roughly (balanced braces)
                    d = 1; j += 2
                    while j < n and d:
                        if src[j] == '{': d += 1
                        elif src[j] == '}': d -= 1
                        j += 1
                    continue
                j += 1
            line += src.count('\n', i, j); i = j + 1; last = 'str'; continue
        if c == '/' and (last == '' or last in PRE_REGEX or last in KW_REGEX):
            j = i + 1; cls = False
            while j < n and src[j] != '\n':
                if src[j] == '\\': j += 2; continue
                if src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                elif src[j] == '/' and not cls: break
                j += 1
            i = j + 1
            while i < n and src[i].isalpha(): i += 1
            last = 're'; continue
        m = re.match(r'[A-Za-z_$][\w$]*', src[i:i + 80])
        if m:
            w = m.group(0)
            if w == 'function':
                k = i + 8
                mm = re.match(r'\s*\*?\s*([A-Za-z_$][\w$]*)?\s*\(', src[k:k + 120])
                if mm and mm.group(1) and last not in ('=', '(', ',', ':', '?', '|', '&', '!', 'return', '[', 'str'):
                    nm = mm.group(1); sc = scopes[-1]
                    if nm in sc: dups.append((nm, sc[nm], line))
                    else: sc[nm] = line
                pending += 1; pending_paren = paren
            last = w; i += len(w); continue
        if c == '(':
            paren += 1
        elif c == ')':
            paren -= 1
        elif c == '{':
            isfn = bool(pending) and paren == pending_paren
            if isfn: pending -= 1
            elif src[max(0, i - 4):i].rstrip().endswith('=>'): isfn = True
            stack.append(isfn)
            if isfn: scopes.append({})
        elif c == '}':
            if stack and stack.pop(): scopes.pop()
        last = c; i += 1
    return dups


def main():
    bad = 0
    for root in sys.argv[1:] or ['ai/SeasonRecapAI/live']:
        for f in sorted(glob.glob(os.path.join(root, '*.js'))):
            for nm, a, b in scan(open(f, encoding='utf-8').read()):
                print('DUP FUNCTION %s: %s() at lines %d and %d (the second hides the first)' % (os.path.basename(f), nm, a, b)); bad += 1
    print('fndup:', bad)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
