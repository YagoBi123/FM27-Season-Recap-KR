// goal-one-v1 / line-v1: one flat sheet with the names on it, thin lines for the small pieces, the same in both editions.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..', '..', '..'), eds = ['ai/SeasonRecapAI', 'basic/SeasonRecap'];
const read = (ed, f) => fs.readFileSync(path.join(root, ed, f), 'utf8');
for (const f of ['src/SeasonReview/ReportPanel.InFmGoalLab.cs', 'src/SeasonReview/ReportPanel.InFmGoalPair.cs', 'src/SeasonReview/ReportPanel.InFmGoalPlace.cs', 'src/SeasonReview/ReportPanel.InFmRecap.cs',
  'src/SeasonReview/ReportPanel.InFmLine.cs', 'src/SeasonReview/BoardArt.Line.cs', 'src/SeasonReview.Core/GoalCount.cs', 'live/mod-infmprev.js']) assert.equal(read(eds[0], f), read(eds[1], f), f + ' differs between the editions');
for (const ed of eds) {
  const lab = read(ed, 'src/SeasonReview/ReportPanel.InFmGoalLab.cs'), num = n => +new RegExp('\\b' + n + ' = ([\\d.]+)f').exec(lab)[1];
  assert.equal(2 * num('SheetSide') + num('LabWide'), num('SheetWide'), 'the two sides and the field fill the sheet');
  assert(num('SheetWide') <= num('LabBoxW'));
  // the count of the season, and every line that has none
  const form = new RegExp(/Form = new\(@"([^"]+)"/.exec(read(ed, 'src/SeasonReview.Core/GoalCount.cs'))[1]);
  for (const [line, n, unit] of [['시즌 12호 골', '12', '호 골'], ['시즌 5호 도움', '5', '호 도움'], ['1st goal this season', '1', 'st goal'], ['12th assist this season', '12', 'th assist']]) {
    const hit = form.exec(line); assert(hit && hit[1] === n && hit[2] === unit, line);
  }
  for (const line of ['득점', '도움', '자책골', '상대 자책골', 'Own goal', '판정을 기다려요']) assert(!form.test(line), line);
  const recap = read(ed, 'src/SeasonReview/ReportPanel.InFmRecap.cs'); assert(!/Set51\./.test(recap), 'the recent matches wear the worn theme, not only the purple');
}
console.log('goal_one_test ok');
