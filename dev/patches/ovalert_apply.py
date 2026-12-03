# fan chat over 3D (jacob 2026-12-02 "구독하거나 쏘면 댓글들이 짧아지고 끝이 …"): the alert sat in a 180px column beside the
# chat, squeezing every line; now it lays over the top-right of the chat and the lines keep their full width.
import sys
CSS = sys.argv[1]; c = open(CSS, encoding='utf-8').read()
M = '/* ovalert-v1 */'
if M not in c:
    open(CSS, 'a', encoding='utf-8').write('\n' + M + '\n.ovf-row { position: relative; }\n.ovf-al { position: absolute; top: 0; right: 0; width: 190px; z-index: 3; flex: none; }\n.ovf-al .fc-al { box-shadow: 0 0 0 2px #0b101a, 0 0 18px rgba(251, 191, 36, .25); }\n')
print('ok')
