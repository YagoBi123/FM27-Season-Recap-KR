#!/usr/bin/env python3
"""Offline B4 regression cases. No app, game, browser, package manager, or HTTP server."""
import copy
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from entry_compare import compare_entries
from entry_weight import collect, compare, DEFAULT, HERE, ROOT, ROUTES, totals, check_host


class EntryBudget(unittest.TestCase):
    def setUp(self):
        self.before = json.loads(DEFAULT.read_text(encoding='utf-8'))
        self.after = copy.deepcopy(self.before)
        self.src = ROOT / 'ai' / 'SeasonRecapAI'

    def test_snapshot_and_host(self):
        live = collect(self.src / 'live', self.src / 'src')
        fails, _ = compare(self.before, live)
        self.assertEqual(fails, [])
        for key, row in self.before['entries'].items():
            if key == 'recapOnly':
                self.assertEqual(totals(row), (0, 0))
            else:
                first = 5672207 if key == 'main' else 4229941 if key == 'mini' else 3300969
                self.assertEqual(totals(row), (first, 4))

    def test_each_entry_independent(self):
        for name, url in ROUTES.items():
            if not url:
                continue
            data = copy.deepcopy(self.before)
            data['entries'][name]['index.html'][0] += 1
            data['entries'][name]['v6-bsv.css'][0] -= 1
            fails, _ = compare(self.before, data)
            self.assertEqual(len(fails), 1)
            self.assertIn(name + ' index.html', fails[0])

    def test_new_request_even_with_zero_body(self):
        self.after['entries']['overlay.cap']['unexpected.js'] = [0, 1]
        self.assertIn('unexpected.js', compare(self.before, self.after)[0][0])

    def test_missing_or_invalid_data(self):
        for edit in (lambda d: d.pop('mini'),
                     lambda d: d['main'].update({'oops': [-1, 1]}),
                     lambda d: d['recapOnly'].update({'index.html': [1, 1]})):
            variant = copy.deepcopy(self.before)
            edit(variant['entries'])
            with self.assertRaises(ValueError):
                compare(self.before, variant)

    def test_late_or_commented_guard(self):
        with TemporaryDirectory(dir='.') as d:
            root = Path(d)
            (root / 'SeasonReview').mkdir()
            (root / 'Yagobi').mkdir()
            program = root / 'Yagobi/Program.cs'
            program.write_text('OvNew(_home + "?overlay=1");', encoding='utf-8')
            server = root / 'SeasonReview/LiveServer.cs'
            for body in ('// if (Plugin.RecapOnly) return;\n_listener.Start();',
                         'AutoOpen(); if (Plugin.RecapOnly) return;'):
                server.write_text('public static void Start(){' + body + '}', encoding='utf-8')
                with self.assertRaises(ValueError):
                    check_host(root)

    def test_cold_tables_and_legacy(self):
        with TemporaryDirectory(dir='.') as d:
            folder = Path(d)
            self.assertFalse(compare_entries(folder, 'a', 'b')[0])
            self.assertTrue(compare_entries(folder, 'a', 'b', True)[0])

            def write(name, data):
                (folder / name).write_text(json.dumps(data), encoding='utf-8')

            def run(status):
                r = subprocess.run([sys.executable, '-B', '-X', 'utf8', str(HERE / 'compare.py'),
                                    str(folder), 'a', 'b'], capture_output=True,
                                   env=dict(os.environ, YG_REQUIRE_ENTRIES='1'))
                self.assertEqual(r.returncode, status, r.stderr)
                result = json.loads((folder / 'result.json').read_text(encoding='utf-8'))
                self.assertEqual(result['verdict'], 'FAIL' if status else 'PASS')
                return result

            runtime = []
            for ms in (3000, 30000):
                item = copy.deepcopy(self.before)
                item.update(scope='cold-' + str(ms), api={k: {} for k in ROUTES}, errors={k: [] for k in ROUTES})
                runtime.append(item)
            for label in ('a', 'b'):
                write(label + '.r1.json', {'secs': 1})
                write(label + '.entry.json', runtime)
            write('b.parser.json', self.before)
            run(0)
            self.assertIn('mod-minilean.js', (folder / 'report.md').read_text(encoding='utf-8'))
            runtime[1]['entries']['overlay.goal']['mod-extra.js'] = [32, 1]
            write('b.entry.json', runtime)
            self.assertTrue(any('cold-30000 overlay.goal mod-extra.js' in x for x in run(1)['fails']))
            runtime[1]['entries']['overlay.goal'].pop('mod-extra.js')
            runtime[0]['api']['mini']['api/new'] = [1, 1]
            write('b.entry.json', runtime)
            self.assertTrue(any('api/new' in x for x in run(1)['fails']))


if __name__ == '__main__':
    unittest.main(verbosity=2)
