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
