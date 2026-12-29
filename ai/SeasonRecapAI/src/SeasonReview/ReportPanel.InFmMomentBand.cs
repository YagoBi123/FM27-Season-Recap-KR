using System;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // moment-band-v1 (jacob 12-24 "너무 전체화면으로나오고 · x자도없고 · 끌수도없고", picked "우승은 c버전", "승리는 goal처럼 가운데"): where a bought scene
    // stands. A title and the MOM after it share one broadcast band at the foot of the screen, a plain win plays in the middle for three
    // seconds, a save is a thin band over FM's row of players. The bought art is the same, drawn inside a frame. × closes, "장면 끄기" beside it
    // (seen under the mouse) switches that kind off for good, a drag moves it and the place is kept. FM's team talk opens within five seconds
    // of most whistles (26 matches, 12-22 to 12-24), so there every scene becomes the thin band under the talk, clear of FM's own buttons.
    internal sealed partial class ReportPanel
    {
        private enum MomentForm { Band, Middle, Small, Card, Thin, Screen, Wall }

        // Sizes as drawn in the mockup on a 2405 × 1392 screen.
        private const float MomentShort = 3.2f, MomentPair = 4.2f, MateWait = 4f, WinShare = .6f, MomentIn = .42f, MomentOut = .27f, MomentShutFor = 45f, MomentLiveFor = 25f;

        private sealed partial class MomentView
        {
            internal string Kind; internal MomentForm Form; internal bool Talk, Moved;
            internal VisualElement Holder, Clip, Row, Crest; internal LabPart Card;
            internal Label Pill, Head, Sub, Figure; internal Button Close, Off; internal HoverSet Hover;
            internal readonly System.Collections.Generic.List<object> Kept = new();   // callbacks FM must not lose
            internal float Length => Title || Save ? Art.Length : Mathf.Min(Art.Length, Mate?.Ready == true ? MomentPair : MomentShort);
            internal bool Title, OnReport; internal DateTime AwayAt = DateTime.MinValue, ReportAt = DateTime.MinValue;   // Title: a title, safety or first place
            // moment-more-v1: while the ball is in play a scene stays small: kick-off and a red card in a small frame, the rest in the thin band.
            internal bool Strip => Kind == "live" && Play.Key[0] == 'l' && !League;
            // rank-cast-v1 (jacob 12-26 "리그느낌더나게", picked "A. 중계 순위표"): our place in the league is a card of that league's coverage, low at the left.
            internal bool League => Play.Id == "rank";
            internal bool Wide; internal Rect Fit; internal DateTime FitAt;   // shares of the screen; empty = the usual frame
            // moment-pair-v1 (jacob 12-25 "승리랑 mom동시에나오게하는건어떄", picked "승리를 더 크게"): the MOM stands beside a win in the same frame, 6 : 4,
            // begins and ends with it and shares its ×. In the thin band and over the whole screen the win is alone, as before.
            internal MomentView Mate; internal bool Beside, Half; internal VisualElement Seam;   // Beside: this view is the MOM of another
            internal bool Paired => Mate?.Ready == true && Form == MomentForm.Middle;
            // moment-wall-v1: a win and our MOM hang on the dressing-room wall as posters until he leaves. wall-only-v1 (jacob 12-26 "바로전에 화면 전에
            // 뜨는거없애자", "어짜피여기있으니까"): they no longer play over FM's result window first, they wait for the team talk out of sight.
            internal bool Hangs => !Title && Kind is "win" or "mom" or "big" && !Title && !Beside;
            internal bool Turns => Fills || Kind == "mom" && !Beside;   // its half arrangement is painted too
            internal bool HungMom; internal DateTime HangAt, WallAt, LookAt; internal Rect Talked;
            internal LabPart[] Posters; internal VisualElement Gate, Plate; internal LabPart Bar; internal int Ink; internal float CardW, CardH, Open = -1f;
            internal bool Fills => Kind == "win" || Kind == "big" && !Title;   // a win, or the special win in its place
        }

        private readonly InFmMover _mvTitle = new("mocup") { OnlyThis = true }, _mvWin = new("mowin") { OnlyThis = true }, _mvSave = new("mosave") { OnlyThis = true }, _mvLive = new("molive") { OnlyThis = true }, _mvRank = new("morank") { OnlyThis = true };
        private bool _momentCloseAsk, _momentOffAsk;
        private DateTime _momentShutUntil = DateTime.MinValue;

        private static string MomentKind(InFmMomentStore.Play play, bool save) =>
            save ? "save" : InFmMomentStore.KindOf(play.Key);
        private InFmMover MomentMover(MomentView v) => v.Save || v.Strip ? _mvSave : v.League ? _mvRank : v.Kind == "live" ? _mvLive : v.Title ? _mvTitle : _mvWin;

        /// <summary>FM's team talk is what the pieces stepped aside for: a scene may stay, as a thin band below it.</summary>
        private bool MomentTalk => _ifAside && !TacWatch.On && !PanelWatch.On && _fmModalOpenWhy?.Contains("talk", StringComparison.OrdinalIgnoreCase) == true;

        // moment-here-v1 (jacob 12-24 "넘 뜬금없이 늦게나온다": a win came up over FM's tactics page, the match long left behind). A scene of a match
        // belongs to that match's own screens. It starts only there and is thrown away, never kept, the moment they are gone. Only a league
        // title settled by other results on another day has no match to belong to.
        private const double MomentTalkWait = 240, MomentTalkBlink = 3, MomentReportWait = 90, MomentTitleWait = 60, MomentBlink = .7;
        private static bool MomentFree(MomentView v) => v.Kind == "cup" && !v.Play.Text.ContainsKey("score");

        private bool MomentHere(MomentView v)
        {
            if (v.Save || MomentFree(v)) return true;
            if (v.Kind == "live") return !MomentLeft();                      // while the ball is in play
            if (v.Hangs) return MomentTalk;                                  // its wall, or the thin band under the talk
            if (PanelWatch.TeamReport) { v.OnReport = true; return true; }   // FM's result window
            if (MomentTalk) return true;                                     // its team talk: the thin band
            if (v.OnReport || MomentLeft()) return false;
            return !LiveMatch.LeftAfterFullTime;                             // no result window yet: a title may come in the trophy ceremony
        }

        // FM itself says that no match is played or watched, or our live read of it has ended.
        private static bool MomentLeft() =>
            LiveMatch.MatchNow == null || SeasonController.MatchScreenOffAt > LiveMatch.FlagsSeenAt;

        private bool MomentTooLate(MomentView v)
        {
            if (v.Save || MomentFree(v)) return false;
            if (v.Kind == "live") return v.Play.Age > MomentLiveFor + Math.Clamp(_ifDelay, 0, 30) + FilmWait || MomentLeft() || IsFullTimePeriod(LiveMatch.MatchNow?.period);
            if (v.Hangs)   // FM changes its screens on the way to the talk: gone only when that takes longer than a blink
            {
                // The time on FM's result window does not count: he can read there for minutes before the team talk (PC 12-28, 8 minutes).
                if (PanelWatch.TeamReport) v.ReportAt = DateTime.UtcNow;
                double wait = v.Play.Hero ? InFmMomentStore.CeremonyMs / 1000d : MomentTalkWait;
                if (v.Play.Age > wait && (DateTime.UtcNow - v.ReportAt).TotalSeconds > wait) return true;
                if (PanelWatch.TeamReport || MomentTalk || !MomentLeft() && !LiveMatch.LeftAfterFullTime) { v.AwayAt = DateTime.MinValue; return false; }
                if (v.AwayAt == DateTime.MinValue) v.AwayAt = DateTime.UtcNow;
                return (DateTime.UtcNow - v.AwayAt).TotalSeconds > (v.ReportAt == default ? MomentReportWait : MomentTalkBlink);   // FM's result window can come up to a minute after the whistle (PC 12-28, 55 s)
            }
            if (v.Play.Age > MomentTitleWait + Math.Clamp(_ifDelay, 0, 30)) return true;   // his own spoiler delay comes on top
            return !PanelWatch.TeamReport && !MomentTalk && MomentLeft();
        }

        // While it plays: out of sight at once when its screen goes, over for good unless FM's team talk takes that place.
        private bool MomentGone(MomentView v, DateTime now)
        {
            if (MomentHere(v)) { if (v.AwayAt != DateTime.MinValue) { v.AwayAt = DateTime.MinValue; SetScorerDisplay(v.Root, true); } return false; }
            if (v.Title && !v.OnReport && !MomentLeft()) return false;       // the ceremony may stop FM's flags: a title begun there plays on
            if (v.AwayAt == DateTime.MinValue) { v.AwayAt = now; SetScorerDisplay(v.Root, false); }
            return (now - v.AwayAt).TotalSeconds > MomentBlink;
        }

        // ---- the frame ---------------------------------------------------------------------------------------------------------

        private void BuildMomentFrame(MomentView v)
        {
            v.Holder = BandBox(v.Root);
            v.Gate = BandBox(v.Holder);   // opens from the middle; the card behind it stands still
            v.Card = LabBox(v.Gate);
            var card = v.Card.Box;
            v.Clip = BandBox(card);
            if (_clip) v.Clip.style.overflow = _hidden;
            if (v.Mate != null)
            {
                v.Seam = BandBox(card); v.Seam.style.backgroundColor = new StyleColor(Pc(11, 6, 18));
                v.Mate.Clip = BandBox(card);
                if (_clip) v.Mate.Clip.style.overflow = _hidden;
            }
            var look = PushLook(FamilyLook("other"));
            v.Bar = LabBox(card); v.Bar.Box.style.backgroundColor = new StyleColor(look.Accent);   // the time that is left
            v.Row = BandBox(card);
            v.Row.style.justifyContent = Justify.Center;
            Color ink = look.Text, soft = EnsureContrast(look.Dim, look.Bg, 4.5f, look.Light);
            Label Word(string text, Color color)
            {
                var label = GoalLabel(text, PpPx(16f), color, true);
                label.style.flexShrink = new StyleFloat(0f);
                v.Row.Add(label);
                return label;
            }
            var (tag, head, sub, figure) = MomentWords(v);
            v.Pill = Word(tag, P4Contrast(look.Hot));
            v.Pill.style.backgroundColor = new StyleColor(look.Hot);
            v.Head = Word(head, ink);
            v.Sub = Word(sub, soft);
            if (figure != null) { v.Figure = BandLabel(card, EnsureContrast(look.Accent, look.Bg, 4.5f, look.Light), TextAnchor.MiddleRight); v.Figure.text = figure; }
            else if (v.Kind == "cup" && v.Pictures.ContainsKey("@u")) { v.Crest = BandBox(card); SetPicture(v.Crest, v.Pictures["@u"]); }
            v.Off = MomentButton(v, SceneWords.Say("장면 끄기"), () => _momentOffAsk = true);
            v.Close = MomentButton(v, "×", () => _momentCloseAsk = true);
            v.Hover = HoverReveal(card, v.Off);
        }

        private Button MomentButton(MomentView v, string text, Action press) => MomentButton(v.Card.Box, v.Kept, text, press);
        private Button MomentButton(VisualElement on, System.Collections.Generic.List<object> kept, string text, Action press)
        {
            var b = new Button { text = text, pickingMode = PickingMode.Position };
            var s = b.style;
            s.position = Position.Absolute;
            s.color = new StyleColor(Color.white);
            s.backgroundColor = new StyleColor(new Color(.05f, .02f, .09f, .82f));
            s.paddingLeft = s.paddingRight = s.paddingTop = s.paddingBottom = new StyleLength(0f);
            s.marginLeft = s.marginRight = s.marginTop = s.marginBottom = new StyleLength(0f);
            s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = new StyleFloat(0f);
            Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Try(() => b.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
            if (_haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(_font));
            // The press goes down: FM may take the release (pp-btn-v2).
            var down = Il2CppInterop.Runtime.DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ => press()));
            b.RegisterCallback(down, TrickleDown.TrickleDown);
            kept.Add(down);
            on.Add(b);
            return b;
        }

        private static (string Tag, string Head, string Sub, string Figure) MomentWords(MomentView v)
        {
            var t = v.Play.Text;
            string Of(string key) => t.TryGetValue(key, out var text) ? text : "";
            string tag = Of("tag") is { Length: > 0 } named ? named : v.Kind switch { "cup" => v.Marks.Contains("up") ? "승격" : "우승", "mom" => "MOM", "save" => "선방", _ => v.Marks.Contains("thru") ? "진출" : "승리" };
            string head, sub, figure = null;
            switch (v.Kind)
            {
                case "cup": head = Of("line2").Split(" · ")[0]; sub = Of("score"); if (sub.Length == 0) sub = Of("club"); break;
                case "mom":
                    head = Of("name"); if (head.Length == 0) head = Of("last");
                    sub = Of("stats"); if (sub.Length == 0) sub = SceneWords.Say("오늘 최우수 선수");
                    figure = Of("rate"); break;
                case "save":
                    head = v.Keeper ?? ""; sub = SceneWords.Say(v.Marks.Contains("pk") ? "페널티를 막았어요" : "골문을 지켰어요"); break;
                case "live": head = Of("line"); sub = Of("note"); break;
                case "big" when v.Title: head = Of("line2"); sub = Of("score"); break;
                default:
                    head = Of("score"); if (head.Length == 0) head = Of("win");
                    sub = Of("sub"); if (sub.Length == 0) sub = Of("comp"); break;
            }
            return (SceneWords.Say(tag), head, sub, string.IsNullOrEmpty(figure) ? null : figure);
        }

        // ---- where and how big -------------------------------------------------------------------------------------------------

        private MomentForm MomentFormOf(MomentView v)
        {
            if (v.Talk) return MomentForm.Thin;
            if (v.Save || v.Strip) return MomentForm.Thin;   // the match goes on under it, whatever the size chosen
            if (v.League) return MomentForm.Card;
            if (v.Kind == "live") return MomentForm.Small;
            if (InFmCfg.GetStr("ui", "mosize", "m") == "f") return MomentForm.Screen;
            return v.Title ? MomentForm.Band : MomentForm.Middle;
        }

        // over-line-v1 (12-26): FM's commentary line stands from .772 to .81 of the height; the thin band lay right on it.
        // It stands above that line now, and above the 비서 line when that one is there.
        private float LineTop(float sh)
        {
            float line = sh * .764f;
            if (!_capVisible) return line;
            var cap = _mvCap.StripBounds;
            return cap.yMax > line - 90f * DeskUnit && cap.yMin < line && cap.yMin > sh * .5f ? cap.yMin - 6f * DeskUnit : line;
        }

        private static (float W, float H, float Pic) MomentShape(MomentForm form) => form switch { MomentForm.Band => (1400f, 180f, 320f), MomentForm.Thin => (900f, 76f, 135f), MomentForm.Small => (480f, 270f, 480f), MomentForm.Card => (440f, 247.5f, 440f), _ => (800f, 450f, 800f) };
        private static float MomentUnit(float wide)
        {
            float small = InFmCfg.GetStr("ui", "mosize", "m") == "s" ? .78f : 1f, k = PpPanelScale();
            return Mathf.Min(Mathf.Max(.64f, Mathf.Min(Screen.width / 2405f, Screen.height / 1392f) * small) / k, Screen.width / k * .94f / wide);
        }

        // Low at the left, above FM's line; beside our own 선수 기록 when that board reaches down there.
        private float CardLeft(float y, float w, float h, float q, float sw)
        {
            float x = 24f * q;
            if (!_ppVisible || _ppBoard == null) return x;
            Rect p = _ppBoard.worldBound;
            if (p.height <= 0f || p.yMax < y || p.yMin > y + h || p.xMax < x || p.xMin > x + w) return x;
            return p.xMax + 12f * q + w <= sw ? p.xMax + 12f * q : x;
        }

        /// <summary>arrange-more-v1: the first place of a scene of the match, for its frame in '배치 바꾸기'.</summary>
        private Rect MomentSeat(MomentForm form, float zoom)
        {
            var (w, h, _) = MomentShape(form);
            float q = MomentUnit(w), sw = Screen.width / PpPanelScale(), sh = Screen.height / PpPanelScale(); w *= q; h *= q;
            if (form == MomentForm.Card) return new Rect(CardLeft(LineTop(sh) - h - 8f * q, w, h, q, sw), LineTop(sh) - h - 8f * q, w * zoom, h * zoom);
            if (form == MomentForm.Small) return new Rect(sw - 24f * DeskUnit - w * zoom, 148f * DeskUnit, w * zoom, h * zoom);   // together-v1: where the substitutions and the notices stand
            return new Rect((sw - w) / 2f, form == MomentForm.Thin ? LineTop(sh) - h : sh - h - 40f * q, w * zoom, h * zoom);
        }

        // Its place was given back or undone while it is on screen: seated anew.
        private void ReseatMoment(InFmMover mover)
        {
            foreach (var v in new[] { _moment, _momentSave })
                if (v is { Playing: true, Moved: true } && ReferenceEquals(MomentMover(v), mover)) { FreeMoment(v); PlaceMoment(v); HoldMoment(v); }
        }

        private void PlaceMoment(MomentView v)
        {
            if (PlaceWall(v)) return;
            v.Form = MomentFormOf(v);
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k;
            bool screen = v.Form == MomentForm.Screen, words = v.Form is MomentForm.Band or MomentForm.Thin;
            var (w, h, pic) = MomentShape(v.Form);
            // One unit of the mockup. The small lines keep about twelve real pixels, whatever the size chosen.
            float q = MomentUnit(w);
            BandRect(v.Root, 0f, 0f, sw, sh);
            float cw = screen ? sw : w * q, ch = screen ? sh : h * q, x = (sw - cw) / 2f, y = 0f;
            v.Fit = MomentFit(v);
            if (v.Fit.width > 0f) { x = v.Fit.x * sw; y = v.Fit.y * sh; cw = v.Fit.width * sw; ch = v.Fit.height * sh; }
            else if (!screen)
            {
                y = v.Talk ? sh - ch - 14f * q : v.Save || v.Strip ? LineTop(sh) - ch : v.Form == MomentForm.Small ? 148f * DeskUnit : v.Form == MomentForm.Band ? sh - ch - 40f * q : (sh - ch) * .55f;
                if (v.Form == MomentForm.Small && !_mvLive.HasSavedCustomPos()) (x, y) = LiveSeat(cw * _mvLive.R3Zoom, ch * _mvLive.R3Zoom, sw, sh);
                if (v.Form == MomentForm.Card) { y = LineTop(sh) - ch - 8f * q; x = CardLeft(y, cw, ch, q, sw); }
                if (!v.Talk && !MomentMover(v).HasSavedCustomPos()) MomentClear(ref x, ref y, cw / sw, ch / sh, sw, sh);
            }
            BandRect(v.Holder, x, y, cw, ch);
            OpenGate(v, cw, ch, 1f);
            var look = PushLook(FamilyLook("other"));
            v.Card.Box.style.backgroundColor = new StyleColor(screen ? Color.clear : look.Bg);
            float round = screen ? 0f : (v.Form == MomentForm.Card ? v.Marks.Contains("bund") ? 0f : v.Marks.Contains("seri") ? 4f : v.Marks.Contains("liga") ? 14f : 10f : look.Radius) * q;
            Round(v.Card.Box, round);
            v.Clip.style.borderTopLeftRadius = v.Clip.style.borderBottomLeftRadius = new StyleLength(round);
            v.Clip.style.borderTopRightRadius = v.Clip.style.borderBottomRightRadius = new StyleLength(words ? 0f : round);
            float pw = screen ? sw : words ? pic * q : cw;
            if (v.Seam != null) PlaceMate(v, ref pw, cw, ch, 6f * q, round);
            BandRect(v.Clip, 0f, 0f, pw, ch);
            // In a frame the scene fills it; over the whole screen it keeps the size it was drawn for.
            v.Half = v.Paired;
            v.Wide = v.Half || v.Fills && v.Fit.width > 0f && cw > ch * 1.6f;
            Arrange(v);
            float u = v.Half ? Mathf.Min(pw / MomentArt.Width, ch / MomentArt.HalfHigh) : Mathf.Min(pw / (v.Wide ? MomentArt.WideWidth : MomentArt.Width), ch / MomentArt.Height) * (screen ? v.Art.Size : 1f);
            PlaceMomentArt(v, u, pw, ch, !v.Half && (v.Wide || screen && v.Art.Foot));   // the wide arrangement stands on the lower edge

            float unit = screen ? Mathf.Max(.64f, Mathf.Min(Screen.width / 2405f, Screen.height / 1392f)) / k : q;
            PlaceMomentWords(v, words, q, cw, ch, pw);
            SetScorerDisplay(v.Bar.Box, v.Form == MomentForm.Middle);
            BandRect(v.Bar.Box, 0f, ch - 6f * q, cw, 6f * q);
            float side = Mathf.Max((v.Form == MomentForm.Thin ? 28f : 32f) * unit, 22f / k), edge = v.Form == MomentForm.Thin ? (ch - side) / 2f : 12f * unit, font = Mathf.Max(17f * unit, 12f / k);
            float offW = Mathf.Max(96f * unit, font * (MomentArt.Em(v.Off.text) + 1.6f));
            // The big scene keeps its cross near the middle, clear of FM's own button in the top right corner.
            float right = screen ? sw * .16f : edge;
            if (v.Form == MomentForm.Thin) right = 12f * unit;
            float top = screen ? sh * .13f : edge;
            // The fan chat may stay open over the result window; the cross then goes to the other corner, never under it.
            float both = side + 8f * unit + offW;
            bool swap = v.Fit.width > 0f && ChatOver((x + cw - right - both) / sw, (y + top) / sh, both / sw, side / sh);
            BandRect(v.Close, swap ? right : cw - right - side, top, side, side);
            BandRect(v.Off, swap ? right + side + 8f * unit : cw - right - both, top, offW, side);
            v.Close.style.fontSize = new StyleLength(side * .72f); v.Off.style.fontSize = new StyleLength(font);
            Round(v.Close, 7f * unit); Round(v.Off, 7f * unit);
            v.PanelW = Screen.width; v.PanelH = Screen.height;
        }

        // The MOM's part at the right and the thin seam between the two; pw = what is left for the win.
        private static void PlaceMate(MomentView v, ref float pw, float cw, float ch, float seam, float round)
        {
            bool on = v.Paired;
            SetScorerDisplay(v.Seam, on);
            if (v.Mate == null) return;
            SetScorerDisplay(v.Mate.Clip, on);
            if (!on) return;
            pw = Mathf.Round(cw * WinShare);
            float mw = cw - pw - seam;
            v.Clip.style.borderTopRightRadius = v.Clip.style.borderBottomRightRadius = new StyleLength(0f);
            v.Mate.Clip.style.borderTopRightRadius = v.Mate.Clip.style.borderBottomRightRadius = new StyleLength(round);
            BandRect(v.Seam, pw, 0f, seam, ch);
            BandRect(v.Mate.Clip, pw + seam, 0f, mw, ch);
            PlaceMomentArt(v.Mate, Mathf.Min(mw / MomentArt.MateWidth, ch / MomentArt.MateHigh), mw, ch, false);
        }

        // moment-window-v1: a win (and an ordinary MOM) fills FM's result window exactly; the stadium, FM's score bar and its button stay in sight.
        // The fan chat is a window of its own above FM, so the scene goes under it. Own place, another size in the settings, or no such window:
        // the usual frame.
        private Rect MomentFit(MomentView v)
        {
            if (v.Form != MomentForm.Middle || InFmCfg.GetStr("ui", "mosize", "m") != "m" || MomentMover(v).Touched) return default;
            return PanelWatch.ReportBox(out var box) ? box : default;
        }
        private bool ChatOver(float x, float y, float w, float h)
        {
            try { return GameHasFocus() && AppWindowOver(x, y, w, h); } catch (Exception) { return false; }
        }

        // FM's report slides in around the whistle, so the box is looked at again while the scene begins.
        private void RefitMoment(MomentView v, DateTime now)
        {
            if (v.Form != MomentForm.Middle || now < v.FitAt || (now - v.Began).TotalSeconds > 1.5) return;
            v.FitAt = now.AddMilliseconds(250);
            var to = MomentFit(v);
            if (Mathf.Abs(to.x - v.Fit.x) + Mathf.Abs(to.y - v.Fit.y) + Mathf.Abs(to.width - v.Fit.width) + Mathf.Abs(to.height - v.Fit.height) < .006f) return;
            FreeMoment(v); PlaceMoment(v); HoldMoment(v);
        }

        private void PlaceMomentWords(MomentView v, bool shown, float q, float cw, float ch, float from)
        {
            SetScorerDisplay(v.Row, shown);
            if (v.Figure != null) SetScorerDisplay(v.Figure, shown);
            if (v.Crest != null) SetScorerDisplay(v.Crest, shown && v.Form == MomentForm.Band);
            if (!shown) return;
            bool band = v.Form == MomentForm.Band;
            float pad = (band ? 24f : 12f) * q, end = (band ? v.Figure != null || v.Crest != null ? 240f : 70f : v.Figure != null ? 170f : 130f) * q;
            float room = cw - from - pad - end;
            BandRect(v.Row, from + pad, 0f, room, ch);
            var row = v.Row.style;
            row.flexDirection = band ? FlexDirection.Column : FlexDirection.Row;
            row.alignItems = band ? Align.FlexStart : Align.Center;
            row.justifyContent = band ? Justify.Center : Justify.FlexStart;
            float k = PpPanelScale(), tag = Mathf.Max(16f * q, 12f / k), small = Mathf.Max(19f * q, 12.5f / k), big = (band ? 52f : 32f) * q;
            float tagW = MomentArt.Em(v.Pill.text) * tag + 20f * q, subW = v.Sub.text.Length == 0 ? 0f : MomentArt.Em(v.Sub.text) * small * 1.05f + 18f * q;
            bool sub = v.Sub.text.Length > 0;
            float left = band ? room : room - tagW - 14f * q - subW;
            if (sub)
            {
                float budget = band ? room : Mathf.Max(1f, room - tagW - 32f * q);
                float share = band ? budget : Mathf.Min(subW - 18f * q, budget * .45f);
                small = Mathf.Min(small, share / Mathf.Max(1f, MomentArt.Em(v.Sub.text) * 1.05f));
                if (!band) left = budget - share;
            }
            SetScorerDisplay(v.Sub, sub);
            v.Pill.style.fontSize = new StyleLength(tag);
            v.Pill.style.paddingLeft = v.Pill.style.paddingRight = new StyleLength(9f * q);
            v.Pill.style.paddingTop = v.Pill.style.paddingBottom = new StyleLength(3f * q);
            Round(v.Pill, 6f * q);
            v.Head.style.fontSize = new StyleLength(Mathf.Min(big, left * .95f / Mathf.Max(1f, MomentArt.Em(v.Head.text))));
            v.Head.style.marginTop = new StyleLength(band ? 4f * q : 0f); v.Head.style.marginLeft = new StyleLength(band ? 0f : 14f * q);
            v.Sub.style.fontSize = new StyleLength(small);
            v.Sub.style.marginLeft = new StyleLength(band ? 0f : 16f * q);
            if (v.Figure != null)
            {
                float size = (band ? 84f : 40f) * q;
                BandRect(v.Figure, cw - (band ? 260f : 150f) * q, 0f, (band ? 190f : 96f) * q, ch);
                v.Figure.style.fontSize = new StyleLength(Mathf.Min(size, (band ? 182f : 92f) * q / Mathf.Max(1f, MomentArt.Em(v.Figure.text))));
            }
            if (v.Crest != null)
            {
                var (iw, ih) = v.Sizes["@u"];
                float fit = 112f * q / Mathf.Max(iw, ih), bw = iw * fit, bh = ih * fit;
                BandRect(v.Crest, cw - 146f * q - bw / 2f, (ch - bh) / 2f, bw, bh);
            }
        }

        // The app's own windows float over FM and the fan chat stands at the lower right: beside it first, then above it.
        private void MomentClear(ref float x, ref float y, float wide, float high, float sw, float sh)
        {
            try
            {
                float fx = x / sw, fy = y / sh;
                if (!GameHasFocus() || !AppWindowOver(fx, fy, wide, high)) return;
                for (float up = 0f; up <= .42f && fy - up > .02f; up += .06f)
                    for (float by = 0f; by <= .5f; by += .03f)
                    {
                        if (fx - by >= .01f && !AppWindowOver(fx - by, fy - up, wide, high)) { x = (fx - by) * sw; y = (fy - up) * sh; return; }
                        if (fx + by + wide <= .99f && !AppWindowOver(fx + by, fy - up, wide, high)) { x = (fx + by) * sw; y = (fy - up) * sh; return; }
                    }
            }
            catch (Exception) { }   // its usual place, then
        }

        /// <summary>True when any part of one of the app's small windows lies on the box (shares of FM's picture).</summary>
        private bool AppWindowOver(float x, float y, float w, float h)
        {
            var fm = GetForegroundWindow();
            if (fm == IntPtr.Zero || !GetClientRect(fm, out var area)) return false;
            var zero = new TbPoint(); if (!ClientToScreen(fm, ref zero)) return false;
            float sw = area.Right - area.Left, sh = area.Bottom - area.Top; if (sw < 200f || sh < 200f) return false;
            float left = zero.X + x * sw, top = zero.Y + y * sh, right = left + w * sw, bottom = top + h * sh;
            var window = fm;
            for (int i = 0; i < 60 && (window = GetWindow(window, 3 /* the next one above */)) != IntPtr.Zero; i++)
            {
                if (!IsWindowVisible(window) || !GetWindowRect(window, out var r)) continue;
                if ((float)(r.Right - r.Left) * (r.Bottom - r.Top) > sw * sh * .4f) continue;   // the app's own big window, or the see-through stage
                if (r.Right <= left || r.Left >= right || r.Bottom <= top || r.Top >= bottom) continue;
                if (GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;   // hidden with FM's tactics screen
                GetWindowThreadProcessId(window, out var pid);
                if (IsYagobi(pid)) return true;
            }
            return false;
        }

        // ---- on the screen -----------------------------------------------------------------------------------------------------

        private void HoldMoment(MomentView v)   // drag, resize and the kept place; not in the thin band of the team talk
        {
            if (v.Talk || v.Hangs || v.Form == MomentForm.Screen || !_moveOn || _moveBroken) return;   // Hangs: its card is as large as the screen on the wall and must never take the mouse
            float w = v.Holder.style.width.value.value, x = v.Holder.style.left.value.value, y = v.Holder.style.top.value.value, k = InFmTextK();
            var mover = MomentMover(v);
            mover.AttachHeader(this, v.Card.Box, v.Holder, v.Card.Box, GoalChrome(), false, x * k, y * k, w, null);
            mover.DragOnly(v.Off, v.Close);
            v.Moved = true;
            v.Off.BringToFront(); v.Close.BringToFront();
        }

        private void FreeMoment(MomentView v)
        {
            if (v.Card != null) v.Card.Box.pickingMode = PickingMode.Ignore;   // talk-click-v1: without the drag only the two buttons take the mouse
            if (!v.Moved) return;
            v.Moved = false;
            MomentMover(v).Detach();
            try { v.Holder.style.opacity = new StyleFloat(1f); v.Holder.style.scale = new StyleScale(new Scale(Vector3.one)); v.Holder.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(0f), 0f)); } catch (Exception) { }
        }

        // Slides in and out.
        private void PoseMomentCard(MomentView v, float age)
        {
            if (v.Form == MomentForm.Middle)
            {
                float rest = Mathf.Clamp01(1f - age / v.Length);
                v.Bar.Pose(-(1f - rest) * v.CardW / 2f, 0f, 1f, Mathf.Max(.001f, rest), 0f, 1f);
            }
            float on = Mathf.Clamp01(age / MomentIn), left = Mathf.Clamp01((v.Length - age) / MomentOut);
            on = 1f - (1f - on) * (1f - on) * (1f - on);
            float seen = Mathf.Min(on, left);
            if (_clip && v.Form == MomentForm.Middle && v.Fit.width > 0f)   // over FM's result window it opens from the middle and closes again
            {
                OpenGate(v, v.CardW, v.CardH, seen);
                v.Card.Pose(0f, 0f, 1f);
                return;
            }
            v.Card.Pose(0f, v.Form is MomentForm.Screen or MomentForm.Middle ? 0f : (1f - on) * v.Holder.style.height.value.value * .15f, seen);
        }

        // Before the scene moves on: the two buttons, the drag, and FM's team talk opening under it. True = it is closed.
        private bool MindMoment(MomentView v)
        {
            if (_momentOffAsk || _momentCloseAsk)
            {
                bool off = _momentOffAsk; _momentOffAsk = _momentCloseAsk = false;
                if (off) InFmCfg.QueueMomentOff(v.Save ? v.Kind : InFmMomentStore.SwitchOf(v.Play.Key));
                Plugin.L.LogInfo("[moment] " + v.Kind + (off ? " switched off by the user" : " closed (×)"));
                _momentEndAt = DateTime.UtcNow;
                if (v.Save) { FreeMoment(v); v.Playing = false; SetScorerDisplay(v.Root, false); return true; }
                if (v.Form == MomentForm.Wall) DropBoards(true);   // one × for everything on the wall
                _momentShutUntil = DateTime.UtcNow.AddSeconds(MomentShutFor);   // nothing else of that match comes up
                InFmMomentStore.ClearPlays();
                DropMoment(ref _moment);
                return true;
            }
            if (MomentTalk && !v.Talk && !v.Hangs)
            {
                v.Talk = true; FreeMoment(v); PlaceMoment(v);
                Plugin.L.LogInfo("[moment] " + v.Kind + ": team talk opened, thin band");
            }
            else if (v.Form != MomentForm.Wall) { RefitMoment(v, DateTime.UtcNow); if (v.Moved) MomentMover(v).Tick(this, "", true, null); }
            return false;
        }

        private sealed partial class InFmMover
        {
            /// <summary>Moved or resized by hand: that place and size come first.</summary>
            internal bool Touched => HasSavedCustomPos() || _savedScale || _size.Changed;

            /// <summary>moment-band-v1: the scene has its own × and "장면 끄기", so only the drag and the corner stay.</summary>
            internal void DragOnly(params VisualElement[] own)
            {
                if (_headerHover != null) _owner?._hovSets.Remove(_headerHover);
                _headerHover = null;
                foreach (var b in new[] { _gearBtn, _minBtn, _xBtn }) b?.RemoveFromHierarchy();
                _gearBtn = _minBtn = _xBtn = null; _btnHot = false;
                foreach (var b in own) RegisterHover(b, on => _btnHot = on);   // a press on them never starts a drag
            }
        }
    }
}
