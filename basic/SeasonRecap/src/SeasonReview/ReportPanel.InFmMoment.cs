using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // momentfx-v1 (jacob 12-22 "ㅇㅇ 다만들어바" + "나오는 타이밍도 잘 만들어" + "연장이나 승부차기같은 변수도생각하고" + "1,2차전있는경우도생각하고"):
    // the win, title/promotion, MOM and save scenes bought in the coin shop, played over FM (where and how big: ReportPanel.InFmMomentBand.cs).
    // Win, title and MOM: the page decides (live/mod-moment.js) and posts one scene. Save (penalties only): the page only says which scene is worn and who
    // our keeper is; FM's own commentary line starts it. Nothing worn = no document, no pictures, no walk through FM's screens.
    // One thing at a time: a goal plate always comes first and a scene starts .6 s after it has gone.
    internal sealed partial class ReportPanel
    {
        private const int MomentTurnBytes = 1_200_000, MomentTurnCount = 10, MomentTurnBoxes = 30;
        private const double MomentAfterGoal = .6, MomentGap = .5, SaveAgain = 8;

        private sealed class MomentBox
        {
            internal MomentArt.Node Node; internal LabPart Outer, Inner; internal string When;   // When: decided at the start, for a scene kept ready
            internal bool Off;
        }

        private sealed partial class MomentView
        {
            internal InFmMomentStore.Play Play; internal bool Save;
            internal MomentArt Art;
            internal readonly ConcurrentQueue<(string Key, int W, int H, byte[] Rgba)> Painted = new();
            internal readonly CancellationTokenSource Stop = new();
            internal Task Work; internal int Held;   // bytes painted and not yet uploaded
            internal readonly Dictionary<string, Texture2D> Pictures = new();
            internal readonly Dictionary<string, (int W, int H)> Sizes = new();
            internal readonly List<MomentBox> Boxes = new();
            internal IEnumerator<int> Building;
            internal GameObject Host; internal PanelSettings Own; internal VisualElement Root; internal LabPart Stage;
            internal bool Ready, Playing, English; internal HashSet<string> Marks; internal string Keeper;
            internal float U, PanelW, PanelH; internal DateTime Asked, Began;
        }

        private MomentView _moment, _momentSave;
        private DateTime _momentTick = DateTime.MinValue, _momentGoalAt = DateTime.MinValue,
            _momentEndAt = DateTime.MinValue, _momentSaveAt = DateTime.MinValue;
        private bool _momentBroken; private int _momentErrors;
        private InFmMomentStore.Armed _momentArmed;

        private bool IsInFmMomentShowing => _moment is { Playing: true } || _momentSave?.Playing == true || _boards?.Host != null;

        // Every frame. Two reads of plain fields when nothing is worn.
        private void TickInFmMoment()
        {
            var armed = InFmMomentStore.Save;
            if (_moment == null && _momentSave == null && armed == null && _boards == null && InFmMomentStore.Count == 0 && InFmMomentStore.Wall == null) return;
            if (armed != null && InFmCfg.MomentIsOff("save")) armed = null;
            if (_momentBroken) { InFmMomentStore.Clear(); return; }
            var now = DateTime.UtcNow;
            try
            {
                // An FM screen stood in front: the clocks skip that time.
                double gone = _momentTick == DateTime.MinValue ? 0 : (now - _momentTick).TotalSeconds;
                if (gone > .4) foreach (var v in new[] { _moment, _momentSave })
                    if (v != null) { v.Began = v.Began.AddSeconds(gone); v.Asked = v.Asked.AddSeconds(gone); if (v.Playing && v.AwayAt == DateTime.MinValue) SetScorerDisplay(v.Root, true); }
                _momentTick = now;
                bool goal = IsInFmGoalShowing;
                if (goal) _momentGoalAt = now;
                TickMomentSave(now, armed, goal);
                TickMomentShow(now, goal);
                TickBoards(now);
            }
            catch (Exception e)
            {
                _momentBroken = ++_momentErrors >= 3;   // one bad scene is skipped, a third error ends it for this session
                try { Plugin.L.LogWarning("[moment] " + (_moment?.Play.Id ?? _momentSave?.Play.Id) + (_momentBroken ? " off for this session: " : " skipped: ") + e.GetBaseException().Message); } catch (Exception) { }
                HideInFmMoment("error");
            }
        }

        private void HideInFmMoment(string why)
        {
            if (_moment != null || _momentSave != null) try { Plugin.L.LogInfo("[moment] removed (" + why + ")."); } catch (Exception) { }
            DropMoment(ref _moment); DropMoment(ref _momentSave); DropBoards();
            _momentCom = null; StopMomentFind();
        }

        // FM's tactics screen or a dialog is in front: a save is out of sight and goes on afterwards. A win, title or MOM of a match is over with
        // it: it used to wait here and came up minutes later over another screen (moment-here-v1).
        private void MomentAside()
        {
            if (!MomentTalk)
            {
                if (_moment != null && !MomentFree(_moment) && (_moment.Playing || !_moment.Hangs)) { Plugin.L.LogInfo("[moment] " + _moment.Kind + " dropped: another FM screen opened"); EndMoment(DateTime.UtcNow); }
                InFmMomentStore.ClearMatch();
            }
            if (!MomentTalk) foreach (var v in new[] { _moment, _momentSave }) if (v?.Playing == true) SetScorerDisplay(v.Root, false);
            _momentCom = null; StopMomentFind();
        }

        private void DropMoment(ref MomentView view)
        {
            var v = view; view = null;
            if (v == null) return;
            v.Stop.Cancel();
            if (v.Mate != null) { var mate = v.Mate; v.Mate = null; DropMoment(ref mate); }
            try { FreeMoment(v); if (v.Hover != null) _hovSets.Remove(v.Hover); } catch (Exception) { }
            try { v.Building?.Dispose(); } catch (Exception) { }
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Own != null) UnityEngine.Object.Destroy(v.Own); } catch (Exception) { }
            foreach (var picture in v.Pictures.Values) { var one = picture; DropBandTexture(ref one); }
            v.Pictures.Clear(); v.Boxes.Clear();
        }

        // ---- win, title, MOM ---------------------------------------------------------------------------------------------------

        private void TickMomentShow(DateTime now, bool goal)
        {
            var v = _moment;
            if (v == null)
            {
                if (InFmMomentStore.Count == 0 || _open || R3KickHold()) return;
                var play = InFmMomentStore.Take();
                if (play == null) return;
                if (!MomentWanted(play, now)) return;
                _moment = StartMoment(play, false, now);
                return;
            }
            if (!v.Playing && v.Hangs && InFmMomentStore.Count > 0 && JoinWaiting(v, now)) return;
            if (!v.Playing && MomentTooLate(v)) { Plugin.L.LogInfo("[moment] " + v.Kind + " dropped: the match was left (" + v.Play.Age.ToString("0") + " s)"); EndMoment(now); return; }
            if (!v.Ready)
            {
                if ((now - v.Asked).TotalSeconds > 20) { Plugin.L.LogWarning("[moment] " + v.Play.Id + " was not ready in time"); DropMoment(ref _moment); return; }
                PrepareMoment(v);
                return;
            }
            if (!MateSettled(v, now)) return;
            if (!v.Playing)
            {
                if (!v.Hangs && (now - v.Asked).TotalSeconds > 60) { EndMoment(now); return; }   // the moment has passed
                if (goal || _open || _cast is CastFilm || !MomentHere(v) || _momentSave?.Playing == true || LiveMatch.MatchNow?.replay == "True" ||
                    _ifDelay > 0 && _ifDelay <= 30 && v.Play.Age < _ifDelay ||   // the user's own spoiler delay for goals holds here too
                    (now - _momentGoalAt).TotalSeconds < MomentAfterGoal || (now - _momentEndAt).TotalSeconds < MomentGap) return;
                BeginMoment(v, now);
            }
            double age = (now - v.Began).TotalSeconds;
            if (MindMoment(v) || TickWall(v, now)) return;
            if (MomentGone(v, now)) { Plugin.L.LogInfo("[moment] " + v.Kind + " ended: the match was left"); EndMoment(now); return; }
            if (_open || age >= v.Length) { MomentGoneLine(v, age); EndMoment(now); return; }
            if (goal)
            {
                // A late goal's plate after all: it goes first. A scene barely begun starts over, one mostly seen ends here.
                if (age < v.Length * .5) { FreeMoment(v); SetScorerDisplay(v.Root, false); v.Playing = false; v.Asked = now; }
                else EndMoment(now);
                return;
            }
            PoseMoment(v, (float)age);
        }

        // Something else of the match while the win or the MOM waits for the team talk: the two hang together, a title goes first and alone.
        private bool JoinWaiting(MomentView v, DateTime now)
        {
            var more = InFmMomentStore.Take();
            if (more == null || !MomentWanted(more, now)) return false;
            if (more.Hero && v.Kind == "win" && !v.Play.Hero) more.With ??= v.Play.With;   // wall-title-v1: the title's poster in place of the plain win
            else if (v.Play.Hero && InFmMomentStore.KindOf(more.Key) is "win" or "big" && !more.Key.StartsWith("s|", StringComparison.Ordinal)) return true;
            else if (InFmMomentStore.KindOf(more.Key) is not ("win" or "big" or "mom") || more.Key.StartsWith("s|", StringComparison.Ordinal)) InFmMomentStore.Back(v.Play);   // it hangs after that one has played
            if (v.Kind == "mom" && InFmMomentStore.KindOf(more.Key) == "win") more.With ??= v.Play;
            if (InFmMomentStore.KindOf(more.Key) == "mom" && v.Fills)
            {
                if (v.Play.With != null) return false;
                foreach (var twice in new[] { "mom", "rate", "stats" }) { v.Play.Text.Remove(twice); v.Play.Marks.Remove(twice); }
                v.Play.With = more; more = v.Play;
            }
            DropMoment(ref _moment);
            _moment = StartMoment(more, false, now);
            return true;
        }

        private bool MomentWanted(InFmMomentStore.Play play, DateTime now)
        {
            if (!MomentArt.Exists(play.Id)) { Plugin.L.LogWarning("[moment] no scene " + play.Id); return false; }
            return now >= _momentShutUntil && !InFmCfg.MomentIsOff(InFmMomentStore.SwitchOf(play.Key));
        }

        private void MomentGoneLine(MomentView v, double age) { try { Plugin.L.LogInfo(FormattableString.Invariant($"[moment] {v.Kind} gone · after {age:0.0} of {v.Length:0.0} s{(_open ? " · the recap was opened" : "")}")); } catch (Exception) { } }
        private void EndMoment(DateTime now) { _momentEndAt = now; DropMoment(ref _moment); }

        // ---- save --------------------------------------------------------------------------------------------------------------

        // Kept ready while the match is live, because a save has to be on screen within the second.
        private void TickMomentSave(DateTime now, InFmMomentStore.Armed armed, bool goal)
        {
            var match = LiveMatch.MatchNow; var v = _momentSave;
            if (armed == null || match == null)
            {
                if (v != null && !v.Playing) { DropMoment(ref _momentSave); _momentCom = null; StopMomentFind(); }
                _momentArmed = armed;
                if (v?.Playing != true) return;
            }
            else if (v == null || !v.Playing && (_momentArmed?.Id != armed.Id || _momentArmed?.Club != armed.Club || !ReferenceEquals(_momentArmed?.Face, armed.Face) || v.English != SceneWords.English))
            {
                _momentArmed = armed;
                if (goal || _moment != null || R3KickHold()) return;
                DropMoment(ref _momentSave);
                if (!MomentArt.Exists(armed.Id)) { InFmMomentStore.Clear(); return; }
                var play = new InFmMomentStore.Play { Id = armed.Id, Club = armed.Club };
                play.Text["gk"] = armed.Keeper[^1]; play.Marks.Add("gk");
                if (armed.Face != null) { play.Pictures["p"] = armed.Face; play.Marks.Add("face"); }
                _momentSave = StartMoment(play, true, now, armed.Keeper[^1]);
                return;
            }
            if (armed != null) _momentArmed = armed;
            CountSaves(now, match);
            if (!v.Ready) { if (!goal) PrepareMoment(v); return; }
            if (v.Playing)
            {
                double age = (now - v.Began).TotalSeconds;
                if (MindMoment(v)) return;
                if (goal || _open || age >= v.Length) { MomentGoneLine(v, age); v.Playing = false; FreeMoment(v); SetScorerDisplay(v.Root, false); _momentEndAt = now; return; }
                PoseMoment(v, (float)age);
                return;
            }
            if (!HeardSave(now, armed, match) || !PenaltyNow(now, match) || goal || _open || !Calm(now, CalmShort) || _moment?.Playing == true || match.replay == "True" || _momentCount.GoalNear(Seconds(now)) ||
                (now - _momentGoalAt).TotalSeconds < MomentAfterGoal || (now - _momentEndAt).TotalSeconds < MomentGap || (now - _momentSaveAt).TotalSeconds < SaveAgain) return;
            _momentSaveAt = now; _momentCount.Shown(Seconds(now), _momentCounted); _momentSpot.Over(Seconds(now));
            Plugin.L.LogInfo("[moment] save scene for: " + (_momentCounted ? "the count, after " + _momentBusyLine : _momentLine));
            v.Marks.Add("pk");
            foreach (var box in v.Boxes) if (box.When != null) { box.Off = !MomentArt.Wanted(box.When, v.Marks); SetScorerDisplay(box.Outer.Box, !box.Off); }
            BeginMoment(v, now);
        }

        private readonly PenaltyWatch _momentSpot = new();
        private bool PenaltyNow(DateTime now, LiveMatch.Detail match) => _momentSpot.Open(Seconds(now)) || IsShootoutPeriod(match.period);
        /// <summary>save-pen-v1: the ball lies on the penalty spot (the places the match graphics have read anyway).</summary>
        private void NoteMomentSpot(DateTime now)
        {
            if (_momentArmed == null || CastPlay.Spot(_castFeed.Ring) is not { } pen) return;
            if (pen.Ours) _momentSpot.Over(Seconds(now)); else _momentSpot.Foe(Seconds(now));
        }

        private static bool IsShootoutPeriod(string p) => p != null &&
            (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.Contains("승부차기"));

        // ---- FM's commentary line (read only) ----------------------------------------------------------------------------------

        private VisualElement _momentCom; private DateTime _momentComAt = DateTime.MinValue, _momentFindAt = DateTime.MinValue, _momentShotAt = DateTime.MinValue;
        private string _momentLine = ""; private IEnumerator<bool> _momentFind; private int _momentSaves, _momentMisses;
        private readonly Stack<VisualElement> _momentLabels = new(40);

        private bool HeardSave(DateTime now, InFmMomentStore.Armed armed, LiveMatch.Detail match)
        {
            if (now < _momentComAt || armed == null) { StepMomentFind(); return _momentCounted = armed != null && _momentCount.Due(Seconds(now)); }
            _momentCounted = false;
            _momentComAt = now.AddMilliseconds(250);   // FM changes the line every half second when it plays fast
            if (IsHalfTimePeriod(match.period) || IsFullTimePeriod(match.period)) return false;
            // The bar search may already hold it. FM builds a new line after a highlight or the break, so a dead one never hides the living one.
            var com = ComThere(_momentCom) ? _momentCom : ComThere(_fbCom) ? _fbCom : null;
            if (com == null)
            {
                _momentCom = null;
                if (_momentFind == null && now >= _momentFindAt)
                {
                    _momentFindAt = now.AddSeconds(_momentMisses < 6 ? 3 : 10);
                    _momentFind = FindMomentCom().GetEnumerator();
                }
                return false;
            }
            Span<char> buffer = stackalloc char[200];
            int length = 0, seen = 0;
            try
            {
                _momentLabels.Push(com);
                while (_momentLabels.Count > 0 && seen++ < 40)
                {
                    var el = _momentLabels.Pop();
                    var label = el.TryCast<TextElement>()?.text;
                    if (!string.IsNullOrWhiteSpace(label) && length < buffer.Length - 3)
                    {
                        if (length > 0) { " | ".AsSpan().CopyTo(buffer.Slice(length)); length += 3; }
                        int take = Math.Min(label.Length, buffer.Length - length);
                        label.AsSpan(0, take).CopyTo(buffer.Slice(length)); length += take;
                    }
                    for (int i = el.childCount - 1; i >= 0; i--) _momentLabels.Push(el[i]);
                }
            }
            finally { _momentLabels.Clear(); }
            if (buffer.Slice(0, length).SequenceEqual(_momentLine.AsSpan())) return false;
            string old = _momentLine, line = _momentLine = new string(buffer.Slice(0, length));
            _momentSpot.Line(line, Seconds(now));
            if (old.Length > 0 && line.Contains(old, StringComparison.Ordinal) && SaveLine.By(old, armed.Keeper)) return false;
            bool save = SaveLine.By(line, armed.Keeper), held = !save && (now - _momentShotAt).TotalSeconds < 5 && SaveLine.Holds(line, armed.Keeper);
            // Every line with our keeper in it, so a wording that is still missing can be read from the log.
            if (_momentSaves < 200 && SaveLine.Mentions(line, armed.Keeper)) { _momentSaves++; Plugin.L.LogInfo("[moment] keeper" + (save ? " save" : held ? " held a shot" : "") + ": " + line); }
            if (SaveLine.Busy(line, armed.Keeper)) { _momentCount.Line(Seconds(now)); _momentBusyLine = line; }
            int shot = save || held ? -1 : SaveLine.ShotNews(line);
            if (shot != 0) _momentShotAt = shot > 0 ? now : DateTime.MinValue;
            return save || held;
        }

        private readonly SaveCount _momentCount = new(); private DateTime _momentCountAt = DateTime.MinValue; private bool _momentCounted; private string _momentBusyLine; private int _momentTheirs;
        private static double Seconds(DateTime at) => at.Ticks / (double)TimeSpan.TicksPerSecond;

        // FM's running totals as the one-second read already has them; no read of its own.
        private void CountSaves(DateTime now, LiveMatch.Detail match)
        {
            if (match == null || now < _momentCountAt) return;
            _momentCountAt = now.AddMilliseconds(250);
            if (match.replay == "True") return;   // a replay may show an earlier score
            var shots = LiveMatch.ReadStat(match.hStats, match.aStats, "ShotsOnTarget");
            if (!(match.mineHome ? shots.HasAway : shots.HasHome) || !int.TryParse(match.mineHome ? match.@as : match.hs, out int goals)) return;
            if (goals > _momentTheirs) _momentSpot.Over(Seconds(now));
            _momentTheirs = goals;
            int onTarget = (int)(match.mineHome ? shots.Away : shots.Home);
            if (_momentCount.Read(match.date + "|" + match.home + "|" + match.away, onTarget, goals, Seconds(now)))
                Plugin.L.LogInfo("[moment] shots on target against us " + onTarget + ", goals " + goals + " at " + match.time);
        }

        private static bool ComThere(VisualElement com) { try { return com != null && com.panel != null && com.worldBound.height > 1f; } catch (Exception) { return false; } }

        private void StopMomentFind() { try { _momentFind?.Dispose(); } catch (Exception) { } _momentFind = null; }

        private void StepMomentFind()
        {
            if (_momentFind == null) return;
            try { for (int i = 0; i < 60; i++) if (!_momentFind.MoveNext()) { StopMomentFind(); if (_momentCom == null) _momentMisses++; else _momentMisses = 0; return; } }
            catch (Exception) { StopMomentFind(); _momentMisses++; }   // FM replaced the screen half way: looked for again later
        }

        private IEnumerable<bool> FindMomentCom()
        {
            var all = PanelWatch.RecentPanelDocuments() ?? UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) yield break;
            yield return false;
            var queue = new Queue<VisualElement>(128);
            int visited = 0;
            foreach (var one in all)
            {
                var doc = one?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled || (doc.gameObject?.name ?? "").StartsWith(OwnName, StringComparison.Ordinal)) continue;
                var root = doc.rootVisualElement;
                if (root == null || root.worldBound.width < 100f) continue;
                queue.Enqueue(root);
                while (queue.Count > 0 && visited < 8000)
                {
                    var el = queue.Dequeue(); visited++;
                    if (el.name == "CommentaryBar") { if (ComThere(el)) { _momentCom = el; yield break; } continue; }   // an old screen's line may still be around
                    var children = el.hierarchy;
                    for (int i = 0, n = Math.Min(120, children.childCount); i < n; i++) queue.Enqueue(children.ElementAt(i));
                    yield return false;
                }
                queue.Clear();
            }
        }

        // ---- getting ready -----------------------------------------------------------------------------------------------------

        private MomentView StartMoment(InFmMomentStore.Play play, bool save, DateTime now, string keeper = null)
        {
            LivePictureDecoder();
            var v = new MomentView { Play = play, Save = save, Asked = now, Marks = new HashSet<string>(play.Marks), English = SceneWords.English, Kind = MomentKind(play, save), Keeper = keeper };
            v.Title = v.Kind == "cup" || play.Key?.StartsWith("s|", StringComparison.Ordinal) == true;
            if (play.With != null && v.Fills && MomentArt.Exists(play.With.Id))
            {
                play.With.Marks.Add("half");
                v.Mate = StartMoment(play.With, false, now);
                v.Mate.Beside = v.Mate.Half = true;
            }
            if (v.English)   // scene-lang-v1: the art has its English letters under the mark "en"; the page sends its lines in Korean
            {
                v.Marks.Add("en");
                foreach (var key in play.Text.Keys.ToArray()) play.Text[key] = SceneWords.En(play.Text[key]);
            }
            int club = v.Ink = MomentClub(play.Club, play.Id);
            var stop = v.Stop.Token; string comp = CompMark.Now;
            v.Work = Task.Run(() =>   // System and Core only on this worker
            {
                var art = MomentArt.Load(play.Id);
                // comp-mark-v1: a save, or a scene the page sent without the logo; and never another competition's beside a set's own name
                if (!CompMark.Fits(play.Id[..^1], play.Text.TryGetValue("comp", out var said) ? said : comp)) { play.Pictures.Remove("l"); v.Marks.Remove("logo"); }
                else if (art.Uses("l") && !play.Pictures.ContainsKey("l") && CompMark.File(v.Kind == "cup" ? null : comp) is { } logo) { play.Pictures["l"] = logo; v.Marks.Add("logo"); }
                void Give((string Key, int W, int H, byte[] Rgba) one)
                {
                    while (Volatile.Read(ref v.Held) > 4_000_000) { if (stop.IsCancellationRequested) return; Thread.Sleep(4); }
                    Interlocked.Add(ref v.Held, one.Rgba.Length);
                    v.Painted.Enqueue(one);
                }
                foreach (var (name, bytes) in play.Pictures)
                {
                    try { var p = ArtworkPixels.Decode(new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes)), 320); MomentArt.Bleed(p.Rgba, p.Width, p.Height); Give(("@" + name, p.Width, p.Height, p.Rgba)); }
                    catch (Exception) { }   // a scene without that crest is still a scene
                }
                if (!save && v.Hangs && !play.Marks.Contains("half") && GoalPhotos.Read(GoalPhotos.Best(GoalPhotos.Lost(play.Numbers))) is { } shot)   // goal-photo-v1: hangs under the win on the dressing-room wall
                    try { var p = ArtworkPixels.Decode(new ArtworkImage("image/jpeg", new Lazy<byte[]>(() => shot)), 704); Give(("@photo", p.Width, p.Height, p.Rgba)); }
                    catch (Exception) { }
                var kinds = v.Kind == "mom" && !v.Marks.Contains("half") ? new[] { new HashSet<string>(v.Marks), new HashSet<string>(v.Marks) { "half" } }   // for the dressing-room wall
                    : save || v.Fills ? new[] { new HashSet<string>(v.Marks), new HashSet<string>(v.Marks) { save ? "pk" : "wide" }, new HashSet<string>(v.Marks) { save ? "pk" : "wide", save ? "pk" : "half" } } : new[] { v.Marks };
                var done = new HashSet<string>();
                if (!play.Hero) foreach (var marks in kinds)   // that poster is letters and pictures only
                    foreach (var one in art.Paint(marks, play.Numbers, club)) { if (stop.IsCancellationRequested) return; if (done.Add(one.Key)) Give(one); }
                v.Art = art;
            }, stop);
            return v;
        }

        // The same rule as the goal scenes: the colour is brought down until white letters read on it, and a white or grey club gets our red.
        private int MomentClub(int club, string scene = null)
        {
            var c = club >= 0 ? (Color)Pc((byte)(club >> 16), (byte)(club >> 8), (byte)club) : TryGetOurClubColor() ?? Pc(213, 18, 46);
            if (scene?.StartsWith("knit", StringComparison.Ordinal) == true) return CompArt.Yarn(BandRgb(c));
            float top = Mathf.Max(c.r, Mathf.Max(c.g, c.b)), low = Mathf.Min(c.r, Mathf.Min(c.g, c.b));
            if (top - low < .12f && top > .35f) c = Pc(213, 18, 46);
            else if (c.r > .7f && c.g > c.r * .6f && c.b < c.g * .6f) c.g *= .72f;
            return BandRgb(DarkenForContrast(c, .25f));
        }

        private void PrepareMoment(MomentView v)
        {
            for (int count = 0, bytes = 0; count < MomentTurnCount && bytes < MomentTurnBytes && v.Painted.TryDequeue(out var one); count++)
            {
                Interlocked.Add(ref v.Held, -one.Rgba.Length);
                v.Pictures[one.Key] = BakeLabPixels(one.W, one.H, one.Rgba) ?? throw new Exception("no texture");
                v.Sizes[one.Key] = (one.W, one.H);
                bytes += one.Rgba.Length;
            }
            if (!v.Work.IsCompleted || !v.Painted.IsEmpty) return;
            if (!v.Work.IsCompletedSuccessfully) throw v.Work.Exception ?? new Exception("painting stopped");
            v.Building ??= (v.Beside ? BuildMate(v) : BuildMoment(v)).GetEnumerator();
            for (int i = 0; i < MomentTurnBoxes; i++)
                if (!v.Building.MoveNext()) { v.Building = null; v.Ready = true; if (!v.Beside) PlaceMoment(v); return; }
        }

        // The MOM's half of the frame: its box is already there, beside the win's.
        private IEnumerable<int> BuildMate(MomentView v)
        {
            v.Stage = LabBox(v.Clip);
            foreach (int step in BuildMoment(v, v.Art.Nodes, v.Stage.Box)) yield return step;
        }

        // The win is ready first. A MOM that is late or broken stays away and the win fills the window by itself.
        private bool MateSettled(MomentView v, DateTime now)
        {
            if (v.Mate == null || v.Mate.Ready) return true;
            string why = (now - v.Asked).TotalSeconds > MateWait ? "late" : null;
            if (why == null) try { PrepareMoment(v.Mate); return false; } catch (Exception e) { why = e.GetBaseException().Message; }
            Plugin.L.LogWarning("[moment] the win goes without its MOM: " + why);
            var mate = v.Mate; v.Mate = null; DropMoment(ref mate);
            return true;
        }

        private IEnumerable<int> BuildMoment(MomentView v)
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmMoment", v.Save ? 2.55f : 2.8f, out var own);
            v.Host = host; v.Own = own; root.pickingMode = PickingMode.Ignore;
            v.Root = BandBox(root);
            BuildMomentFrame(v);
            v.Stage = LabBox(v.Clip);
            SetScorerDisplay(v.Root, false);
            for (int i = 0; i < MomentTurnBoxes; i++) yield return 0;   // the document has this turn to itself
            if (v.Play.Hero) yield break;
            foreach (int step in BuildMoment(v, v.Art.Nodes, v.Stage.Box)) yield return step;
        }

        private IEnumerable<int> BuildMoment(MomentView v, MomentArt.Node[] nodes, VisualElement parent)
        {
            foreach (var n in nodes)
            {
                bool later = v.Save && n.When is "pk" or "!pk" || v.Turns && n.When is "wide" or "!wide" or "half" or "!half";
                if (!later && !MomentArt.Wanted(n.When, v.Marks)) continue;
                if (n.Kind == 'c' && !v.Pictures.ContainsKey("@" + n.Value) || n.Kind == 'n' && !v.Play.Numbers.ContainsKey(n.Value) ||
                    n.Kind == 't' && !v.Play.Text.ContainsKey(n.Value)) continue;
                var box = new MomentBox { Node = n, Outer = LabBox(parent), When = later ? n.When : null };
                if (n.Shear != null) box.Inner = LabBox(box.Outer.Box);   // a waving cloth needs a second turn inside
                var face = (box.Inner ?? box.Outer).Box;
                if (n.Kind == 's') SetPicture(face, v.Pictures[MomentArt.PictureKey(n)]);
                else if (n.Kind == 'c') SetPicture(BandBox(face), v.Pictures["@" + n.Value]);
                else if (n.Kind == 'n')
                {
                    string figure = v.Play.Numbers[n.Value];
                    for (int i = 0; i < figure.Length; i++)
                        if (v.Art.Digit(n, figure, i, out var key, out _, out _, out _, out _)) SetPicture(BandBox(face), v.Pictures[key]);
                }
                else if (n.Kind == 't')
                {
                    var label = BandLabel(face, Pc((byte)(n.Ink >> 16), (byte)(n.Ink >> 8), (byte)n.Ink),
                        n.Align == "l" ? TextAnchor.MiddleLeft : n.Align == "r" ? TextAnchor.MiddleRight : TextAnchor.MiddleCenter);
                    label.text = v.Play.Text[n.Value];
                }
                else if (n.Kind == 'x' && _clip) face.style.overflow = _hidden;
                v.Boxes.Add(box);
                yield return 0;
                if (n.Children != null) foreach (int step in BuildMoment(v, n.Children, face)) yield return step;
            }
        }

        // The scene keeps its own 16:9 shape in any frame; only the full layers (night, rays) reach its edges.
        private static void PlaceMomentArt(MomentView v, float u, float w, float h, bool foot)
        {
            float left = (w - MomentArt.Width * u) / 2f, top = foot ? h - MomentArt.Height * u : (h - MomentArt.Height * u) / 2f;
            v.U = u;
            BandRect(v.Stage.Box, left, top, MomentArt.Width * u, MomentArt.Height * u);
            foreach (var box in v.Boxes)
            {
                var n = box.Node;
                float bw = n.W * u, bh = n.H * u;
                if (n.Kind == 'n') { BandRect(box.Outer.Box, n.X * u, n.Y * u, 0, 0); }
                else if (n.Full) { n.X = -left / u; n.Y = -top / u; n.W = w / u; n.H = h / u; n.PivotX = n.X + n.W / 2f; n.PivotY = n.Y + n.H / 2f; bw = w; bh = h; BandRect(box.Outer.Box, -left, -top, w, h); }
                else BandRect(box.Outer.Box, n.X * u, n.Y * u, bw, bh);
                if (box.Inner != null) BandRect(box.Inner.Box, 0, 0, bw, bh);
                var face = (box.Inner ?? box.Outer).Box;
                if (n.Kind == 'c')
                {
                    var (pw, ph) = v.Sizes["@" + n.Value]; float q = Mathf.Min(bw / pw, bh / ph);
                    BandRect(face[0], (bw - pw * q) / 2f, (bh - ph * q) / 2f, pw * q, ph * q);
                }
                else if (n.Kind == 'n')
                {
                    string figure = v.Play.Numbers[n.Value];
                    for (int i = 0, at = 0; i < figure.Length; i++)
                        if (v.Art.Digit(n, figure, i, out _, out float x, out float y, out float dw, out float dh)) BandRect(face[at++], x * u, y * u, dw * u, dh * u);
                }
                else if (n.Kind == 't')
                {
                    // FM's letters are a little wider than the shop's: .96 leaves room, and the box may stand over by a letter on each side.
                    // Letters that begin or end at an edge have that room on their free side (a season was cut to "2031/…", jacob 12-26).
                    float size = Mathf.Min(n.Font, n.W * .96f / MomentArt.Em(v.Play.Text[n.Value])) * u, before = n.Align == "l" ? 0f : size, after = n.Align == "r" ? 0f : size;
                    BandRect(face[0], -before, bh / 2f - size, bw + before + after, size * 2f);
                    face[0].style.fontSize = new StyleLength(size);
                }
            }
        }

        private void BeginMoment(MomentView v, DateTime now)
        {
            if (MomentTalk && !v.Hangs) v.Talk = true;
            PlaceMoment(v);   // the size chosen, the chat window and FM's screen may have changed since it was painted
            v.Began = now; v.Playing = true; _momentCloseAsk = _momentOffAsk = false;
            if (!v.Hangs)   // those go straight to the wall
            {
                HoldMoment(v);
                PoseMoment(v, 0f);
                SetScorerDisplay(v.Root, true);
            }
            Plugin.L.LogInfo("[moment] " + v.Play.Id + (v.Paired ? " + " + v.Mate.Play.Id : "") + (v.Save ? "" : " · " + v.Play.Key) + " · " + v.Kind + " " + v.Form + " · " + v.Boxes.Count + " boxes, " + v.Pictures.Count + " pictures, ready in " +
                (now - v.Asked).TotalSeconds.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + " s");
        }

        private void PoseMoment(MomentView v, float seconds)
        {
            PoseMomentCard(v, seconds);
            if (v.Paired) PoseMomentArt(v.Mate, seconds);
            PoseMomentArt(v, seconds);
        }

        private static void PoseMomentArt(MomentView v, float seconds)
        {
            float u = v.U;
            foreach (var box in v.Boxes)
            {
                if (box.Off) continue;
                var pose = MomentArt.At(box.Node, seconds, v.Wide, v.Half);
                if (pose.Opacity <= 0f) { box.Outer.Hide(); continue; }
                MomentArt.Box(box.Node, pose, out float x, out float y, out float turn, out float sx, out float sy, out float inner);
                box.Outer.Pose(x * u, y * u, pose.Opacity, sx, turn * Mathf.Rad2Deg, sy);
                box.Inner?.Pose(0f, 0f, 1f, 1f, inner * Mathf.Rad2Deg);
            }
        }

        private static bool _momentDecoder;
        // The picture reader is loaded once, on FM's own thread, before the first worker needs it.
        private static void LivePictureDecoder()
        {
            if (_momentDecoder) return;
            _momentDecoder = true;
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { }
        }
    }
}
