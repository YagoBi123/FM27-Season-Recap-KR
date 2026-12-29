// Check both watchdogs without launching a window, writing dumps or restarting a process.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const cs = fs.readFileSync(path.join(__dirname, '../..', edition, 'src/Yagobi/Program.cs'), 'utf8');
  const watchdog = cs.slice(cs.indexOf('private static void StartUiWatchdog('), cs.indexOf('dog.Start();'));
  const four = watchdog.slice(watchdog.indexOf('if (lag > 4 && !stacked)'), watchdog.indexOf('if (lag > 7'));
  const helper = cs.slice(cs.indexOf('private static string UiStackSafe('), cs.indexOf('private static string UiStack('));
  try {
    assert.match(four, /StallLab\.Has\("nostack"\)\s*\?\s*""\s*:\s*UiStackSafe\(ui\)/, '4s call must be bounded');
    assert.doesNotMatch(watchdog, /\bUiStack\s*\(/);
    assert.match(helper, /if \(th\.Join\(300\)\)/);
    assert.match(four, /SysProbe\.Start\(\)/);
    console.log('PASS watchdog', edition);
  } catch (error) {
    console.error('FAIL watchdog', edition, error.message);
    process.exitCode = 1;
  }
}
