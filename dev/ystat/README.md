# 🧪 Yagobi Stat (실험 기능)

Yagobi.exe swaps FM27's match-rating formula (`shared\data\simatch.fmf` → `simatch/player_ratings_data.jsb`)
when the user picks a preset in 설정 → 실험 기능. Default: nothing is touched.

- `src/Yagobi/YStat.cs` (both editions): applies only when FM is closed; rebuilds the file from the user's own
  original with a ~5 KB patch (`YStat-*.ysp`, embedded), checks the SHA-256, backs the original up in
  `simatch.fmf.yagobistat-backup` and `%LOCALAPPDATA%\YagobiStat\backup\` (same places as the old test installer),
  never touches an unknown file (FM update / other rating mod), writes `live/mod-ystatcfg.js` for the 🧮 평점 해설 card.
- `live/mod-ystat.js`: the 평점 해설 card (loaded only when `window.YG_YSTAT` is set).
- `mkysp.py`: makes the `.ysp` patches from the stock `simatch.fmf` and a built preset file.

FM update day: the stock SHA changes → every preset shows "FM 업데이트" and nothing is written. Rebuild the three
preset files against the new stock file (builder kept in the project files, `yagobi/yagobi-stat/src14/`), run
`mkysp.py`, and update `Stock` + preset SHAs in `YStat.cs` and the coefficient tabs in `mod-ystat.js`.

## 1.6 (ys16-v1, 12-12): one line per FM build
`YStat.cs` `Lines`: 27.1 (stock 6FC7B8…, build 26797085, presets 1.5.2 = `YStat-271-*.ysp`) and 27.2 (stock 0AB88D25…,
build 27154886, `YStat-272-*.ysp`). A Steam update swaps in the new original and the user's pick is rebuilt on the new
line. 27.2 presets = 1.5.2 weights ported onto the 27.2 original (`build272.py`, needs the project-files builder libs
fmf.py/jsbt.py + port272.py) + FM 27.2's new "90min Adjuster" on the new 27.2 rating block only (block 3 keeps 27.1).
`Json()` sends `tab` (🧮 table of the file in the game) and `line`. Logic test: `dev/ystat/test16` (`dotnet run -- <stock271> <stock272>`, all pass 12-12).
Next FM build: add a Line (stock SHA, Steam build, 3 ysp + SHAs, 🧮 tabs in mod-ystat.js).
