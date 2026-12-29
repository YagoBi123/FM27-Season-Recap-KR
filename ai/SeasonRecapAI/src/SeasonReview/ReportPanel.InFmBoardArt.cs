using System;
using System.Collections.Generic;
using System.Globalization;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // fm-board-v1 (jacob 12-23 '경기흐름 정보판', '애니메이션같은것도 같이'): information cards drawn like the web board, inside FM.
    // BoardArt paints a card on a worker; this file puts the picture, the club panel and the moving parts on screen.
    // The same view serves every card BoardArt knows, fed by the Yagobi page or by the plugin itself; ReportPanel.InFmBoardCards.cs chooses the card.
    internal sealed partial class ReportPanel
    {
        private const float ArtLeast = 440f;   // narrower boards keep the plain card, whose letters are larger

        private sealed class ArtPart
        {
            internal LabPart Pose, Sheet;   // Sheet: the strip of digits (or of ring pictures) behind this part's window
            internal string Id; internal BoardArt.Part Part;
            internal string FaceOf; internal bool Drawn, Bare; internal float Born;   // Born: seconds of the card at which this part joined it
        }

        private sealed class ArtBoard
        {
            internal LabPart Root, Panel, Crest, Water, Photo, StillPose;
            internal BoardRun Run;
            internal BoardArt.History History;
            internal BoardArt.Part[] FixedParts;
            internal string League;
            internal bool Interrupted, Quiet;
            internal VisualElement Under, Still, Minute;   // Under: the picture of the card before, while the new one fades in over it
            internal readonly List<ArtPart> Parts = new();
            internal int Used;
            internal Texture2D StillTex, MinuteTex;
            internal readonly Texture2D[] Set = new Texture2D[(int)Shared.Count];
            internal readonly Dictionary<string, Texture2D> Own = new(StringComparer.Ordinal);   // "club:" badges and the "photo:" of the panel; null = looked for in vain
            internal readonly Dictionary<string, Texture2D> Sheets = new(StringComparer.Ordinal);   // strips of digits and of ring pictures, by scale and SheetKey
            internal Task<(string Key, ArtworkPixels Pixels)> OwnJob;
            internal readonly Texture2D[] CrestTex = new Texture2D[2];          // ours, theirs
            internal bool TheirBadge;                                           // the scorer card after an own goal of theirs
            internal readonly Color[] Club = new Color[2];
            internal Task<BoardArt> Loading; internal BoardArt Art;
            internal Task<BoardPaint> Job;
            internal readonly Dictionary<byte[], Texture2D> Raised = new();   // textures of a finished job that are not all there yet (art-spread-v1)
            internal Task<ArtworkPixels[]> CrestJob; internal string CrestMatch;
            internal string Stamp, SetStamp, MinuteText, Key, Broken, PhotoOf, PhotoKey; internal BoardArt.Tone PhotoTone;
            internal BoardArt.Card Card, Worn; internal BoardModel From; internal string CardStamp; internal int PlainNotes;   // the card made last, and what it was made from
            internal float K, Zoom, MinuteWide;   // K: panel units a board unit takes on the screen, the card's zoom counted in
            internal bool Dressed, Themed, Turning, Tall;   // Tall: on the plate shared with the 비서 (board-tall-v1)
            internal bool On, Settled, Leaving, Said;
            internal DateTime ShownAt, LeftAt, Asked, EnteredAt;
        }

        private sealed class BoardPaint
        {
            internal string Stamp, SetStamp, MinuteText;
            internal float Scale;
            internal BoardArt.Picture Still, Minute, Prior;
            internal BoardArt.Picture[] Set;
            internal Dictionary<string, BoardArt.Picture> Sheets;
            internal BoardArt.Part[] Parts;
            internal BoardArt.ChangeSet Changes;
        }

        private enum Shared { Panel, Ball, Ours, Theirs, Bar, Man, Booking, Back, Plain, Cover, Mark, Count }
        private ArtBoard _artBoard;
        private readonly FlowBook _flowBook = new();
        private BoardModel _boardFlow;

        private void MakeArtBoard(VisualElement card)
        {
            ReleaseArtBoard();
            var a = _artBoard = new ArtBoard(); _joinLaid = -1f;
            a.Root = LabBox(card);
            a.Root.Box.style.position = Position.Relative;
            a.Root.Box.style.flexShrink = 0f;
            a.Root.Box.style.overflow = _hidden;
            a.Under = BandBox(a.Root.Box);
            a.Still = BandBox(a.Root.Box); a.StillPose = new LabPart(a.Still);
            a.Minute = BandBox(a.Still);
            a.Panel = LabBox(a.Root.Box);
            a.Water = LabBox(a.Panel.Box);
            a.Crest = LabBox(a.Panel.Box);
            a.Photo = LabBox(a.Panel.Box);
            DeskShow(a.Root.Box, false);
            a.Loading = ArtLetters();
        }

        // One set of letters for the board and the scorer card; gone when neither is there.
        private Task<BoardArt> _artLetters;
        private Task<BoardArt> ArtLetters() => _artLetters ??= Task.Run(() =>   // System only on this worker
        {
            using var pack = typeof(BoardArt).Assembly.GetManifestResourceStream("SeasonReview.infm.board-letters.bin")
                ?? throw new System.IO.FileNotFoundException("board-letters");
            var art = BoardArt.Load(pack);
            using var figures = typeof(BoardArt).Assembly.GetManifestResourceStream("SeasonReview.infm.board-figures.bin");
            if (figures != null) art.AddFigures(figures);
            return art;
        });

        private void ReleaseArtBoard()
        {
            var a = _artBoard; _artBoard = null;
            if (_artGoal == null && _voice == null) _artLetters = null;
            FreeArt(a);
        }

        // crisp-v1 (jacob 12-24 18:57 KST '오버레이 글씨들이 좀 흐린거같은데'): the pictures were painted for a card of 100 % and stretched by its zoom
        // (정보판 105 %, 비서 95 %), and could lie between two pixels. They are painted and laid out at their real size, the zoom is taken back on
        // the root, and what stands still sits on whole pixels. While a card is pulled its pictures stretch; they are painted anew when it is let go.
        private static float ArtZoom(ArtBoard a, InFmMover mover) =>
            LabPart.Still ? (a.Zoom = 1f) : a.Zoom > 0f && mover.Placing ? a.Zoom : (a.Zoom = Mathf.Max(.01f, mover.R3Zoom));
        /// <summary>The length a picture of it has on the screen, in whole pixels.</summary>
        private static float ArtPx(float units) { float px = PpPanelScale(); return Mathf.Round(units * px) / px; }

        private static void FreeArt(ArtBoard a)
        {
            if (a == null) return;
            a.Run?.Stop();
            foreach (var part in a.Parts) try { part.Pose.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            DropBandTexture(ref a.StillTex); DropBandTexture(ref a.MinuteTex); DropArtSet(a); DropArtOwn(a, null); DropArtSheets(a, false); DropRaised(a);
            for (int i = 0; i < 2; i++) DropBandTexture(ref a.CrestTex[i]);
        }

        private static void DropArtSheets(ArtBoard a, bool keepUsed)
        {
            var used = new HashSet<string>();
            if (keepUsed) for (int i = 0; i < a.Used; i++) if ((BoardArt.SheetKey(a.Parts[i].Part) ?? BoardArt.ShirtKey(a.Parts[i].Part)) is { } key) used.Add(key);
            foreach (string key in new List<string>(a.Sheets.Keys)) { if (used.Contains(key)) continue; var tex = a.Sheets[key]; a.Sheets.Remove(key); DropBandTexture(ref tex); }
        }

        // art-spread-v1: a new size or look brings ten pictures and more, and handing them to the graphics card in one frame was a hitch of 14 to 30 ms at the
        // kick-off and at a new card (PC 12-26). A few go up in each turn; the screen changes once all of them are there.
        private const double RaiseMs = 2.5;
        private bool RaiseArt(ArtBoard a, IEnumerable<BoardArt.Picture> made, DateTime now)
        {
            long start = System.Diagnostics.Stopwatch.GetTimestamp();
            foreach (var one in made)
            {
                if (one.Rgba == null || a.Raised.ContainsKey(one.Rgba)) continue;
                if ((System.Diagnostics.Stopwatch.GetTimestamp() - start) * 1000d / System.Diagnostics.Stopwatch.Frequency > RaiseMs) { _deskNextPaint = now.AddMilliseconds(12); return false; }
                a.Raised[one.Rgba] = ArtTexture(one);
            }
            return true;
        }
        private Texture2D RaisedArt(ArtBoard a, BoardArt.Picture made) => a.Raised.Remove(made.Rgba, out var tex) ? tex : ArtTexture(made);
        private static void DropRaised(ArtBoard a) { foreach (var one in a.Raised.Values) { var tex = one; DropBandTexture(ref tex); } a.Raised.Clear(); }

        private static void DropArtSet(ArtBoard a) { for (int i = 0; i < a.Set.Length; i++) DropBandTexture(ref a.Set[i]); }

        private static void DropArtOwn(ArtBoard a, string keep)
        {
            foreach (string key in new List<string>(a.Own.Keys))
            {
                if (key == keep) continue;
                var tex = a.Own[key]; a.Own.Remove(key); DropBandTexture(ref tex);
            }
        }

        // Fails once, says so once: the plain card stays for the rest of the session.
        private static void FailArtBoard(ArtBoard a, string why)
        {
            if (a.Broken != null) return;
            a.Broken = why; a.Job = null; a.On = false;
            try { a.Run?.Stop(); DropRaised(a); } catch (Exception) { }
            try { DeskShow(a.Root.Box, false); } catch (Exception) { }
            try { Plugin.L.LogWarning("[board-art] off, the plain card stays: " + why); } catch (Exception) { }
        }

        private BoardArt.Tone ArtTone(InFmLook look)
        {
            if (PieceStock("board") && !look.Light && !look.Concept) return ClubTone() ?? _artTones["lab"];
            return LookTone(look);
        }
        /// <summary>The colours of a look that is worn, whatever the board itself wears.</summary>
        private BoardArt.Tone LookTone(InFmLook look)
        {
            string id = look.Id + InFmLook.Rgb(look.Bg) + (look.Concept ? ClothOf(look) : InFmLook.Rgb(look.Accent));
            if (_artTones.TryGetValue(id, out var tone)) return tone;
            if (_artTones.Count > 24) { var lab = _artTones["lab"]; _artTones.Clear(); _artTones["lab"] = lab; }
            if (look.Concept) return _artTones[id] = Named(BoardArt.Wear(look.Id, ClothOf(look)), id);
            int Ink(Color c, float least) { c.a = 1f; return InFmLook.Rgb(EnsureContrast(c, look.Bg, least, look.Light)); }
            Color accent = look.Accent; accent.a = 1f;
            Color deep = Color.Lerp(accent, Color.black, .5f);
            return _artTones[id] = new BoardArt.Tone
            {
                Id = id, Light = look.Light, Mark = look.Light ? Ink(accent, 4.5f) : 0xffc84a, Bg = InFmLook.Rgb(look.Bg), Bg2 = InFmLook.Rgb(Color.Lerp(look.Bg, look.Cell, .6f)), Round = Mathf.Clamp(look.Radius, 0f, 10f),
                Lit = Ink(accent, 4.5f), Tag = Ink(look.Dim, 4.5f), Ink = Ink(look.Text, 7f), Soft = Ink(look.Dim, 4.5f), Axis = Ink(look.Divider, 1.8f),
                Side = InFmLook.Rgb(Color.Lerp(deep, look.Bg, .35f)), Side2 = InFmLook.Rgb(deep), Side3 = InFmLook.Rgb(accent),
                Track = InFmLook.Rgb(Color.Lerp(look.Bg, accent, .2f)), Rail = InFmLook.Rgb(Color.Lerp(look.Bg, accent, .2f)), Quiet = Ink(look.Dim, 4.5f), Row = InFmLook.Rgb(Color.Lerp(look.Bg, accent, .28f)),
                Ours = Ink(accent, 3f), Ours2 = Ink(Color.Lerp(accent, look.Bg, .25f), 2f), Theirs = Ink(look.Muted, 3f)
            };
        }
        // club-col-v1: null while the setting is off or the club's crest has not been read yet (then the stock purple stands).
        private BoardArt.Tone ClubTone()
        {
            if (!InFmCfg.ClubCol || LiveHub.ClubColorNow is not { } c) return null;
            int rgb = c.R << 16 | c.G << 8 | c.B;
            if (_clubTone == null || _clubToneOf != rgb) { _clubTone = Named(BoardArt.OfClub(rgb), "club" + rgb.ToString("x6")); _clubToneOf = rgb; }
            return _clubTone;
        }
        private BoardArt.Tone _clubTone; private int _clubToneOf = -1;
        private BoardArt.Tone OpenTone(BoardArt.Tone tone) { string id = tone.Id + (NoFace ? "-" : "+"); return _artTones.TryGetValue(id, out var open) ? open : _artTones[id] = tone.Open(NoFace); }
        private static BoardArt.Tone Named(BoardArt.Tone tone, string id) { tone.Id = id; return tone; }
        private readonly Dictionary<string, BoardArt.Tone> _artTones = new() { ["lab"] = new BoardArt.Tone() };

        private static bool TryWholeMinute(string text, out int minute)
        {
            minute = 0; int added = 0; bool plus = false, any = false;
            foreach (char ch in text ?? "")
            {
                if (ch is >= '0' and <= '9') { any = true; if (plus) added = Math.Min(60, added * 10 + ch - '0'); else minute = Math.Min(200, minute * 10 + ch - '0'); }
                else if (ch == '+') plus = true;
                else break;
            }
            minute += added;
            return any;
        }

        private enum ArtTurn { Plain, Wait, Show }

        // Called by the 200 ms paint. Wait = keep what is on screen for a moment (a picture is being painted, or the old card is leaving).
        private ArtTurn StepArtBoard(InfoView d, BoardModel page, float width, bool folded, DateTime now, bool one = false)
        {
            var a = _artBoard;
            if (a == null || a.Broken != null) return ArtTurn.Plain;
            try
            {
                if (a.Loading?.IsCompleted == true)
                {
                    var done = a.Loading; a.Loading = null;
                    if (!done.IsCompletedSuccessfully) { FailArtBoard(a, done.Exception?.GetBaseException().Message ?? "no letters"); return ArtTurn.Plain; }
                    a.Art = done.Result;
                }
                if (a.Art == null) return ArtTurn.Plain;
                var card = page != null && !folded && width / d.Unit >= ArtLeast ? ArtCard(a, d, page, one) : null;
                if (card == null)
                {
                    StopBoard(a);
                    if (a.Job != null) { a.Job = null; DropRaised(a); a.MinuteText = null; }
                    a.Interrupted = false;
                    a.Dressed = false;
                    if (!a.On) return ArtTurn.Plain;
                    if (_boardVisible && !folded && !LabPart.Still)
                    {
                        if (!a.Leaving) { a.Leaving = true; a.LeftAt = now; a.Quiet = a.League != null && QuietBoard(); }
                        if ((now - a.LeftAt).TotalSeconds < BoardArt.Leaves) return ArtTurn.Wait;
                    }
                    a.On = a.Leaving = false; a.Key = null;
                    DeskShow(a.Root.Box, false);
                    return ArtTurn.Plain;
                }
                PumpArtCrests(a, d.MineHome);
                var tone = ArtTone(d.BoardLook); if (one) tone = OpenTone(tone); a.Art = a.Art.Faced(tone.Wear);
                float zoom = ArtZoom(a, _mvBoard), k = width / BoardArt.Width * zoom, scale = Mathf.Clamp(k * PpPanelScale(), .7f, 2.2f);
                string set = tone.Id + "|" + scale.ToString("0.###", CultureInfo.InvariantCulture);
                string minute = _deskMinute, stamp = set + "|" + Mathf.RoundToInt(a.Art.MinuteRoom(minute, tone)) + "|" + (card.Tall ? card.K.ToString("0.##", CultureInfo.InvariantCulture) + "|" : "") + card.Stamp;
                bool still = a.Stamp != stamp; string key = page.Kind is "note" or "strip" ? page.Kind + "|" + page.Main : page.Key;
                string id = BoardArt.BoardLook.Of(tone).Id;
                bool league = id != null;
                string comp = league ? CompMark.Now : null;
                bool opening = !a.On || a.Leaving;
                bool pageTurn = !opening && a.Key != key;
                if (league)
                {
                    var h = a.History ??= new BoardArt.History();
                    var match = LiveMatch.MatchNow;
                    string game = match == null ? _boardMatch : match.date + "|" + match.home + "|" + match.away + "|" + comp;
                    int home = Whole(_deskHs), away = Whole(_deskAs);
                    if (h.Observe(game, tone.Id, d.MineHome ? home : away, d.MineHome ? away : home)) StopBoard(a);
                    set += "|" + comp;
                    stamp += "|" + comp + "|" + h.Revision + "|" + key + "|" + card.Turn + "/" + card.Turns;
                    still = a.Stamp != stamp;
                }
                else { a.History = null; a.Interrupted = false; }
                if (a.Run?.Running == true && (still || pageTurn || a.History?.Scored == true))
                {
                    StopBoard(a);
                    a.Interrupted = true;
                }
                BoardPaint ready = null;
                if (a.Job != null)
                {
                    if (!a.Job.IsCompleted) return Late(a, now);
                    var job = a.Job;
                    if (!job.IsCompletedSuccessfully) { FailArtBoard(a, job.Exception?.GetBaseException().Message ?? "painting stopped"); return ArtTurn.Plain; }
                    var made = job.Result;
                    if (made.Stamp != stamp || made.SetStamp != set || made.MinuteText != minute)
                    {
                        a.Job = null; a.MinuteText = null; DropRaised(a);
                        _deskNextPaint = now;
                        return Late(a, now);
                    }
                    if (!RaiseArt(a, Pictures(made.Set, made.Sheets, made.Still, made.Minute, made.Prior), now)) return a.On && !a.Leaving ? ArtTurn.Show : (now - a.Asked).TotalSeconds > 1.2 ? ArtTurn.Plain : ArtTurn.Wait;
                    a.Job = null;
                    if (made.Set != null)
                    {
                        DropArtSet(a); DropArtSheets(a, false);   // another size or look
                        for (int i = 0; i < made.Set.Length; i++) if (made.Set[i].Rgba != null) a.Set[i] = RaisedArt(a, made.Set[i]);
                        a.SetStamp = made.SetStamp; SetPicture(a.Panel.Box, a.Set[(int)Shared.Panel]);
                        foreach (var part in a.Parts) part.Id = null;
                        a.Dressed = false;
                    }
                    foreach (var strip in made.Sheets) if (!a.Sheets.ContainsKey(strip.Key)) { a.Sheets[strip.Key] = RaisedArt(a, strip.Value); a.Dressed = false; }
                    if (!league && made.Still.Rgba != null && a.On && !a.Leaving && a.Key != key && !LabPart.Still)
                    {   // board-stay-v1 (jacob 12-23 14:24 KST '베이스 사이즈는 그냥 두고 안에 내용이 바뀌는 느낌'): the plate never leaves, the next card fades in on it. The words of the last card go at once
                        // (PC 12-28: two texts lay over each other): under it is the empty plate, or on the plate shared with the 비서 what is painted there.
                        a.Turning = true;
                        var plain = BoardArt.BoardLook.Of(tone).Id == null ? a.Set[(int)Shared.Plain] : null;
                        if (plain != null) SetPicture(a.Under, plain); DeskShow(a.Under, plain != null);
                    }
                    if (made.Still.Rgba != null)
                    {
                        if (league)
                        {
                            ready = made;
                            a.FixedParts = made.Parts;
                            a.Dressed = false;
                            if (a.Turning) PlainTurn(a, 1f);
                        }
                        else { Swap(ref a.StillTex, made.Still, a.Still); a.FixedParts = null; }
                        a.Stamp = made.Stamp;
                    }
                    if (made.Minute.Rgba != null) { Swap(ref a.MinuteTex, made.Minute, a.Minute); a.MinuteWide = made.Minute.W / made.Scale; a.K = 0f; }
                    if (ready == null) DropRaised(a);   // a strip that is there already
                    still = a.Stamp != stamp;
                }
                if (still || a.MinuteText != minute || a.SetStamp != set)
                {
                    var art = a.Art; bool all = a.SetStamp != set;
                    a.MinuteText = minute; a.Asked = now;
                    var have = all ? new HashSet<string>() : new HashSet<string>(a.Sheets.Keys);
                    var before = a.History?.Last(key);
                    if (before is BoardArt.Duel was && card is BoardArt.Duel next && was.Tag != next.Tag &&
                        was.Tag.Split(" · ", 2)[0] != next.Tag.Split(" · ", 2)[0]) before = null;
                    var graphics = all && id is ("nova" or "bund") ? LiveHub.LastSeasonData?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork : null;
                    a.Job = Task.Run(() =>   // System only on this worker
                    {
                        var made = new BoardPaint { Stamp = stamp, SetStamp = set, Scale = scale, MinuteText = minute };
                        var parts = art.Dressed(card, tone, minute);
                        if (still)
                        {
                            if (league)
                            {
                                var plate = art.MotionStill(card, scale, tone, minute, parts);
                                made.Changes = art.MotionChanges(before, card, tone, minute, parts);
                                if (pageTurn && made.Changes.Count != 0)
                                    made.Prior = BoardArt.Lay(before == null ? made.Changes.WaitingForm(plate, scale)
                                        : art.MotionStill(before, scale, tone, minute, art.Dressed(before, tone, minute)));
                                made.Still = BoardArt.Lay(plate);
                            }
                            else made.Still = BoardArt.Lay(art.Still(card, scale, tone, minute));
                        }
                        made.Parts = league ? BoardArt.MotionParts(parts) : parts;
                        made.Sheets = art.Sheets(made.Parts, scale, have, tone);
                        foreach (string name in new List<string>(made.Sheets.Keys)) made.Sheets[name] = BoardArt.Lay(made.Sheets[name]);
                        made.Minute = BoardArt.Lay(art.Minute(minute, scale, tone));
                        if (all)
                        {
                            bool fits = league && CompMark.Fits(id, comp);
                            var logo = fits ? CompMark.Of(comp) : default;
                            var ball = fits && graphics != null ? CompMark.Ball(graphics, comp) : default;
                            float w = card.Tall ? BoardArt.Width : BoardArt.Width - BoardArt.PanelW;
                            made.Set = Array.ConvertAll(new[] { BoardArt.Panel(scale, tone), BoardArt.Ball(scale * 1.5f), BoardArt.Column(tone.Ours, tone.Ours2), BoardArt.Column(tone.Theirs, tone.Theirs),
                                BoardArt.Bar(tone.Ours2, tone.Ours), BoardArt.Man(scale, tone), BoardArt.Booking(scale * 1.2f), BoardArt.Bar(tone.Ours, tone.Ours2),
                                league ? default : BoardArt.TurnPicture(scale, tone), BoardArt.MotionCover(id, scale, w, BoardArt.Height),
                                BoardArt.MotionMark(id, scale, logo, ball, art) }, p => p.Rgba == null ? p : BoardArt.Lay(p));   // in the order of Shared
                        }
                        return made;
                    });
                    _deskNextPaint = now.AddMilliseconds(40);
                    if (!a.On || a.Leaving) return ArtTurn.Wait;
                    if (still) return ArtTurn.Show;   // the new card's moving parts must not lie on the old picture, nor be dressed before their digits exist
                }
                if (a.StillTex == null && ready == null) return Late(a, now);
                a.League = id;
                if (league && (ready != null || opening || a.History.Scored))
                {
                    StopBoard(a);
                    Texture2D outgoing = null;
                    if (ready != null)
                    {
                        outgoing = a.StillTex;
                        a.StillTex = RaisedArt(a, ready.Still);
                    }
                    bool goal = a.History.Scored, update = ready?.Changes?.Count > 0;
                    bool format = ready?.Set != null && !opening;
                    bool play = !LabPart.Still && !a.History.Corrected && (goal ||
                        !a.Interrupted && !format && (opening || pageTurn || update));
                    if (play)
                    {
                        var kind = goal ? BoardArt.MotionKind.Goal : opening ? BoardArt.MotionKind.Open :
                            pageTurn ? BoardArt.MotionKind.Page : BoardArt.MotionKind.Figure;
                        var run = a.Run ??= new BoardRun(a.Root.Box, _hidden, false);
                        run.Host.SendToBack();
                        var prior = ready != null && ready.Prior.Rgba != null ? RaisedArt(a, ready.Prior) : null;
                        run.Start(id, kind, now, card.Tall ? BoardArt.Width : BoardArt.Width - BoardArt.PanelW, BoardArt.Height,
                            0, k, outgoing, a.StillTex, a.Set[(int)Shared.Cover], a.Set[(int)Shared.Mark],
                            opening || goal ? null : ready?.Changes, prior);
                        a.Still.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                    }
                    else
                    {
                        SetPicture(a.Still, a.StillTex); DropBandTexture(ref outgoing);
                    }
                    DropRaised(a); a.Settled = a.Interrupted = false;
                    a.History.Accept(key, card);
                }
                bool fresh = !a.On || a.Leaving || a.Key != key;
                if (fresh)
                {
                    if (!a.On || a.Leaving) a.EnteredAt = now;
                    a.On = true; if (!a.Said) { a.Said = true; Plugin.L.LogInfo("[board-art] on"); } a.Leaving = false; a.Key = key; a.ShownAt = now; a.Settled = false; a.Dressed = false;
                    foreach (var part in a.Parts) part.Id = null;
                    DeskShow(a.Root.Box, true);
                }
                if (a.K != k || a.Tall != tone.Tall) { a.K = k; a.Tall = tone.Tall; a.Dressed = false; LayArtBoard(a); }
                if (!a.Dressed || a.Worn != card) { a.Dressed = true; a.Worn = card; DressArtBoard(a, card, tone, fresh ? 0f : (float)(now - a.ShownAt).TotalSeconds); }
                PumpArtFaces(a); PumpArtOwn(a);
                AnimateArtBoard(now);
                if (a.Settled && !a.Leaving && !_mvBoard.Placing) a.Root.Sit(zoom);
                return ArtTurn.Show;
            }
            catch (Exception e) { FailArtBoard(a, e.GetBaseException().Message); return ArtTurn.Plain; }

            void Swap(ref Texture2D slot, BoardArt.Picture made, VisualElement place)
            {
                var old = slot; slot = RaisedArt(a, made);
                SetPicture(place, slot);
                DropBandTexture(ref old);
            }
        }

        private static IEnumerable<BoardArt.Picture> Pictures(BoardArt.Picture[] set, Dictionary<string, BoardArt.Picture> sheets, params BoardArt.Picture[] more)
        {
            if (set != null) foreach (var one in set) yield return one;
            if (sheets != null) foreach (var one in sheets.Values) yield return one;
            foreach (var one in more) yield return one;
        }

        // A worker that takes longer than this means a busy PC: the plain card takes the turn and the picture is ready for the next one.
        private ArtTurn Late(ArtBoard a, DateTime now)
        {
            if (a.On && !a.Leaving) return ArtTurn.Show;
            if ((now - a.Asked).TotalSeconds > 1.2) return ArtTurn.Plain;
            _deskNextPaint = now.AddMilliseconds(40);
            return ArtTurn.Wait;
        }

        // Unity wants the lowest row first (PC 12-23: every painted layer stood on its head); BoardArt paints from the top.
        private Texture2D ArtTexture(BoardArt.Picture p) { if (!p.Low) BoardArt.Turn(p); return BakeLabPixels(p.W, p.H, p.Rgba) ?? throw new InvalidOperationException("no texture"); }

        // ---- layout and content ----------------------------------------------------------------------------------------------

        private static void LayArtBoard(ArtBoard a)
        {
            float k = a.K;
            float wide = ArtPx(BoardArt.Width * k), high = ArtPx(BoardArt.Height * k), zoom = Mathf.Max(.01f, a.Zoom);
            a.Root.Box.style.width = wide; a.Root.Box.style.height = high; a.Root.Fit(1f / zoom);
            a.Root.Box.style.marginBottom = BoardArt.Height * k / zoom - high;   // the room it takes among the rows of the card stays that of the zoomed piece
            BandRect(a.Under, 0, 0, wide, high);
            BandRect(a.Still, 0, 0, wide, high);
            BandRect(a.Minute, BoardArt.MinuteX * k, BoardArt.MinuteY(a.Tall) * k, ArtPx(a.MinuteWide * k), ArtPx(BoardArt.MinuteH(a.Tall) * k));
            BandRect(a.Panel.Box, (BoardArt.Width - BoardArt.PanelW) * k, 0, BoardArt.PanelW * k, BoardArt.Height * k);
            BandRect(a.Water.Box, 24f * k, -28f * k, 160f * k, 160f * k);
            BandRect(a.Crest.Box, 60f * k, 20f * k, 64f * k, 64f * k);
            BandRect(a.Photo.Box, 0f, 0f, BoardArt.PanelW * k, BoardArt.Height * k);
        }

        private void DressArtBoard(ArtBoard a, BoardArt.Card card, BoardArt.Tone tone, float age)
        {
            a.PhotoOf = card.Photo; a.PhotoTone = tone; a.PhotoKey = card.Photo == null ? null : PhotoKey(tone, card.Photo); a.Themed = tone.Wear != "";
            PutArtCrest(a);
            DressParts(a, a.FixedParts ?? a.Art.Dressed(card, tone, _deskMinute), age);
            if (a.League != null) PoseParts(a, 10000f);
            if (a.Sheets.Count > 14 && a.Job == null) DropArtSheets(a, true);
        }

        private void DressParts(ArtBoard a, BoardArt.Part[] parts, float age)
        {
            float k = a.K;
            var had = new HashSet<string>();
            foreach (var old in a.Parts) if (old.Id != null) had.Add(old.Id);
            while (a.Parts.Count < parts.Length) { var one = new ArtPart { Pose = LabBox(a.Still ?? a.Root.Box) }; a.Parts.Add(one); if (a.Water != null) a.Panel.Box.BringToFront(); }
            for (int i = 0; i < a.Parts.Count; i++)
            {
                var slot = a.Parts[i];
                if (i >= parts.Length) { if (slot.Id != null || i < a.Used) { slot.Id = null; DeskShow(slot.Pose.Box, false); } continue; }
                var p = parts[i]; var was = slot.Part; bool same = slot.Id == p.Id && was.Look == p.Look && was.Face == p.Face && was.Ink == p.Ink && was.Fill == p.Fill && was.Shirt == p.Shirt && was.Move == p.Move;
                // once-v1 (jacob PC 12-23 '기대득점 너무 여러번 흔들려'): a card moves once, when it comes in. While it stands a figure or a bar just takes its new value; only a new goal still pops.
                if (p.Look == BoardArt.Look.Reel && slot.Id == p.Id && was.Look == p.Look && age > 0f) p.From = same ? was.From : p.Face[0] - '0';   // same: still on its way
                slot.Part = p;
                if (slot.Id == null || !had.Contains(p.Id)) slot.Born = age <= 0f || had.Count == 0 ? 0f : p.Look is BoardArt.Look.Ball or BoardArt.Look.Face ? age - p.At : -10f;
                else if (!same) slot.Born = -10f;
                slot.Id = p.Id;
                var box = slot.Pose.Box;
                BandRect(box, p.X * k, p.Y * k, p.W * k, p.H * k);
                bool bare = !same || (BoardArt.SheetKey(p) ?? BoardArt.ShirtKey(p)) is { } need && slot.Bare && a.Sheets.ContainsKey(need);   // its strip has come since
                if (bare)
                {
                    DeskShow(box, true);
                    float pivot = p.Move == BoardArt.Move.Up ? 100f : p.Move == BoardArt.Move.Down ? 0f : 50f;
                    box.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(Length.Percent(p.Move == BoardArt.Move.Right ? 0f : p.Move is BoardArt.Move.Left or BoardArt.Move.Uncover ? 100f : 50f), Length.Percent(pivot), 0f));
                    slot.Drawn = false; slot.FaceOf = null;
                    PlainPart(a, slot);
                }
            }
            a.Used = parts.Length; a.Settled = false;
        }

        // What a part shows until (or without) a photo or badge of its own.
        private void PlainPart(ArtBoard a, ArtPart slot)
        {
            var box = slot.Pose.Box; var p = slot.Part; float k = a.K;
            ClearFaceFit(box);
            string sheet = BoardArt.SheetKey(p); slot.Bare = (sheet ?? BoardArt.ShirtKey(p)) is { } need && !a.Sheets.ContainsKey(need); bool window = sheet != null && a.Sheets.TryGetValue(sheet, out var strip) && strip != null;
            box.style.overflow = new StyleEnum<Overflow>(sheet != null ? Overflow.Hidden : Overflow.Visible);
            if (window)
            {
                slot.Sheet ??= LabBox(box); BandRect(slot.Sheet.Box, 0f, 0f, ArtPx(p.W * k), ArtPx(p.H * k * BoardArt.SheetCells(p))); SetPicture(slot.Sheet.Box, a.Sheets[sheet]);
            }
            if (slot.Sheet != null) DeskShow(slot.Sheet.Box, window);
            bool ours = p.Look == BoardArt.Look.OurCrest, crest = ours || p.Look == BoardArt.Look.TheirCrest, club = crest || p.Look == BoardArt.Look.Club;
            Round(box, club || p.Look is BoardArt.Look.Man or BoardArt.Look.Dot ? Mathf.Min(p.W, p.H) * k * .5f : 0f);
            Rim(box, p.Look is BoardArt.Look.Man or BoardArt.Look.Dot ? p.Edge * k : 0f, ArtInk(p.Ink));
            box.style.backgroundColor = crest ? a.Club[ours ? 0 : 1] : p.Look == BoardArt.Look.Club && p.Id != "first" ? Color.clear : p.Look is BoardArt.Look.Club or BoardArt.Look.Plain ? ArtInk(p.Ink) : p.Look == BoardArt.Look.Dot ? p.Fill > 0 ? ArtInk(p.Fill - 1) : Color.white : Color.clear;
            int tex = (int)(p.Look switch
            {
                BoardArt.Look.Ours => Shared.Ours, BoardArt.Look.Theirs => Shared.Theirs, BoardArt.Look.Bar => Shared.Bar, BoardArt.Look.Man => Shared.Man,
                BoardArt.Look.Booking => Shared.Booking, BoardArt.Look.Back => Shared.Back, BoardArt.Look.Ball or BoardArt.Look.Face => Shared.Ball, _ => Shared.Count
            });
            if (BoardArt.ShirtKey(p) is { } shirt && a.Sheets.TryGetValue(shirt, out var cloth) && cloth != null) SetPicture(box, cloth);
            else if (tex < a.Set.Length) SetPicture(box, a.Set[tex]); else box.style.backgroundImage = new StyleBackground(StyleKeyword.None);
            slot.Drawn = !club && p.Look is not (BoardArt.Look.Face or BoardArt.Look.Man);
        }

        private static Color ArtInk(int rgb) => new Color((rgb >> 16 & 255) / 255f, (rgb >> 8 & 255) / 255f, (rgb & 255) / 255f, 1f);

        private static void Rim(VisualElement box, float edge, Color ink)
        {
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = edge;
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = box.style.borderLeftColor = ink;
        }

        // race-face-v1: "#123" is a player told by his ID, of any club: our own artwork first, then what the face packs gave at the start of
        // the match (LabFaces). looking: that walk is not over yet.
        private static ArtworkImage ArtPhoto(string face, out bool looking)
        {
            looking = false;
            if (string.IsNullOrEmpty(face) || face[0] != '#') return LiveHub.FaceByName(face);
            if (!uint.TryParse(face.Substring(1), NumberStyles.None, CultureInfo.InvariantCulture, out uint id)) return null;
            var art = LiveHub.LastSeasonData?.Artwork; var own = art?.Face(id);
            if (own != null && !ReferenceEquals(own, art.Kit)) return own;
            looking = !LabFaces.Looked(id);
            return LabFaces.Image(id);
        }

        // Photos come through the board's one decode worker, one at a time. A player without a photo keeps the ball (a goal) or the plain figure.
        private void PumpArtFaces(ArtBoard a)
        {
            PumpPushFaceUpload();
            for (int i = 0; i < a.Used; i++)
            {
                var slot = a.Parts[i]; if (slot.Drawn) continue;
                if (slot.Part.Look is BoardArt.Look.OurCrest or BoardArt.Look.TheirCrest)
                {
                    var badge = a.CrestTex[slot.Part.Look == BoardArt.Look.OurCrest ? 0 : 1];
                    if (badge == null) continue;
                    SetPicture(slot.Pose.Box, badge); slot.Pose.Box.style.backgroundColor = Color.clear; Round(slot.Pose.Box, 0f); slot.Drawn = true;
                    continue;
                }
                if (slot.Part.Look == BoardArt.Look.Club)
                {
                    if (!a.Own.TryGetValue("club:" + slot.Part.Face, out var crest)) continue;
                    if (crest != null) { SetPicture(slot.Pose.Box, crest); slot.Pose.Box.style.backgroundColor = Color.clear; Round(slot.Pose.Box, 0f); }
                    slot.Drawn = true;
                    continue;
                }
                var face = ArtPhoto(slot.Part.Face, out bool looking);
                if (looking) continue;
                if (face == null) { slot.Drawn = true; continue; }
                if (_ipFaces.TryGetValue(face, out var tex) && tex != null)
                {
                    var box = slot.Pose.Box;
                    SetFacePicture(box, tex); Round(box, slot.Part.W * a.K * .5f);
                    box.style.backgroundColor = slot.Part.Look == BoardArt.Look.Face ? Color.white : ArtInk(slot.Part.Ink);
                    Rim(box, slot.Part.Edge * a.K, ArtInk(slot.Part.Ink));
                    slot.Drawn = true;
                }
                else if (_ipFaceTask == null)
                {
                    if (slot.FaceOf == slot.Part.Face) { slot.Drawn = true; continue; }   // tried once and it did not decode
                    if (!TryPreparePushDecoder()) { slot.Drawn = true; continue; }
                    slot.FaceOf = slot.Part.Face; _ipFacePending = face;
                    _ipFaceTask = DecodePushFace("face:" + slot.Part.Face, face);
                }
            }
        }

        // Badges of other clubs and the large photo of the panel: one at a time, decoded on a worker, kept until the match ends.
        private void PumpArtOwn(ArtBoard a)
        {
            if (a.OwnJob?.IsCompleted == true)
            {
                var job = a.OwnJob; a.OwnJob = null;
                var (made, pixels) = job.IsCompletedSuccessfully ? job.Result : default;
                if (made != null) { a.Own[made] = pixels == null ? null : BakeLabPixels(pixels.Width, pixels.Height, pixels.Rgba); if (pixels == null) a.CardStamp = null; PutArtCrest(a); }
            }
            if (a.OwnJob != null) return;
            string want = null; ArtworkImage image = null; int size = 48;
            BoardArt.Tone worn = null;
            if (a.PhotoOf != null && !a.Own.ContainsKey(a.PhotoKey))
            {
                want = a.PhotoKey; worn = a.PhotoTone; image = ArtPhoto(a.PhotoOf, out _); size = 256;
                foreach (string old in new List<string>(a.Own.Keys))   // one large photo at a time
                    if (old.StartsWith("photo:", StringComparison.Ordinal)) { var tex = a.Own[old]; a.Own.Remove(old); DropBandTexture(ref tex); }
            }
            else for (int i = 0; i < a.Used && want == null; i++)
            {
                var p = a.Parts[i].Part; if (p.Look != BoardArt.Look.Club || a.Own.ContainsKey("club:" + p.Face)) continue;
                want = "club:" + p.Face;
                image = ClubBadge(p.Face);
            }
            if (want == null) return;
            if (image?.Bytes == null) { a.Own[want] = null; return; }
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { a.Own[want] = null; return; }
            a.OwnJob = Task.Run(() =>   // System and SeasonReview.Core only on this worker
            {
                using (DiskWrites.Forbid(PanelRead.Reason))
                    try
                    {
                        var p = ArtworkPixels.Decode(image, size); if (worn == null || p == null) return (want, p);
                        var face = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(face); var cut = BoardArt.Lay(BoardArt.PanelPhoto(face, 2f, worn));
                        return (want, new ArtworkPixels(cut.W, cut.H, cut.Rgba));
                    }
                    catch (Exception) { return (want, (ArtworkPixels)null); }
            });
        }

        private static string PhotoKey(BoardArt.Tone tone, string who) => "photo:" + tone.Id + "|" + who;

        private ArtworkImage ClubBadge(string name)
        {
            var data = LiveHub.LastSeasonData; var art = data?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
            return art != null && data != null && name != null && ClubIdOf(data, name) is uint id ? art.ClubLogo(id) : null;
        }

        // all-or-none (jacob 12-23 "못넣을꺼면 이름만 나오게"): a list of clubs shows badges only when each of them has one that can be drawn.
        private bool HasBadge(ArtBoard a, string name) => a.Own.TryGetValue("club:" + name, out var tex) ? tex != null : ClubBadge(name)?.Bytes != null;

        // The live table may carry a shorter name than the fixture list (PC 12-23: 브리스톨 had no badge): one club that starts with it is that club.
        private static uint? ClubIdOf(SeasonData data, string name)
        {
            if (name.Length > 1 && name[0] == '#') return uint.TryParse(name.Substring(1), NumberStyles.None, CultureInfo.InvariantCulture, out var own) ? own : null;   // told by its number
            if (data.TeamIds.TryGetValue(name, out var id)) return id;
            uint? found = null;
            foreach (var pair in data.TeamIds)
                if (pair.Key.StartsWith(name + " ", StringComparison.Ordinal)) { if (found != null && found != pair.Value) return null; found = pair.Value; }
            return found;
        }

        private void PumpArtCrests(ArtBoard a, bool mineHome)
        {
            var m = LiveMatch.MatchNow; if (m == null) return;
            string match = m.date + "|" + m.home + "|" + m.away;
            if (a.CrestJob?.IsCompleted == true)
            {
                var job = a.CrestJob; a.CrestJob = null;
                if (job.IsCompletedSuccessfully)
                    for (int i = 0; i < 2; i++)
                    {
                        if (job.Result[i] == null) continue;
                        var pixels = job.Result[i];
                        a.CrestTex[i] = BakeLabPixels(pixels.Width, pixels.Height, pixels.Rgba);
                    }
                PutArtCrest(a);
            }
            if (a.CrestMatch == match || a.CrestJob != null) return;
            var data = LiveHub.LastSeasonData; var art = data?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
            if (art == null) return;
            a.CrestMatch = match;
            foreach (var part in a.Parts) { part.Id = null; part.Pose.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None); }
            for (int i = 0; i < 2; i++) DropBandTexture(ref a.CrestTex[i]);
            DropArtOwn(a, null);
            a.Dressed = false;
            bool home = mineHome;
            a.Club[0] = BoardColor(home ? m.hcol : m.acol, Pc(255, 74, 134)); a.Club[1] = BoardColor(home ? m.acol : m.hcol, Pc(139, 92, 196));
            PutArtCrest(a);
            ArtworkImage Badge(long? raw, string club)
            {
                uint? id = raw is long v && v > 0 && v <= uint.MaxValue ? (uint)v : data != null && club != null && data.TeamIds.TryGetValue(club, out var known) ? known : null;
                return art.ClubLogo(id);
            }
            var both = new[] { (home ? Badge(m.homeLogo, m.home) : Badge(m.awayLogo, m.away)) ?? art.Crest, home ? Badge(m.awayLogo, m.away) : Badge(m.homeLogo, m.home) };
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            a.CrestJob = Task.Run(() =>   // System and SeasonReview.Core only on this worker
            {
                var made = new ArtworkPixels[2];
                using (DiskWrites.Forbid(PanelRead.Reason))
                    for (int i = 0; i < 2; i++)
                        try { if (both[i]?.Bytes != null) made[i] = ArtworkPixels.Decode(both[i], 160); } catch (Exception) { }
                return made;
            });
        }

        private static void PutArtCrest(ArtBoard a)
        {
            var badge = a.CrestTex[a.TheirBadge ? 1 : 0];   // ours: the right end of the board never changes with the card
             bool on = badge != null;
            Texture2D photo = null; bool face = a.PhotoOf != null && a.Own.TryGetValue(a.PhotoKey, out photo) && photo != null;
            if (a.Water == null) { if (on) SetPicture(a.Crest.Box, badge); a.Settled = false; return; }   // the scorer card decides itself when its badge shows
            DeskShow(a.Panel.Box, !a.Tall || a.PhotoOf != null);
            DeskShow(a.Crest.Box, on && !face && (!a.Tall || a.PhotoOf != null)); DeskShow(a.Water.Box, on && !a.Themed);   // a theme has its own field behind the badge
            DeskShow(a.Photo.Box, face);
            if (face) SetFacePicture(a.Photo.Box, photo);
            if (on) { SetPicture(a.Crest.Box, badge); SetPicture(a.Water.Box, badge); }
            a.Settled = false;
        }

        // ---- motion ----------------------------------------------------------------------------------------------------------

        // Every frame while something moves, then nothing: LabPart writes only what changed and Settled stops even the asking.
        private void AnimateArtBoard(DateTime now)
        {
            var a = _artBoard;
            if (a?.On != true || a.Settled && !a.Leaving) return;
            if (a.Leaving)
            {
                float gone = (float)(now - a.LeftAt).TotalSeconds;
                a.Root.Pose(0f, a.Quiet ? 0 : BoardArt.LeaveY(gone) * a.K, BoardArt.LeaveFade(gone));
                if (gone >= BoardArt.Leaves) _deskNextPaint = default;
                return;
            }
            if (a.League != null) { PlayBoard(a, now); return; }
            float t = (float)(now - a.ShownAt).TotalSeconds, k = a.K, end = BoardArt.Moves;
            float came = (float)(now - a.EnteredAt).TotalSeconds;   // the board comes in once; after that only what is on it changes
            a.Root.Pose(0f, BoardArt.EnterY(came) * k, BoardArt.EnterFade(came));
            if (a.Turning) PlainTurn(a, t);
            else a.StillPose.Pose(0f, 0f, 1f);
            a.Water.Pose(0f, 0f, .2f);   // the badge at the right stands still (jacob 12-23 14:25 KST)
            end = Mathf.Max(end, PoseParts(a, t));
            a.Settled = t > end && came > BoardArt.Moves;
        }

        // Returns the second at which the last part stands still.
        private static float PoseParts(ArtBoard a, float t)
        {
            float end = 0f, k = a.K;
            for (int i = 0; i < a.Used; i++)
            {
                var slot = a.Parts[i]; end = Mathf.Max(end, slot.Born + slot.Part.At + slot.Part.For);
                if (slot.Part.Look is BoardArt.Look.Reel or BoardArt.Look.Dial)
                {
                    float cell = BoardArt.Cell(slot.Part, t - slot.Born);
                    slot.Pose.Pose(0f, 0f, cell < 0f ? 0f : 1f);
                    if (cell >= 0f) slot.Sheet?.Pose(0f, -ArtPx(cell * slot.Part.H * k), 1f);
                    continue;
                }
                float grown = BoardArt.Pose(slot.Part, t - slot.Born);
                if (slot.Part.Move == BoardArt.Move.Glide)   // stands where it comes from until its time; the light of a big moment is there only on its way
                {
                    bool light = slot.Part.Look == BoardArt.Look.Glint;
                    slot.Pose.Pose((1f - grown) * slot.Part.Dx * k, (1f - grown) * slot.Part.Dy * k, light && (grown <= 0f || grown >= 1f) ? 0f : 1f);
                    continue;
                }
                bool column = slot.Part.Move is BoardArt.Move.Up or BoardArt.Move.Down, bar = slot.Part.Move is BoardArt.Move.Right or BoardArt.Move.Left or BoardArt.Move.Uncover;
                slot.Pose.Pose(0f, 0f, grown > 0f ? 1f : 0f, column ? 1f : grown, 0f, bar ? 1f : grown);
            }
            return end;
        }

        // ---- the card without the Yagobi page --------------------------------------------------------------------------------

        // Reads the figures already read for this match; one sample a minute.
        private void ReadFlow(LiveMatch.Detail m, bool mineHome, int minute)
        {
            double? Of(string key, string other, bool ours)
            {
                var s = LiveMatch.ReadStat(m.hStats, m.aStats, key, other);
                return ours == mineHome ? s.HasHome ? s.Home : null : s.HasAway ? s.Away : null;
            }
            _flowBook.Add(m.date + "|" + m.home + "|" + m.away, minute, Of("ExpectedGoals", null, true), Of("ExpectedGoals", null, false),
                Of("TotalShots", "Shots", true), Of("TotalShots", "Shots", false), Of("ShotsOnTarget", null, true), Of("ShotsOnTarget", null, false));
        }

        private void SampleBoardFlow(LiveMatch.Detail m, bool mineHome)
        {
            if (!TryWholeMinute(_deskMinute, out int minute)) { _boardFlow = null; return; }
            ReadFlow(m, mineHome, minute);
            if (!_boardOn || _deskQuiet || _boardCount > 0 || !_flowBook.Lately(minute, out var turn)) { _boardFlow = null; return; }
            var p = _boardFlow ??= new BoardModel { Kind = "flow", Key = "flow", Tag = "경기 흐름", Image = "none", Sub = "" };
            string top = "최근 " + turn.Span + "분 · " + (turn.Lean > 0 ? "우리 쪽 흐름" : turn.Lean < 0 ? "상대 쪽 흐름" : "팽팽한 흐름");
            string main = turn.Shots ? "슈팅" : "기대 득점", form = turn.Shots ? "0" : "0.00";
            string us = turn.Us.ToString(form, CultureInfo.InvariantCulture), them = turn.Them.ToString(form, CultureInfo.InvariantCulture);
            var bars = _flowBook.Bars(minute, out int from); var goals = LocalGoals(m, mineHome);
            bool same = p.Top == top && p.Main == main && p.A == us && p.B == them && p.From == from && p.Samples == bars.Length && SameGoals(p.Goals, goals);
            for (int i = 0; same && i < bars.Length; i++) same = p.Values[i] == bars[i];
            if (same) return;
            p.Top = top; p.Main = main; p.A = us; p.B = them; p.From = from; p.Goals = goals;
            p.C1 = mineHome ? m.hcol : m.acol; p.C2 = mineHome ? m.acol : m.hcol;
            p.Values ??= new float[24]; Array.Copy(bars, p.Values, bars.Length); p.Samples = bars.Length;
            p.Revision = ++_boardRevision;
        }

        private static bool SameGoals(BoardArt.Goal[] a, BoardArt.Goal[] b)
        {
            if ((a?.Length ?? 0) != (b?.Length ?? 0)) return false;
            for (int i = 0; i < (a?.Length ?? 0); i++) if (a[i].Minute != b[i].Minute || a[i].Ours != b[i].Ours || a[i].Face != b[i].Face) return false;
            return true;
        }

        // Never more goals than the released score has, so the board cannot tell a goal early.
        private BoardArt.Goal[] LocalGoals(LiveMatch.Detail m, bool mineHome)
        {
            var list = new List<BoardArt.Goal>();
            Side(m.hInc, mineHome, Whole(_deskHs)); Side(m.aInc, !mineHome, Whole(_deskAs));
            list.Sort((x, y) => x.Minute.CompareTo(y.Minute));
            if (list.Count > 7) list.RemoveRange(0, list.Count - 7);
            return list.ToArray();

            void Side(List<LiveMatch.Inc> events, bool ours, int most)
            {
                if (events == null || most <= 0) return;
                foreach (var e in events)
                {
                    if (most <= 0) break;
                    if (e == null || LiveMatch.GoalIncidentKind(e.type) != 1 || !TryWholeMinute(e.time, out int minute)) continue;
                    most--;
                    list.Add(new BoardArt.Goal { Minute = minute, Ours = ours, Face = ours && LiveHub.FaceByName(e.p) != null ? e.p.Trim() : null });
                }
            }
        }
    }
}
