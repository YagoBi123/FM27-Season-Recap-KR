using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // bar-moments-v1 (jacob 12-28 01:14 to 01:46 KST, mockups ov-next-1228/): kick-off, half and full time, the shoot-out, the title, substitutions and a sending-off in the
    // look of the competition's goal bar (GoalBar.Plates.cs, GoalBar.Strips.cs). They come only while a competition's own GOAL look is worn; with any other look
    // everything stays as it was. One bar at a time: a goal always goes first, a graphic over the pitch gives way. A worker paints, FM never waits.
    internal sealed partial class ReportPanel
    {
        private sealed class BarFoot { internal string Text; internal float X, Wide, Size; internal int Side, Ink; }

        private sealed class BarShow
        {
            internal string Kind, Plate, Say = ""; internal int Home, Away, Crest = -1;   // Crest: the one club this is about (0 home, 1 away), -1 = both
            internal DateTime Asked = DateTime.UtcNow; internal bool Again; internal double Wait = 12, Delay;
            internal Action<GoalBar> Set; internal string[] Lines = Array.Empty<string>();
            internal readonly List<BarFoot> Foot = new(); internal float FootX, FootW, FootH = 52f, FootAt; internal bool Accent;
            internal ArtworkImage Off, On; internal byte[] Trophy, Badge; internal string Comp;
            internal bool Middle => Kind is "kick" or "half" or "full" or "title";
        }

        private sealed class BarMade { internal GoalFxArt.Scene Scene; internal ArtworkPixels Trophy, Badge; }

        private readonly InFmMover _mvBarLow = new("barlow") { OnlyThis = true }, _mvBarMid = new("barmid") { OnlyThis = true }, _mvBarPens = new("barpens") { OnlyThis = true };
        private GoalFxArt _barArt; private Task<GoalFxArt> _barLoad; private string _barWant; private bool _barsOn, _barBroken; private int _barErrors;
        private GameObject _barHost; private PanelSettings _barOwn; private VisualElement _barRoot, _barHolder, _barFootClip, _barCut;
        private LabPart _barCard, _barFootBox, _barTrophy; private BarPlay _barPlay; private Button _barOff, _barClose; private HoverSet _barHover; private bool _barMoved, _barOffAsk, _barCloseAsk;
        private readonly List<object> _barKept = new(); private readonly List<LabPart> _barWords = new(), _barFeet = new(); private readonly List<Label> _barWordText = new(), _barFootText = new(); private int[] _barInk = Array.Empty<int>();
        private Texture2D _barTrophyTex, _barBadgeTex; private readonly Texture2D[] _barClub = new Texture2D[2]; private Task<ArtworkPixels[]> _barClubJob; private ArtworkImage[] _barClubArt; private string _barClubOf;
        private readonly List<BarShow> _barQueue = new(4); private BarShow _barNow; private Task<BarMade> _barJob; private BarMade _barMade;
        private DateTime _barLook, _barBegan, _barTick, _barGone, _barEnded; private float _barLength, _barU, _barW, _barH; private bool _barPlaying, _barCutShort; private BarShow _barUnread;
        private string _barMatch, _barTold; private bool _barKicked, _barSeen, _barPensTold, _barPensShut; private readonly HashSet<string> _barReds = new();

        /// <summary>A bar of this kind is on the screen.</summary>
        private bool BarIs(string kind) => _barPlaying && _barNow?.Kind == kind;
        private bool BarUp => _barPlaying;
        private bool PkUp => _pkVisible || BarIs("pens");
        private bool BellOn => _barsOn && _igOn && !InFmCfg.MomentIsOff("bell");
        // Subs, sendings-off and the shoot-out belong to the look he wears: they have their own switch and do not ask for the older small cards, which are off for many (PC 12-28).
        private bool LowOn => _barsOn && !InFmCfg.MomentIsOff("change");
        private bool SubsOn => _barsOn ? LowOn : _subcardOn;
        private bool PensOn => _pktrackOn || _barsOn && !InFmCfg.MomentIsOff("pens");
        private bool KickWorn => InFmMomentStore.Wears("live") && !InFmCfg.MomentIsOff("kick");   // a kick-off or red card scene of the coin shop keeps its place
        private InFmMover BarMover(BarShow s) => s.Kind == "pens" ? _mvBarPens : s.Middle ? _mvBarMid : _mvBarLow;

        // Every frame; two comparisons while nothing is up.
        private void TickInFmBars()
        {
            if (_barBroken) return;
            var now = DateTime.UtcNow;
            try
            {
                if (now >= _barLook) { _barLook = now.AddMilliseconds(250); LookBars(now); }
                if (_barNow != null || _barQueue.Count > 0) StepBar(now);
            }
            catch (Exception e)
            {
                _barBroken = ++_barErrors >= 3; if (_barBroken) _barsOn = false;   // the ordinary cards take over
                try { Plugin.L.LogWarning("[bar] " + (_barNow?.Kind ?? "look") + (_barBroken ? " off for this session: " : " skipped: ") + e.GetBaseException()); } catch (Exception) { }
                DropBars("error");
            }
        }

        // ---- what happens in the match -------------------------------------------------------------------------------------------

        private void LookBars(DateTime now)
        {
            SyncBarArt(); InFmMomentStore.Bars = _barsOn;
            var m = LiveMatch.MatchNow;
            if (m == null && _barMatch != null && LiveMatch.FullTimeNow is { } ft && BarKey(ft) == _barMatch) m = ft;
            if (m == null)
            {
                if (_barMatch == null) return;
                if (_barGone == default) _barGone = now;
                if ((now - _barGone).TotalSeconds > 60) { DropBars("the match is over"); _barMatch = null; }
                return;
            }
            _barGone = default;
            string key = BarKey(m);
            if (key != _barMatch) { if (_barNow?.Kind == "sub") EndBar(now); _barMatch = key; _barTold = null; _barKicked = _barSeen = _barPensTold = _barPensShut = false; _barReds.Clear(); _barQueue.Clear(); DropBarClubs(); }
            if (!_barsOn) { _barSeen = false; return; }
            ReadBarClubs(m);
            bool first = !_barSeen; _barSeen = true;
            int minute = m.time == null ? -1 : FirstMinuteNumber(m.time);
            // Kick-off: painted while the teams stand ready, shown once they have kicked off.
            if (!_barKicked && CastBefore(m)) { _barKicked = true; if (BellOn && !KickWorn) WantBar(KickBar(m)); }
            else if (!_barKicked && minute > 1) _barKicked = true;
            string at = LiveMatchOver(m.done, m.period, m.time) ? "full" : IsHalfTimePeriod(m.period) ? string.Equals(m.period?.Trim(), "ExtraTimeHalfTime", StringComparison.OrdinalIgnoreCase) || m.period?.Contains("연장") == true ? "extra" : "half"
                : !PanelWatch.TeamReport ? null : minute is >= 45 and <= 60 && _barTold == null ? "half" : minute >= 90 ? "full" : null;   // FM's report opens before the period changes
            if (at != null && at != _barTold && !(_barTold == "full"))
            {
                _barTold = at;
                if (!first && BellOn && !(at == "full" && (_barPensTold || _pkEnded))) WantBar(BellBar(m, at));   // the shoot-out has already told who won
            }
            LookReds(m, first);
        }
        private static string BarKey(LiveMatch.Detail m) => m.date + "|" + m.home + "|" + m.away;

        // The painter of the look he wears: the goal piece has it already; with that piece off it is read here.
        private void SyncBarArt()
        {
            string id = OurFxId; if (!GoalBar.Has(id) || _barBroken) id = null;
            if (id == null) { _barsOn = false; if (_barArt != null) { _barArt = null; if (_barNow != null) DropBars("another look"); } return; }
            if (_barArt?.Id != id)
            {
                if (_barNow?.Kind == "sub") EndBar(DateTime.UtcNow);
                var fx = _fxTwo[0]?.Id == id ? _fxTwo[0] : null;
                if (fx?.Art != null) { _barArt = fx.Art; _barLoad = null; }
                else if (fx is null or { Broken: true } && !_igOn)
                {
                    if (_barLoad == null || _barWant != id) { _barWant = id; _barLoad = Task.Run(() => GoalFxArt.Load(id)); }   // System only on this worker
                    else if (_barLoad.IsCompleted) { var done = _barLoad; _barArt = done.IsCompletedSuccessfully ? done.Result : null; if (_barArt == null) { _barBroken = true; _barsOn = false; return; } _barLoad = null; }
                }
            }
            _barsOn = _barArt is { IsBar: true } && _barArt.Id == id;
        }

        private void LookReds(LiveMatch.Detail m, bool first)
        {
            for (int side = 0; side < 2; side++)
            {
                var men = side == 0 ? m.hMen : m.aMen; if (men == null) continue; int off = 0;
                foreach (var p in men) if (p?.red == true && _barReds.Contains(side + p.name)) off++;
                foreach (var p in men)
                {
                    if (p?.red != true || string.IsNullOrWhiteSpace(p.name) || _barReds.Contains(side + p.name)) continue;
                    var told = (side == 0 ? m.hInc : m.aInc)?.LastOrDefault(i => i?.p == p.name && LiveMatch.IsRedIncidentForSide(i, men));
                    if (told != null && !BarSeen(m, told)) continue;   // FM's picture has not come to it yet
                    _barReds.Add(side + p.name);
                    if (!first && LowOn && !KickWorn && m.replay != "True") WantBar(RedBar(m, side, p.name, BarMinute(told?.time ?? CardMinute(m.time, m.period)), 11 - off));
                    off++;
                }
            }
        }
        private static bool BarSeen(LiveMatch.Detail m, LiveMatch.Inc i)
        {
            int at = Math.Min(m.cs ?? int.MaxValue, m.lcs ?? int.MaxValue);
            return at < 0 || at == int.MaxValue || !int.TryParse(i.slice, out int slice) || slice <= at;
        }

        private void WantBar(BarShow show)
        {
            if (show == null) return;
            if (show.Kind == "pens") _barQueue.Clear(); else if (_barNow?.Kind == "pens" && show.Kind != "title") return;
            if (show.Kind is "half" or "full") _barQueue.RemoveAll(b => b.Kind is "sub" or "red");   // old news by then
            if (show.Kind is "sub" or "red") show.Wait = 25;   // a goal scene of ours can take that long
            if (_barQueue.Count < 4) _barQueue.Add(show);
        }

        // ---- what each one says --------------------------------------------------------------------------------------------------

        private static string BarSay(string korean, string english) => SceneWords.English ? english : korean;
        private static string BarName(string name) => NoEmoji(FtName(name));
        private static string BarMinute(string raw) => FormatMinute(raw).Replace('′', '\'');   // the painter's face has no prime
        private static int BarGoals(string raw) => Math.Max(0, Whole(raw));

        private BarShow KickBar(LiveMatch.Detail m)
        {
            var show = new BarShow { Kind = "kick", Plate = "kickoff", Wait = 900, Lines = new[] { NoEmoji(m.home), NoEmoji(m.away) }, Set = b => { var (home, away) = BarTones(m.mineHome); b.HomeColour = home; b.AwayColour = away; } };
            if (m.SecondLeg && m.AggHome is int h && m.AggAway is int a)
            {
                show.FootX = .27f; show.FootW = .46f; show.FootAt = 2.5f; show.Accent = true;
                show.Foot.Add(new BarFoot { Text = BarSay("2차전", "2nd leg"), X = 26f, Wide = 130f, Size = 26f, Side = -1, Ink = 0x14135e });
                show.Foot.Add(new BarFoot { Text = BarSay("1차전 ", "1st leg ") + ScoreText(h) + " - " + ScoreText(a), X = 860f * .46f - 22f, Wide = 210f, Size = 24f, Side = 1, Ink = 0x3b3f9e });
            }
            return show;
        }
        // FM gives no club colours with a match, so each crest tells its own; a crest without a colour is slate. Two alike: the other side takes a neutral one, ours stays.
        private readonly int[] _barTone = { -1, -1 }; private bool _barTonesRead;
        private (int, int) BarTones(bool mineHome)
        {
            int ours = _barTone[mineHome ? 0 : 1], theirs = _barTone[mineHome ? 1 : 0]; if (ours < 0) ours = 0x3f4a63; if (theirs < 0) theirs = 0x5e6369;
            theirs = Convert.ToInt32(LiveMatch.ApartColour("#" + ours.ToString("x6"), "#" + theirs.ToString("x6")).Substring(1), 16);
            return mineHome ? (BarKit(ours), BarKit(theirs)) : (BarKit(theirs), BarKit(ours));
        }
        // White letters or dark ones, the bar chooses; only a colour in between is brought down so that one of them reads. Runs on the painter's worker: plain numbers only.
        private static int BarKit(int rgb)
        {
            if (GoalBar.InkOn(rgb) != 0xffffff) return rgb;
            static float Lin(int v) { float q = v / 255f; return q <= .03928f ? q / 12.92f : MathF.Pow((q + .055f) / 1.055f, 2.4f); }
            for (int i = 0; i < 24 && .2126f * Lin(rgb >> 16) + .7152f * Lin(rgb >> 8 & 255) + .0722f * Lin(rgb & 255) > .18f; i++) rgb = (int)((rgb >> 16) * .94f) << 16 | (int)((rgb >> 8 & 255) * .94f) << 8 | (int)((rgb & 255) * .94f);
            return rgb;
        }

        private BarShow BellBar(LiveMatch.Detail m, string at)
        {
            var show = new BarShow
            {
                Kind = at == "full" ? "full" : "half", Plate = at == "full" ? "full" : "half", Home = BarGoals(m.hs), Away = BarGoals(m.@as), Delay = Math.Clamp(_ifDelay, 0, 30), Wait = 9,
                Say = at == "full" ? BarSay("경기 종료", "FULL TIME") : at == "extra" ? BarSay("연장 전반 종료", "HALF TIME") : BarSay("전반 종료", "HALF TIME"), FootX = .05f, FootW = .9f, FootAt = 1.5f
            };
            var goals = new List<(string Who, bool Ours, int At, StringBuilder When)>();
            var named = LiveGoals.Of(m, out int missing);
            foreach (var g in named)   // goal-rows-v1: under the side that got the goal, own goals too
            {
                string who = BarName(g.Who) + (g.Own ? BarSay(" (자책)", " (OG)") : ""), when = FormatMinute(g.Time);
                int same = goals.FindIndex(x => x.Who == who && x.Ours == (g.Home == m.mineHome)); if (same >= 0) { goals[same].When.Append(' ').Append(when); continue; }
                goals.Add((who, g.Home == m.mineHome, FirstMinuteNumber(g.Time), new StringBuilder(who + "  " + when)));
            }
            if (missing > 0 || named.Exists(g => g.Own)) Plugin.L.LogInfo("[bar] " + missing + " goal(s) without a name, " + m.hs + "-" + m.@as + " " + LiveGoals.Unknown(m));
            if (goals.Count == 0) return show;
            goals.Sort((a, b) => a.At.CompareTo(b.At));
            var texts = goals.Select(g => (Text: g.When.ToString(), g.Ours)).ToList();
            if (texts.Count > 5) { int more = texts.Count - 4; texts.RemoveRange(4, more); texts.Add((BarSay("외 " + more + "명", "+" + more), false)); }
            const float room = 860f * .9f - 48f; float size = 23f, gap = 34f, wide = texts.Sum(t => CastInkEm(t.Text)) * size + gap * (texts.Count - 1);
            if (wide > room) { size = Math.Max(15f, size * room / wide); gap *= room / wide; wide = texts.Sum(t => CastInkEm(t.Text)) * size + gap * (texts.Count - 1); }
            float x = 860f * .45f - Math.Min(wide, room) / 2f, left = room;
            foreach (var (text, ours) in texts) { float w = Math.Min(CastInkEm(text) * size, left); if (w < 30f) break; show.Foot.Add(new BarFoot { Text = text, X = x, Wide = w, Size = size, Side = -1, Ink = ours ? 0x14135e : 0x555a96 }); x += w + gap; left -= w + gap; }
            return show;
        }
        private static float CastInkEm(string text) => CastInk.Em(text);

        /// <summary>All who changed at once; the ordinary card is not shown then.</summary>
        private void SubBar(LiveMatch.Detail d, SubBatch q)
        {
            static string Name(string name) => NoEmoji(name?.Trim() ?? "");
            int n = Math.Min(5, q.Pairs.Count); if (n == 0) return; bool ours = q.Home == d.mineHome; string club = NoEmoji(ShortClub(q.Home ? d.home : d.away)), minute = q.Minute > 0 ? BarMinute(ScoreText(q.Minute)) : "";
            if (n > 1)
            {
                var lines = new string[1 + 2 * n]; lines[0] = BarSay(club + " " + (n switch { 2 => "두", 3 => "세", 4 => "네", _ => "다섯" }) + " 명 교체", club + ", " + n + " changes");
                for (int i = 0; i < n; i++) { lines[1 + i] = Name(q.Pairs[i].In.name); lines[1 + n + i] = Name(q.Pairs[i].Out.name); }
                WantBar(new BarShow { Kind = "sub", Plate = "tri" + n, Crest = q.Home ? 0 : 1, Lines = lines, Set = b => b.Minute = minute }); return;
            }
            var (goes, comes) = q.Pairs[0]; string season = "", did = "";
            if (ours && P4FindPlayer(LiveHub.LastSeasonData, comes.name.Trim(), (LiveHub.FullName(comes.name.Trim()) ?? comes.name).Trim(), comes.no ?? 0) is { } p)
                season = p.Goals > 0 ? BarSay("시즌 " + p.Goals + "골", p.Goals + " this season") : p.Assists > 0 ? BarSay("시즌 도움 " + p.Assists, p.Assists + " assists") : "";
            if (!InFmStatsHeld)
            {
                if (goes.rating is double r && r > 0 && double.IsFinite(r)) did = BarSay("평점 ", "") + r.ToString("0.0", CultureInfo.InvariantCulture);
                string more = goes.goals is > 0 ? BarSay(goes.goals + "골", goes.goals + " G") : goes.assists is > 0 ? BarSay("도움 " + goes.assists, goes.assists + " A") : ""; did += (did != "" && more != "" ? ", " : "") + more;
            }
            string who = ours ? "" : club + " ";
            int offNumber = goes.no ?? 0, onNumber = comes.no ?? 0;
            WantBar(new BarShow
            {
                Kind = "sub", Plate = "sub", Crest = q.Home ? 0 : 1, Off = BarFace(goes.name, ours), On = BarFace(comes.name, ours),
                Set = b => { b.Minute = minute; b.More = "x"; b.OffNumber = offNumber; b.OnNumber = onNumber; },
                Lines = new[] { Name(goes.name), who + BarSay("교체 아웃", "off"), Name(comes.name), who + BarSay("교체 투입", "on"), season, did }
            });
        }
        private ArtworkImage BarFace(string name, bool ours) => ours ? ResolveLiveHubFace(name).Image : OpponentFace(name).Image;

        private BarShow RedBar(LiveMatch.Detail m, int side, string name, string minute, int men)
        {
            string who = BarName(name), club = NoEmoji(ShortClub(side == 0 ? m.home : m.away)); men = Math.Clamp(men, 8, 11);
            float wide = Math.Min(270f, CastInkEm(who) * 31f);
            return new BarShow
            {
                Kind = "red", Plate = "red", Crest = side, Set = b => { b.Minute = minute; b.Men = men; b.Reach = wide; },
                Lines = new[] { who, BarSay("퇴장", "sent off"), club + " " + men + BarSay("명", " men"), club + " " + (men - 1) + BarSay("명", " men") }
            };
        }

        /// <summary>The page is sure of a title (live/mod-moment.js); with bars worn and no title scene of the coin shop it is told here.</summary>
        private void TitleBar(InFmMomentStore.Play play)
        {
            if (!_barsOn || InFmCfg.MomentIsOff("cup")) return;
            string Of(string key) => play.Text.TryGetValue(key, out var t) ? NoEmoji(t) : "";
            bool up = play.Marks.Contains("up"); string comp = up && Of("upper") is { Length: > 0 } to ? to : Of("comp"), year = Of("year"), score = Of("score"), points = Of("pts");
            var show = new BarShow
            {
                Kind = "title", Plate = "title", Say = up ? BarSay("승격", "UP") : BarSay("우승", "CHAMPIONS"), Wait = MomentTitleWait, Delay = Math.Clamp(_ifDelay, 0, 30), Crest = 0, Comp = up ? null : comp,
                Lines = new[] { comp, (year == "" ? "" : BarSay(year + " 시즌  ", year + "  ")) + Of("club") }, FootX = .25f, FootW = .72f, FootH = 56f, FootAt = 3.3f
            };
            play.Pictures.TryGetValue("t", out show.Trophy); play.Pictures.TryGetValue("u", out show.Badge);
            const float w = 1040f * .72f;
            if (points != "") show.Foot.Add(new BarFoot { Text = BarSay("승점 " + points, points + " points"), X = 28f, Wide = 170f, Size = 27f, Side = -1, Ink = 0x14135e });
            if (score != "") show.Foot.Add(new BarFoot { Text = score.Replace(" : ", " - "), X = points != "" ? w - 26f : w / 2f, Wide = points != "" ? w - 240f : w - 60f, Size = 24f, Side = points != "" ? 1 : 0, Ink = 0x14135e });
            WantBar(show);
        }

        // ---- the shoot-out, as ReportPanel.InFmPk.cs has read it -------------------------------------------------------------------

        private int[] _barKickH = new int[5], _barKickA = new int[5]; private (int, int, int, int, bool) _barKicks; private int _barStarts = -1;

        /// <summary>True when the bar tells the shoot-out, so that the small card stays away.</summary>
        private bool PensBar(DateTime now, LiveMatch.Detail m)
        {
            if (!_barsOn || InFmCfg.MomentIsOff("pens")) return false; if (_barPensShut) return true;   // closed by hand
            if (!_barPensTold)
            {
                if (_pkEnded) return false;   // nothing of it was seen
                _barPensTold = true; _barStarts = -1; _barKicks = default; _barKickH = new int[5]; _barKickA = new int[5];
                WantBar(new BarShow { Kind = "pens", Plate = "pens", Say = BarSay("승부차기", "SHOOT-OUT"), Wait = 30, Lines = new[] { "" } });
            }
            if (_barNow?.Kind != "pens") return _barQueue.Any(b => b.Kind == "pens");
            var bar = _barMade?.Scene?.Bar; if (!_barPlaying || bar == null) return true;
            var read = (_pkSpoilHN, _pkSpoilAN, _pkSpoilPh, _pkSpoilPa, _pkEnded); if (read == _barKicks) return true;
            bool begun = _barKicks != default || _pkSpoilHN + _pkSpoilAN > 1; int before = _barKicks.Item1 + _barKicks.Item2; _barKicks = read; float age = (float)(now - _barBegan).TotalSeconds;
            static int[] Row(byte[] from, int n) { var row = new int[Math.Max(5, Math.Min(n, PkBufSlots))]; for (int i = 0; i < n && i < row.Length; i++) row[i] = from[i] == 3 ? 2 : from[i] == 0 ? 0 : 1; return row; }
            int[] h = Row(_pkSpoilH, _pkSpoilHN), a = Row(_pkSpoilA, _pkSpoilAN);
            if (!_pkEnded && _pkSpoilHN == _pkSpoilAN && _pkSpoilHN >= 5) { Array.Resize(ref h, _pkSpoilHN + 1); Array.Resize(ref a, _pkSpoilAN + 1); }   // sudden death: one more circle each
            else if (h.Length != a.Length) { int most = Math.Max(h.Length, a.Length); Array.Resize(ref h, most); Array.Resize(ref a, most); }
            if (_barStarts < 0 && _pkSpoilHN != _pkSpoilAN) _barStarts = _pkSpoilHN > _pkSpoilAN ? 0 : 1;
            bar.Kicks[0] = h; bar.Kicks[1] = a; if (begun || _pkSpoilHN + _pkSpoilAN != before) bar.KickAt = age;
            int next = _pkEnded ? -1 : _pkSpoilHN == _pkSpoilAN ? _barStarts : _pkSpoilHN < _pkSpoilAN ? 0 : 1; bar.KickSide = next;
            int turn = Math.Min(_pkSpoilHN, _pkSpoilAN) + 1; string club = next < 0 ? "" : NoEmoji(ShortClub(next == 0 ? m.home : m.away));
            SetBarWord(0, _pkEnded ? "" : (club == "" ? "" : club + "  ") + BarSay(Nth(turn) + " 키커", "kick " + turn));
            if (_pkEnded && _barLength > 1000f)
            {
                int won = m.homeWon != m.awayWon ? m.homeWon ? 0 : 1 : _pkSpoilPh == _pkSpoilPa ? -1 : _pkSpoilPh > _pkSpoilPa ? 0 : 1;
                if (won >= 0)
                {
                    bar.WonBy = m.mineHome ? 0 : 1; bar.Winner = won == bar.WonBy ? BarSay("이겼다!", "WINNERS") : BarSay("졌다", "LOST");   // told from our side: our crest, our kicks first
                    bar.More = BarSay("승부차기 ", "Shoot-out ") + ScoreText(m.mineHome ? _pkSpoilPh : _pkSpoilPa) + " - " + ScoreText(m.mineHome ? _pkSpoilPa : _pkSpoilPh); bar.WonAt = age + .9f;
                }
                _barLength = age + (won >= 0 ? 6f : 2.5f);
            }
            return true;
        }
        private static string Nth(int n) => n switch { 1 => "첫 번째", 2 => "두 번째", 3 => "세 번째", 4 => "네 번째", 5 => "다섯 번째", _ => n + "번째" };

        // ---- getting ready -------------------------------------------------------------------------------------------------------

        private void StepBar(DateTime now)
        {
            if (_barTick != default && _barPlaying && (now - _barTick).TotalSeconds > .4) _barBegan = _barBegan.AddSeconds((now - _barTick).TotalSeconds);   // FM stood still
            _barTick = now;
            if (_barNow == null)
            {
                for (int i = _barQueue.Count - 1; i >= 0; --i)
                {
                    var item = _barQueue[i];
                    if ((now - item.Asked).TotalSeconds > item.Wait + item.Delay) _barQueue.RemoveAt(i);
                }
                if (_barQueue.Count == 0 || _barArt == null || R3KickHold() || (now - _barEnded).TotalSeconds < .35) return;
                if (_barQueue[0].Kind == "kick" && !_barTonesRead && (now - _barQueue[0].Asked).TotalSeconds < 6) return;   // its colours come from the crests
                if (_barHost == null) { MakeBarHost(); return; }   // the document has this turn to itself
                _barNow = _barQueue[0]; _barQueue.RemoveAt(0); _barMade = null; PaintBar(_barNow);
            }
            var show = _barNow;
            if (_barMade == null)
            {
                if (_barJob?.IsCompleted != true) return;
                var done = _barJob; _barJob = null; if (!done.IsCompletedSuccessfully) throw done.Exception?.GetBaseException() ?? new Exception("painting stopped");
                _barMade = done.Result; ShowBar(_barPlay, _barArt, _barMade.Scene); DressBarHost(show); return;
            }
            if (!_barPlaying)
            {
                if (!BarMayBegin(show, now, out bool drop)) { if (drop) EndBar(now); return; }
                BeginBar(show, now);
            }
            float age = (float)(now - _barBegan).TotalSeconds;
            if (_barOffAsk || _barCloseAsk)
            {
                bool off = _barOffAsk; _barOffAsk = _barCloseAsk = false; if (show.Kind == "pens") _barPensShut = true;
                Plugin.L.LogInfo("[bar] " + show.Kind + (off ? " switched off by the user" : " closed (×)"));
                if (off) BarSwitch(show.Kind);
                EndBar(now); return;
            }
            if (_open || age >= _barLength)
            {
                var unread = _barUnread; EndBar(now); if (unread == null || _open || _barQueue.Count >= 4) return;
                unread.Again = true; unread.Asked = now; unread.Wait = 40; _barQueue.Insert(0, unread); Plugin.L.LogInfo("[bar] " + unread.Kind + " was cut before it could be read: once more after the goal"); return;   // bar-again-v1
            }
            if (!_barCutShort && show.Kind != "pens" && (IsInFmGoalShowing || IsInFmMomentShowing || !_barsOn)) { _barCutShort = true; _barUnread = _barsOn && !show.Again && show.Kind is "sub" or "red" && age < 3f ? show : null; _barLength = Math.Min(_barLength, age + .56f); }   // a goal goes first: it closes at once, in its own way
            if (BarMover(show).Placing && _barLength - age is > .6f and < 1.4f) _barLength = age + 1.4f;   // it waits while it is being moved
            PlayBar(show, age);
            if (_barMoved) BarMover(show).Tick(this, "", true, null);
        }

        private void BarSwitch(string kind)
        {
            if (kind == "title") InFmCfg.QueueMomentOff("cup"); else if (kind is "kick" or "half" or "full") InFmCfg.QueueMomentOff("bell"); else InFmCfg.QueueMomentOff(kind == "pens" ? "pens" : "change");
        }

        private bool BarMayBegin(BarShow show, DateTime now, out bool drop)
        {
            var m = LiveMatch.MatchNow; double waited = (now - show.Asked).TotalSeconds; drop = waited > show.Wait + show.Delay || _open && show.Kind != "title";
            if (show.Kind == "kick")
            {
                if (m == null || m.time != null && FirstMinuteNumber(m.time) > 1) { drop = true; return false; }
                if (CastBefore(m) || R3KickHold()) return false;
            }
            else if (waited < show.Delay) return false;
            if (_open || IsInFmGoalShowing || IsInFmMomentShowing || show.Kind != "kick" && R3KickHold()) return false;
            if (show.Kind is "sub" or "red") return m?.replay != "True" && (_cast == null || waited > 8);   // a graphic just read is not cut for a change
            return !drop;
        }

        private void PaintBar(BarShow show)
        {
            Plugin.LoadArtworkDecoder();
            var art = _barArt; string comp = show.Comp ?? CompMark.Now;
            float real = Mathf.Clamp(Mathf.Min(Screen.width / 1600f, Screen.height / 900f), .7f, 1.3f);   // painted as large as it is shown, up to a point
            var call = new GoalFxArt.Call { Plate = show.Plate, Word = show.Say, Home = show.Home, Away = show.Away, OldHome = show.Home, OldAway = show.Away, English = SceneWords.English, Sharp = real / art.BarScale, Into = SpareBar(_barPlay) };
            bool trophy = _clip && show.Trophy != null;
            bool change = show.Kind == "sub", badge = change && _barClub[show.Crest] != null;
            var graphics = change ? EventGraphics : null;
            _barJob = Task.Run(() =>   // System and Core only on this worker
            {
                if (!change && CompMark.Fits(art.Id, comp)) { call.Logo = CompMark.Of(comp); call.LogoOf = comp; call.Parts = CompMark.Parts(art.Id, comp); }
                var made = new BarMade(); if (trophy) made.Trophy = BarPixels(new ArtworkImage("image/png", new Lazy<byte[]>(() => show.Trophy)), 420);
                if (show.Badge != null) made.Badge = BarPixels(new ArtworkImage("image/png", new Lazy<byte[]>(() => show.Badge)), 200);
                GoalBarInk.Shape off = BarPortrait(show.Off), on = BarPortrait(show.On);
                call.Set = b =>
                {
                    show.Set?.Invoke(b); b.OffFace = off; b.OnFace = on; b.OwnTrophy = made.Trophy != null;
                    if (change) PrepareEvent(b, comp, graphics, call.English, show.Lines, badge, false);
                };
                made.Scene = art.Build(call, null, true); return made;
            });
        }
        private static ArtworkPixels BarPixels(ArtworkImage art, int size)
        {
            try { using (DiskWrites.Forbid(PanelRead.Reason)) return art?.Bytes == null ? null : ArtworkPixels.Decode(art, size); } catch (Exception) { return null; }   // without that picture it is still a bar
        }
        private static GoalBarInk.Shape BarPortrait(ArtworkImage face)
        {
            if (BarPixels(face, 320) is not { } p) return null;
            var turned = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(turned);   // unpacked for Unity, lowest row first
            return GoalFxArt.ShapeOf(turned);   // The new portrait frame crops the complete face.
        }

        // Both crests of the match, once, in the size these bars need.
        private void ReadBarClubs(LiveMatch.Detail m)
        {
            if (_barClubJob?.IsCompleted == true)
            {
                var done = _barClubJob; _barClubJob = null; _barTonesRead = true; if (!done.IsCompletedSuccessfully) return;
                for (int i = 0; i < 2; i++) if (done.Result[i] is { } p && _barClub[i] == null) { _barTone[i] = ReportArtwork.DominantColor(p) is (byte r, byte g, byte b) ? r << 16 | g << 8 | b : -1; _barClub[i] = UploadPicture(_barClubArt[i], p, null); }
                if (_barPlaying && _barNow != null) DressBarCrests(_barNow);
                return;
            }
            if (_barClubJob != null || _barClubOf == _barMatch && _barClub[0] != null && _barClub[1] != null || R3KickHold()) return;
            var art = LiveHub.LastSeasonData?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork; if (art == null) return;
            if (_barClubOf == _barMatch && _barClubArt != null && _barLookClub++ % 20 != 0) return;   // a crest that is not there is looked for every five seconds
            _barClubOf = _barMatch; Plugin.LoadArtworkDecoder();
            var both = _barClubArt = new[] { MatchCrest(LiveHub.LastSeasonData, art, true, m.home), MatchCrest(LiveHub.LastSeasonData, art, false, m.away) };
            if (both[0] == null && both[1] == null) return;
            bool h = _barClub[0] == null, a = _barClub[1] == null; _barClubJob = Task.Run(() => new[] { h ? BarPixels(both[0], 200) : null, a ? BarPixels(both[1], 200) : null });
        }
        private int _barLookClub;
        private void DropBarClubs() { _barTone[0] = _barTone[1] = -1; _barTonesRead = false; _barClubJob = null; _barClubOf = null; _barClubArt = null; _barLookClub = 0; if (_barPlay != null) _barPlay.Club[0] = _barPlay.Club[1] = null; for (int i = 0; i < 2; i++) if (_barClub[i] != null) DropBandTexture(ref _barClub[i]); }

        // ---- on the screen -------------------------------------------------------------------------------------------------------

        private void MakeBarHost()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmBar", 2.6f, out _barOwn); _barHost = host; root.pickingMode = PickingMode.Ignore;
            _barRoot = BandBox(root); _barHolder = BandBox(_barRoot); _barCard = LabBox(_barHolder); var card = _barCard.Box;
            _barFootClip = BandBox(card); if (_clip) _barFootClip.style.overflow = _hidden; _barFootBox = LabBox(_barFootClip);
            var tab = BandBox(_barFootBox.Box); tab.name = "tab";
            _barPlay = MakeBar(card); _barCut = BandBox(card); if (_clip) _barCut.style.overflow = _hidden; _barTrophy = LabBox(_barCut);
            _barOff = MomentButton(card, _barKept, SceneWords.Say("장면 끄기"), () => _barOffAsk = true); _barClose = MomentButton(card, _barKept, "×", () => _barCloseAsk = true);
            _barHover = HoverReveal(card, _barOff, _barClose); SetScorerDisplay(_barRoot, false);
        }

        private LabPart BarWord(List<LabPart> parts, List<Label> texts, int i, VisualElement on)
        {
            while (parts.Count <= i) { parts.Add(LabLabel(on, out var label, Color.white)); texts.Add(label); }
            return parts[i];
        }
        private void SetBarWord(int i, string text) { if (i < _barWordText.Count && _barWordText[i].text != text) { _barWordText[i].text = text; if (_barNow != null && i < _barNow.Lines.Length) _barNow.Lines[i] = text; FitBarWord(i); } }
        // The room is the bar's; a long name is made smaller, never cut.
        private void FitBarWord(int i)
        {
            var bar = _barMade.Scene.Bar; if (i >= bar.Lines) return; var line = bar.LineAt(i); string text = _barWordText[i].text; float wide = Math.Max(1f, line.Wide), size = line.Size * Math.Min(1f, wide / Math.Max(1f, CastInkEm(text) * line.Size)), u = _barU, high = line.Size * 1.7f;
            BandRect(_barWords[i].Box, 0f, 0f, (wide + 8f) * u, high * u); _barWordText[i].style.fontSize = new StyleLength(size * u);
            _barWordText[i].style.unityTextAlign = new StyleEnum<TextAnchor>(line.Side < 0 ? TextAnchor.MiddleLeft : line.Side > 0 ? TextAnchor.MiddleRight : TextAnchor.MiddleCenter);
        }

        private void DressBarHost(BarShow show)
        {
            var bar = _barMade.Scene.Bar; bar.Clock(0f, bar.Span);
            int lines = bar.EventEnabled ? 0 : bar.Lines;
            for (int i = 0; i < Math.Max(lines, _barWords.Count); i++) { BarWord(_barWords, _barWordText, i, _barCard.Box); bool on = i < lines && i < show.Lines.Length; SetScorerDisplay(_barWords[i].Box, on); _barWordText[i].text = on ? show.Lines[i] : ""; _barWords[i].Hide(); }
            _barInk = new int[_barWords.Count]; Array.Fill(_barInk, -1);
            for (int i = 0; i < Math.Max(show.Foot.Count, _barFeet.Count); i++)
            {
                BarWord(_barFeet, _barFootText, i, _barFootBox.Box); bool on = i < show.Foot.Count; SetScorerDisplay(_barFeet[i].Box, on); if (!on) continue; var f = show.Foot[i];
                _barFootText[i].text = f.Text; _barFootText[i].style.color = new StyleColor(LabInk(f.Ink)); _barFootText[i].style.unityTextAlign = new StyleEnum<TextAnchor>(f.Side < 0 ? TextAnchor.MiddleLeft : f.Side > 0 ? TextAnchor.MiddleRight : TextAnchor.MiddleCenter);
            }
            SetScorerDisplay(_barFootClip, show.Foot.Count > 0);
            if (_barTrophyTex != null) DropBandTexture(ref _barTrophyTex); if (_barBadgeTex != null) { _barPlay.Club[0] = null; DropBandTexture(ref _barBadgeTex); }
            if (_barMade.Trophy is { } t) { _barTrophyTex = BakeLabPixels(t.Width, t.Height, t.Rgba); if (_barTrophyTex != null) SetPicture(_barTrophy.Box, _barTrophyTex); }
            SetScorerDisplay(_barCut, _barTrophyTex != null); if (_barMade.Badge is { } b) _barBadgeTex = BakeLabPixels(b.Width, b.Height, b.Rgba);
            DressBarCrests(show); _barOff.text = SceneWords.Say("장면 끄기");
        }
        private void DressBarCrests(BarShow show)
        {
            _barPlay.Club[0] = _barPlay.Club[1] = null;
            if (show.Crest < 0) DressBar(_barPlay, _barClub[0], _barClub[1]); else DressBar(_barPlay, _barBadgeTex ?? (show.Kind == "title" ? OurBarCrest() : _barClub[show.Crest]), null);
            _barPlay.Still = false;
        }
        private Texture2D OurBarCrest() { var m = LiveMatch.MatchNow ?? LiveMatch.FullTimeNow; return m == null ? null : _barClub[m.mineHome ? 0 : 1]; }

        private void BeginBar(BarShow show, DateTime now)
        {
            _barLength = _barMade.Scene.Bar.Span; _barBegan = _barTick = now; _barCutShort = _barOffAsk = _barCloseAsk = false; _barPlaying = true;
            PlaceBar(show); SetScorerDisplay(_barRoot, true); if (show.Kind == "pens") _pkNextLook = DateTime.MinValue;
            Plugin.L.LogInfo(FormattableString.Invariant($"[bar] {_barArt.Id} {show.Plate} up {(now - show.Asked).TotalSeconds:0.0} s after it was known, FM's clock {LiveMatch.MatchNow?.time}"));
        }

        /// <summary>Where a bar of this kind stands and one of its units, in units of the panel. The mockups were drawn on 1600 x 900.</summary>
        private Rect BarSeat(string kind, float w, float h, float foot, out float u)
        {
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k; u = Mathf.Min(sw / 1600f, sh / 900f); w *= u; h *= u; foot *= u;
            if (kind == "pens") return new Rect((sw - w) / 2f, 64f * u, w, h);
            if (kind == "kick") return new Rect((sw - w) / 2f, sh * .5f - h / 2f, w, h);
            if (kind is "half" or "full" or "title") return new Rect((sw - w) / 2f, sh - h - foot - 28f * u, w, h);   // low: FM's own report stands in the middle
            float y = LineTop(sh) - h - 14f * u; return new Rect(Math.Max(40f * u, CardLeft(y, w, h, u, sw)), y, w, h);
        }

        private void PlaceBar(BarShow show)
        {
            var scene = _barMade.Scene; var bar = scene.Bar; float w = bar.Width, h = bar.Height; bool foot = show.Foot.Count > 0; var at = BarSeat(show.Kind, w, h, foot ? show.FootH : 0f, out float u); _barU = u; _barW = w; _barH = h;
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k, x = at.x, y = at.y; var mover = BarMover(show);
            if (bar.EventEnabled && !mover.HasSavedCustomPos())
                _barU = u *= ClearSubSeat(ref x, ref y, at.width * mover.R3Zoom, at.height * mover.R3Zoom, sw, sh, u);
            if (show.Middle && !mover.HasSavedCustomPos()) MomentClear(ref x, ref y, at.width / sw, at.height / sh, sw, sh);
            BandRect(_barRoot, 0f, 0f, sw, sh); BandRect(_barHolder, x, y, w * u, h * u); BandRect(_barCard.Box, 0f, 0f, w * u, h * u); BandRect(_barPlay.Root.Box, 0f, 0f, w * u, h * u);
            var picture = scene.Items[0]; float unit = w * u / picture.W; LayBar(_barPlay, -picture.X * unit, -picture.Y * unit, unit);
            if (!bar.EventEnabled) for (int i = 0; i < bar.Lines; i++) FitBarWord(i);
            if (foot)
            {
                float fw = w * show.FootW, fh = show.FootH; BandRect(_barFootClip, w * show.FootX * u, h * u, fw * u, fh * u); BandRect(_barFootBox.Box, 0f, 0f, fw * u, fh * u); _barFootBox.Box.style.backgroundColor = new StyleColor(Color.white);
                var tab = _barFootBox.Box[0]; BandRect(tab, 0f, 0f, 6f * u, fh * u); SetScorerDisplay(tab, show.Accent); tab.style.backgroundColor = new StyleColor(LabInk(bar.Loud));
                for (int i = 0; i < show.Foot.Count; i++)
                {
                    var f = show.Foot[i]; float size = f.Size * Math.Min(1f, f.Wide / Math.Max(1f, CastInkEm(f.Text) * f.Size)), room = f.Wide + 8f;
                    BandRect(_barFeet[i].Box, (f.X - (f.Side < 0 ? 0f : f.Side > 0 ? room : room / 2f)) * u, 0f, room * u, fh * u); _barFootText[i].style.fontSize = new StyleLength(size * u); _barFeet[i].Pose(0f, 0f, 1f);
                }
            }
            if (_barTrophyTex != null) BandRect(_barCut, -w * .1f * u, -h * 2.2f * u, w * 1.2f * u, h * 3.2f * u);
            float side = Mathf.Max(28f * u, 22f / k), font = Mathf.Max(16f * u, 12f / k), offW = Mathf.Max(92f * u, font * (MomentArt.Em(_barOff.text) + 1.6f)), edge = 8f * u;
            BandRect(_barClose, w * u - edge - side, edge, side, side); BandRect(_barOff, w * u - edge - side - 6f * u - offW, edge, offW, side); _barClose.style.fontSize = new StyleLength(side * .72f); _barOff.style.fontSize = new StyleLength(font); Round(_barClose, 6f * u); Round(_barOff, 6f * u);
            if (!_moveOn || _moveBroken) return;
            float tk = InFmTextK(); mover.AttachHeader(this, _barCard.Box, _barHolder, _barCard.Box, GoalChrome(), false, x * tk, y * tk, w * u, null); mover.DragOnly(_barOff, _barClose); _barMoved = true;
        }

        private void PlayBar(BarShow show, float age)
        {
            var bar = _barMade.Scene.Bar; float u = _barU; TickBar(_barPlay, age, _barLength); _barCard.Pose(0f, 0f, 1f);
            if (bar.EventEnabled) return;
            for (int i = 0; i < bar.Lines && i < show.Lines.Length; i++)
            {
                if (show.Lines[i].Length == 0) { _barWords[i].Hide(); continue; }
                var line = bar.LineAt(i); if (line.Shown <= 0f) { _barWords[i].Hide(); continue; }
                float room = line.Wide + 8f, x = line.X - (line.Side < 0 ? 0f : line.Side > 0 ? room : room / 2f); _barWords[i].Pose(x * u, (line.Y - line.Size * .85f) * u, line.Shown);
                if (_barInk[i] != line.Rgb) { _barInk[i] = line.Rgb; _barWordText[i].style.color = new StyleColor(LabInk(line.Rgb)); }
            }
            if (show.Foot.Count > 0)
            {
                float into = Mathf.Clamp01((age - show.FootAt) / .45f), left = Mathf.Clamp01((_barLength - .42f - age) / .22f), p = (1f - (1f - into) * (1f - into)) * left; _barFootBox.Pose(0f, -(1f - p) * show.FootH * u, p > 0f ? 1f : 0f);
            }
            if (_barTrophyTex != null)
            {
                var t = bar.TrophyAt(_barPlay.On); float w = t.D * _barTrophyTex.width / Mathf.Max(1f, _barTrophyTex.height); if (_barTrophyH != u) { _barTrophyH = u; BandRect(_barTrophy.Box, 0f, 0f, TrophyBase * _barTrophyTex.width / Mathf.Max(1f, _barTrophyTex.height) * u, TrophyBase * u); }
                float bw = TrophyBase * _barTrophyTex.width / Mathf.Max(1f, _barTrophyTex.height); _barTrophy.Pose((t.X + _barW * .1f - bw / 2f) * u, (t.Y + _barH * 2.2f - TrophyBase / 2f) * u, t.O, t.D / TrophyBase);
            }
        }
        private const float TrophyBase = 420f; private float _barTrophyH;

        private void EndBar(DateTime now)
        {
            CloseEvent(_barPlay);
            if (_barMoved && _barNow != null) { try { BarMover(_barNow).Detach(); } catch (Exception) { } }
            _barMoved = _barPlaying = false; _barNow = _barUnread = null; _barMade = null; _barJob = null; _barEnded = now; _barTrophyH = 0f;
            if (_barCard != null) _barCard.Box.pickingMode = PickingMode.Ignore; if (_barRoot != null) SetScorerDisplay(_barRoot, false);
            if (_barHolder != null) try { _barHolder.style.opacity = new StyleFloat(1f); _barHolder.style.scale = new StyleScale(new Scale(Vector3.one)); _barHolder.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(0f), 0f)); } catch (Exception) { }
        }

        /// <summary>An FM screen opened: what was up is over. What has not begun waits its time out.</summary>
        private void BarsAside() { if (_barPlaying && _barNow?.Kind != "pens") EndBar(DateTime.UtcNow); else if (_barPlaying) { _barPensTold = false; EndBar(DateTime.UtcNow); } }

        private void DropBars(string why)
        {
            if (_barHost != null) try { Plugin.L.LogInfo("[bar] removed (" + why + ")."); } catch (Exception) { }
            EndBar(DateTime.UtcNow); _barQueue.Clear(); if (_barHover != null) _hovSets.Remove(_barHover); _barHover = null;
            try { DropBar(_barPlay); } catch (Exception) { } _barPlay = null; DropBarClubs();
            if (_barTrophyTex != null) DropBandTexture(ref _barTrophyTex); if (_barBadgeTex != null) DropBandTexture(ref _barBadgeTex);
            try { if (_barHost != null) UnityEngine.Object.Destroy(_barHost); } catch (Exception) { } try { if (_barOwn != null) UnityEngine.Object.Destroy(_barOwn); } catch (Exception) { }
            _barHost = null; _barOwn = null; _barRoot = _barHolder = _barFootClip = _barCut = null; _barCard = _barFootBox = _barTrophy = null; _barOff = _barClose = null; _barKept.Clear();
            _barWords.Clear(); _barFeet.Clear(); _barWordText.Clear(); _barFootText.Clear();
        }

        // ---- FM's own caption for the same news ------------------------------------------------------------------------------------

        private long _barLineSince; private int _barLineKind;
        /// <summary>FM's caption for a change (3) or a card (1), while ours tells the same. Ours can come a little later: FM's is out of sight for the first
        /// seconds already, and comes back when nothing of ours has followed. A yellow card is FM's alone.</summary>
        private bool FmLineForBar(long ms, int kind, bool ours)
        {
            if (kind != _barLineKind) { _barLineKind = kind; _barLineSince = ms; if (kind == 3 && LowOn) LiveMatch.ReadWanted = true; }
            if (!LowOn || kind is not (1 or 3)) return false;
            if (kind == 1) return BarIs("red");
            if (!_subTheirs && !ours) return false;
            return BarIs("sub") || ms - _barLineSince < 3500 || _barNow?.Kind == "sub" || _barQueue.Exists(b => b.Kind == "sub");
        }

        // ---- 배치 바꾸기 ---------------------------------------------------------------------------------------------------------

        private Rect BarFirst(string kind, float w, float h, InFmMover mover) { var at = BarSeat(kind, w, h, 0f, out _); return new Rect(at.x, at.y, at.width * mover.R3Zoom, at.height * mover.R3Zoom); }
    }
}
