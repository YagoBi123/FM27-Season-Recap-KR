using System;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.UIElements;
using Source = SeasonReview.GoalBar.EventSource;
using Layer = SeasonReview.GoalBar.EventLayer;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // SPI_GETCLIENTAREAANIMATION is a query only. No app, game or Windows setting is written.
        [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW")]
        private static extern bool EventAnimationSetting(uint request, uint unused, out int enabled, uint flags);
        private static bool QuietEvent()
        {
            try { return OperatingSystem.IsWindows() && EventAnimationSetting(0x1042, 0, out int on, 0) && on == 0; }
            catch (Exception) { return false; }
        }

        // One reusable clip and one unscaled source picture. No SetPicture closure or style lookup in the tick.
        private sealed class EventSlice
        {
            private readonly LabPart _clip, _image;
            private readonly IStyle _box, _picture;
            private Texture2D _texture;
            private float _w, _h, _pw, _ph;
            private int _ink = -1;
            internal EventSlice(VisualElement host, StyleEnum<Overflow> hidden)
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
                if (_ink != ink) { _ink = ink; _box.backgroundColor = fill ? LabInk(ink) : Color.clear; }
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

        // Layout is fixed for the lifetime of this scene. Only the five clock cells can
        // change text. The timer reuses ten strings and doesn't rebuild the plate.
        private sealed class EventView
        {
            internal readonly VisualElement Host;
            internal readonly LabPart Before, Captions;
            internal readonly Label[] Names = new Label[11], Timer = new Label[5];
            internal readonly EventSlice[] Slices = new EventSlice[16];
            internal readonly Layer[] Plan = new Layer[16];
            internal Texture2D Plate, Mark, Previous;
            internal int Used, Second;
            internal float Unit;
            internal bool Quiet;
            private static readonly string[] Numbers = { "0", "1", "2", "3", "4", "5", "6", "7", "8", "9" };

            internal EventView(ReportPanel panel, VisualElement parent)
            {
                Host = BandBox(parent); Host.SendToBack();
                if (panel._clip) Host.style.overflow = panel._hidden;
                Before = new LabPart(BandBox(Host)); Before.Hide();
                for (int i = 0; i < Slices.Length; i++) Slices[i] = new EventSlice(Host, panel._hidden);
                Captions = new LabPart(BandBox(Host)); Captions.Hide();
            }

            internal void Bind(ReportPanel panel, GoalBar bar)
            {
                Quiet = LabPart.Still || !panel._clip || QuietEvent();
                Second = -1;
                for (int i = 0; i < Names.Length; i++)
                {
                    bool show = i < bar.EventWords.Length && !string.IsNullOrEmpty(bar.EventWords[i]) && bar.EventLine(i).Shown > 0;
                    if (show) (Names[i] ??= panel.BandLabel(Captions.Box, Color.white)).text = bar.EventWords[i];
                    if (Names[i] != null) SetScorerDisplay(Names[i], show);
                }
                for (int i = 0; i < Timer.Length; i++)
                {
                    if (bar.Plate == "check") Timer[i] ??= panel.BandLabel(Captions.Box, Color.white);
                    if (Timer[i] != null) SetScorerDisplay(Timer[i], bar.Plate == "check");
                }
                SetScorerDisplay(Host, true);
            }

            internal void Layout(GoalBar bar, GoalFxArt.Item e, float left, float top, float u)
            {
                float k = Unit = e.W * u / bar.Width;
                BandRect(Host, left + e.X * u, top + e.Y * u, e.W * u, e.H * u);
                BandRect(Before.Box, 0, 0, e.W * u, e.H * u);
                BandRect(Captions.Box, 0, 0, e.W * u, e.H * u);
                for (int i = 0; i < bar.EventWords.Length && i < Names.Length; ++i)
                {
                    var line = bar.EventLine(i);
                    if (line.Shown <= 0f || Names[i] == null) continue;
                    float room = line.Wide, x = line.X - (line.Side < 0 ? 0 : line.Side > 0 ? room : room * .5f);
                    float fit = Math.Min(line.Size, room / Math.Max(1f, 1.06f * CastInkEm(bar.EventWords[i])));
                    BandRect(Names[i], x * k, (line.Y - line.Size * .85f) * k, room * k, line.Size * 1.7f * k);
                    var style = Names[i].style;
                    style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip);
                    style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                    style.fontSize = new StyleLength(fit * k);
                    style.color = new StyleColor(LabInk(line.Rgb));
                    style.unityTextAlign = new StyleEnum<TextAnchor>(line.Side < 0 ? TextAnchor.MiddleLeft :
                        line.Side > 0 ? TextAnchor.MiddleRight : TextAnchor.MiddleCenter);
                }
                if (bar.Plate != "check") return;
                var at = bar.EventClock();
                float size = at.Size * k;
                for (int i = 0; i < 5; i++)
                {
                    BandRect(Timer[i], at.X * k + (i - 2) * size * .68f - size * .5f, at.Y * k - size, size, 2 * size);
                    Timer[i].style.fontSize = new StyleLength(size);
                    Timer[i].style.color = new StyleColor(LabInk(at.Ink));
                }
            }

            internal void Clock(float age)
            {
                int sec = (int)Math.Clamp(age - .35f, 0, 5999);
                if (sec == Second) return;
                if (Second < 0) Timer[2].text = ":";
                if (sec / 600 != Second / 600 || Second < 0) Timer[0].text = Numbers[sec / 600];
                if (sec / 60 != Second / 60 || Second < 0) Timer[1].text = Numbers[sec / 60 % 10];
                if (sec / 10 != Second / 10 || Second < 0) Timer[3].text = Numbers[sec / 10 % 6];
                Timer[4].text = Numbers[sec % 10]; Second = sec;
            }

            internal void EndCheck()
            {
                Before.Hide();
                Before.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                DropBandTexture(ref Previous);
            }

            internal void Clear()
            {
                SetScorerDisplay(Host, false);
                if (!ReferenceEquals(Previous, null)) EndCheck();
                while (Used > 0) Slices[--Used].Clear();
                Captions.Hide();
                if (!ReferenceEquals(Plate, null)) DropBandTexture(ref Plate);
                if (!ReferenceEquals(Mark, null)) DropBandTexture(ref Mark);
            }
        }

        private static void EndGoalEvent(GoalFx fx)
        {
            if (fx?.EventRun != true) return;
            CloseEvent(fx.Bar);
            fx.EventRun = fx.Held = fx.Active = false;
            fx.Live = fx.Next = null; fx.Painting = null;
        }

        private static void CloseEvent(BarPlay p)
        {
            if (p?.Scene?.Bar.EventEnabled != true) return;
            p.Events?.Clear();
            p.Scene = null;
            p.Crest[0].Hide(); p.Crest[1].Hide();
        }

        private void ShowEventBar(BarPlay p, GoalFxArt art, GoalFxArt.Scene scene)
        {
            var bar = scene.Bar;
            var v = p.Events ??= new EventView(this, p.Root.Box);
            Texture2D check = null;
            if (!bar.Fresh && p.Scene?.Bar.Plate == "check")
            {
                check = v.Plate; v.Plate = null;
            }
            CloseEvent(p);
            p.Art = art; p.Scene = scene; p.Job = null; p.Back = null; p.Still = false; p.On = scene.BarAt;
            p.Picture.Hide(); p.Crest[0].Hide(); p.Crest[1].Hide();
            v.Previous = check;
            if (check != null) SetPicture(v.Before.Box, check);
            v.Bind(this, bar);
            v.Plate = BakeLabPixels(scene.BarW, scene.BarH, scene.BarPx) ?? throw new Exception("event texture");
            scene.BarPx = null;
            var sprite = bar.EventSprite; bar.EventSprite = default;
            if (!v.Quiet && sprite.Rgba != null) v.Mark = BakeLabPixels(sprite.W, sprite.H, sprite.Rgba);
        }

        private static void TickEventBar(BarPlay p, float age, float total)
        {
            var bar = p.Scene.Bar; var v = p.Events;
            if (bar.Plate == "check") v.Clock(age);
            bool quiet = v.Quiet || LabPart.Still;
            bool rest = GoalBar.EventRest(bar.Plate, age, total, bar.Fresh, quiet);
            if (!ReferenceEquals(v.Previous, null))
            {
                float fade = quiet ? .18f : .19f;
                if (age >= fade) v.EndCheck();
                else v.Before.Pose(0, 0, 1 - age / fade);
            }
            if (rest && p.Still) return;
            p.Still = rest;
            p.Root.Pose(0, 0, 1);
            int count = GoalBar.EventFrame(v.Plan, bar.Id, bar.Plate, age, total, bar.Width, bar.Height, bar.Fresh, quiet);
            while (v.Used > count) v.Slices[--v.Used].Clear();
            v.Used = count;
            for (int i = 0; i < count; ++i)
            {
                ref readonly var layer = ref v.Plan[i];
                var image = layer.Source == Source.Mark ? v.Mark : layer.Source == Source.Fill ? null : v.Plate;
                v.Slices[i].Show(in layer, image, v.Unit, bar.Width, bar.Height);
            }
            float live = GoalBar.EventLive(bar.Plate, age, total, bar.Fresh, quiet);
            v.Captions.Pose(0, 0, live);
            for (int i = 0; i < 2; ++i)
                p.Crest[i].Pose(0, 0, ReferenceEquals(p.Club[i], null) ? 0 : live * bar.EventCrest(i).O);
        }
    }
}