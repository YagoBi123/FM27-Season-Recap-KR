"""6.2 pack fixture: live_desk8_bfd.json + finance (coffer-v1), medical (med-v1), manager names (mgr-h2h-v1).
Example numbers only (shape = LiveHub Fin/Med/Detail). Usage: python3 mk_62_bfd.py [out.json]"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(here, 'live_desk8_bfd.json'), encoding='utf-8'))
if d.get('stats'): d['stats']['club'] = d['club']
bal = [('2028-07-31', 10.9e6), ('2028-08-31', 9.8e6), ('2028-09-30', 10.4e6), ('2028-10-31', 9.6e6), ('2028-11-30', 9.1e6),
       ('2028-12-31', 8.6e6), ('2029-01-31', 14.8e6), ('2029-02-28', 13.9e6), ('2029-03-31', 13.2e6), ('2029-04-20', 12.6e6)]
d['finance'] = {
    'status': '안정', 'start': '2028-07-01', 'balStart': 11.3e6, 'bal': 12.6e6, 'inc': 19.8e6, 'exp': 18.5e6, 'proj': 0.9e6,
    'prevInc': 21.0e6, 'prevExp': 20.2e6, 'wages': 412000, 'wageBudget': 450000, 'nextTr': None, 'nextWage': None,
    'hist': [['2028-06-30', 11.3e6]] + [[a, b] for a, b in bal],
    'incs': [['Gate Receipts', 4.1e6], ['Season Tickets', 3.2e6], ['TV Revenue', 6.0e6], ['Sponsorship', 1.9e6], ['Merchandising', 0.9e6], ['Player Sales', 11.2e6], ['Prize Money', 0.4e6]],
    'exps': [['Player Wages', 15.9e6], ['Staff Wages', 1.8e6], ['Transfer Fees', 24.5e6], ['Youth Setup', 0.5e6]],
}
# a January sale so the bar shows ⇄
d['market'].setdefault('departures', []).append({'player': 'Lewis Richards', 'club': 'Hull', 'date': '2029-01-14', 'amount': 6200000.0, 'loan': False, 'fee': '£6.2M'})
inj = [
    ('Calum Kavanagh', '햄스트링 부상', '2~3주', 18, '2029-04-15', True), ('Josh Neufville', '발목 염좌', '1주', 6, '2029-04-18', True),
    ('Andy Cook', '무릎 인대 부상', '5주', 0, '2029-03-10', False), ('Kieran Morgan', '햄스트링 부상', '3주', 0, '2029-03-25', False),
    ('Matty Platt', '발목 부상', '4주', 0, '2029-03-05', False), ('Aden Baldwin', '사타구니 부상', '2주', 0, '2028-11-12', False),
    ('Neill Byrne', '발목 골절', '3개월', 0, '2028-09-20', False), ('Bobby Pointon', '허리 통증', '며칠', 0, '2028-10-03', False),
    ('Brad Halliday', '햄스트링 부상', '2주', 0, '2028-08-24', False), ('Tyreik Wright', '타박상', '며칠', 0, '2028-12-20', False),
    ('Alex Pattison', '종아리 부상', '2주', 0, '2028-12-27', False), ('Will Swan', '발목 염좌', '1주', 0, '2028-12-30', False),
    ('Aden Baldwin', '타박상', '며칠', 0, '2029-02-11', False),
]
sharp = {'Andy Cook': 52, 'Kieran Morgan': 63, 'Matty Platt': 76}
for p in d['squad']:
    if p['name'] in sharp: p['sharp'] = sharp[p['name']]
    if p['name'] in ('Calum Kavanagh', 'Josh Neufville'): p['injured'] = True
d['medical'] = {'major': 2, 'moderate': 3, 'minor': 2, 'slight': 2, 'total': len(inj), 'partial': False,
                'log': [{'id': None, 'player': p, 'what': w, 'duration': du, 'days': dy or None, 'date': dt, 'active': a} for p, w, du, dy, dt, a in inj]}
lm = d.get('lastMatch')
if isinstance(lm, dict): lm['hMgr'], lm['aMgr'] = ('Graham Alexander', 'Liam Manning') if lm.get('home') == d['club'] else ('Liam Manning', 'Graham Alexander')
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'live_62_bfd.json')
json.dump(d, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print(out)
