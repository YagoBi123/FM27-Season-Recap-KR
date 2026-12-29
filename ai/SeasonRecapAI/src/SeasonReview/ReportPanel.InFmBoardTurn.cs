using System;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.UIElements;
using Kind = SeasonReview.BoardArt.MotionKind;
using Source = SeasonReview.BoardArt.MotionSource;
using Layer = SeasonReview.BoardArt.MotionLayer;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // SPI_GETCLIENTAREAANIMATION is a query only. No app, game or Windows setting is written.
        [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW")]
        private static extern bool BoardAnimationSetting(uint request, uint unused, out int enabled, uint flags);
        private static bool QuietBoard()
        {
            try { return OperatingSystem.IsWindows() && BoardAnimationSetting(0x1042, 0, out int on, 0) && on == 0; }
            catch (Exception) { return false; }
        }

        // One reusable clip and one unscaled source picture. No SetPicture closure or style lookup in the tick.
        private sealed class Slice
        {
            private readonly LabPart _clip, _image;
            private readonly IStyle _box, _picture;
            private Texture2D _texture;
            private float _w, _h, _pw, _ph;
            private int _ink = -1;
            internal Slice(VisualElement host, StyleEnum<Overflow> hidden)
            {
                _clip = new LabPart(BandBox(host)); _image = new LabPart(BandBox(_clip.Box));
                _box = _clip.Box.style; _picture = _image.Box.style;
                _box.overflow = hidden;
                _box.left = _box.top = _picture.left = _picture.top = 0f;
                _clip.Hide();
            }
            internal void Hide() => _clip.Hide();
            internal void Clear()
            {
                Hide();
                if (!ReferenceEquals(_texture, null)) { _picture.backgroundImage = new StyleBackground(StyleKeyword.None); _texture = null; }
            }
            internal void Show(in Layer p, Texture2D texture, float k, float width, float height)
            {
                bool fill = p.Source == Source.Fill, mark = p.Source == Source.Mark;
                if (!fill && ReferenceEquals(texture, null)) { Hide(); return; }
                float w = p.W * k, h = p.H * k;
                if (_w != w) _box.width = _w = w;
                if (_h != h) _box.height = _h = h;
                int ink = fill ? p.Ink : -1;
                if (_ink != ink) { _ink = ink; _box.backgroundColor = fill ? ArtInk(ink) : Color.clear; }
                if (!ReferenceEquals(_texture, texture))
                {
                    _picture.backgroundImage = fill ? new StyleBackground(StyleKeyword.None) : new StyleBackground(texture);
                    _texture = texture;
                }
                if (!fill)
                {
                    float pw = mark ? w : width * k, ph = mark ? h : height * k;
                    if (_pw != pw) _picture.width = _pw = pw;
                    if (_ph != ph) _picture.height = _ph = ph;
                    _image.Pose(mark ? 0 : -p.X * k, mark ? 0 : -p.Y * k, 1f);
                }
                _clip.Pose((p.X + p.Dx) * k, (p.Y + p.Dy) * k, p.Alpha, p.Sx, p.Angle, p.Sy);
            }
        }

        private sealed class BoardRun
        {
            internal readonly VisualElement Host;
            private readonly Slice[] _slices;
            private readonly Layer[] _layers;
            private readonly bool _voice;
            private int _used;
            private DateTime _at;
            private float _w, _h, _k, _end;
            private Kind _kind;
            private string _id;
            private bool _quiet;
            private Texture2D _old, _prior, _current, _cover, _mark;
            private BoardArt.ChangeSet _changes;
            internal bool Running { get; private set; }
            internal float DetailTime { get; private set; }
            internal BoardArt.ChangeSet Changes => _changes;

            internal BoardRun(VisualElement parent, StyleEnum<Overflow> hidden, bool voice)
            {
                Host = BandBox(parent); Host.style.overflow = hidden;
                _voice = voice;
                int n = voice ? 5 : 18;
                _slices = new Slice[n]; _layers = new Layer[n];
                for (int i = 0; i < n; ++i) _slices[i] = new Slice(Host, hidden);
                DeskShow(Host, false);
            }

            // Takes ownership of outgoing and (only on a return to a page) prior. The other pictures belong to the board.
            internal void Start(string id, Kind kind, DateTime now, float w, float h, float y, float k,
                Texture2D outgoing, Texture2D current, Texture2D cover = null, Texture2D mark = null,
                BoardArt.ChangeSet changes = null, Texture2D prior = null)
            {
                Stop();
                _w = w; _h = h; _k = k; _at = now; _kind = kind; _id = id;
                _old = outgoing; _prior = prior; _current = current; _cover = cover; _mark = mark;
                _quiet = QuietBoard();
                _changes = !_quiet && changes?.Count > 0 ? changes : null;
                _end = kind switch { Kind.Open => 1.07f, Kind.Goal => .92f, Kind.Voice => .50f,
                    Kind.Figure => _quiet ? .42f : .58f, _ => _changes != null ? .58f : .42f };
                Running = true;
                BandRect(Host, 0, y * k, w * k, h * k); DeskShow(Host, true);
            }

            internal void Stop()
            {
                if (!Running) return;
                Running = false;
                foreach (var box in _slices) box.Clear();
                _used = 0; DeskShow(Host, false);
                _current = _mark = _cover = null; _changes = null;
                DropBandTexture(ref _old); DropBandTexture(ref _prior);
            }

            // Return opacity for the minute, live badges and photos. They remain above the moving plate.
            internal float Tick(DateTime now)
            {
                if (!Running) return 1f;
                float t = Math.Max(0, (float)(now - _at).TotalSeconds);
                if (LabPart.Still || t >= _end) { Stop(); return 1f; }
                int n = 0;
                bool turning = _kind == Kind.Page && _changes != null;
                // Reuse exactly one layer budget. The turn puts the last visit on screen first.
                // At .42 the detail pass owns the same slots unconditionally, with no intermittent gaps.
                bool detail = _changes != null && (!turning || t >= .42f);
                DetailTime = !detail ? 0 : turning ? .14f + (t - .42f) * (.44f / .16f) : t;
                int count = detail ? _changes.Frame(_layers, DetailTime)
                    : BoardArt.Wipe(_layers, _id, _kind == Kind.Figure ? Kind.Page : _kind, t, _w, _h, _quiet);
                for (int i = 0; i < count; ++i) Show(_layers[i], detail);
                for (int i = n; i < _used; ++i) _slices[i].Hide();
                _used = n;
                float enters = _kind == Kind.Figure ? 0f : _kind == Kind.Open ? 1.07f : _kind == Kind.Goal ? .92f : .42f;
                return _quiet ? Mathf.Clamp01(t / _end) : Mathf.Clamp01(1f - (enters - t) / .13f);

                void Show(in Layer p, bool detail)
                {
                    var picture = p.Source switch
                    {
                        Source.Old => detail && _kind == Kind.Page ? _prior : _old ?? _current,
                        Source.New => !detail && turning ? _prior ?? _current : _current,
                        Source.Cover => _cover, Source.Mark => _mark, _ => null
                    };
                    // Voice has no outgoing line on entry. Opening never borrows stale words.
                    if (_voice && p.Source == Source.Old) picture = _old;
                    float width = _voice || p.Source == Source.Cover ? _w : BoardArt.Width;
                    _slices[n++].Show(p, picture, _k, width, _h);
                }
            }
        }

        private static void StopBoard(ArtBoard a)
        {
            if (a?.Run?.Running != true) return;
            a.Run.Stop();
            if (a.Still != null)
            {
                a.Still.style.backgroundImage = new StyleBackground(a.StillTex);
                a.StillPose.Pose(0, 0, 1);
                PoseParts(a, 10000f);
            }
        }

        private static void PlainTurn(ArtBoard a, float t)
        {
            if (t < .25f && !LabPart.Still) { a.StillPose.Pose(0, 0, BoardArt.EnterFade(t)); return; }
            a.StillPose.Pose(0, 0, 1); a.Turning = false;
            a.Under.style.backgroundImage = new StyleBackground(StyleKeyword.None);
            DeskShow(a.Under, false);
        }

        private static void PlayBoard(ArtBoard a, DateTime now)
        {
            a.Root.Pose(0, 0, 1);
            a.Water.Pose(0, 0, .2f);
            var run = a.Run;
            bool playing = run?.Running == true;
            float live = playing ? run.Tick(now) : 1f;
            a.Settled = run?.Running != true;
            if (playing && a.Settled) a.Still.style.backgroundImage = new StyleBackground(a.StillTex);
            a.StillPose.Pose(0, 0, live);
            if (a.Settled) { PoseParts(a, 10000f); return; }
            if (live <= 0 || run.Changes == null) return;
            for (int i = 0; i < a.Used; i++)
            {
                var slot = a.Parts[i]; var p = slot.Part;
                if (p.Look is not (BoardArt.Look.OurCrest or BoardArt.Look.Club or BoardArt.Look.Man or BoardArt.Look.Badge)) continue;
                run.Changes.Follow(p.X + p.W / 2, p.Y + p.H / 2, run.DetailTime, out float dx, out float dy);
                slot.Pose.Pose(dx * a.K, dy * a.K, 1f);
            }
        }
    }
}