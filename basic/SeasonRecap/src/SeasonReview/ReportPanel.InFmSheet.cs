using System;
using System.Globalization;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // stats-sheet-v1 (jacob 12-25 00:33 KST "B로 전부"): 경기 기록 is one painted sheet (BoardArt.Stats) on the place of the older box, which keeps its position, size, fold
    // and close. The older box stays for a letter the pack does not know and when anything here fails.
    internal sealed partial class ReportPanel
    {
        /// <summary>A picture painted on a worker: a whole sheet, or the first row of a board whose body is not a picture.</summary>
        private sealed class SheetView
        {
            internal VisualElement Box; internal Texture2D Tex; internal Task<(string Stamp, BoardArt.Picture Picture, float W, float H)> Job;
            internal string Shown, Asked; internal DateTime At; internal float W = 1f, H = 1f; internal bool Good;
        }

        private static SheetView MakeSheet(VisualElement host) { var v = new SheetView { Box = BandBox(host) }; v.Box.SendToBack(); DeskShow(v.Box, false); return v; }

        private static void FreeSheet(ref SheetView view)
        {
            var v = view; view = null; if (v == null) return;
            try { v.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None); v.Box.RemoveFromHierarchy(); } catch (Exception) { }
            DropBandTexture(ref v.Tex);
        }

        // Show = a picture is on, this one or the one before while the next is painted. Wait = the first one is being painted. Plain = the older piece draws.
        private LineTurn StepSheet(SheetView v, string said, float w, float h, Func<BoardArt, bool> can, Func<BoardArt, float, BoardArt.Tone, BoardArt.Picture> paint, BoardArt.Tone tone, float k, DateTime now)
        {
            if (_lineBroken != null) return LineTurn.Plain;
            try
            {
                float scale = Mathf.Clamp(k * PpPanelScale(), .7f, 2.6f); string stamp = tone.Id + "|" + scale.ToString("0.##", CultureInfo.InvariantCulture) + "|" + said;
                if (v.Job?.IsCompleted == true)
                {
                    var job = v.Job; v.Job = null; if (!job.IsCompletedSuccessfully) { FailLine(job.Exception?.GetBaseException().Message ?? "painting stopped"); return LineTurn.Plain; }
                    var made = job.Result; v.Shown = made.Stamp; v.Good = made.Picture.Rgba != null;
                    if (v.Good) { var old = v.Tex; v.Tex = ArtTexture(made.Picture); SetPicture(v.Box, v.Tex); DropBandTexture(ref old); v.W = made.W; v.H = made.H; }
                }
                if (v.Shown == stamp) return v.Good ? LineTurn.Show : LineTurn.Plain;
                if (v.Asked != stamp) { v.Asked = stamp; if (!v.Good) v.At = now; }
                if (v.Job == null)
                {
                    var letters = ArtLetters();
                    if (letters.IsFaulted || letters.IsCanceled) { FailLine(letters.Exception?.GetBaseException().Message ?? "no letters"); return LineTurn.Plain; }
                    if (letters.IsCompleted)
                    {
                        var art = letters.Result;
                        v.Job = Task.Run(() => { var face = art.Faced(tone.Wear); return (stamp, can(face) ? BoardArt.Lay(paint(face, scale, tone)) : default, w, h); });   // System only on this worker
                    }
                }
                return v.Good && v.Tex != null ? LineTurn.Show : (now - v.At).TotalSeconds < 1.5 ? LineTurn.Wait : LineTurn.Plain;
            }
            catch (Exception e) { FailLine(e.GetBaseException().Message); return LineTurn.Plain; }
        }

        // ---- 경기 기록 ----
        private SheetView _infoSheet; private bool _sheetMine; private Action<float, float> _infoReflow; private BoardArt.Sheet1 _statsSheet;
        private float StatsHigh(InfoView d) => d.SheetOn ? d.SheetH : 180f * d.Unit;

        private LineTurn StepStatsSheet(InfoView d, DateTime now)
        {
            if (d.DataChanged || _statsSheet == null || d.Minute != _deskMinute || !_infoVisible) _statsSheet = StatsSheetNow();
            var s = _statsSheet; _infoSheet ??= MakeSheet(_infoCard);
            var turn = s.Rows.Count == 0 ? LineTurn.Plain :
                StepSheet(_infoSheet, s.Stamp, BoardArt.Sheet1.W, s.Tall, s.Can, s.Paint, LineTone(d.Look), LineUnit() * _mvInfo.R3Zoom, now);
            if (turn == LineTurn.Wait) { _deskNextPaint = now.AddMilliseconds(60); return turn; }
            bool on = turn == LineTurn.Show;
            if (on != d.SheetOn)
            {
                d.SheetOn = on; DeskShow(_infoSheet.Box, on); d.Minute = null; d.DataChanged = true;
                var hide = new StyleEnum<Visibility>(on ? Visibility.Hidden : Visibility.Visible); d.Clock.Box.style.visibility = hide; d.Title.Box.style.visibility = hide; d.MetricPage.style.visibility = hide;
                d.MetricPage.style.overflow = on ? _hidden : new StyleEnum<Overflow>(Overflow.Visible);
                if (on) { d.SheetH = 0f; BareStats(d); }
                else
                {
                    d.Header.style.height = 32f * d.Unit; d.ConceptKey = "-"; DressInfo(d);
                    _infoCard.style.backgroundColor = InfoGround(d.Look); d.Header.style.backgroundColor = d.Look.Head; _mvInfo.BindReflow(352f * d.Unit, 148f * d.Unit, _infoReflow);
                }
            }
            if (on) { float k = LineUnit(), high = _infoSheet.H * k; if (Mathf.Abs(high - d.SheetH) > .5f) { d.SheetH = high; _mvInfo.BindReflow(_infoSheet.W * k, high, _infoReflow); _infoBuiltPlace = null; } }
            return turn;
        }

        private void LayStatsSheet(InfoView d, float width)
        {
            if (_infoSheet == null) return; float k = width / _infoSheet.W;
            d.Width = width; _infoCard.style.width = width; d.Header.style.height = BoardArt.Sheet1.Head * k; d.MetricPage.style.height = Mathf.Max(0f, (_infoSheet.H - BoardArt.Sheet1.Head) * k);
            BandRect(_infoSheet.Box, 0f, 0f, width, _infoSheet.H * k);
        }

        // The picture brings its own plate, edge, corners and first row.
        private void BareStats(InfoView d)
        {
            BareFrame(_infoCard); d.Header.style.backgroundColor = Color.clear; ConceptPicture(d.Header, null); ConceptPicture(_infoCard, null);
            DropBandTexture(ref d.ConceptHead); DropBandTexture(ref d.ConceptBody); d.ConceptFrame?.RemoveFromHierarchy(); d.ConceptFrame = null; d.ConceptKey = "-";
        }

        private const int StatsSpan = 15;
        private BoardArt.Sheet1 StatsSheetNow()
        {
            bool home = _sheetMine; var s = new BoardArt.Sheet1 { Tab = _deskMinute ?? "", Say = "경기 기록" };
            bool timed = TryWholeMinute(_deskMinute, out int minute); FlowBook.Part late = default; bool recent = timed && minute >= StatsSpan + 5 && _flowBook.Since(minute - StatsSpan, out late);
            string Side(in LiveMatch.StatSnap v, bool ours) => (ours == home ? v.HasHome : v.HasAway) ? FormatStatNumber(ours == home ? v.Home : v.Away, v.Decimals, v.Percent) : "";
            void Row(string name, int field, double? us, double? them, byte decimals)
            {
                var v = _infoStatBuf[field]; string a = Side(v, true), b = Side(v, false); if (a == "" && b == "") return;
                bool known = recent && us is double && them is double;
                s.Rows.Add(new BoardArt.Sheet1.Row { Name = name, Us = a, Them = b, Us2 = known ? FormatStatNumber(us.Value, decimals, false) : "", Them2 = known ? FormatStatNumber(them.Value, decimals, false) : "" });
            }
            Row("xG", 0, late.Xu, late.Xt, 2); Row("슈팅", 2, late.Su, late.St, 0); Row("유효 슛", 3, late.Ou, late.Ot, 0); Row("점유율", 1, null, null, 0);
            if (!timed) return s;
            if (recent) { s.Span = "최근 15분"; s.Say = late.Lean > 0 ? "최근 15분은 우리가 밀어붙여요" : late.Lean < 0 ? "최근 15분은 밀려요" : "최근 15분은 팽팽해요"; }
            // bars only from where the match was seen
            var bars = _flowBook.Bars(minute, out int from); int skip = Math.Max(0, (_flowBook.First + 4) / 5 - from); if (_flowBook.First <= 5) skip = 0;
            s.Bars = skip == 0 ? bars : skip < bars.Length ? bars[skip..] : Array.Empty<float>();
            int at = 0; if (LiveMatch.MatchNow?.tacTl is { } turns) foreach (var c in turns) if (c != null && c.kind is "men" or "shape" or "slot" or "ti" && c.min > 0 && c.min <= minute) at = Math.Max(at, c.min);
            if (at > 0 && minute - at >= 3 && _flowBook.Since(at, out var after) && after.Su is double su && after.St is double st)
            {
                s.Mark = Math.Max(0, (int)Math.Round(at / 5.0) - from - skip);
                s.Note.Below(at.ToString(CultureInfo.InvariantCulture) + "′ 전술 바꾼 뒤 슈팅 *" + ScoreText((int)Math.Round(su)) + ":" + ScoreText((int)Math.Round(st)) + "*");
            }
            return s;
        }
    }
}
