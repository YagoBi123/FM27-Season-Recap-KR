using System;
using System.Collections.Generic;
using System.Globalization;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // voice-d-v1: the 비서 line in the web's look (jacob 12-23 13:13 KST, 'D 얼굴 크게 말풍선'). BoardArt.Voice paints it on a worker; here its
    // pictures lie on the caption's place, which keeps its own position, size grip, fold and close. The older line (InFmCaption) stays for a
    // worn look, a line the page sent without its pieces, a letter the pack does not know, and when anything here fails.
    internal sealed partial class ReportPanel
    {
        private sealed class VoiceArt
        {
            internal ArtBoard Art;                              // Root = the box, carrying the players' faces
            internal LabPart Root, Photo, Words, Ground; internal VisualElement Clip, Plate;   // Ground: the joined plate, under the card (board-one-v1); Plate then carries the frame of a theme
            internal Texture2D PhotoTex, PlateTex, WordsTex, GroundTex;
            internal string Competition, WordsShown;
            internal bool Quiet;
            internal BoardArt.Voice Voice; internal BoardArt.Voice[] Pages; internal string Json, Wear = "", Drawn = "", Minute, Line, LineShown, PageShown; internal DateTime At, TurnAt;
            internal Task<VoiceMade> Job; internal bool Bottom, One, Bare, On, Settled, Said, Held; internal DateTime ShownAt, PageAt, EnterAt;
        }
        private sealed class VoiceMade { internal string Line, Page; internal BoardArt.Picture Photo, Plate, Words, Man, Ground; internal Dictionary<string, BoardArt.Picture> Sheets; }

        private VoiceArt _voice;
        private string _voiceBroken, _deskCapSay, _frameWorn = ""; private int _voiceNotes;

        // Called by the 200 ms paint. False = the older line draws. y: room taken by the board above; width: the strip in panel units; tall: zoom of the dock the sizes are told in.
        private bool StepVoice(InfoView d, DateTime now, bool bottom, float y, float width, float tall, bool one = false)
        {
            bool check = VarOn, live = check || _deskCapUntil > now, rest = !CapKept(now) && !live;
            if (!rest && !check && _deskCapSay == null || _voiceBroken != null || !one && (!PieceStock("cap") && !d.CapLook.Concept || PieceStock("cap") && d.CapLook.Light)) { HideVoice(); return false; }
            try
            {
                var v = _voice ??= MakeVoice(bottom); var a = v.Art;
                if (a.Art == null)
                {
                    if (!a.Loading.IsCompleted) return false;
                    if (!a.Loading.IsCompletedSuccessfully) { FailVoice(a.Loading.Exception?.GetBaseException().Message ?? "no letters"); return false; }
                    a.Art = a.Loading.Result; a.Loading = null;
                }
                bool bare = NoFace; var place = BoardArt.One.For(bare); var pix = FacePix;
                string json = rest ? "" : check ? VarSaying : _deskCapSay; DateTime at = rest ? default : check ? _varSince : _deskCapAt;
                var skin = one ? ArtTone(d.BoardLook) : PieceStock("cap") ? ClubTone() : ArtTone(d.CapLook); if (one && skin.Id == "lab") skin = null;
                var row = one && Single.Of(d.CapLook.Id, Single.Kind.Cap) != null ? LookTone(d.CapLook) : null; string drawn = one ? "" : skin?.One == null ? "" : skin.Id;   // singles-v1: its drawing takes room from the words
                if (v.Json != json || v.At != at || v.One != one || v.Bare != bare || v.Drawn != drawn)
                {
                    v.Drawn = drawn;
                    v.Json = json; v.At = at; v.One = one; v.Bare = bare; v.Minute = rest ? "" : _deskMinute ?? "";   // the minute it was said, as on the web
                    var said = rest ? BoardArt.Voice.Rest() : BoardArt.Voice.Read(json)?.Fit(a.Art) ?? BoardArt.Voice.Of(_deskCapText)?.Fit(a.Art); v.Minute = a.Art.Known(v.Minute); if (said != null) { said.Joined = one; said.Bare = bare; said.Skin = skin; }
                    if (!rest && !check && _voiceNotes < 10 && (json == "{}" || !a.Art.Whole(_deskCapText)))
                    {
                        _voiceNotes++; string rare = ""; foreach (char ch in _deskCapText ?? "") if (!a.Art.Whole(ch.ToString())) rare += " U+" + ((int)ch).ToString("X4");
                        try { Plugin.L.LogInfo("[voice-art] " + (json == "{}" ? "words only" : "letters changed") + rare); } catch (Exception) { }
                    }
                    v.Pages = said?.Split(a.Art);
                    if (v.Pages != null) foreach (var p in v.Pages) p.Cloth = InFmLook.Rgb(BoardColor(d.MineHome != p.Theirs ? d.HomeHex : d.AwayHex, P4Rgb(0x7a2a9a)));
                    v.Voice = null; v.TurnAt = rest ? now : check ? _varSince : _deskCapAt; v.Held = false; v.Wear = null;
                }
                if (v.Pages == null) { HideVoice(); return false; }
                if (!rest && !live && v.Pages[0].Urgent) { for (int i = 0; i < v.Pages.Length; i++) v.Pages[i] = v.Pages[i].Calm(); v.Voice = v.Voice == null ? null : v.Pages[v.Voice.Turn]; v.Wear = null; }
                var deco = Single.Of(_frameWorn, Single.Kind.Frame); string wear = (skin?.Id ?? "") + (row != null ? "/" + row.Id : "") + (deco != null ? "/" + _frameWorn + (deco.Club ? Single.Yarn : 0) : "");
                if (v.Wear != wear) { v.Wear = wear; foreach (var p in v.Pages) { p.Skin = skin; p.Row = row; p.Deco = deco; } }
                a.Art = a.Art.Faced(skin?.Wear ?? "");
                // Every page has time to be read, the last one stays. A page that was called back stands for eight seconds.
                int page = v.Voice?.Turn ?? 0; double each = v.Held ? DotHold : v.Pages[page].Seconds;
                if (page < v.Pages.Length - 1 && (now - v.TurnAt).TotalSeconds >= each) { page++; v.TurnAt = now; v.Held = false; }
                var say = v.Voice = v.Pages[page];
                var mover = bottom ? _mvCap : _mvBoard; float zoom = ArtZoom(a, mover), k = width / (one ? place.W : BoardArt.Voice.W) * zoom, scale = Mathf.Clamp(k * PpPanelScale(), .7f, 2.2f), h = say.H(a.Art), box = say.BoxW(a.Art, v.Minute), wide = say.Lead + box;
                string line = scale.ToString("0.###", CultureInfo.InvariantCulture) + "|" + v.Wear + "|" + (bare ? "bare" : FaceId + "|" + (pix != null)) + "|" + (one ? "" : v.Minute + "|" + v.At.Ticks + "|") + say.Shows, words = say.Stamp + "|" + line, stands = one ? "one" : v.At.Ticks + "|" + say.Shows;
                if (v.Job?.IsCompleted == true)
                {
                    var job = v.Job;
                    if (!job.IsCompletedSuccessfully) { v.Job = null; FailVoice(job.Exception?.GetBaseException().Message ?? "painting stopped"); return false; }
                    var made = job.Result; bool fits = made.Line == line && made.Page == words && (made.Sheets != null || v.LineShown == line);
                    if (!fits || RaiseArt(a, Pictures(null, made.Sheets, made.Photo, made.Plate, made.Ground, made.Man, made.Words), now)) { v.Job = null; if (fits) Take(made); DropRaised(a); }   // art-spread-v1
                }
                if (v.PageShown != words && v.Job == null)
                {
                    var art = a.Art; string minute = v.Minute; bool whole = v.LineShown != line, man = a.Set[(int)Shared.Man] == null;
                    v.Job = Task.Run(() =>   // System and SeasonReview.Core only on this worker
                    {
                        var made = new VoiceMade { Line = line, Page = words, Words = one ? say.RowWords(art, scale) : say.Words(art, scale, minute) }; if (!whole) return made;
                        BoardArt.Picture photo = default;
                        if (pix != null) { photo = new BoardArt.Picture { W = pix.Width, H = pix.Height, Rgba = (byte[])pix.Rgba.Clone() }; BoardArt.Turn(photo); }   // decoded lowest row first
                        if (one) { made.Photo = say.RowPortrait(art, scale, photo); made.Ground = say.Ground(scale); made.Plate = say.Frame(scale); made.Sheets = new Dictionary<string, BoardArt.Picture>(); return made; }
                        made.Photo = say.Portrait(art, scale, photo); made.Plate = say.Plate(art, scale, minute);
                        made.Sheets = art.Sheets(say.Parts(art, minute), scale, new HashSet<string>());
                        if (man) made.Man = BoardArt.Man(scale * 1.2f, new BoardArt.Tone { Track = 0x2a3140, Soft = 0xa98cc2 });
                        return made;
                    });
                }
                if (v.Job != null) _deskNextPaint = now.AddMilliseconds(v.Job.IsCompleted ? 12 : 40);
                d.CaptionWidth = wide * k / zoom / tall; d.CaptionHeight = h * k / zoom / tall; d.FullCaption = null;
                if (d.CaptionShown) DeskShow(d.Band, d.CaptionShown = false);
                if (one) { d.CaptionWidth = 0f; d.CaptionHeight = 0f; }
                if (v.LineShown != line && !(v.On && v.Line == stands)) return true;   // its pictures are a moment away: what stands stays until then
                if (v.Bottom != bottom) { v.Bottom = bottom; v.Root.Box.RemoveFromHierarchy(); (bottom ? _capCard : _boardCard).Add(v.Root.Box); }
                DeskShow(v.Ground.Box, one); DeskShow(v.Photo.Box, !bare); v.Root.Fit(1f / zoom); v.Ground.Fit(1f / zoom);
                if (one)
                {
                    if (a.K != k)
                    {
                        a.K = k; float plate = place.PlateX * k, wider = ArtPx(place.PlateW * k), high = ArtPx(BoardArt.One.H * k);
                        BandRect(v.Root.Box, 0f, 0f, width * zoom, high); BandRect(v.Ground.Box, plate / zoom, 0f, wider, high); v.Ground.Box.SendToBack(); v.Root.Box.BringToFront();
                        BandRect(v.Photo.Box, 0f, BoardArt.One.PhotoY * k, ArtPx(BoardArt.One.Photo * k), ArtPx(BoardArt.One.Photo * k)); v.Photo.Box.BringToFront();
                        BandRect(v.Clip, plate, 0f, wider, high); BandRect(a.Root.Box, 0f, 0f, wider, high); BandRect(v.Plate, 0f, 0f, wider, high);
                        BandRect(v.Words.Box, 0f, BoardArt.One.RowY * k, wider, ArtPx(BoardArt.One.RowH * k));
                        DressParts(a, Array.Empty<BoardArt.Part>(), 0f); v.Settled = false;
                    }
                }
                else BandRect(v.Root.Box, 0f, y, ArtPx(wide * k), ArtPx(h * k));
                if (!one && a.K != k)
                {
                    a.K = k; float left = ArtPx(say.Lead * k), tallBox = ArtPx(say.BoxH(a.Art) * k), wideBox = ArtPx(box * k);
                    BandRect(v.Photo.Box, 0f, 0f, left, ArtPx(h * k)); BandRect(v.Clip, left, 0f, wideBox, tallBox);
                    BandRect(a.Root.Box, 0f, 0f, wideBox, tallBox); BandRect(v.Plate, 0f, 0f, wideBox, tallBox); BandRect(v.Words.Box, 0f, 0f, wideBox, tallBox);
                    DressParts(a, say.Parts(a.Art, v.Minute), 0f); v.Settled = false;
                }
                PumpArtFaces(a);
                if (!v.On) { v.On = true; DeskShow(v.Root.Box, true); }
                if (!v.Said) { v.Said = true; Plugin.L.LogInfo("[voice-art] on"); }
                AnimateVoice(now);
                if (v.Settled && !mover.Placing) { v.Root.Sit(zoom); if (one) v.Ground.Sit(zoom); }
                return true;

                void Take(VoiceMade made)
                {
                    string id = BoardArt.BoardLook.Of(row).Id ?? BoardArt.BoardLook.Of(skin).Id;
                    bool interrupted = a.Run?.Running == true;
                    bool changed = v.PageShown == null || v.WordsShown != say.Stamp;
                    StopVoiceTurn(v);
                    bool play = id != null && !LabPart.Still && !interrupted && changed &&
                        (!v.On || v.Competition == id);
                    v.Competition = id; v.WordsShown = say.Stamp;
                    if (id != null) v.Quiet = QuietBoard();
                    if (made.Sheets != null)
                    {
                        Swap(ref v.PhotoTex, made.Photo, v.Photo.Box);
                        if (made.Plate.Rgba != null) { Swap(ref v.PlateTex, made.Plate, v.Plate); DeskShow(v.Plate, true); } else DeskShow(v.Plate, false);
                        if (made.Ground.Rgba != null) Swap(ref v.GroundTex, made.Ground, v.Ground.Box);
                        if (made.Man.Rgba != null) a.Set[(int)Shared.Man] = RaisedArt(a, made.Man);
                        // The box comes in once. After that a new line only changes what is in it; a late photo or a new size plays nothing.
                        if (!v.On) v.EnterAt = now;
                        v.PageAt = now; if (!v.On || v.Line != stands) { v.Line = stands; v.ShownAt = now; }
                        DropArtSheets(a, false); foreach (var strip in made.Sheets) a.Sheets[strip.Key] = RaisedArt(a, strip.Value);
                        foreach (var part in a.Parts) part.Id = null;   // dressed again on the new strips; what has already grown stands grown
                        v.LineShown = made.Line; a.K = 0f;
                    }
                    else v.PageAt = now;
                    if (play)
                    {
                        var old = v.WordsTex;
                        if (!v.On) DropBandTexture(ref old);
                        v.WordsTex = RaisedArt(a, made.Words);
                        SetPicture(v.Words.Box, v.WordsTex);
                        var run = a.Run ??= new BoardRun(a.Root.Box, _hidden, true);
                        run.Start(id, BoardArt.MotionKind.Voice, now, one ? place.PlateW : box,
                            one ? BoardArt.One.RowH : say.BoxH(a.Art), one ? BoardArt.One.RowY : 0f, k, old, v.WordsTex);
                    }
                    else Swap(ref v.WordsTex, made.Words, v.Words.Box);
                    v.PageShown = made.Page; v.Settled = false;
                }
            }
            catch (Exception e) { FailVoice(e.GetBaseException().Message); return false; }

            void Swap(ref Texture2D slot, BoardArt.Picture made, VisualElement place) { var old = slot; slot = RaisedArt(_voice.Art, made); SetPicture(place, slot); DropBandTexture(ref old); }
        }

        /// <summary>A press on a page dot of the 비서's line. False = the press was not on one.</summary>
        private bool TapVoice()
        {
            var v = _voice; if (v?.On != true || v.Voice is not { Turns: > 1 } say) return false;
            int dot = say.Joined ? DotUnder(v.Words.Box, say.Place.PlateW, say.RowDotX, say.Turns, BoardArt.One.RowH) : DotUnder(v.Art.Root.Box, say.Full, say.DotX(v.Art.Art, v.Minute), say.Turns); if (dot < 0) return false;
            var now = DateTime.UtcNow;
            v.Voice = v.Pages[dot]; v.TurnAt = now; v.Held = true; _capHold = now.AddSeconds(DotHold); _deskNextPaint = default;
            return true;
        }

        private VoiceArt MakeVoice(bool bottom)
        {
            var v = new VoiceArt { Bottom = bottom, Art = new ArtBoard { Loading = ArtLetters() } };
            v.Root = LabBox(bottom ? _capCard : _boardCard); v.Root.Box.style.overflow = _hidden; DeskShow(v.Root.Box, false);
            v.Clip = BandBox(v.Root.Box); v.Clip.style.overflow = _hidden; v.Photo = LabBox(v.Root.Box);
            v.Art.Root = LabBox(v.Clip); v.Plate = BandBox(v.Art.Root.Box); v.Words = LabBox(v.Art.Root.Box);
            v.Ground = LabBox(_boardCard); DeskShow(v.Ground.Box, false);
            return v;
        }

        // The first time: the picture rises into its place and the box comes out from behind it. After that only the words change. Then no writes.
        private void AnimateVoice(DateTime now)
        {
            var v = _voice; if (v == null || !v.On || v.Settled) return;
            float t = (float)(now - v.ShownAt).TotalSeconds, turned = (float)(now - v.PageAt).TotalSeconds, came = (float)(now - v.EnterAt).TotalSeconds, k = v.Art.K;
            if (v.Competition != null)
            {
                float opacity = v.Quiet ? Mathf.Clamp01(came / .3f) : 1;
                if (v.One) v.Ground.Pose(0, 0, opacity);
                v.Photo.Pose(0, 0, opacity); v.Art.Root.Pose(0, 0, opacity);
                v.Art.Run?.Tick(now);
                bool moving = v.Art.Run?.Running == true;
                v.Words.Pose(0, 0, moving ? 0 : 1);
                PoseParts(v.Art, 10000f);
                v.Settled = !moving && opacity >= 1;
                return;
            }
            float photo = v.One ? BoardArt.Voice.PhotoIn(came) : BoardArt.Voice.SoloIn(came), box = v.One ? BoardArt.Voice.BoxIn(came) : BoardArt.Voice.SoloIn(came - .07f);
            if (v.One)
            {   // the plate, then the picture, then the words; the card plays its own entrance
                v.Ground.Pose(0f, BoardArt.EnterY(came) * k, BoardArt.EnterFade(came)); v.Art.Root.Pose(0f, 0f, box); box = 1f;
            }
            v.Photo.Pose(0f, 24f * (1f - photo) * k, photo);
            if (!v.One) v.Art.Root.Pose(-(1f - box) * v.Voice.BoxW(v.Art.Art, v.Minute) * k, 0f, box > 0f ? 1f : 0f);
            v.Words.Pose(0f, 0f, v.One ? Math.Min(BoardArt.Voice.WordsIn(came), turned / .2f) : Math.Min(box, BoardArt.Voice.SoloIn(turned)));
            float end = PoseParts(v.Art, t);
            v.Settled = came > BoardArt.Voice.Length && t > end && turned > (v.One ? .25f : .42f);
        }

        private static void StopVoiceTurn(VoiceArt v)
        {
            if (v.Art.Run?.Running != true) return;
            v.Art.Run.Stop(); v.Words.Pose(0, 0, 1);
        }

        private void HideVoice()
        {
            var v = _voice; if (v == null || !v.On) return;
            StopVoiceTurn(v); v.On = false; DeskShow(v.Root.Box, false); DeskShow(v.Ground.Box, false);
        }

        private void ReleaseVoice()
        {
            var v = _voice; _voice = null; if (v == null) return;
            FreeArt(v.Art); DropBandTexture(ref v.PhotoTex); DropBandTexture(ref v.PlateTex); DropBandTexture(ref v.WordsTex); DropBandTexture(ref v.GroundTex);
            try { v.Root.Box.RemoveFromHierarchy(); v.Ground.Box.RemoveFromHierarchy(); } catch (Exception) { }
        }

        private void FailVoice(string why)
        {
            _voiceBroken = why;
            try { Plugin.L.LogWarning("[voice-art] off, the older 비서 line stays: " + why); } catch (Exception) { }
            try { ReleaseVoice(); } catch (Exception) { }
        }
    }
}
