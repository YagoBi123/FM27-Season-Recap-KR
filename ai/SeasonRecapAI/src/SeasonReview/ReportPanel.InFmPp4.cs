using System;
using System.Collections.Generic;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // R6 uses one prebuilt UI Toolkit tree. Sizes here are logical pixels, converted
        // once to panel units, with the saved user transform applied by the mover.
        // Broadcast table. These heights are shared by layout, the scroll window and
        // the mover so even the largest saved zoom still exposes the whole drawer.
        private const float P4BandH = 42, P4PodH = 43, P4TabsH = 33, P4HeadingsH = 24,
            P4TickerH = 28, P4TeamH = 30, P4AlertH = 24, P4RowH = 30, P4DrawerH = 42, P4WhyH = 44, P4FoeH = 28, P4MoveW = 46, P4CondW = 70, P4SwapH = 30, P4LegendH = 20;
        private const float Pp4MinOpen = P4BandH + 6 + P4TeamH + P4WhyH + P4TabsH + P4HeadingsH + P4TickerH + P4RowH + P4DrawerH;
        private const float P4PosW = 40, P4CountW = 26, P4StatW = 44, P4BodyW = 31,
            P4RingW = 30, P4ChipW = 40;
        private static float P4FoldedH(Pp4View v) => v.HeaderH +
            ((v.HasTeam ? P4TeamH : 0) + (v.HasPod ? v.PodH : 0) + v.Whys * P4WhyH + (v.Alerts > 0 ? v.Alerts * P4AlertH + 5 : 0) + (v.HasTicker ? P4TickerH : 0)) * v.Unit;
        private static float P4Fixed(Pp4View v) => P4FoldedH(v) +
            (P4TabsH + (v.HasFoe ? P4FoeH : 0) + (v.Tab == 0 ? P4HeadingsH : v.HasOff ? P4SwapH : 0)) * v.Unit;

        private Pp4View _pp4;
        private bool _ppBuiltFour;
        private static float Pp4Unit() => Mathf.Max(PpPx(1f), .87f / PpPanelScale());   // infm-fit-small-v1: under 1080p the board follows the screen further (floor 10 real px text)
        private static float Pp4Top() => Mathf.Max(PpPx(110f), 106f / PpPanelScale());
        private static float Pp4Bottom() => Mathf.Max(PpPx(170f), Screen.height * .25f / PpPanelScale());
        private static float Pp4Room() => Mathf.Min(Screen.height * .55f / PpPanelScale(),
            Screen.height / PpPanelScale() - Pp4Top() - Pp4Bottom());

        private static Color P4Rgb(int rgb) => new((rgb >> 16) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f);
        private static Color P4Paper => Set51.Panel;
        private static Color P4Ink => Set51.Text;
        private static Color P4Grey => Set51.Dim;
        private static Color P4Muted => Set51.Muted;
        private static Color P4Edge => Set51.Line;
        private static Color P4Amber => Set51.Gold;
        private static Color P4Hover => Set51.Cell;
        private static Color P4Selected => Set51.Gold;
        private static Color P4Green => Set51.Mint;
        private static Color P4Lead => Set51.Mint;
        private static Color P4Assist => Set51.Sky;
        private static readonly Color P4GreenBg = P4Rgb(0x123c40), P4Yellow = P4Rgb(0xffca52), P4YellowBg = P4Rgb(0x443611),
            P4TiredBg = P4Rgb(0x42252a), P4TiredInk = P4Rgb(0xff9f9f), P4Silver = P4Rgb(0xb9c3d1), P4Bronze = P4Rgb(0xc98b5b),
            P4AssistBg = P4Rgb(0x3a2a5c);

        private InFmLook _ppLook;
        private bool P4Stock => _ppLook.Id == "muk";

        // Keep references owned by the existing board. Theme changes don't drop portraits,
        // rebuild the ring atlas, reset scrolling or expose a held match update.
        private enum P4Tone : byte { Text, Dim, Accent, Muted, Alert, Cell, Head, Surface, Rule, Crest, Control, Divider, Left, Top }
        private Color P4Colour(P4Tone role) => role switch
        {
            P4Tone.Text => _ppLook.Text,
            P4Tone.Dim => _ppLook.Dim,
            P4Tone.Accent => _ppLook.Accent,
            P4Tone.Muted => _ppLook.Muted,
            P4Tone.Alert => _ppLook.CancelEdge,
            P4Tone.Cell => _ppLook.Cell,
            P4Tone.Head => _ppLook.Family ? _ppLook.Cell : _ppLook.Head,
            P4Tone.Surface => _ppLook.Bg,
            _ => _ppLook.Divider
        };

        private static Color P4GlassSub => Set51.Sub;
        private static Color P4GlassCell => Set51.Cell;
        private void P4Paint(VisualElement box, Color stock, P4Tone role, bool register = true)
        {
            if (register) _pp4.Colours.Add((box, stock, role));
            var value = new StyleColor(P4Stock ? stock : P4Colour(role));
            switch (role)
            {
                case P4Tone.Surface: case P4Tone.Cell: case P4Tone.Head: box.style.backgroundColor = value; break;
                case P4Tone.Rule: case P4Tone.Crest:
                    P4Border(box, P4Stock && role == P4Tone.Crest ? 2 * _pp4.Unit : _pp4.Unit, P4Stock ? stock : _ppLook.Border);
                    break;
                case P4Tone.Control:
                    if (_ppLook.Family)
                    {
                        box.style.backgroundColor = new StyleColor(_ppLook.Head);
                        box.style.color = new StyleColor(_ppLook.HeadText);
                        P4Border(box, 1f, _ppLook.Id == "e" ? _ppLook.Text : _ppLook.Divider);
                        Round(box, Mathf.Min(4, _ppLook.Radius) * (_pp4?.Unit ?? 1f));
                        break;
                    }
                    box.style.color = new StyleColor(PpHdrBtnFg);
                    Round(box, 3.8f * (_pp4?.Unit ?? 1f));
                    box.style.backgroundColor = new StyleColor(P4Stock ? stock : new Color(.08f, .08f, .08f, 1f));
                    P4Border(box, 1f, new Color(.95f, .70f, .20f, P4Stock ? .65f : 1f));
                    break;
                case P4Tone.Divider: box.style.borderBottomColor = value; break;
                case P4Tone.Left: box.style.borderLeftColor = value; break;
                case P4Tone.Top: box.style.borderTopColor = value; break;
                default: box.style.color = value; break;
            }
        }

        private Label P4Text(VisualElement parent, string text, float px, Color stock, P4Tone role, bool bold = false, bool centre = false)
        {
            var label = P4Text(parent, text, px, P4Stock ? stock : P4Colour(role), bold, centre);
            _pp4.Colours.Add((label, stock, role));
            return label;
        }

        private static Color P4Contrast(Color bg) => RelLum(bg) >= .179f ? Color.black : Color.white;

        private void RefreshPpLook()
        {
            if (_ppObject == null) return;
            // The optional old -fotmob4 layout has separate baked controls.
            if (!_ppBuiltFour) { HideInFmPp("pp look"); return; }
            var v = _pp4;
            if (v == null) return; // build has not sampled the preset yet
            if (!v.Ready) { v.PendingLook = true; return; }
            P4HoverStop(v);
            _ppLook = PushLook(FamilyLook("pp"));
            Array.Clear(v.TeamSeen);
            foreach (var row in v.Alert) row.Tone = row.CondTone = -1;
            if (!ReferenceEquals(v.Wearing, Set51.Wearing))
            {
                for (int i = 0; i < v.Colours.Count; i++) { var (box, stock, role) = v.Colours[i]; v.Colours[i] = (box, Set51.Now(stock, v.Wearing), role); }
                v.Wearing = Set51.Wearing;
            }
            foreach (var (box, stock, role) in v.Colours) P4Paint(box, stock, role, false);
            float oldHeader = v.HeaderH;
            P4Frame(v);
            v.FixedH += v.HeaderH - oldHeader;
            if (v.ScrollH > 0) FitPp4List(_mvPp.Pp4Scale);
            ApplyPp4Band(_ppAppliedBandPal);
            foreach (var r in v.Rows)
            {
                P4RowSkin(r);
                if (r.Stamp is { Left: false, When: <= 0 }) P4CueBadge(r);
                P4RowColour(r);
                P4Rate(r.Tile);
            }
            foreach (var tile in v.Top) P4Rate(tile);
            foreach (var tile in v.Swaps) P4Rate(tile);
            foreach (var tile in v.Pitch)
            {
                tile.RingKey = 255;
                if (tile.Ring != null && tile.Player != null)
                    ApplyPpFitnessRing(tile.Ring, ref tile.RingKey, tile.LastCond, tile.Arc);
                P4Rate(tile);
                P4Event(tile.Event, tile.EventCache == "도움");
                if (tile.EventCache == "") tile.Event.style.backgroundColor = new StyleColor(PpCardYellow);
            }
            if (v.TagTone.HasValue) P4TickerTag(v, v.TagTone.Value);
            for (int i = 0; i < v.KeyPatch.Length; i++)
                v.KeyPatch[i].style.backgroundColor = new StyleColor(P4Legend(i));
            _ppNextData = DateTime.MinValue;
        }

        private void P4Frame(Pp4View v)
        {
            bool cast = _ppLook.Id == "bcast";
            var board = _ppBoard;
            float u = v.Unit;
            if (_ppLook.Family)
            {
                // Include the actual frame in the 55% height budget, including after a live switch.
                float rail = _ppLook.Id is "e" or "f" or "arcade" or "manga" or "alley" ? 3 : 2;
                float top = _ppLook.Id is "a" or "c" ? 3 : rail;
                board.style.backgroundColor = new StyleColor(CfgBg(_ppLook.Bg, "pp"));
                P4Border(board, rail * u, _ppLook.Rim);
                board.style.borderTopWidth = top * u;
                if (top > rail) board.style.borderTopColor = new StyleColor(_ppLook.Accent);
                Round(board, _ppLook.Radius * u);
                v.HeaderH = (P4BandH + top + rail) * u;
                return;
            }
            if (P4Stock)
            {
                // pp-set-v1: dark glass panel, hairline edge, as the info board and fan chat.
                board.style.backgroundColor = new StyleColor(CfgBg(new Color(P4Paper.r, P4Paper.g, P4Paper.b, .96f), "pp"));
                P4Border(board, u, new Color(1f, 1f, 1f, .14f));
                Round(board, 10f * u);
                v.HeaderH = (P4BandH + 2) * u;
                return;
            }
            board.style.backgroundColor = new StyleColor(_ppLook.Bg);
            P4Border(board, u, _ppLook.Border);
            board.style.borderLeftWidth = 4f * u;
            board.style.borderTopWidth = (cast ? 3f : 1f) * u;
            board.style.borderTopColor = new StyleColor(cast ? _ppLook.Accent : _ppLook.Border);
            Round(board, _ppLook.Radius * u);
            v.HeaderH = (P4BandH + (cast ? 4 : 2)) * u;
        }

        private void P4Tabs(Pp4View v)
        {
            bool club = _ppLook.Id == "folio";
            for (int t = 0; t < v.Tabs.Length; t++)
            {
                var label = v.Tabs[t];
                if (P4Stock)
                {
                    label.style.backgroundColor = new StyleColor(t == v.Tab ? Set51.Gold : Color.clear);
                    label.style.color = new StyleColor(t == v.Tab ? Set51.Ink : P4Muted);
                    Round(label, 5 * v.Unit);
                    continue;
                }
                var selected = club ? _ppAppliedBandPal.Left : _ppLook.Accent;
                label.style.backgroundColor = new StyleColor(t == v.Tab ? selected : _ppLook.Bg);
                var ink = _ppLook.Family ? _ppLook.OnAccent : P4Contrast(selected);
                label.style.color = new StyleColor(t == v.Tab ? ink : _ppLook.Dim);
                Round(label, Mathf.Min(10, _ppLook.Radius) * v.Unit);
            }
        }

        // The legend, podium, table, pitch and bench share one set of thresholds.
        // A worn piece retains its own FM rating bridge.
        private void P4RatingColours(float rating, out Color bg, out Color fg)
        {
            if (!_ppLook.Family)
            {
                ResolvePpRatingChipColours(rating, out bg, out fg);
                if (rating <= 0)
                {
                    bg = P4Stock ? P4Edge : _ppLook.Cell;
                    fg = P4Stock ? P4Muted : _ppLook.Dim;
                }
                return;
            }
            byte tier = PpChipRatingTier(rating);
            if (_ppLook.Concept) { ConceptRating(tier, out bg, out fg); return; }
            bg = tier switch
            {
                4 => P4Rgb(0x1f5aaf), 3 => P4Rgb(0x086845), 1 => P4Rgb(0xb73132),
                2 => P4Rgb(_ppLook.Id switch
                {
                    "a" => 0x304660, "b" => 0xdce5e8, "c" => 0x443c70,
                    "d" => 0x205b52, "e" => 0xe6c69c, "g" => 0x103836, _ => 0x39413c
                }),
                _ => Color.clear
            };
            fg = tier == 0 ? _ppLook.Dim : tier == 2 ? _ppLook.Text : Color.white;
        }

        private Color P4Legend(int index)
        {
            P4RatingColours(8f - index, out var bg, out _);
            return bg;
        }

        private void P4Rate(Pp4Tile tile, bool restyle = true)
        {
            if (tile.Rating == null) return;
            P4RatingColours(tile.LastRating, out var bg, out var fg);
            if (_ppLook.Family && !_ppLook.Concept && tile.Cue != P4Cue.None)
            {
                bg = P4CueInk(tile.Cue);
                fg = P4CueFill(tile.Cue);
            }
            uint fill = PackPpColor32(bg), ink = PackPpColor32(fg);
            if (!restyle && tile.RateBg == fill && tile.RateFg == ink) return;
            tile.RateBg = fill; tile.RateFg = ink;
            var rt = tile.Rating;
            rt.style.backgroundColor = new StyleColor(bg);
            rt.style.color = new StyleColor(fg);
            if (restyle)
            {
                float radius = _ppLook.Family ? _ppLook.Id is "d" or "najeon" or "alley" or "groovy" or "pure" ? 11 : Mathf.Min(5, _ppLook.Radius)
                    : tile.TableRow ? 5 : 4;
                Round(rt, radius * _pp4.Unit);
                ConceptChip(tile);
                if (_ppLook.Id == "f") P4Border(rt, _pp4.Unit, P4Rgb(0x676b5a));
                else if (_ppLook.Id == "manga") P4Border(rt, 2 * _pp4.Unit, _ppLook.Text);
                else P4Border(rt, 0, Color.clear);
            }
        }

        private void P4Event(Label badge, bool assist)
        {
            if (badge == null) return;
            if (P4Stock)
            {
                badge.style.backgroundColor = new StyleColor(assist ? P4AssistBg : P4GreenBg);
                badge.style.color = new StyleColor(assist ? P4Assist : P4Green);
                Round(badge, 3 * _pp4.Unit);
                return;
            }
            var fill = assist ? _ppLook.Assist : _ppLook.Accent;
            badge.style.backgroundColor = new StyleColor(fill);
            badge.style.color = new StyleColor(P4Contrast(fill));
            Round(badge, Mathf.Min(8, _ppLook.Radius) * _pp4.Unit);
        }

        // Change both labels in place, including during a count-up. Keep the
        // previous-player snapshot, strip position and animation clock intact.
        private void P4CounterSkin(Pp4Counter c, P4Cue cue)
        {
            if (c == null) return;
            c.Fill = P4Stock ? (c.Assist ? Set51.Sky : Set51.Gold) :
                !_ppLook.Family ? _ppLook.Text : cue != P4Cue.None ? P4CueInk(cue) :
                c.Assist ? _ppLook.Assist : _ppLook.Accent;
            c.Faint = _ppLook.Family && cue != P4Cue.None ? c.Fill : P4Stock ? Color.clear : _ppLook.Muted;   // pp-up-v1: a 0 is left blank
            c.Old.style.color = new StyleColor(c.Fill);
            P4CounterInk(c, c.Value);
        }

        private void P4CounterInk(Pp4Counter c, int next)
        {
            // pp-tidy-v1: in the glass look a goal or an assist is a solid chip, so scorers stand out in the list.
            bool chip = P4Stock && next > 0;
            c.Box.style.backgroundColor = new StyleColor(chip ? c.Fill : Color.clear);
            if (chip) c.Old.style.color = new StyleColor(Set51.Ink);
            c.Current.style.color = new StyleColor(chip ? Set51.Ink : next > 0 ? c.Fill : c.Faint);
        }

        private enum P4Cue : byte { None, Goal, Low, Enter }

        private Color P4CueFill(P4Cue cue) => cue switch
        {
            P4Cue.Low => P4Rgb(0x9c2e23),
            P4Cue.Enter => P4Rgb(0x0e6659),
            _ => _ppLook.Hot
        };

        private Color P4CueInk(P4Cue cue) => cue == P4Cue.Goal ? _ppLook.HotText : Color.white;

        // The original ring remains mounted for a live switch back to A–F.
        // Allocate the smaller horizontal meter only on a G build or re-skin.
        private void P4GroundFitness(Pp4Row r, int cond)
        {
            if (r.FitnessSlot == null) return;
            if (_ppLook.Concept) { ConceptMeter(r, cond); return; }
            if (_ppLook.Id != "g") { P4BarFitness(r, cond); return; }
            if (r.MeterStyle != null) { r.GroundFitness?.RemoveFromHierarchy(); r.GroundFitness = null; r.MeterStyle = null; }
            if (r.GroundFitness == null)
            {
                float u = _pp4.Unit;
                var cell = r.GroundFitness = P4Box(r.FitnessSlot);
                cell.style.width = 32 * u;
                r.GroundNumber = P4Text(cell, "", 15, _ppLook.Text, true, true);
                var lane = P4Box(cell, 3 * u);
                lane.style.backgroundColor = new StyleColor(_ppLook.Track);
                Round(lane, u);
                r.GroundFill = P4Box(lane, 3 * u);
                Round(r.GroundFill, u);
            }
            var cue = r.Tile.Cue;
            var ink = cue != P4Cue.None ? P4CueInk(cue) : _ppLook.Text;
            r.GroundNumber.style.color = new StyleColor(ink);
            r.GroundNumber.text = cond is > 0 and <= 100 ? ScoreText(cond) : "–";
            r.GroundFill.style.width = new StyleLength(Length.Percent(cond is > 0 and <= 100 ? cond : 0));
            r.GroundFill.style.backgroundColor = new StyleColor(cue != P4Cue.None ? ink : _ppLook.Accent);
        }

        private void P4RowSkin(Pp4Row r)
        {
            var cue = _ppLook.Family ? r.Tile.Cue : P4Cue.None;
            bool marked = cue != P4Cue.None;
            var ink = marked ? P4CueInk(cue) : _ppLook.Dim;
            if (r.No != null)
            {
                Round(r.No, (_ppLook.Family ? Mathf.Min(_ppLook.Radius, 5) : 5) * _pp4.Unit);
                P4NumberSkin(r.Tile, false);
            }
            if (r.Summary != null) r.Summary.style.color = new StyleColor(ink);
            if (r.Card != null) r.Card.style.color = new StyleColor(ink);
            if (r.Body != null) r.Body.style.color = new StyleColor(marked ? ink : _ppLook.CancelEdge);
            if (r.Cond != null)
            {
                r.Cond.style.color = new StyleColor(cue == P4Cue.Low ? P4Rgb(0xffe69d) : marked ? ink : _ppLook.Text);
                r.RingKey = 255;
                P4Show(r.Ring, !P4Meter);
                if (r.GroundFitness != null) P4Show(r.GroundFitness, P4Meter);
                if (P4Meter) P4GroundFitness(r, r.Tile.LastCond);
                else if (r.Stamp.HasValue)
                    ApplyPpFitnessRing(r.Ring, ref r.RingKey, r.Tile.LastCond, r.RingArc, cue);
            }
            P4CounterSkin(r.Goal, cue);
            P4CounterSkin(r.Assist, cue);
        }

        // Reuse the small status label. A real substitution arrow always wins.
        private void P4CueBadge(Pp4Row r)
        {
            bool show = _ppLook.Family && (r.Tile.Cue is P4Cue.Goal or P4Cue.Low);
            P4Show(r.Sub, show);
            if (!show) return;
            var cue = r.Tile.Cue;
            SetPpText(r.Sub, ref r.SubCache, cue == P4Cue.Low ? "!" : "골");
            r.Sub.style.backgroundColor = new StyleColor(P4CueInk(cue));
            r.Sub.style.color = new StyleColor(P4CueFill(cue));
        }

        private void P4NumberSkin(Pp4Tile tile, bool compact)
        {
            if (tile.No == null || !tile.Keeper.HasValue) return;
            bool keeper = tile.Keeper.Value;
            if (compact)
            {
                tile.No.style.backgroundColor = new StyleColor(keeper ? P4Rgb(0x105447) : _ppAppliedBandPal.Left);
                tile.No.style.color = new StyleColor(keeper ? Color.white : _ppAppliedBandPal.Kicker);
                if (tile.Ring == null) P4Border(tile.No, 2 * _pp4.Unit, keeper ? P4Rgb(0x46dec3) : P4Stock ? P4Amber : _ppLook.Accent);
            }
            else if (_ppLook.Family)
            {
                tile.No.style.backgroundColor = new StyleColor(Color.clear);
                tile.No.style.color = new StyleColor(tile.Cue != P4Cue.None ? P4CueInk(tile.Cue) : _ppLook.Dim);
            }
            else
            {
                tile.No.style.backgroundColor = new StyleColor(P4Stock ? P4GlassCell : _ppLook.Cell);
                tile.No.style.color = new StyleColor(P4Stock ? (keeper ? Set51.Gold : Set51.Sky) : _ppLook.Text);
            }
        }

        // Compare the exact rendered inputs, never a hash. Extra role stats and event minutes
        // can change while the player snapshot itself stays identical.
        private readonly record struct Pp4DetailStamp(int Shots, int Target, float Xg, int Passes,
            int Accurate, int Aerial, int Won);
        private readonly record struct Pp4Stamp(string Name, int Shirt, string Display, string Position,
            string Summary, string Body, int Cond, uint Ring, float Rating, uint RateBg, uint RateFg, int Goals, int Assists,
            int When, bool Left, bool Red, bool Yellow, string Minute, bool Injured, bool Dim,
            bool Expanded, bool Narrow, Pp4DetailStamp Stats, P4Cue Cue, float Moved);
        private sealed class Pp4Tile
        {
            public VisualElement Root, Ring;
            public Image Arc;
            public byte RingKey = 255;
            public Label Name, No, Rating, Event, Caption;
            public VisualElement Seam;
            public string CaptionCache, Key, Player, NameCache, NoCache, RatingCache, EventCache;
            public int Shirt = -1, LastCond;
            public P4Cue Cue;
            public string DrawnName;
            public float NameSpace, NameSize;
            public bool? Keeper;
            public bool TableRow;   // Position text is bound separately, including layouts with no position chip.
            public (int Count, int Rank, int Row, int Rows, bool Narrow)? Geometry;
            public float LastRating = -2;
            public uint RateBg, RateFg;
        }

        // Two labels per enabled counter, built once with the row. The lower one
        // is the resting value. A rise reveals the previous value, then slides up.
        private sealed class Pp4Counter
        {
            public VisualElement Box;
            public IStyle Motion;   // cache the IL2CPP style wrapper, including during active ticks
            public Label Old, Current;
            public string OldCache, CurrentCache;
            public Color Fill, Faint;
            public bool Assist;
            public int Value = -2;
            public long Start;
        }

        private sealed class Pp4Row
        {
            // pp-up-v1: tired tint, rating move, pass bar (default look only)
            public bool Tired;
            public float TrendBy;
            public DateTime TrendAt;
            public VisualElement PassBar;
            public int PassPct = -1;
            public Pp4Stamp? Stamp;
            public bool? Visible;
            public Label Move;   // pp-why-v1: the rating of the last 15 minutes
            public VisualElement Info, Second;
            public string MoveCache;
            public int MoveTone = -2;
            public bool? Tall;
            public VisualElement Root, Injury, Face, Ring, Booking, FitnessSlot, RatingSlot;   // pp-pos-face-v1 / pp-ring-v1
            public Image RingArc;
            public string FaceName, ChipCache;
            public byte RingKey = 255;
            public Label Name, No, Sub, Summary, Body, Card, Cond, Rating, Initials;
            public VisualElement GroundFitness, GroundFill, MeterBead;
            public VisualElement[] MeterCells;
            public string MeterStyle;
            public Label GroundNumber;
            public Pp4Counter Goal, Assist;
            public Pp4Tile Tile;
            public string Key => Tile.Key;
            public string SubCache, SummaryCache, CardCache, BodyCache, CondCache;
            public bool? Expanded;
            public bool Hot, Even;
            public bool? Dim;
        }

        private sealed class P4AlertRow
        {
            public VisualElement Root, Fill;
            public Label Pos, Name, Tag, Cond, More;
            public string PosCache, NameCache, TagCache, CondCache, MoreCache;
            public int Tone = -1, CondTone = -1;
        }

        private struct Pp4Events
        {
            public string Yellow, Red;
            public int Goals;
        }

        private sealed class Pp4View
        {
            public bool Ready, PendingLook, SplitFirstBind;
            public bool CanHover;
            public long ViewMatch = long.MinValue;
            public ReportPanel Owner;
            public Color[] Wearing = Set51.Wearing;   // set-purple-v1
            public VisualElement HeaderLine, Clock, Dot, CrestBox, GroundMark, Fade;   // pp-set-v1
            public VisualElement ConceptFrame;
            public Texture2D ConceptHead, ConceptBody;
            public string ConceptKey;
            public Label Kicker;
            public (int Order, int Slice, bool Home, string Label, string Name) Signal;
            public DateTime SignalUntil, TrendUntil;
            public string TrendDay, TrendTeam, TrendName, TrendLine, TrendTag;
            public int TrendClock, TrendCount, TrendShirt, TrendValue;
            public readonly (string Name, int Shirt, int Value)[] Ratings = new (string, int, int)[24];
            public bool SeenSnapshot;
            public readonly List<(VisualElement Box, Color Stock, P4Tone Tone)> Colours = new(320);
            public readonly VisualElement[] KeyPatch = new VisualElement[4];
            public int Tab, LastTab = -1;
            public bool HasTeam, HasPod, HasOff, HasTicker, ByRating, ShowOff, Reveal, RepeatScroll, HideFitness;
            public float ScrollTarget;
            public string Expanded, HomeCache, TickCache, TagCache, MinCache;
            public Label Home, Tick, Tag, Min, Columns, PitchNotice, More, Off, SubTime;
            public string ColumnsCache, SideCaptionCache, SubsCache, MoreCache, StartersCache, SubTimeCache;
            public Label Crest;
            public VisualElement Logo;
            public Texture2D CrestTex;
            public string Letter;
            public readonly Label[] Tabs = new Label[3], Stat = new Label[4], StatTitle = new Label[4];
            public readonly VisualElement[] Cells = new VisualElement[4];
            public readonly string[] StatsCache = new string[4], TitleCache = new string[4];
            public readonly Pp4Row[] Rows = new Pp4Row[24];
            public VisualElement Headings;
            public Label RatingHeading;
            // Snapshot by player, not by rank. A goal can move its scorer to another row.
            public readonly (string Name, int Shirt, int Goals, int Assists)[] Previous = new (string, int, int, int)[24];
            public int PreviousCount;
            public bool Rolling;
            public readonly Pp4Tile[] Top = new Pp4Tile[3], Pitch = new Pp4Tile[11], Swaps = new Pp4Tile[2];
            public readonly int[] Order = new int[24], Group = new int[24];
            public readonly int[] Lane = new int[24], Lanes = new int[6], LaneRow = new int[6];
            public readonly string[] Position = new string[24];
            public int? TagTone;
            public readonly Label[] Bench = new Label[3], BenchSummary = new Label[3];
            public readonly P4HoverPlayer[] Reserves = new P4HoverPlayer[3];
            public P4HoverState Hover;
            public bool Picking;
            public readonly string[] BenchNames = new string[3], BenchCounts = new string[3];
            public VisualElement Detail, Field, Starters, Pod, BenchBody, Ticker, SwapStrip, Key;
            public ScrollView List;
            // pp-team-v1 · pp-alert-v1: team figures under the club name, and in the folded board the men to look at.
            public VisualElement TeamBox, AlertBox;
            public readonly Label[] Team = new Label[4];
            public readonly VisualElement[] TeamBar = new VisualElement[4], TeamUs = new VisualElement[4];   // pp-tidy-v1
            public readonly string[] TeamCache = new string[4];
            public readonly (double, double, bool, uint)[] TeamSeen = new (double, double, bool, uint)[4];
            public readonly P4AlertRow[] Alert = new P4AlertRow[3];
            public int Alerts, TiredAt = -1;
            // pp-why-v1: who to take off and why, with the man on the bench; the man of theirs to watch; the painted first row
            public VisualElement WhyBox, FoeBox;
            public readonly P4WhyRow[] Why = new P4WhyRow[2];
            public int Whys, WhyMost;
            public Label FoeName, FoeNote;
            public string FoeNameCache, FoeNoteCache, HeadSay = "선수 기록", HeadMinute = "";
            public bool HasFoe, HeadOn;
            public SheetView Head;
            public BoardArt.Head1 HeadLine;
            public int TableRows, OpenRow = -1;
            public float Unit, Floor, RowH, BaseRowH, PodH, FixedH, HeaderH, Width, NaturalWidth, DetailH, DetailTop, ScrollH, FieldH, ListHeight = -1;

            public void ResetMatch()
            {
                P4HoverReset(this);
                CanHover = false;
                ViewMatch = long.MinValue;
                // The board can rebind before the push channel polls the new match.
                Tab = 0; LastTab = -1;
                Signal = default;
                SignalUntil = TrendUntil = default;
                TrendCount = TrendClock = 0;
                TrendName = TrendTeam = TrendDay = TrendLine = TrendTag = null;
                SeenSnapshot = false;
                ShowOff = Reveal = RepeatScroll = false;
                Expanded = null;
                PreviousCount = TableRows = 0;
                OpenRow = -1;
                Rolling = false;
                foreach (var row in Rows) if (row != null) row.Stamp = null;
            }
        }

        private static void P4Border(VisualElement e, float width, Color colour)
        {
            e.style.borderTopWidth = e.style.borderBottomWidth = e.style.borderLeftWidth = e.style.borderRightWidth = width;
            e.style.borderTopColor = e.style.borderBottomColor = e.style.borderLeftColor = e.style.borderRightColor = new StyleColor(colour);
        }

        private static void P4Divider(VisualElement e, float width, Color colour)
        {
            e.style.borderBottomWidth = width;
            e.style.borderBottomColor = new StyleColor(colour);
        }

        private static void P4Show(VisualElement e, bool show)
        {
            if (e == null) return;
            var d = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (e.style.display != d) e.style.display = new StyleEnum<DisplayStyle>(d);
        }

        private static VisualElement P4Box(VisualElement parent, float h = 0, bool row = false, float pad = 0)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            if (h > 0) box.style.height = h;
            box.style.flexShrink = 0f;
            if (row)
            {
                box.style.flexDirection = FlexDirection.Row;
                box.style.alignItems = Align.Center;
            }
            if (pad > 0) box.style.paddingLeft = box.style.paddingRight = pad;
            parent.Add(box);
            return box;
        }

        private static void P4Grow(VisualElement e)
        {
            e.style.flexGrow = 1f;
            e.style.flexShrink = 1f;
            e.style.minWidth = e.style.width = 0f;
        }

        private Label P4Text(VisualElement parent, string text, float px, Color colour, bool bold = false, bool centre = false)
        {
            var label = GoalLabel(text, Mathf.Max(px * _pp4.Unit, _pp4.Floor), colour, bold);
            if (centre) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            label.style.flexShrink = 0f;
            parent.Add(label);
            return label;
        }

        private void P4Click(VisualElement button, Action action)
        {
            button.pickingMode = PickingMode.Position;
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
            {
                if (e.button != 0) return;
                e.StopPropagation();
                action();
                _ppNextData = DateTime.MinValue;
            }));
            button.RegisterCallback(down, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(down);
        }

        private static void P4Select(Pp4View v, Pp4Tile tile)
        {
            if (tile.Key == null) return;
            if (v.Tab != 0) P4HoverStop(v);
            v.Expanded = v.Tab == 0 ? PpFour.Toggle(v.Expanded, tile.Key) : tile.Key;
            v.Tab = 0;
            v.Reveal = v.Expanded != null;
        }

        private IEnumerable<(string Piece, string Op)> BuildPp4Steps(VisualElement root)
        {
            foreach (var step in BakePpUiTextureSteps()) yield return step;   // pp-ring-v1: baked fitness rings (sliced, once)
            var v = _pp4 = new Pp4View { Owner = this };
            _ppLook = PushLook(FamilyLook("pp"));
            float u = v.Unit = Pp4Unit();
            v.Floor = 11.5f * u;
            // At 720p the 396px cap fits seven complete rows, even with the
            // thicker broadcast border, all three leaders and a live ticker.
            bool shortScreen = Screen.height <= 800;
            v.WhyMost = shortScreen ? 1 : 2;
            v.RowH = v.BaseRowH = (shortScreen ? 28f : P4RowH) * u;
            v.PodH = shortScreen ? 39f : P4PodH;
            v.FieldH = 366f * u;
            v.DetailH = P4DrawerH * u;
            v.ByRating = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat";

            var board = _ppBoard = P4Box(root);
            board.style.display = DisplayStyle.None;
            board.style.position = Position.Absolute;
            board.style.left = 18f * u;
            board.style.top = Pp4Top();
            v.Width = v.NaturalWidth = Mathf.Min(Screen.width / PpPanelScale() * .5f, Mathf.Max(P4Least(_ppColBody) * u, PpWidthNow * InFmCfg.ScaleFactor("pp")));
            board.style.width = v.Width;
            P4Frame(v);
            board.style.overflow = _hidden;
            yield return ("pp", "BuildBoard");

            var head = P4Box(board);
            var band = _ppHeaderBand = P4Box(head, P4BandH * u, false, 12 * u);
            band.style.justifyContent = Justify.Center;
            // pp-set-v1: the club colour fades to the dark panel in five flat steps (no texture).
            var fade = v.Fade = P4Box(band);
            fade.style.position = Position.Absolute;
            fade.style.left = 0f; fade.style.right = 0f; fade.style.top = 0f; fade.style.bottom = 0f;
            for (int i = 0; i < 5; i++)
            {
                var step = P4Box(fade);
                step.style.position = Position.Absolute;
                step.style.top = 0f; step.style.bottom = 0f; step.style.right = 0f;
                step.style.left = new StyleLength(Length.Percent(30 + 14 * i));
                step.style.backgroundColor = new StyleColor(new Color(.047f, .055f, .075f, .26f));
            }
            var line = v.HeaderLine = P4Box(band, 31f * u, true);
            var crest = v.CrestBox = P4Box(line, 22 * u);
            crest.style.width = 22 * u;
            crest.style.alignItems = Align.Center;
            crest.style.justifyContent = Justify.Center;
            crest.style.overflow = _hidden;
            crest.style.backgroundColor = new StyleColor(Set51.Gold);
            Round(crest, 11 * u);
            v.Crest = P4Text(crest, "", 12, Set51.Ink, true, true);
            v.Logo = P4Box(crest, 18 * u);
            v.Logo.style.width = 18 * u;
            P4Show(v.Logo, false);
            var names = P4Box(line);
            names.style.flexShrink = 1;
            names.style.minWidth = 0;
            names.style.marginLeft = 8 * u;
            names.style.justifyContent = Justify.Center;
            v.Kicker = P4Text(names, "선수 기록", 10, Set51.Gold, true);
            v.Kicker.style.marginBottom = -2 * u;
            v.Home = P4Text(names, "", 15, Color.white, true);
            v.Home.style.flexShrink = 1;
            v.Home.style.minWidth = 0;
            v.Home.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            v.Home.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            v.Home.style.overflow = _hidden;
            P4Grow(P4Box(line));
            // Keep the hover controls off the clock, tabs and player names.
            var live = v.Clock = P4Box(line, 22 * u, true, 8 * u);
            live.style.minWidth = 44 * u;
            live.style.marginLeft = 48 * u;
            live.style.justifyContent = Justify.Center;
            Round(live, 5 * u);
            live.style.backgroundColor = new StyleColor(P4GreenBg);
            var dot = v.Dot = P4Box(live, 7 * u);
            dot.style.width = 7 * u;
            dot.style.marginRight = 4 * u;
            dot.style.backgroundColor = new StyleColor(P4Green);
            Round(dot, 3.5f * u);
            v.Min = P4Text(live, "", 12, P4Green, true);
            v.Min.enableRichText = true;
            yield return ("pp", "BuildHeader");

            var team = v.TeamBox = P4Box(head, P4TeamH * u, true, 10 * u);
            P4Paint(team, Set51.Sub, P4Tone.Head);
            BuildPp4Why(v, head);
            for (int i = 0; i < v.Team.Length; i++)
            {
                // pp-tidy-v1: each figure sits on a thin bar split by the two teams' shares, ours from the left.
                var cell = P4Box(team, 26 * u);
                P4Grow(cell);
                if (i > 0) cell.style.marginLeft = 8 * u;
                v.Team[i] = P4Text(cell, "", 11.5f, Set51.Dim, P4Tone.Dim, false, true);
                v.Team[i].enableRichText = true;
                v.Team[i].style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                v.Team[i].style.height = 19 * u;
                var bar = v.TeamBar[i] = P4Box(cell, 3 * u);
                bar.style.overflow = _hidden;
                Round(bar, 1.5f * u);
                P4Paint(bar, Set51.Line, P4Tone.Cell);
                v.TeamUs[i] = P4Box(bar, 3 * u);
            }
            P4Show(team, false);
            yield return ("pp", "BuildTeam");

            v.Pod = P4Box(head, v.PodH * u, true, 5 * u);
            P4Paint(v.Pod, Set51.Sub, P4Tone.Head);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile();
                tile.Root = P4Box(v.Pod, 38 * u, false, 4 * u);
                P4Grow(tile.Root);
                if (i > 0) tile.Root.style.marginLeft = 3 * u;
                tile.Root.style.justifyContent = Justify.Center;
                P4Paint(tile.Root, Set51.Cell, P4Tone.Cell);
                Round(tile.Root, 5 * u);
                tile.Caption = P4Text(tile.Root, tile.CaptionCache = P4RankNames[i], 11.5f, i == 0 ? P4Amber : P4Muted, i == 0 ? P4Tone.Accent : P4Tone.Dim, true);
                var data = P4Box(tile.Root, 17 * u, true);
                tile.Name = BuildPp4Name(data, u);
                P4Grow(tile.Name);
                P4TrackName(tile, 13);
                tile.Rating = P4Text(data, "", 12, Color.white, true, true);
                tile.Rating.enableRichText = true;
                tile.Rating.style.width = 32 * u;
                tile.Rating.style.height = 17 * u;
                P4Rate(tile);
                P4Click(tile.Root, () => P4Select(v, tile));
                yield return ("pp", "BuildMvp");
            }

            v.WhyBox.BringToFront();
            var tabs = P4Box(head, P4TabsH * u, true, 10 * u);
            string[] tabNames = { "선발", "포메이션", "후보" };
            for (int i = 0; i < 3; i++)
            {
                int tab = i;
                var label = v.Tabs[i] = P4Text(tabs, tabNames[i], 13f, P4Ink, true, true);
                label.style.height = 25 * u;
                Round(label, 5 * u);
                Pad(label, (v.Width < 337 * u ? 2 : 5) * u, 0);
                label.style.marginRight = 3 * u;
                P4Click(label, () =>
                {
                    P4HoverStop(v);
                    v.Tab = tab == 2 && v.Tab == 2 ? 0 : tab;
                    v.Expanded = null; v.ShowOff = v.Reveal = false;
                    v.List.scrollOffset = Vector2.zero;
                });
            }
            P4Grow(P4Box(tabs));
            v.Columns = P4Text(tabs, "", 11.5f, P4Muted, P4Tone.Dim, true, true);
            v.Columns.style.flexShrink = 1;
            v.Columns.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            v.Columns.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            v.Columns.style.overflow = _hidden;
            v.Columns.style.minWidth = 0f;
            // Quick visibility controls for the configured columns. They occupy
            // the tabs' own row and do not change saved pp.cols, order or data.
            var picker = P4Box(head, P4TabsH * u, true, 6 * u);
            P4Show(picker, false);
            var columnsButton = P4Box(tabs, 25 * u, true);
            var columnsGlyph = P4Box(columnsButton, 20 * u);
            columnsGlyph.style.width = 20 * u;
            GearGlyph(columnsGlyph, P4Amber, Set51.Head);
            P4Text(columnsButton, "열", 12f, P4Amber, P4Tone.Accent, true, true);
            columnsButton.style.height = 25 * u;
            columnsButton.style.marginLeft = 4 * u;
            yield return ("pp", "BuildTabs");

            var body = _ppBodyWrap = P4Box(board);
            var headings = v.Headings = P4Box(body, P4HeadingsH * u, true, 10 * u);
            P4Paint(headings, Set51.Head, P4Tone.Head);
            // Borrow the headings slot so the setting also fits a narrow, name-only board.
            _ppHoverOn ??= PpHoverSaved() ?? (!InFmCfg.HasJson || InFmCfg.GetBool("pp", "hover", true));
            string HoverSetting() => "선수 위에 마우스 → 능력치   " + (_ppHoverOn == true ? "켬 ✓" : "끔");
            var setting = P4Text(body, HoverSetting(), 12, P4Amber, P4Tone.Accent, true, true);
            setting.style.height = P4HeadingsH * u;
            P4Paint(setting, Set51.Head, P4Tone.Head);
            P4Show(setting, false);
            P4Click(setting, () =>
            {
                _ppHoverOn = _ppHoverOn != true;
                PpHoverSave(_ppHoverOn == true);   // Fable FIX-1: the choice survives the next FM start
                setting.text = HoverSetting();
                P4HoverStop(v);
            });
            void PickColumns(bool open)
            {
                P4HoverStop(v);
                v.Picking = open;
                P4Show(tabs, !open);
                P4Show(picker, open);
                P4Show(headings, !open && v.Tab == 0);
                P4Show(setting, open);
            }
            P4Click(columnsButton, () => { v.Tab = 0; PickColumns(true); });
            void Heading(string title, float width, bool centre = true, Func<Pp4Row, VisualElement> cell = null)
            {
                var label = P4Text(headings, title, 11.5f, P4Muted, P4Tone.Dim, true, centre);
                if (width > 0) label.style.width = width * u;
                else P4Grow(label);
                if (title == "평점") v.RatingHeading = label;
                if (cell == null) return; // The name and face are always present.
                bool visible = true;
                var item = P4Text(picker, "✓" + title, 12f, P4Ink, P4Tone.Text, true, true);
                P4Grow(item);
                item.style.height = 26 * u;
                P4Click(item, () =>
                {
                    visible = !visible;
                    item.text = (visible ? "✓" : "·") + title;
                    P4Show(label, visible);
                    if (title == "체력") v.HideFitness = !visible;
                    foreach (var row in v.Rows)
                        if (row != null) P4Show(cell(row), visible);
                });
            }
            // Identical order and fixed widths in BuildPp4Row. Only the name flexes.
            for (int i = 0; i < _ppColCount; i++)
            {
                switch (_ppColLayout[i])
                {
                    case PpColKind.Pos: Heading("자리", P4PosW, false, row => row.No); break;
                    case PpColKind.Name: Heading("선수", 0, false); break;
                    case PpColKind.Body: Heading("상태", P4BodyW, true, row => row.Body); break;
                    case PpColKind.Ga:
                        if (_ppColGoal) Heading("골", P4CountW, true, row => row.Goal?.Box);
                        if (_ppColAst) Heading("도움", P4CountW, true, row => row.Assist?.Box);
                        break;
                    case PpColKind.Cond: Heading("체력", P4CondW, true, row => row.FitnessSlot); break;
                    case PpColKind.Rt: Heading("평점", P4StatW + 10, true, row => row.RatingSlot); break;
                }
            }
            Heading("15분 새", P4MoveW, true, row => row.Move);
            var done = P4Text(picker, "완료", 12f, P4Amber, P4Tone.Accent, true, true);
            done.style.width = 34 * u;
            done.style.height = 26 * u;
            P4Click(done, () => PickColumns(false));
            yield return ("pp", "BuildColumnPicker");
            P4Click(headings, () =>
            {
                if (v.Tab != 0) return;
                v.ByRating = !v.ByRating;
                v.Expanded = null;
                v.List.scrollOffset = Vector2.zero;
            });
            yield return ("pp", "BuildColumns");

            v.Head = MakeSheet(band);
            int before = band.childCount;
            void Fold(bool folded)
            {
                // The leaders and last released event remain readable in either size.
                PickColumns(false);
                P4Show(body, !folded); P4Show(tabs, !folded); P4Show(v.Pod, v.HasPod);
                if (!folded) HidePp4Alerts(v);
                if (v.Ready) _mvPp.ApplyPlace();
                _ppNextData = default;
            }
            _mvPp.AttachHeader(this, band, board, board, _ppLook, false, 18f, Pp4Top() * InFmTextK(), v.Width, Fold);
            if (band.childCount >= before + 3)   // win-gear-v2: sliders – ×
            {
                // Attach to the first line's live indicator. This keeps both controls
                // to its left even with a long stoppage-time value.
                var gear = band.ElementAt(before);
                var fold = band.ElementAt(before + 1);
                var close = band.ElementAt(before + 2);
                live.Add(gear); live.Add(fold); live.Add(close);
                StylePpHeaderFloatBtn(gear, 19 * u, 13 * u, 0, 0);
                StylePpHeaderFloatBtn(fold, 19 * u, 13 * u, 0, 0);
                StylePpHeaderFloatBtn(close, 19 * u, 13 * u, 0, 0);
                gear.style.right = fold.style.right = close.style.right = new StyleLength(StyleKeyword.Auto);
                gear.style.left = -67 * u;
                fold.style.left = -45 * u;
                close.style.left = -23 * u;
            }
            var d = LiveMatch.MatchNow;
            _ppAppliedBandPal = ResolvePpClubBandPalette(d, d?.mineHome ?? true, true, preferCrest: true);
            ApplyPpHeaderBandPalette(_ppAppliedBandPal, true);
            yield return ("pp", "BuildBand");

            var list = v.List = new ScrollView(ScrollViewMode.Vertical);
            list.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            list.style.flexShrink = 0f;
            list.contentContainer.style.width = new StyleLength(Length.Percent(100f));
            body.Add(list);
            v.Starters = P4Box(list.contentContainer);
            // When the vertical scrollbar appears (e.g. 720p), the row viewport
            // loses width. Keep the headings over the same fixed-width cells.
            var resize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(InFmCost.Bind<GeometryChangedEvent>(e =>
            {
                float w = e.newRect.width;
                if (w > 0) headings.style.width = w;
            }));
            v.Starters.RegisterCallback(resize, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(resize);
            for (int i = 0; i < v.Rows.Length; i++)
            {
                BuildPp4Row(v, i);
                yield return ("pp", "BuildRow");
            }
            // One permanent drawer fits inside the selected row's bottom margin.
            v.Detail = P4Box(v.Starters, v.DetailH, true);
            v.Detail.style.position = Position.Absolute;
            v.Detail.style.left = v.Detail.style.right = 0f;
            v.Detail.style.borderLeftWidth = 3 * u;
            v.Detail.style.borderLeftColor = new StyleColor(_ppLook.Family ? _ppLook.Accent :
                P4Stock ? P4Selected : _ppLook.ResolveClubEdge(_ppAppliedBandPal.Left));
            P4Paint(v.Detail, Set51.Cell, P4Tone.Cell);
            for (int i = 0; i < 4; i++)
            {
                var cell = v.Cells[i] = P4Cell(v.Detail, 30 * u, i);
                v.Stat[i] = P4Text(cell, "", 13, Color.white, P4Tone.Accent, true, true);
                v.Stat[i].enableRichText = true;
                v.StatTitle[i] = P4Text(cell, "", 11.5f, P4Muted, P4Tone.Dim, false, true);
            }
            P4Show(v.Detail, false);
            yield return ("pp", "BuildMore");

            BuildPp4Pitch(v, list.contentContainer);
            for (int i = 0; i < v.Pitch.Length; i++)
            {
                BuildPp4Node(v, i);
                yield return ("pp", "BuildPitch");
            }

            BuildPp4Bench(v, list.contentContainer, body);
            yield return ("bench", "BuildChip");

            var alerts = v.AlertBox = P4Box(board);
            P4Paint(alerts, Set51.Head, P4Tone.Head);
            alerts.style.borderTopWidth = u;
            P4Paint(alerts, Set51.Line, P4Tone.Top);
            alerts.style.paddingTop = alerts.style.paddingBottom = 2 * u;
            for (int i = 0; i < v.Alert.Length; i++)
            {
                var row = v.Alert[i] = new P4AlertRow { Root = P4Box(alerts, P4AlertH * u, true, 10 * u) };
                row.Root.style.paddingLeft = 7 * u;
                row.Root.style.borderLeftWidth = 3 * u;
                row.Pos = P4Text(row.Root, "", 11.5f, P4Muted, P4Tone.Dim);
                row.Pos.style.width = 36 * u;
                row.Name = P4Text(row.Root, "", 12.5f, P4Ink, P4Tone.Text, true);
                P4Grow(row.Name);
                row.Name.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                row.Name.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                row.Name.style.overflow = _hidden;
                row.Tag = P4Badge(row.Root, P4YellowBg, P4Yellow);
                row.Tag.style.marginRight = 8 * u;
                var meter = P4Box(row.Root, 4 * u);
                meter.style.width = 34 * u;
                meter.style.overflow = _hidden;
                Round(meter, 2 * u);
                P4Paint(meter, Set51.Line, P4Tone.Cell);
                row.Fill = P4Box(meter, 4 * u);
                row.Cond = P4Text(row.Root, "", 12.5f, P4Ink, true, true);
                row.Cond.style.width = 38 * u;
                row.More = P4Text(row.Root, "", 11.5f, P4Muted, P4Tone.Dim, true, true);
                row.More.style.width = 26 * u;
                P4Show(row.Root, false);
                yield return ("pp", "BuildAlert");
            }
            P4Show(alerts, false);

            BuildPp4Foe(v, body);
            v.Ticker = P4Box(board, P4TickerH * u, true, 10 * u);
            P4Paint(v.Ticker, Set51.Head, P4Tone.Head);
            v.Ticker.style.borderTopWidth = u;
            P4Paint(v.Ticker, Set51.Line, P4Tone.Top);
            v.Ticker.style.paddingRight = 28 * u;
            v.Tag = P4Badge(v.Ticker, P4GreenBg, P4Green);
            v.Tick = P4Text(v.Ticker, "", 11.5f, P4Ink, P4Tone.Text, true);
            P4Grow(v.Tick);
            v.Tick.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            v.Tick.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            v.Tick.style.overflow = _hidden;
            // Header + borders, podium, tabs, ticker. Only the middle viewport scrolls.
            v.FixedH = P4Fixed(v);
            P4Show(tabs, !_mvPp.Folded);
            P4Show(body, !_mvPp.Folded);
            _ppVisible = false;
            _ppNextData = default;
            v.Ready = true;
            if (v.PendingLook) { v.PendingLook = false; RefreshPpLook(); }
            yield return ("bench", "BuildBody");
        }

        private void ApplyPp4Band(PpClubBandPalette pal)
        {
            var v = _pp4;
            if (v == null) return;
            ConceptClub(v);
            var look = _ppLook;
            var edge = look.Family ? look.Accent : P4Stock ? P4Selected : look.ResolveClubEdge(pal.Left);
            var club = Set51.Side;   // set-purple-v1: the head of the board is the panel of the info board, no longer the club's shirt
            var onClub = P4Contrast(club);
            _ppBoard.style.borderLeftColor = new StyleColor(look.Family ? look.Rim : P4Stock ? new Color(1f, 1f, 1f, .14f) : edge);
            if (look.Id == "a") _ppBoard.style.borderLeftColor = new StyleColor(pal.Left);
            _ppHeaderBand.style.backgroundColor = new StyleColor(look.Family ? look.Head : P4Stock ? club : pal.Left);
            P4Show(v.Fade, P4Stock && !v.HeadOn);
            P4Show(v.Kicker, P4Stock);
            if (P4Stock) v.Kicker.style.color = new StyleColor(onClub == Color.black ? Set51.Ink : Set51.Text);
            var rule = look.Id switch
            {
                "e" => look.Text, "f" => P4Rgb(0xaf8439), "orbit" => look.Assist,
                "manga" => look.Text, "arcade" => look.Assist, "najeon" => look.Rim, "jersey" => look.Accent,
                "alley" => look.Rim, "snack" or "bill" => look.Text, "groovy" => P4Rgb(0xf0a51f),
                "crst" => look.Accent, "hanji" => look.Text, "dlab" => look.Accent, "isle" => look.Text, "nova" => P4Rgb(0x27d8ff), "fcut" => look.Accent, _ when CompArt.Of(look.Id) is { } k => P4Rgb(k.Rule[k.Rule.Length - 1]),
                _ => P4Stock ? Set51.Edge : look.Divider
            };
            P4Divider(_ppHeaderBand, (look.Id is "orbit" or "manga" ? 3f : look.Id is "e" or "arcade" or "jersey" or "alley" or "snack" or "bill" or "groovy" || P4Stock ? 2f : 1f) * v.Unit, rule);
            P4Divider(v.HeaderLine, look.Id == "e" ? v.Unit : 0f, rule);
            v.Home.style.fontSize = (look.Id == "e" ? 18 : look.Family ? 16 : 15) * v.Unit;
            GroundHeader(ref v.GroundMark, v.HeaderLine, look, v.Unit);
            P4Show(v.CrestBox, look.Id != "g");
            v.CrestBox.style.backgroundColor = new StyleColor(look.Concept ? Color.clear : look.Family ? look.Accent : P4Stock ? onClub : Set51.Gold);
            v.Crest.style.color = new StyleColor(look.Concept ? look.HeadText : look.Family ? look.OnAccent : P4Stock ? club : Set51.Ink);

            float disc = (P4Stock ? 26 : 22) * v.Unit;   // pp-tidy-v1
            v.CrestBox.style.width = v.CrestBox.style.height = disc;
            Round(v.CrestBox, disc / 2);
            v.Logo.style.width = v.Logo.style.height = disc - 4 * v.Unit;
            Array.Clear(v.TeamSeen);   // the share bars follow the club colour

            var clock = v.Clock;
            P4Show(v.Dot, !look.Family && !P4Stock);
            var clockBg = look.Id switch
            {
                "a" => P4Rgb(0xa61f3a), "b" => look.Head, "f" => P4Rgb(0x23251b),
                "manga" => P4Rgb(0xffd400), "depart" => P4Rgb(0x15171a), "arcade" or "najeon" or "jersey" or "alley" or "crst" or "pure" or "nova" => Color.clear,
                "hanji" => P4Rgb(0xb3261e), "metro" or "isle" => Color.white, "fcut" => look.Accent, _ when CompArt.Of(look.Id) is { } k => P4Rgb(k.Tag),
                "snack" => P4Rgb(0xffe75e), "bill" => look.Text, "groovy" => P4Rgb(0xf0a51f),
                _ => look.Family ? look.Accent : P4Stock ? new Color(0f, 0f, 0f, .34f) : P4GreenBg
            };
            var clockInk = look.Id is "manga" or "snack" or "groovy" ? look.Text : look.Id == "bill" ? look.Bg : look.Id == "alley" ? P4Rgb(0xffd95e) : look.Id == "depart" ? look.Accent : look.Id == "najeon" ? look.Assist : look.Id == "isle" ? look.Text : look.Id == "nova" ? Color.white : look.Id == "fcut" ? P4Rgb(0x07150c) : CompArt.Of(look.Id) is { } worn ? P4Rgb(worn.Head) : look.Id is "crst" or "pure" or "metro" ? look.Accent : look.Id is "hanji" or "dlab" ? look.OnAccent : look.Concept || look.Id is "a" or "b" or "f" ? look.HeadAccent : look.Family ? look.OnAccent : P4Stock ? Set51.Gold : P4Green;
            clock.style.backgroundColor = new StyleColor(clockBg);
            P4Border(clock, look.Id == "f" ? v.Unit : look.Id == "manga" ? 2 * v.Unit : 0f, look.Id == "manga" ? look.Text : P4Rgb(0x505041));
            if (look.Id == "a")
            {
                clock.style.borderRightWidth = 4 * v.Unit;
                clock.style.borderRightColor = new StyleColor(look.Accent);
            }
            Round(clock, (look.Id is "d" or "groovy" ? 11 : look.Id is "c" or "depart" || !look.Family ? 5 : 0) * v.Unit);
            v.Min.style.color = new StyleColor(clockInk);
            v.Min.style.fontSize = (look.Concept ? 17 : look.Family ? 15 : P4Stock ? 14 : 12) * v.Unit;
            if (v.RatingHeading != null) v.RatingHeading.style.color = new StyleColor(look.Family ? look.Accent : look.Dim);
            P4Divider(v.Headings, look.Family ? v.Unit : 0f, look.Text);
            for (int i = 0; i < v.Top.Length; i++)
            {
                var top = v.Top[i];
                if (top == null) continue;
                Round(top.Root, (look.Family ? Mathf.Min(5, look.Radius) : 5) * v.Unit);
                // pp-up-v1: today's leader is the wide tile with a gold edge in the default look.
                top.Root.style.flexGrow = P4Stock && i == 0 ? 1.5f : 1f;
                top.Root.style.borderLeftWidth = look.Family && i > 0 ? v.Unit : P4Stock ? 3f * v.Unit : 0f;
                top.Root.style.borderLeftColor = new StyleColor(!P4Stock ? look.Divider : i == 0 ? Set51.Gold : i == 1 ? P4Silver : P4Bronze);
                if (P4Stock) top.Root.style.backgroundColor = new StyleColor(i == 0 ? Color.Lerp(P4GlassCell, Set51.Gold, .09f) : P4GlassCell);
                top.Name.style.color = new StyleColor(look.Family && i == 0 ? look.Accent : look.Text);
            }
            if (v.Detail != null) v.Detail.style.borderLeftColor = new StyleColor(edge);
            if (v.Ready) P4Tabs(v);
            foreach (var tile in v.Pitch) if (tile != null) P4NumberSkin(tile, true);
            foreach (var row in v.Rows)
            {
                if (row == null) continue;
                P4NumberSkin(row.Tile, false);
                if (row.Expanded == true) row.Root.style.borderLeftColor = new StyleColor(edge);
            }
            v.Home.style.color = new StyleColor(look.Family ? look.HeadText : P4Stock ? onClub : pal.Kicker);
            DressPp4Why(v);
            ConceptDress(v);
        }

        private VisualElement P4Cell(VisualElement parent, float height, int index)
        {
            var cell = P4Box(parent, height);
            cell.style.justifyContent = Justify.Center;
            P4Grow(cell);
            if (index > 0)
            {
                cell.style.borderLeftWidth = _pp4.Unit;
                P4Paint(cell, P4Edge, P4Tone.Left);
            }
            return cell;
        }

        private void P4Chip(Pp4Tile tile, VisualElement parent, bool compact)
        {
            float u = _pp4.Unit;
            var rt = tile.Rating = P4Text(parent, "", compact ? 11.5f : 13, Color.white, true, true);
            rt.enableRichText = true;
            rt.style.width = (compact ? 29 : P4ChipW) * u;
            rt.style.height = (compact ? 17 : 22) * u;
            P4Rate(tile);
        }

        private Label P4Badge(VisualElement row, Color bg, Color fg)
        {
            var label = P4Text(row, "", 11.5f, fg, true, true);
            label.style.backgroundColor = new StyleColor(bg);
            label.style.marginRight = 4 * _pp4.Unit;
            label.style.height = 15 * _pp4.Unit;
            Pad(label, 4 * _pp4.Unit, 0);
            Round(label, 3 * _pp4.Unit);
            return label;
        }

        // pp-pos-face-v1: shares the pp photo map + one-at-a-time decode queue (PumpPpRowFaces)
        private void P4RowFace(Pp4Row r, string rawName)
        {
            if (r.Face == null) return;
            string key = (rawName ?? "").Trim();
            if (r.FaceName == key) return;
            r.FaceName = key;
            if (key.Length > 0 && _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(key, _ppBuiltFour), out var t) && t != null) { SetFacePicture(r.Face, t); P4Show(r.Initials, false); return; }
            r.Initials.text = P4Initials(key);
            P4Show(r.Initials, true);
            try { r.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            if (key.Length > 0 && _ppRowFaceTried.Add(key)) _ppRowFaceWant.Enqueue(key);
        }

        private void P4RowColour(Pp4Row r)
        {
            r.Root.style.opacity = P4Stock && r.Dim == true ? .65f : 1f;
            if (_ppLook.Family)
            {
                var cue = r.Tile.Cue;
                var fill = cue != P4Cue.None ? P4CueFill(cue) : r.Hot || r.Expanded == true ?
                    Color.Lerp(_ppLook.Cell, _ppLook.Accent, .08f) : r.Even ? _ppLook.Alt : Color.clear;
                var ink = cue != P4Cue.None ? P4CueInk(cue) : r.Dim == true ? _ppLook.Dim : _ppLook.Text;
                r.Root.style.backgroundColor = new StyleColor(fill);
                if (_ppLook.Concept && r.Tired && cue == P4Cue.None && r.Expanded != true && !r.Hot) { fill = _ppLook.TiredRow; r.Root.style.backgroundColor = new StyleColor(fill); }
                r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ?
                    cue != P4Cue.None ? ink : _ppLook.Accent : Color.clear);
                if (r.Name != null) r.Name.style.color = new StyleColor(ink);
                return;
            }
            bool high = r.Tile.LastRating >= 7f;
            if (P4Stock)
            {
                var fill = r.Even ? Color.clear : P4GlassSub;
                if (r.Tired) fill = new Color(1f, .42f, .42f, .10f);
                if (r.Hot || r.Expanded == true) fill = P4GlassCell;
                r.Root.style.backgroundColor = new StyleColor(fill);
                r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? P4Selected : r.Tired ? PpRedRing : Color.clear);
                if (r.Name != null) r.Name.style.color = new StyleColor(P4Ink);
                if (r.Cond != null) r.Cond.style.color = new StyleColor(r.Tired ? PpRedRing : _ppLook.Text);
                return;
            }
            var bg = r.Hot || r.Expanded == true ? _ppLook.Cell : r.Even ? _ppLook.Bg
                : Color.Lerp(_ppLook.Bg, _ppLook.Text, .025f);
            if (high) bg = Color.Lerp(bg, P4Lead, _ppLook.Light ? .10f : .12f);
            bool alarm = r.Tired && r.Expanded != true;   // pp-alert-v1: the chosen limit marks the row in every style
            if (alarm && !r.Hot) bg = Color.Lerp(bg, PpRedRing, .16f);
            r.Root.style.backgroundColor = new StyleColor(bg);
            r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? _ppLook.ResolveClubEdge(_ppAppliedBandPal.Left) : alarm ? PpRedRing : bg);
            if (r.Name != null) r.Name.style.color = new StyleColor(r.Dim == true ? _ppLook.Dim : _ppLook.Text);
        }

        private Pp4Counter BuildPp4Counter(VisualElement row, bool assist = false)
        {
            float u = _pp4.Unit;
            var c = new Pp4Counter { Assist = assist };
            c.Box = P4Box(row, 22 * u);
            c.Box.style.width = (P4CountW - 6) * u;
            c.Box.style.marginLeft = c.Box.style.marginRight = 3 * u;
            c.Box.style.overflow = _hidden;
            Round(c.Box, 5 * u);
            var strip = P4Box(c.Box, 44 * u);
            c.Motion = strip.style;
            c.Old = P4Text(strip, "", 13, Color.white, true, true);
            c.Current = P4Text(strip, "", 13, P4Rgb(0x4b5560), true, true);
            c.Old.style.height = c.Current.style.height = 22 * u;
            c.Old.style.marginTop = c.Old.style.marginBottom = 0;
            c.Current.style.marginTop = c.Current.style.marginBottom = 0;
            Pad(c.Old, 0, 0);
            Pad(c.Current, 0, 0);
            MovePp4Counter(c, -22 * u);
            return c;
        }

        private static void MovePp4Counter(Pp4Counter c, float y) =>
            c.Motion.translate = new StyleTranslate(new Translate(0f, y, 0f));

        private void BindPp4Counts(Pp4View v, Pp4Row row, int slot, LiveMatch.PlayerSnap p)
        {
            if (row.Goal == null && row.Assist == null) return;
            int prior = slot;
            if (prior >= v.PreviousCount || v.Previous[prior].Shirt != p.No || v.Previous[prior].Name != p.Name)
            {
                prior = -1;
                for (int i = 0; i < v.PreviousCount; i++)
                    if (v.Previous[i].Shirt == p.No && v.Previous[i].Name == p.Name) { prior = i; break; }
            }
            BindPp4Counter(v, row.Goal, prior == slot, prior < 0 ? -1 : v.Previous[prior].Goals, p.HasGoals ? p.Goals : -1);
            BindPp4Counter(v, row.Assist, prior == slot, prior < 0 ? -1 : v.Previous[prior].Assists, p.HasAssists ? p.Assists : -1);
        }

        private void BindPp4Counter(Pp4View v, Pp4Counter c, bool sameSlot, int previous, int next)
        {
            if (c == null || (sameSlot && c.Value == next)) return;
            if (c.Value != next)
            {
                if (c.Value < 0 || (c.Value > 0) != (next > 0))
                    P4CounterInk(c, next);
                c.Value = next;
                SetPpText(c.Current, ref c.CurrentCache, next < 0 ? "—" : ScoreText(next));
            }
            if (previous >= 0 && next > previous)
            {
                SetPpText(c.Old, ref c.OldCache, ScoreText(previous));
                MovePp4Counter(c, 0f);
                c.Start = System.Diagnostics.Stopwatch.GetTimestamp();
                v.Rolling = true;
            }
            else if (c.Start != 0)
            {
                c.Start = 0;
                MovePp4Counter(c, -22 * v.Unit);
            }
        }

        private static bool StepPp4Counter(Pp4Counter c, long now, float height)
        {
            if (c == null || c.Start == 0) return false;
            float t = Mathf.Clamp((now - c.Start) / (.4f * System.Diagnostics.Stopwatch.Frequency), 0f, 1f);
            float eased = t * t * (3 - 2 * t);
            MovePp4Counter(c, -height * eased);
            if (t < 1) return true;
            c.Start = 0;
            return false;
        }

        private static void TickPp4Counters(Pp4View v, long now)
        {
            v.Rolling = false;
            for (int i = 0; i < v.PreviousCount; i++)
            {
                var r = v.Rows[i];
                v.Rolling |= StepPp4Counter(r.Goal, now, 22 * v.Unit);
                v.Rolling |= StepPp4Counter(r.Assist, now, 22 * v.Unit);
            }
        }

        // Width-only resize changes available text space, never glyph aspect ratio.
        private Label BuildPp4Name(VisualElement first, float u)
        {
            var label = P4Text(first, "", 13, P4Ink, P4Tone.Text, true);
            label.style.marginRight = 3 * u;
            label.style.flexShrink = 1;
            label.style.minWidth = 0;
            label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            label.style.overflow = _hidden;
            return label;
        }

        // Labels occupy the remaining flex slot. Watch width changes only, never
        // poll layout. Keep the full display value in NameCache for a later resize.
        private void P4TrackName(Pp4Tile tile, float size)
        {
            var owner = _pp4;
            tile.NameSize = size * owner.Unit;
            tile.Name.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            tile.Name.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            tile.Name.style.overflow = _hidden;
            var resize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(new Action<GeometryChangedEvent>(e =>
            {
                if (!ReferenceEquals(_pp4, owner)) return;
                float width = e.newRect.width;
                if (!(width > 0f) || tile.NameSpace == width) return;
                tile.NameSpace = width;
                P4FitName(tile);
            }));
            tile.Name.RegisterCallback(resize, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(resize);
        }

        private void P4FitName(Pp4Tile tile)
        {
            string value = tile.NameCache;
            if (string.IsNullOrEmpty(value))
            {
                SetPpText(tile.Name, ref tile.DrawnName, "");
                return;
            }
            float size = tile.NameSize;
            float room = tile.NameSpace - (tile.Event == null ? 3 : 10) * _pp4.Unit;
            if (room > 0)
            {
                float floor = Mathf.Max(size * .70f, Mathf.Min(size, 11.5f * _pp4.Unit));
                float width = BandEm(value);
                if (floor * width > room)
                {
                    // name-cut-v1: a one-word surname (Kristiansen) turned into "KR" here, which reads as a code.
                    // Keep the surname at the smallest size; the label's own ellipsis cuts what is left over.
                    value = PpResolvedShortName(value);
                    width = BandEm(value);
                }
                size = Mathf.Clamp(room / width, floor, size);
            }
            tile.Name.style.fontSize = size;
            SetPpText(tile.Name, ref tile.DrawnName, value);
        }

        private void BuildPp4Row(Pp4View v, int index)
        {
            float u = v.Unit;
            var r = v.Rows[index] = new Pp4Row { Even = (index & 1) != 0 };
            var row = r.Root = P4Box(v.Starters, v.RowH, true, 10 * u);
            row.style.paddingLeft = 7 * u;
            row.style.borderLeftWidth = 3 * u;
            row.style.borderBottomWidth = u; P4Paint(row, new Color(1, 1, 1, .05f), P4Tone.Divider);
            var tile = r.Tile = new Pp4Tile { Root = row, TableRow = true };
            P4Click(row, () => P4Select(v, tile));
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ =>
                { r.Hot = true; P4RowColour(r); P4HoverEnter(v, r); }));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ =>
                { r.Hot = false; P4RowColour(r); P4HoverLeave(v, row); }));
            row.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            row.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(enter); _ppBenchCbs.Add(leave);

            for (int c = 0; c < _ppColCount; c++)
            {
                switch (_ppColLayout[c])
                {
                    case PpColKind.Pos:
                        r.No = tile.No = P4Text(row, "", 11.5f, P4Assist, true, true);
                        r.No.style.width = 32 * u;
                        r.No.style.height = 18 * u;
                        r.No.style.marginRight = (P4PosW - 32) * u;
                        break;
                    case PpColKind.Name:
                        // A face survives any column order, even with fitness hidden.
                        var face = r.Face = P4Box(row, 26 * u);
                        face.style.width = 26 * u;
                        face.style.marginRight = 6 * u;
                        face.style.overflow = _hidden;
                        face.style.justifyContent = Justify.Center;
                        P4Paint(face, P4Edge, P4Tone.Cell);
                        Round(face, 13 * u);
                        r.Initials = P4Text(face, "", 11.5f, P4Muted, P4Tone.Text, true, true);
                        var info = r.Info = P4Box(row, 31 * u);
                        P4Grow(info);
                        info.style.overflow = _hidden;
                        var pass = r.PassBar = P4Box(info, 2 * u);
                        pass.style.position = Position.Absolute;
                        pass.style.left = 0f; pass.style.bottom = 0f;
                        Round(pass, u);
                        P4Show(pass, false);
                        var first = P4Box(info, 17 * u, true);
                        r.Name = tile.Name = BuildPp4Name(first, u);
                        P4Grow(r.Name);
                        P4TrackName(tile, 13);
                        if (_ppColCard)
                        {
                            r.Booking = P4Box(first, 12 * u);
                            r.Booking.style.width = 9 * u;
                            r.Booking.style.marginRight = 2 * u;
                            Round(r.Booking, 1.5f * u);
                            r.Card = P4Text(first, "", 11.5f, P4Grey, P4Tone.Dim);
                        }
                        if (_ppColInj)
                        {
                            r.Injury = MakePpPlusChip(11 * u);
                            r.Injury.style.marginRight = 3 * u;
                            first.Add(r.Injury);
                        }
                        r.Sub = P4Badge(first, P4GreenBg, P4Green);
                        Pad(r.Sub, 2 * u, 0);
                        r.Sub.style.marginRight = 0;
                        var second = r.Second = P4Box(info, 14 * u, true);
                        // pp-pos-face-v1: position lives in the left chip now, not on line 2
                        r.Summary = P4Text(second, "", 11.5f, P4Grey, P4Tone.Dim);
                        r.Summary.enableRichText = true;
                        P4Grow(r.Summary);
                        r.Summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                        r.Summary.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                        r.Summary.style.overflow = _hidden;
                        break;
                    case PpColKind.Ga:
                        if (_ppColGoal) r.Goal = BuildPp4Counter(row);
                        if (_ppColAst) r.Assist = BuildPp4Counter(row, true);
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 11.5f, PpRedRing, P4Tone.Alert, true, true);
                        r.Body.style.width = P4BodyW * u;
                        break;
                    case PpColKind.Cond:
                        var fitness = r.FitnessSlot = P4Box(row);
                        fitness.style.width = P4CondW * u;
                        fitness.style.alignItems = Align.Center;
                        r.Ring = MakePpRingElement(P4RingW * u, out r.RingArc);
                        r.Ring.style.alignItems = Align.Center;
                        r.Ring.style.justifyContent = Justify.Center;
                        fitness.Add(r.Ring);
                        r.Cond = P4Text(r.Ring, "", 12, P4Muted, P4Tone.Dim, true, true);
                        Pad(r.Cond, 0, 0);
                        r.Cond.enableRichText = true;
                        break;
                    case PpColKind.Rt:
                        var slot = r.RatingSlot = P4Box(row);
                        slot.style.width = (P4StatW + 10) * u;
                        slot.style.alignItems = Align.Center;
                        P4Chip(tile, slot, false);
                        r.Rating = tile.Rating;
                        break;
                }
            }
            r.Move = P4Text(row, "", 12.5f, P4Grey, true, true);
            r.Move.style.width = P4MoveW * u;
            P4RowTall(v, r);
            P4RowSkin(r);
        }

        #region PP4 hover
        // A board-local, non-picking sibling. The only timer is a reusable UI Toolkit
        // one-shot. Never hold a worker slot, a pooled Bench or a live player object.
        private bool? _ppHoverOn;
        // pp-hover-v1b (Fable FIX-1): the in-FM 켬/끔 choice is kept in a one-byte file next to yagobi-infm.json.
        private static string PpHoverPath() => string.IsNullOrEmpty(InFmCfg.ConfigFolder) ? null : System.IO.Path.Combine(InFmCfg.ConfigFolder, "yagobi-pphover.txt");
        private static bool? PpHoverSaved()
        {
            try { var p = PpHoverPath(); if (p == null || !System.IO.File.Exists(p)) return null; var t = System.IO.File.ReadAllText(p).Trim(); return t == "1" ? true : t == "0" ? false : null; }
            catch (Exception) { return null; }
        }
        private static void PpHoverSave(bool on)
        {
            try { var p = PpHoverPath(); if (p != null) System.IO.File.WriteAllText(p, on ? "1" : "0"); } catch (Exception) { }
        }
        private readonly record struct P4HoverPlayer(string Name, int Shirt, string Position, int Cond, float Rating);
        private sealed class P4HoverState
        {
            public IVisualElementScheduledItem Timer;
            public VisualElement Source, Card, Header, Meta, Face, Window, Grid, Foot, Stats, RatingPill;
            public Pp4Row Row;
            public int Bench;
            public bool Visible, Failed;
            public bool? Keeper;
            public float Scroll, MaxScroll, Width, Height;
            public P4HoverPlayer Player;
            public P4Profile Profile;
            public readonly Dictionary<(string, int), P4Profile> Cache = new();
            public readonly Dictionary<uint, P4Profile> ById = new();
            public Label Initials, Title, Bio, Today, Hint, Sub0, FootL, FootR;
            public readonly VisualElement[] Columns = new VisualElement[3];
            public readonly Label[] Titles = new Label[3];
            // fm-attr-v1: slot 17*col+i. Column 0 = 13 main + 4 sub rows, column 1 = 14, column 2 = 8.
            public readonly (VisualElement Row, Label Label, Label Value)[] Cells =
                new (VisualElement, Label, Label)[P4Slots * 3];
            public readonly VisualElement[] FootBars = new VisualElement[12];
            public readonly Label[] Stat = new Label[4];
        }
        private const int P4Slots = 17;

        private bool P4HoverAllowed(Pp4View v) =>
            ReferenceEquals(_pp4, v) && _ppVisible && _ppHoverOn == true && !v.Picking &&
            !_mvPp.Folded && v.CanHover && v.ViewMatch == OverlayMatchSerial;

        private static P4HoverPlayer P4HoverTarget(Pp4View v, P4HoverState h)
        {
            if (h.Source == null) return default;
            if (h.Row == null) return v.Tab == 2 ? v.Reserves[h.Bench] : default;
            return v.Tab == 0 && h.Row.Hot && h.Row.Visible == true && h.Row.Stamp is { } p
                ? new P4HoverPlayer(p.Name, p.Shirt, p.Position, p.Cond, p.Rating) : default;
        }

        private void P4HoverEnter(Pp4View v, Pp4Row row, int bench = -1)
        {
            if (!P4HoverAllowed(v)) return;
            var h = v.Hover ??= new P4HoverState();
            if (h.Failed) return;
            h.Source = row?.Root ?? v.Bench[bench];
            h.Row = row;
            h.Bench = bench;
            // Debounce a sweep across adjacent rows while keeping the existing card up.
            long delay = h.Visible ? 50 : 300;
            try
            {
                if (h.Timer == null)
                {
                    var callback = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => P4HoverShow(v)));
                    _ppBenchCbs.Add(callback);
                    h.Timer = _ppBoard.schedule.Execute(callback).StartingIn(delay);
                }
                else h.Timer.ExecuteLater(delay);
            }
            catch (Exception e) { P4HoverFailed(v, e); }
        }

        // The scheduler runs outside the board tick's error boundary. Keep the original
        // hover and click handlers usable even if this document lacks a UI binding.
        private static void P4HoverFailed(Pp4View v, Exception error)
        {
            v.Hover.Failed = true;
            P4HoverStop(v);
            try { Plugin.L.LogInfo("[pp-hover] " + error.Message); } catch (Exception) { }
        }

        private static void P4HoverLeave(Pp4View v, VisualElement source)
        {
            var h = v.Hover;
            if (h == null || !ReferenceEquals(h.Source, source)) return;
            h.Source = null;
            h.Row = null;
            if (h.Visible) h.Timer.ExecuteLater(90);
            else h.Timer?.Pause();
        }

        private static void P4HoverStop(Pp4View v)
        {
            var h = v?.Hover;
            if (h == null || (!h.Visible && h.Source == null)) return;
            h.Timer?.Pause();
            h.Source = null;
            h.Row = null;
            if (h.Visible) P4Show(h.Card, false);
            h.Visible = false;
        }

        private static void P4HoverReset(Pp4View v)
        {
            P4HoverStop(v);
            Array.Clear(v.Reserves);
            if (v.Hover is not { } h) return;
            h.Cache.Clear();
            h.ById.Clear();
            h.Player = default;
            h.Profile = null;
            if (h.Face != null) h.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None);
        }

        // A sort or substitution can change the player under a stationary pointer.
        // A simple condition/rating change only touches the live header.
        private void P4HoverRebind(Pp4View v, VisualElement source)
        {
            var h = v.Hover;
            if (h == null || !h.Visible || !ReferenceEquals(h.Source, source) || h.Timer.isActive) return;
            var p = P4HoverTarget(v, h);
            if (h.Player == p) return;
            if (p.Name != h.Player.Name || p.Shirt != h.Player.Shirt || p.Position != h.Player.Position)
                P4HoverShow(v);
            else
            {
                h.Player = p;
                h.Today.text = P4Today(p);
            }
        }

        private void P4HoverShow(Pp4View v)
        {
            if (!ReferenceEquals(_pp4, v)) return;
            var h = v.Hover;
            var player = P4HoverTarget(v, h);
            if (!P4HoverAllowed(v) || string.IsNullOrWhiteSpace(player.Name))
            {
                P4HoverStop(v);
                return;
            }
            try
            {
                if (h.Card == null) BuildP4Hover(v, h);
                if (!PlaceP4Hover(v, h)) { P4HoverStop(v); return; }
                h.Player = player;
                h.Profile = P4HoverProfile(h, player);
                FillP4Hover(h);
                P4Show(h.Card, true);
                h.Visible = true;
            }
            catch (Exception e) { P4HoverFailed(v, e); }
        }

        private sealed class P4Profile
        {
            public string Name, Age, Best, Height, FootL, FootR;
            public int Apps = -1, Starts = -1, Goals, Assists;
            public double Rating;
            public readonly Dictionary<string, (string Text, int Level)> Values = new(StringComparer.Ordinal);
        }

        private static PlayerSeason P4FindPlayer(SeasonData squad, string raw, string full, int shirt)
        {
            if (squad == null) return null;
            PlayerSeason best = null;
            int score = 0;
            void Search(List<PlayerSeason> players)
            {
                if (players == null) return;
                foreach (var p in players)
                {
                    if (p == null || p.LoanedOut) continue;
                    string name = p.Name?.Trim();
                    if (!string.Equals(name, full, StringComparison.OrdinalIgnoreCase) &&
                        !string.Equals(name, raw, StringComparison.OrdinalIgnoreCase)) continue;
                    int rank = shirt > 0 && p.SquadNumber == shirt ? 2 : 1;
                    if (rank > score) { best = p; score = rank; }
                    else if (rank == score && (p.PersonId == null || p.PersonId != best?.PersonId))
                        best = null; // Unresolved namesakes must not borrow each other's attributes.
                }
            }
            Search(squad.Players);
            Search(squad.YouthPlayers);
            return best;
        }

        private static P4Profile P4HoverProfile(P4HoverState h, P4HoverPlayer player)
        {
            string raw = player.Name.Trim();
            var key = (raw, player.Shirt);
            if (h.Cache.TryGetValue(key, out var cached)) return cached;
            string full = (LiveHub.FullName(raw) ?? raw).Trim();
            var squad = LiveHub.LastSeasonData;
            var p = P4FindPlayer(squad, raw, full, player.Shirt);
            // The bench may lack a shirt number or use a different form of the same name.
            if (p?.PersonId is uint idKey && idKey != 0 && h.ById.TryGetValue(idKey, out cached))
                return h.Cache[key] = cached;
            static string Clean(string s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
            var profile = new P4Profile
            {
                Name = p?.Name ?? full,
                Age = p?.Age > 0 ? p.Age + "세" : "–",
                Best = Clean(p?.BestPosition) ?? "–",
                Height = Clean(p?.Height),
                FootL = Clean(p?.FootL),
                FootR = Clean(p?.FootR)
            };
            // A snapshot may not have arrived yet. Allow the next hover to try again.
            if (p == null) return profile;
            // Season line from the squad snapshot already in memory (no extra FM reads).
            profile.Apps = p.Appearances;
            profile.Starts = p.Starts ?? -1;
            profile.Goals = p.Goals;
            profile.Assists = p.Assists;
            profile.Rating = p.AverageRating;
            foreach (string id in PlayerAttributes.All)
            {
                if (p.AttrRange != null && p.AttrRange.TryGetValue(id, out var bounds))
                {
                    if (bounds is { Length: 2 } && bounds[0] >= 1 && bounds[0] < bounds[1] && bounds[1] <= 20)
                        profile.Values[id] = (bounds[0] + "-" + bounds[1], (bounds[0] + bounds[1]) / 2);
                }
                else if (p.Attributes != null && p.Attributes.TryGetValue(id, out var n) && n is >= 1 and <= 20 && n == Math.Truncate(n))
                    profile.Values[id] = (n.ToString("0", CultureInfo.InvariantCulture), (int)n);
            }
            if (p.PersonId is uint person && person != 0) h.ById[person] = profile;
            return h.Cache[key] = profile;
        }

        // fm-attr-v1: FM's own player screen order (가나다 within each block) and FM's Korean words.
        private static class P4Traits
        {
            public static readonly (string Id, string Label)[] Technique =
            {
                ("Technique", "개인기"), ("Finishing", "골 결정력"), ("Dribbling", "드리블"), ("Marking", "일대일 마크"),
                ("LongShots", "중거리 슛"), ("Crossing", "크로스"), ("Tackling", "태클"), ("Passing", "패스"),
                ("FirstTouch", "퍼스트 터치"), ("Heading", "헤더")
            };
            public static readonly (string Id, string Label)[] SetPieces =
            {
                ("LongThrows", "장거리 스로인"), ("Corners", "코너킥"), ("PenaltyTaking", "페널티킥"), ("FreeKicks", "프리킥")
            };
            public static readonly (string Id, string Label)[] Keeper =
            {
                ("AerialReach", "공중 도달"), ("CommandOfArea", "공중볼 장악"), ("Eccentricity", "기행"), ("Throwing", "던지기"),
                ("RushingOut", "돌진"), ("Reflexes", "반사 신경"), ("Communication", "의사소통"), ("OneOnOnes", "일대일"),
                ("Kicking", "킥"), ("Passing", "패스"), ("FirstTouch", "퍼스트 터치"), ("TendencyToPunch", "펀칭 빈도"),
                ("Handling", "핸들링")
            };
            public static readonly (string Id, string Label)[] KeeperTech =
            {
                ("Technique", "개인기"), ("PenaltyTaking", "페널티킥"), ("FreeKicks", "프리킥")
            };
            public static readonly (string Id, string Label)[] Mental =
            {
                ("Bravery", "대담성"), ("Leadership", "리더십"), ("Positioning", "수비 위치 선정"), ("Determination", "승부욕"),
                ("Vision", "시야"), ("Anticipation", "예측력"), ("Movement", "오프 더 볼"), ("Aggression", "적극성"),
                ("Concentration", "집중력"), ("Flair", "천재성"), ("Composure", "침착성"), ("Teamwork", "팀워크"),
                ("Decisions", "판단력"), ("WorkRate", "활동량")
            };
            public static readonly (string Id, string Label)[] Physical =
            {
                ("Acceleration", "가속도"), ("Balance", "균형 감각"), ("Strength", "몸싸움"), ("Agility", "민첩성"),
                ("JumpingReach", "점프 거리"), ("Pace", "주력"), ("Stamina", "지구력"), ("NaturalFitness", "타고난 체력")
            };

            // FM marks a role's 중요 (green) and 선호 (blue) attributes. These follow FM's default
            // role for each position (D/WB R matches FM's own WB screen).
            private static HashSet<string> Ids(string ids) => new(ids.Split(' '), StringComparer.Ordinal);
            private static readonly Dictionary<string, (HashSet<string> Key, HashSet<string> Pref)> Roles = new(StringComparer.Ordinal)
            {
                ["GK"] = (Ids("AerialReach CommandOfArea Communication Handling Kicking Reflexes Concentration Positioning"),
                          Ids("OneOnOnes Throwing Anticipation Decisions Agility")),
                ["CB"] = (Ids("Heading Marking Tackling Positioning JumpingReach Strength"),
                          Ids("Aggression Anticipation Bravery Composure Concentration Decisions Pace")),
                ["FB"] = (Ids("Crossing Marking Tackling Teamwork Decisions WorkRate Acceleration Pace Stamina"),
                          Ids("Technique Dribbling Passing FirstTouch Positioning Anticipation Movement Concentration Balance Agility")),
                ["DM"] = (Ids("Tackling Positioning Anticipation Concentration Decisions Teamwork"),
                          Ids("Marking Passing Aggression Composure WorkRate Stamina Strength")),
                ["CM"] = (Ids("FirstTouch Passing Decisions Teamwork WorkRate Stamina"),
                          Ids("Technique Tackling Vision Anticipation Composure Concentration Movement Positioning")),
                ["WM"] = (Ids("Crossing Dribbling Technique WorkRate Acceleration Stamina"),
                          Ids("FirstTouch Passing Decisions Movement Teamwork Agility Pace")),
                ["W"] = (Ids("Crossing Dribbling Technique Acceleration Agility Pace"),
                         Ids("FirstTouch Passing Flair Movement Anticipation Balance WorkRate")),
                ["AM"] = (Ids("FirstTouch Passing Technique Decisions Flair Movement Vision Anticipation"),
                          Ids("Dribbling LongShots Composure Agility")),
                ["ST"] = (Ids("Dribbling Finishing FirstTouch Technique Composure Movement Acceleration"),
                          Ids("Passing Anticipation Decisions WorkRate Agility Balance Pace Stamina"))
            };
            private static string Group(string pos) => pos switch
            {
                "GK" => "GK",
                "SW" or "DC" or "DCL" or "DCR" or "CB" => "CB",
                "DR" or "DL" or "WBR" or "WBL" or "RB" or "LB" or "D/WBR" or "D/WBL" or "DRL" or "WBRL" => "FB",
                "DM" or "DMC" or "DMCL" or "DMCR" or "CDM" => "DM",
                "MC" or "MCL" or "MCR" or "CM" => "CM",
                "MR" or "ML" or "RM" or "LM" or "MRL" => "WM",
                "AMR" or "AML" or "RW" or "LW" or "AMRL" => "W",
                "AMC" or "AM" or "CAM" or "AMCL" or "AMCR" => "AM",
                "ST" or "STC" or "STL" or "STR" or "FC" or "CF" => "ST",
                _ => null
            };
            /// <summary>2 = 중요, 1 = 선호, 0 = neither.</summary>
            public static int Mark(string pos, string id) =>
                Group(pos) is { } g && Roles.TryGetValue(g, out var r) ? r.Key.Contains(id) ? 2 : r.Pref.Contains(id) ? 1 : 0 : 0;
        }

        // fm-attr-v1 (jacob 12-22 KST "능력치화면도 fm화면이랑 같게 … 화면이나 색상이나 모든걸"): the card copies
        // FM's own player attribute screen in fixed FM colours (not the board theme): dark panel, zebra rows,
        // green 중요 / blue 선호 bars, FM number colours, club-colour header, feet + season line underneath.
        private static readonly Color P4FmBg = P4Rgb(0x1b1d22), P4FmRowA = P4Rgb(0x202329), P4FmRowB = P4Rgb(0x25282f),
            P4FmEdge = P4Rgb(0x3b3f47), P4FmRule = P4Rgb(0x585c66), P4FmText = P4Rgb(0xe9eaec), P4FmDim = P4Rgb(0x9a9ea6),
            P4FmKeyBg = P4Rgb(0x173a2a), P4FmKeyBar = P4Rgb(0x35c96b), P4FmPrefBg = P4Rgb(0x1a2b45), P4FmPrefBar = P4Rgb(0x3d80e0),
            P4FmLow = P4Rgb(0x8d9098), P4FmMid = P4Rgb(0xf2f2f2), P4FmGood = P4Rgb(0x55d35f), P4FmTop = P4Rgb(0xb8f35c),
            P4FmOff = P4Rgb(0x474b54), P4FmWeak = P4Rgb(0xf07a2e), P4FmFair = P4Rgb(0xe3c041);
        private static Color P4FmValue(int n) => n >= 16 ? P4FmTop : n >= 11 ? P4FmGood : n >= 7 ? P4FmMid : P4FmLow;
        private static int P4FootLevel(string text)
        {
            if (string.IsNullOrEmpty(text)) return 0;
            string t = text.Replace(" ", "");
            if (t.Contains("매우약")) return 1;
            if (t.Contains("매우강")) return 6;
            if (t.Contains("약")) return 2;
            if (t.Contains("강")) return 5;
            if (t.Contains("꽤") || t.Contains("상당")) return 4;
            return 3;
        }

        private void BuildP4Hover(Pp4View v, P4HoverState h)
        {
            float u = v.Unit;
            var card = h.Card = P4Box(_ppBoard.parent);
            P4Show(card, false);
            card.style.position = Position.Absolute;
            card.style.overflow = _hidden;
            card.style.backgroundColor = new StyleColor(P4FmBg);
            P4Border(card, u, P4FmEdge);
            Round(card, 6 * u);

            Label Text(VisualElement parent, string text, Color ink, bool bold = false, float size = 11.5f)
            {
                var label = P4Text(parent, text, size, ink, bold);
                label.pickingMode = PickingMode.Ignore;
                label.enableRichText = false;
                label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                label.style.overflow = _hidden;
                Pad(label, 0, 0);
                return label;
            }
            Label Section(VisualElement parent, string text, bool gap)
            {
                var title = Text(parent, text, P4FmText, true, 12);
                title.style.height = 20 * u;
                title.style.paddingLeft = 2 * u;
                if (gap) title.style.marginTop = 6 * u;
                P4Divider(title, u, P4FmRule);
                return title;
            }
            void Cell(VisualElement parent, int slot)
            {
                var row = P4Box(parent, 0, true, 6 * u);
                row.style.borderLeftWidth = 3 * u;
                var label = Text(row, "", P4FmText);
                P4Grow(label);
                var value = Text(row, "", P4FmMid, true, 12);
                value.style.minWidth = 24 * u;
                value.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
                h.Cells[slot] = (row, label, value);
            }
            VisualElement Swatch(VisualElement parent, Color fill, Color bar)
            {
                var swatch = P4Box(parent, 13 * u);
                swatch.style.width = 13 * u;
                swatch.style.marginRight = 5 * u;
                swatch.style.backgroundColor = new StyleColor(fill);
                swatch.style.borderLeftWidth = 3 * u;
                swatch.style.borderLeftColor = new StyleColor(bar);
                return swatch;
            }

            var header = h.Header = P4Box(card, 52 * u, true, 10 * u);
            header.style.borderBottomWidth = u;
            var face = h.Face = P4Box(header, 34 * u);
            face.style.width = 34 * u;
            face.style.marginRight = 9 * u;
            face.style.overflow = _hidden;
            face.style.justifyContent = Justify.Center;
            face.style.backgroundColor = new StyleColor(P4FmRowB);
            Round(face, 17 * u);
            h.Initials = Text(face, "", P4FmText, true);
            h.Initials.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            var info = P4Box(header);
            P4Grow(info);
            var line = P4Box(info, 20 * u, true);
            h.Title = Text(line, "", Color.white, true, 15);
            P4Grow(h.Title);
            h.Today = Text(line, "", Color.white, true, 12);
            var meta = h.Meta = P4Box(info, 16 * u, true);
            h.Bio = Text(meta, "", new Color(1f, 1f, 1f, .72f));
            P4Grow(h.Bio);
            h.Hint = Text(meta, "Shift + 휠", P4Amber);

            h.Window = P4Box(card);
            h.Window.style.overflow = _hidden;
            h.Grid = P4Box(h.Window);
            for (int col = 0; col < 3; col++)
            {
                var column = h.Columns[col] = P4Box(h.Grid);
                column.style.position = Position.Absolute;
                h.Titles[col] = Section(column, col == 0 ? "기술 훈련" : col == 1 ? "선수 심리 지도" : "신체적", false);
                int rows = col == 0 ? 13 : col == 1 ? 14 : 8;
                for (int i = 0; i < rows; i++) Cell(column, P4Slots * col + i);
                if (col == 0)
                {
                    h.Sub0 = Section(column, "세트피스", true);
                    for (int i = 13; i < 17; i++) Cell(column, i);
                }
                else if (col == 1)
                {
                    var legend = P4Box(column, 22 * u, true);
                    legend.style.marginTop = 8 * u;
                    legend.style.paddingLeft = 4 * u;
                    Swatch(legend, P4FmKeyBg, P4FmKeyBar);
                    Text(legend, "중요", P4FmDim).style.marginRight = 12 * u;
                    Swatch(legend, P4FmPrefBg, P4FmPrefBar);
                    Text(legend, "선호", P4FmDim);
                }
                else
                {
                    Section(column, "주발", true);
                    var foot = h.Foot = P4Box(column, 0, true);
                    foot.style.alignItems = Align.FlexStart;
                    foot.style.paddingTop = 3 * u;
                    for (int side = 0; side < 2; side++)
                    {
                        var half = P4Box(foot);
                        P4Grow(half);
                        half.style.paddingLeft = 4 * u;
                        Text(half, side == 0 ? "왼발" : "오른발", P4FmDim, false, 10.5f);
                        var word = Text(half, "", P4FmText, true);
                        if (side == 0) h.FootL = word; else h.FootR = word;
                        var bars = P4Box(half, 4 * u, true);
                        bars.style.marginTop = 2 * u;
                        for (int s = 0; s < 6; s++)
                        {
                            var bar = h.FootBars[side * 6 + s] = P4Box(bars, 3 * u);
                            bar.style.width = 9 * u;
                            bar.style.marginRight = 3 * u;
                            Round(bar, u);
                        }
                    }
                    Section(column, "시즌 기록", true);
                    var stats = h.Stats = P4Box(column, 0, true);
                    for (int s = 0; s < 4; s++)
                    {
                        var cell = P4Box(stats);
                        P4Grow(cell);
                        cell.style.alignItems = Align.Center;
                        cell.style.justifyContent = Justify.Center;
                        var name = Text(cell, s == 0 ? "경기" : s == 1 ? "골" : s == 2 ? "도움" : "평점", P4FmDim, false, 10.5f);
                        name.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                        VisualElement host = cell;
                        if (s == 3)
                        {
                            host = h.RatingPill = P4Box(cell, 18 * u, true, 7 * u);
                            host.style.marginTop = 2 * u;
                            Round(host, 9 * u);
                        }
                        var value = h.Stat[s] = Text(host, "–", P4FmText, true, 13);
                        value.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    }
                }
            }

            // All descendants ignore picking. Scroll from the source row only if the
            // board is too short for every line or the side gutter needs stacked columns.
            var wheel = DelegateSupport.ConvertDelegate<EventCallback<WheelEvent>>(InFmCost.Bind<WheelEvent>(e =>
            {
                if (!h.Visible || h.Source == null || h.MaxScroll <= .01f || !e.shiftKey) return;
                var delta = e.delta;
                float amount = delta.y != 0 ? delta.y : delta.x;
                if (amount == 0) return;
                h.Scroll = Mathf.Clamp(h.Scroll + Math.Sign(amount) * 60 * u, 0, h.MaxScroll);
                h.Grid.style.top = -h.Scroll;
                e.StopPropagation();
            }));
            v.List.RegisterCallback(wheel, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(wheel);
            var resize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(InFmCost.Bind<GeometryChangedEvent>(_ =>
            {
                if (h.Visible && ReferenceEquals(v, _pp4) && !PlaceP4Hover(v, h)) P4HoverStop(v);
            }));
            _ppBoard.RegisterCallback(resize, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(resize);
        }

        private bool PlaceP4Hover(Pp4View v, P4HoverState h)
        {
            // worldBound includes mover zoom and translation. The card lives outside
            // that transform, in the same unscaled document as the board's parent.
            float u = v.Unit;
            var screen = _ppBoard.parent.worldBound;
            var board = _ppBoard.worldBound;
            float gap = 6 * u;
            float left = board.xMin - screen.xMin, right = screen.xMax - board.xMax;
            float width = Mathf.Min(480 * u, Mathf.Max(left, right) - 2 * gap);
            float height = Mathf.Min(420 * u, Mathf.Min(Mathf.Max(board.height, 300 * u), screen.height - 2 * gap));
            if (!(width >= 190 * u && height >= 112 * u && board.width > 0)) return false;
            float x = right >= left ? board.xMax + gap : board.xMin - gap - width;
            float y = Mathf.Clamp(board.yMin, screen.yMin + gap, screen.yMax - gap - height);
            var card = h.Card;
            card.style.left = Mathf.Clamp(x - screen.xMin, gap, screen.width - width - gap);
            card.style.top = y - screen.yMin;
            h.Grid.style.top = h.Scroll = 0;
            if (h.Width == width && h.Height == height) return true;
            h.Width = width;
            h.Height = height;
            card.style.width = width;
            card.style.height = height;

            bool stacked = width < 310 * u;
            float header = (stacked ? 66 : 52) * u;
            h.Header.style.height = header;
            h.Meta.style.height = (stacked ? 32 : 16) * u;
            h.Meta.style.flexDirection = stacked ? FlexDirection.Column : FlexDirection.Row;
            h.Meta.style.alignItems = stacked ? Align.Stretch : Align.Center;
            float available = height - header - 8 * u;
            h.Window.style.height = available;
            int across = width >= 400 * u ? 3 : width >= 264 * u ? 2 : 1;
            float stride = (width - 10 * u) / across;
            // Column 0 is the tallest: two titles + up to 16 rows (keeper: 13 + 3).
            float title = 20 * u;
            float line = Mathf.Clamp((available - 2 * title - 14 * u) / 16, 14 * u, 19 * u);
            float block = 2 * title + 6 * u + line * 16 + 8 * u;
            float pair = 2 * line + 8 * u;
            float physical = 3 * title + 12 * u + line * 8 + 2 * pair;
            for (int i = 0; i < 3; i++)
            {
                var column = h.Columns[i];
                column.style.left = 8 * u + i % across * stride;
                column.style.width = stride - 8 * u;
                column.style.top = 6 * u + i / across * block;
            }
            foreach (var cell in h.Cells) if (cell.Row != null) cell.Row.style.height = line;
            h.Foot.style.height = h.Stats.style.height = pair;
            float content = 6 * u + (across == 3 ? Mathf.Max(block, physical) : across == 2 ? block + physical : 2 * block + physical);
            h.Grid.style.height = content;
            h.MaxScroll = Mathf.Max(0, content - available);
            P4Show(h.Hint, h.MaxScroll > .01f);
            return true;
        }

        private static string P4Today(P4HoverPlayer p)
        {
            string rating = p.Rating is > 0 and <= 10 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–";
            string condition = p.Cond is >= 0 and <= 100 ? p.Cond + "%" : "–";
            return "오늘 평점 " + rating + "  ·  체력 " + condition;
        }

        private void FillP4Hover(P4HoverState h)
        {
            var p = h.Player;
            var profile = h.Profile;
            string pos = string.IsNullOrWhiteSpace(p.Position) || p.Position is "-" or "–" or "—" ? profile.Best : p.Position;
            string code = pos.Replace(" ", "").Replace("(", "").Replace(")", "").ToUpperInvariant();
            bool keeper = code == "GK";

            // Header band in our club colour, as FM's player screen does.
            var club = TryGetOurClubColor() ?? P4Rgb(0x7a2430);
            h.Header.style.backgroundColor = new StyleColor(Color.Lerp(club, Color.black, .62f));
            h.Header.style.borderBottomColor = new StyleColor(Color.Lerp(club, Color.black, .25f));
            h.Title.text = (p.Shirt > 0 ? p.Shirt + ". " : "") + profile.Name;
            string bio = profile.Age;
            if (profile.Height != null) bio += "  ·  " + profile.Height;
            bio += "  ·  오늘 " + pos + "  ·  주 포지션 " + profile.Best;
            h.Bio.text = bio;
            h.Today.text = P4Today(p);
            if (_ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(p.Name.Trim(), _ppBuiltFour), out var face) && face != null)
            {
                SetFacePicture(h.Face, face);
                P4Show(h.Initials, false);
            }
            else
            {
                h.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                h.Initials.text = P4Initials(profile.Name);
                P4Show(h.Initials, true);
            }

            if (h.Keeper != keeper)
            {
                h.Titles[0].text = keeper ? "골키퍼" : "기술 훈련";
                h.Sub0.text = keeper ? "기술" : "세트피스";
            }
            void Put(int slot, (string Id, string Label)[] traits, int index)
            {
                var cell = h.Cells[slot];
                bool used = index < traits.Length;
                P4Show(cell.Row, used);
                if (!used) return;
                var (id, name) = traits[index];
                cell.Label.text = name;
                bool known = profile.Values.TryGetValue(id, out var value);
                cell.Value.text = known ? value.Text : "–";
                cell.Value.style.color = new StyleColor(known ? P4FmValue(value.Level) : P4FmLow);
                int mark = P4Traits.Mark(code, id);
                cell.Row.style.backgroundColor = new StyleColor(mark == 2 ? P4FmKeyBg : mark == 1 ? P4FmPrefBg : index % 2 == 0 ? P4FmRowA : P4FmRowB);
                cell.Row.style.borderLeftColor = new StyleColor(mark == 2 ? P4FmKeyBar : mark == 1 ? P4FmPrefBar : Color.clear);
            }
            var main = keeper ? P4Traits.Keeper : P4Traits.Technique;
            var sub = keeper ? P4Traits.KeeperTech : P4Traits.SetPieces;
            for (int i = 0; i < 13; i++) Put(i, main, i);
            for (int i = 0; i < 4; i++) Put(13 + i, sub, i);
            for (int i = 0; i < 14; i++) Put(P4Slots + i, P4Traits.Mental, i);
            for (int i = 0; i < 8; i++) Put(2 * P4Slots + i, P4Traits.Physical, i);
            h.Keeper = keeper;

            for (int side = 0; side < 2; side++)
            {
                string word = side == 0 ? profile.FootL : profile.FootR;
                (side == 0 ? h.FootL : h.FootR).text = word ?? "–";
                int level = P4FootLevel(word);
                var lit = level >= 5 ? P4FmGood : level >= 3 ? P4FmFair : P4FmWeak;
                for (int s = 0; s < 6; s++)
                    h.FootBars[side * 6 + s].style.backgroundColor = new StyleColor(s < level ? lit : P4FmOff);
            }

            bool played = profile.Apps > 0;
            int subs = profile.Starts >= 0 && profile.Starts <= profile.Apps ? profile.Apps - profile.Starts : 0;
            h.Stat[0].text = !played ? (profile.Apps == 0 ? "0" : "–") :
                profile.Starts >= 0 ? profile.Starts + (subs > 0 ? " (" + subs + ")" : "") : profile.Apps.ToString(CultureInfo.InvariantCulture);
            h.Stat[1].text = played ? profile.Goals.ToString(CultureInfo.InvariantCulture) : "–";
            h.Stat[2].text = played ? profile.Assists.ToString(CultureInfo.InvariantCulture) : "–";
            bool rated = played && profile.Rating is > 0 and <= 10;
            h.Stat[3].text = rated ? profile.Rating.ToString("0.00", CultureInfo.InvariantCulture) : "–";
            // FM's rating pill: green from 7.0, grey below.
            var pill = !rated ? Color.clear : profile.Rating >= 7.5 ? P4Rgb(0x3f9f3a) : profile.Rating >= 7.0 ? P4Rgb(0x7f9a22) : P4Rgb(0x6b6e75);
            h.RatingPill.style.backgroundColor = new StyleColor(pill);
            h.Stat[3].style.color = new StyleColor(rated ? Color.white : P4FmText);
        }
        #endregion

        private void BuildPp4Pitch(Pp4View v, VisualElement parent)
        {
            float u = v.Unit;
            var field = v.Field = P4Box(parent, v.FieldH);
            field.style.backgroundColor = new StyleColor(P4Rgb(0x0e2a34));
            for (int stripe = 0; stripe < 5; stripe += 2)
            {
                var strip = P4Box(field, v.FieldH / 5);
                strip.style.position = Position.Absolute;
                strip.style.left = strip.style.right = 0;
                strip.style.top = stripe * v.FieldH / 5;
                strip.style.backgroundColor = new StyleColor(P4Rgb(0x123541));
            }
            var chalk = P4Rgb(0x42707a);
            VisualElement Mark(float w, float h, float top)
            {
                var mark = P4Box(field, h * u);
                mark.style.position = Position.Absolute;
                mark.style.width = new StyleLength(Length.Percent(w * 100 / 350));
                mark.style.left = new StyleLength(Length.Percent((350 - w) * 50 / 350));
                mark.style.top = top * u;
                P4Border(mark, u, chalk);
                return mark;
            }
            Mark(326, 346, 10);
            Mark(326, 1, 183).style.borderBottomWidth = 0;
            Mark(164, 58, 10); Mark(164, 58, 298);
            Mark(78, 21, 10); Mark(78, 21, 335);
            Round(Mark(72, 72, 147), 36 * u);
            Round(Mark(4, 4, 181), 2 * u);
            v.PitchNotice = P4Text(field, "공 소유 시 선수 위치를 확인할 수 없습니다", 12, P4Muted, P4Tone.Text, true, true);
            P4Paint(v.PitchNotice, Set51.Sub, P4Tone.Cell);
            v.PitchNotice.style.height = 32 * u;
            v.PitchNotice.style.position = Position.Absolute;
            v.PitchNotice.style.left = v.PitchNotice.style.right = 0;
            v.PitchNotice.style.top = v.FieldH * .5f - 16 * u;
        }

        private void BuildPp4Node(Pp4View v, int i)
        {
            float u = v.Unit;
            var tile = v.Pitch[i] = new Pp4Tile();
            tile.Root = P4Box(v.Field, 53 * u);
            tile.Root.style.position = Position.Absolute;
            tile.Root.style.alignItems = Align.Center;
            var dock = P4Box(tile.Root, 30 * u);
            dock.style.width = new StyleLength(Length.Percent(100));
            dock.style.alignItems = Align.Center;
            tile.Event = P4Badge(dock, P4GreenBg, P4Green);
            tile.Event.style.position = Position.Absolute;
            tile.Event.style.right = new StyleLength(Length.Percent(50));
            tile.Event.style.marginRight = 14 * u;
            tile.Event.style.top = u;
            Pad(tile.Event, 2 * u, 0);
            if (_ppColCond)
            {
                tile.Ring = MakePpRingElement(30 * u, out tile.Arc);
                tile.Ring.style.alignItems = Align.Center;
                tile.Ring.style.justifyContent = Justify.Center;
                dock.Add(tile.Ring);
            }
            tile.No = P4Text(tile.Ring ?? dock, "", 13, Color.white, true, true);
            tile.No.enableRichText = true;
            float diameter = (tile.Ring == null ? 30 : 24) * u;
            tile.No.style.width = tile.No.style.height = diameter;
            Round(tile.No, .5f * diameter);
            P4Chip(tile, dock, true);
            tile.Rating.style.position = Position.Absolute;
            tile.Rating.style.top = 0;
            tile.Rating.style.left = new StyleLength(Length.Percent(50));
            tile.Rating.style.marginLeft = 10 * u;
            tile.Name = P4Text(tile.Root, "", 11.5f, P4Ink, P4Tone.Text, true, true);
            tile.Name.style.width = new StyleLength(Length.Percent(98));
            P4TrackName(tile, 11.5f);
            P4Paint(tile.Name, Set51.Sub, P4Tone.Surface);
            tile.Name.style.height = 16 * u;
            tile.Name.style.marginTop = tile.Name.style.marginBottom = 2 * u;
            Pad(tile.Name, 4 * u, 0);
            Round(tile.Name, 3 * u);
            P4Click(tile.Root, () => P4Select(v, tile));
        }

        private void BuildPp4Bench(Pp4View v, VisualElement parent, VisualElement body)
        {
            float u = v.Unit;
            v.BenchBody = P4Box(parent, 119 * u, false, 10 * u);
            var summary = P4Box(v.BenchBody, 65 * u, true);
            P4Paint(summary, Set51.Head, P4Tone.Cell);
            Round(summary, 5 * u);
            var names = P4Box(v.BenchBody, 54 * u, true);
            P4Grow(P4Text(names, "대기 명단", 11.5f, P4Ink, P4Tone.Text, true));
            string[] titles = { "대기 선수", "교체 가능", "남은 기회" };
            for (int i = 0; i < 3; i++)
            {
                var cell = P4Cell(summary, 42 * u, i);
                P4Text(cell, titles[i], 11.5f, P4Rgb(0xadbed9), P4Tone.Dim, false, true);
                v.BenchSummary[i] = P4Text(cell, "", 18, Color.white, P4Tone.Accent, true, true);
                var initial = v.Bench[i] = P4Text(names, "", 11.5f, P4Ink, P4Tone.Text, true, true);
                initial.style.width = 31 * u;
                initial.style.height = 28 * u;
                initial.style.marginRight = 8 * u;
                P4Paint(initial, Set51.Cell, P4Tone.Cell);
                Round(initial, 4 * u);
                int slot = i;
                initial.pickingMode = PickingMode.Position;
                var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                    InFmCost.Bind<PointerEnterEvent>(_ => P4HoverEnter(v, null, slot)));
                var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                    InFmCost.Bind<PointerLeaveEvent>(_ => P4HoverLeave(v, initial)));
                initial.RegisterCallback(enter, TrickleDown.NoTrickleDown);
                initial.RegisterCallback(leave, TrickleDown.NoTrickleDown);
                _ppBenchCbs.Add(enter); _ppBenchCbs.Add(leave);
            }
            v.More = P4Text(names, "", 11.5f, P4Grey, P4Tone.Muted);

            // Shared pitch/bench actions stay below the scroller and fold with the body.
            var strip = v.SwapStrip = P4Box(body, P4SwapH * u, true, 10 * u);
            P4Show(strip, false);
            P4Paint(strip, Set51.Cell, P4Tone.Cell);
            v.Off = v.SubTime = P4Text(strip, "", 11.5f, P4Ink, P4Tone.Text, true);
            P4Click(v.Off, () =>
            {
                if (!v.ShowOff && v.HasOff)
                {
                    P4HoverStop(v);
                    v.Tab = 0; v.ShowOff = v.Reveal = true; v.Expanded = null;
                }
            });
            for (int i = 0; i < 2; i++)
            {
                var tile = v.Swaps[i] = new Pp4Tile();
                var item = tile.Root = P4Box(strip, 24 * u, true);
                P4Grow(item);
                P4Text(item, i == 0 ? "↑" : "↓", 14, i == 0 ? P4Green : PpSubOffFg, i == 0 ? P4Tone.Accent : P4Tone.Alert, true, true).style.width = 21 * u;
                tile.Name = P4Text(item, "", 11.5f, P4Ink, P4Tone.Text, true);
                P4Grow(tile.Name);
                P4TrackName(tile, 11.5f);
                P4Chip(tile, item, true);
                P4Click(item, () =>
                {
                    if (tile == v.Swaps[1]) v.ShowOff = true;
                    P4Select(v, tile);
                });
            }
            v.Key = P4Box(parent, P4LegendH * u, true, 10 * u);
            v.Key.style.justifyContent = Justify.SpaceBetween;
            string[] tiers = { "8.0 이상", "7.0–7.9", "6.0–6.9", "6.0 미만" };
            for (int i = 0; i < tiers.Length; i++)
            {
                var item = P4Box(v.Key, 18 * u, true);
                var patch = v.KeyPatch[i] = P4Box(item, 8 * u);
                patch.style.width = 8 * u;
                patch.style.marginRight = 4 * u;
                patch.style.backgroundColor = new StyleColor(P4Legend(i));
                Round(patch, 2 * u);
                P4Text(item, tiers[i], 11.5f, P4Muted, P4Tone.Dim);
            }
        }

        private IEnumerable<(string Piece, string Op)> RefreshPp4(PpData d)
        {
            var det = d.Detail;
            int total = d.Total;
            bool viewHome = d.ViewHome, viewOurs = d.ViewOurs;
            var v = _pp4;
            if (v.Hover != null && (v.ViewMatch != OverlayMatchSerial || det?.done == true)) P4HoverReset(v);
            v.ViewMatch = OverlayMatchSerial;
            v.CanHover = viewOurs && !d.Held && det != null && det.done != true;
            if (!v.CanHover) P4HoverStop(v);
            string left = viewHome ? d.Home : d.Away;
            SetPpText(v.Home, ref v.HomeCache, left);
            NotePp4Form(d);
            UpdatePpMinute(d.Min);
            var crest = _ppCrestTex[viewHome ? 0 : 1];
            if (!ReferenceEquals(crest, v.CrestTex))
            {
                v.CrestTex = crest;
                if (crest != null) SetPicture(v.Logo, crest);
                P4Show(v.Logo, crest != null);
                P4Show(v.Crest, crest == null);
            }
            if (crest == null) SetPpText(v.Crest, ref v.Letter, PpCrestLetter(left));
            // Repeated samples and sorting do not restart a flash. Do not keep the
            // pooled Inc reference, and never replay a stale goal on a mid-match open.
            var signal = (d.Last.Order, d.Last.Slice, d.Last.Home, d.Last.Label, d.Last.Name);
            if (v.Signal != signal)
            {
                int now = PpFour.Order(d.Min);
                bool recent = now >= 0 && now / 100 == d.Last.Order / 100;
                bool advanced = v.SeenSnapshot && d.Last.Order >= v.Signal.Order;
                v.SignalUntil = d.Last.Home == viewHome && (recent || advanced)
                    ? DateTime.UtcNow.AddSeconds(4) : default;
                v.Signal = signal;
            }
            v.SeenSnapshot = true;
            if (!BindPp4Trend(v, d, left))
                BindPp4Ticker(v, d.Last.Home == viewHome ? d.Last : default, d.Ticker);
            yield return ("pp", "Events");

            d.Position.CopyTo(v.Position, 0);
            d.Group.CopyTo(v.Group, 0);
            d.CopyPp4Order(v.Order, v.ByRating);
            int best = d.Best;
            int active = total;
            while (active > 0 && v.Group[v.Order[active - 1]] == 5) --active;
            v.HasOff = active < total;
            if (!v.HasOff) v.ShowOff = false;
            if (!_mvPp.Folded && v.Tab == 1)
                foreach (var step in BindPp4Pitch(v, d)) yield return step;
            if (_mvPp.Folded || v.Tab != 0)
            {
                // Finish an in-flight roll before clearing the player history. An
                // unchanged row can skip all counter writes when the list returns.
                if (v.Rolling) TickPp4Counters(v, long.MaxValue);
                v.PreviousCount = 0;
            }
            BindPp4Why(v, d);
            bool early = best >= 0 && !P4RatingsSay(d);
            if (early) PickPp4Season(d);
            P4Show(v.Pod, v.HasPod = v.Whys == 0 && best >= 0 && (!early || _p4Season[0].Index >= 0));
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i];
                SetPpText(tile.Caption, ref tile.CaptionCache, early ? _p4Season[i].Title ?? "" : P4RankNames[i]);
                int index = early ? _p4Season[i].Index : d.TopOrder[i];
                if (early)
                {
                    P4Show(tile.Root, index >= 0);
                    if (index < 0) continue;
                    var season = _ppBuf[index];
                    season.Rating = -3; season.HasRating = false;   // neutral chip: the number is a season total, not a rating
                    BindPp4Tile(tile, season, true, preparedName: d.ShortNames[index], preparedRating: _p4Season[i].Value);
                    SetPpText(tile.Rating, ref tile.RatingCache, _p4Season[i].Value);
                    continue;
                }
                P4Show(tile.Root, index >= 0);
                if (index >= 0) BindPp4Tile(tile, _ppBuf[index], true, preparedName: d.ShortNames[index], preparedRating: d.Rating[index]);
            }
            BindPp4Team(v, d);
            BindPp4Alerts(v, d);
            BindPp4Foe(v, d);
            if (_mvPp.Folded)
            {
                float previous = v.FixedH;
                v.FixedH = P4Fixed(v);
                if (previous != v.FixedH) _mvPp.ApplyPlace();
                yield break;
            }

            if (v.Tab != v.LastTab)
            {
                v.LastTab = v.Tab;
                v.List.scrollOffset = Vector2.zero;
                P4Show(v.Starters, v.Tab == 0);
                P4Show(v.Headings, v.Tab == 0 && !v.Picking);
                P4Show(v.Columns, v.Tab != 0);
                P4Show(v.Field, v.Tab == 1);
                P4Show(v.BenchBody, v.Tab == 2);
                P4Show(v.Key, v.Tab == 1);
                P4Tabs(v);
            }
            string starters = v.HasOff ? "출전" : "선발";
            SetPpText(v.Tabs[0], ref v.StartersCache, v.Width < 337 * v.Unit ? starters : starters + " " + active);
            yield return ("pp", "Top");
            string swaps = BindPp4Bench(v, det, total, viewHome, viewOurs);
            if (v.Tab == 0 && v.RatingHeading != null)
                SetPpText(v.RatingHeading, ref v.ColumnsCache, v.ByRating ? "FM평점↓" : "FM 평점");
            if (v.Tab != 0) SetPpText(v.Columns, ref v.SideCaptionCache, v.Tab == 1 ? (d.PitchCaption ?? "공 소유 시") : swaps);
            yield return ("pp", "Bench");
            if (v.Tab == 0)
            {
                foreach (var step in BindPp4Rows(v, v.ShowOff ? total : active, d)) yield return step;
            }
            else v.ScrollH = v.Tab == 1 ? v.FieldH + P4LegendH * v.Unit : 119 * v.Unit;
            // The bench can gain its first swap without changing the list height.
            P4Show(v.SwapStrip, v.Tab != 0 && v.HasOff);
            float previousHeight = v.FixedH;
            v.FixedH = P4Fixed(v);
            FitPp4List(_mvPp.Pp4Scale, previousHeight != v.FixedH);
            if (v.Reveal)
            {
                v.Reveal = false;
                float bottom = v.Expanded == null ? v.ScrollH : v.DetailTop + v.DetailH;
                float first = v.Expanded == null ? bottom - v.RowH : v.DetailTop - v.RowH;
                v.ScrollTarget = Mathf.Clamp(v.List.scrollOffset.y, Mathf.Max(0, bottom - v.ListHeight), Mathf.Max(0, first));
                ApplyPp4Scroll(v, true);
            }
        }

        // pp-early-v1 (jacob 12-22 photo, 1': everyone on 6.7 and still "오늘 1위 Araki"): the day's ranking waits until the
        // ratings part. Before that the same tiles show who usually scores and sets up for this eleven.
        private static readonly string[] P4RankNames = { "오늘 1위", "2위", "3위" };
        private readonly (int Index, string Title, string Value)[] _p4Season = new (int, string, string)[3];
        private bool P4RatingsSay(PpData d)
        {
            if (P4Clock(d) >= 1800) return true;
            int first = d.TopOrder[0], last = d.TopOrder[2] >= 0 ? d.TopOrder[2] : d.TopOrder[1];
            if (first < 0 || (last >= 0 && Mathf.Abs(_ppBuf[first].Rating - _ppBuf[last].Rating) < .05f)) return false;
            if (P4Clock(d) >= 600) return true;
            return Whole(d.ViewHome ? d.Hs : d.As) > 0;   // an early goal or assist does tell them apart
        }

        // -1 when unknown. Added time and the second half are always past the early minutes.
        private static int P4Clock(PpData d)
        {
            int at = LiveMatch.ClockSeconds(d.Detail.time);
            return at < 0 || IsHalfTimePeriod(d.Detail.period) || IsFullTimePeriod(d.Detail.period) ? int.MaxValue : at;
        }

        private void PickPp4Season(PpData d)
        {
            for (int i = 0; i < 3; i++) _p4Season[i] = (-1, null, null);
            int found = 0;
            for (int kind = 0; kind < 3; kind++)
            {
                int top = -1, most = 0;
                for (int i = 0; i < Math.Min(11, d.Total); i++)
                {
                    if (found > 0 && _p4Season[0].Index == i || found > 1 && _p4Season[1].Index == i) continue;
                    if (LiveHub.SeasonByName(_ppBuf[i].Name) is not { } season) continue;
                    int n = kind == 0 ? season.Goals : kind == 1 ? season.Assists : season.Goals + season.Assists;
                    if (n > most) { most = n; top = i; }
                }
                if (top < 0) continue;
                _p4Season[found++] = (top, kind == 0 ? "시즌 최다 골" : kind == 1 ? "최다 도움" : "골+도움",
                    most.ToString(CultureInfo.InvariantCulture) + (kind == 0 ? "골" : "개")   /* its title says 도움; "11도움" was cut to "11…" */);
            }
        }

        // pp-team-v1 (jacob 12-22 '레이턴 오리엔트 써있는거 밑에 점유율 슈팅 유효슈팅 xg'): our figure first, the leader bold.
        private static readonly string[] P4TeamNames = { "점유율", "슈팅", "유효", "xG" };
        private void BindPp4Team(Pp4View v, PpData d)
        {
            bool show = InFmCfg.GetBool("pp", "team", true) && !_infoVisible;   // the same four figures stand once: on 경기 기록 while it is up
            if (show)
            {
                show = false;
                foreach (var s in d.TeamStats) show |= s.Both;
            }
            if (show != v.HasTeam) P4Show(v.TeamBox, v.HasTeam = show);
            if (!show) return;
            bool late = P4Late(d, true) || P4Late(d, false);
            // pp-early-v1: 4:96 after a minute says nothing, and 0.00 without a shot is not a figure yet.
            bool young = P4Clock(d) < 300, noShots = d.TeamStats[1].Both && d.TeamStats[1].Home + d.TeamStats[1].Away <= 0;
            var strong = P4Stock ? P4Ink : _ppLook.Text;
            uint tone = PackPpColor32(strong);
            var club = P4Stock ? Set51.Edge : _ppAppliedBandPal.Valid ? _ppAppliedBandPal.Left : P4Amber;
            if (RelLum(club) < .09f && !_ppLook.Light) club = Color.Lerp(club, Color.white, .42f);   // a navy or black club stays visible
            for (int i = 0; i < v.Team.Length; i++)
            {
                var s = d.TeamStats[i];
                bool known = s.Both && (i == 0 ? !young : !late && (i != 3 || !noShots));
                var seen = (s.Home, s.Away, known, tone);
                if (v.TeamCache[i] != null && v.TeamSeen[i] == seen) continue;
                v.TeamSeen[i] = seen;
                string text = P4TeamNames[i] + " –";
                float share = i == 0 && young ? .5f : 0f;
                if (known)
                {
                    double us = d.ViewHome ? s.Home : s.Away, them = d.ViewHome ? s.Away : s.Home;
                    bool usUp = d.ViewHome ? s.HomeLead : s.AwayLead, themUp = d.ViewHome ? s.AwayLead : s.HomeLead;
                    string form = i == 3 ? "0.00" : "0", hex = ColorUtility.ToHtmlStringRGB(strong),
                        soft = ColorUtility.ToHtmlStringRGB(P4Stock ? P4Muted : _ppLook.Muted);
                    share = us + them > 0 ? (float)(us / (us + them)) : 0f;
                    string Side(double value, bool up)
                    {
                        string n = value.ToString(form, CultureInfo.InvariantCulture);
                        return up ? "<b><color=#" + hex + ">" + n + "</color></b>" : "<color=#" + soft + ">" + n + "</color>";
                    }
                    text = P4TeamNames[i] + " " + Side(us, usUp) + ":" + Side(them, themUp);
                }
                SetPpText(v.Team[i], ref v.TeamCache[i], text);
                v.TeamUs[i].style.width = new StyleLength(Length.Percent(100f * share));
                v.TeamUs[i].style.backgroundColor = new StyleColor(club);
            }
        }

        // late-figures-v1: FM fills shots and xG some seconds after a goal. Until a side's goals fit them they are
        // shown as a dash, never as a wrong 0. Own goals do not count.
        private static bool P4Late(PpData d, bool home)
        {
            if (!int.TryParse(home ? d.Hs : d.As, NumberStyles.Integer, CultureInfo.InvariantCulture, out int goals) || goals <= 0) return false;
            foreach (var list in new[] { d.Detail.hInc, d.Detail.aInc })
                if (list != null)
                    foreach (var inc in list)
                        if (inc != null && LiveMatch.GoalIncidentKind(inc.type) == 2 && --goals <= 0) return false;
            var shots = d.TeamStats[1]; var xg = d.TeamStats[3];
            return (shots.Both && (home ? shots.Home : shots.Away) < goals) || (xg.Both && (home ? xg.Home : xg.Away) <= 0);
        }

        // pp-alert-v1 (jacob 12-22 '미니로 … 체력 % 밑으로 내려가면 뜨게', '70 미만부터', '부상이나 카드받은것도'): the folded
        // board lists up to three of ours, worst first: hurt, sent off, booked, tired. View only.
        private static void HidePp4Alerts(Pp4View v)
        {
            if (v.Alerts == 0) return;
            v.Alerts = 0;
            P4Show(v.AlertBox, false);
        }

        private void BindPp4Alerts(Pp4View v, PpData d)
        {
            int limit = Mathf.Clamp(InFmCfg.GetInt("pp", "tired", 70), 0, 100);
            if (limit != v.TiredAt)
            {
                v.TiredAt = limit;
                foreach (var row in v.Rows) if (row != null) row.Stamp = null;   // the open rows mark by the same line
            }
            if (!_mvPp.Folded || d.Detail.done) { HidePp4Alerts(v); return; }
            bool hurt = InFmCfg.GetBool("pp", "hurt", true), cards = InFmCfg.GetBool("pp", "cards", true);
            int found = 0, a = -1, b = -1, c = -1, ra = int.MaxValue, rb = int.MaxValue, rc = int.MaxValue;
            for (int i = 0; i < d.Total; i++)
            {
                var p = _ppBuf[i];
                if (P4WhyHas(v, p) || string.IsNullOrEmpty(p.Name) || (p.SubbedOff && !p.Red) || (i >= 11 && !p.HasRating && P4On(i, p) <= 0)) continue;
                int rank = hurt && p.Injured ? 0 : cards && p.Red ? 1 : cards && p.Yellow ? 2 :
                    !p.Red && p.HasCond && p.Cond > 0 && p.Cond < limit ? 3 : -1;
                if (rank < 0) continue;
                found++;
                int r = rank * 1000 + (p.HasCond ? p.Cond : 100);
                if (r < ra) { c = b; rc = rb; b = a; rb = ra; a = i; ra = r; }
                else if (r < rb) { c = b; rc = rb; b = i; rb = r; }
                else if (r < rc) { c = i; rc = r; }
            }
            int shown = Mathf.Min(found, v.Alert.Length - v.Whys);
            if (shown == 0) { HidePp4Alerts(v); return; }
            if (v.Alerts == 0) P4Show(v.AlertBox, true);
            v.Alerts = shown;
            for (int n = 0; n < v.Alert.Length; n++)
            {
                var row = v.Alert[n];
                P4Show(row.Root, n < shown);
                if (n >= shown) continue;
                int i = n == 0 ? a : n == 1 ? b : c;
                var p = _ppBuf[i];
                SetPpText(row.Pos, ref row.PosCache, d.Position[i] ?? "");
                SetPpText(row.Name, ref row.NameCache, d.ShortNames[i] ?? p.Name);
                int tone = hurt && p.Injured ? 2 : cards && p.Red ? 3 : cards && p.Yellow ? 1 : 0;
                if (tone != row.Tone)
                {
                    row.Tone = tone;
                    row.Tag.style.color = new StyleColor(tone == 1 ? P4Yellow : tone == 0 ? P4TiredInk : Color.white);
                    row.Tag.style.backgroundColor = new StyleColor(tone == 1 ? P4YellowBg : tone == 0 ? P4TiredBg : PpCardRed);
                    row.Root.style.borderLeftColor = new StyleColor(tone == 1 ? PpCardYellow : tone == 0 ? PpRedRing : PpCardRed);
                }
                SetPpText(row.Tag, ref row.TagCache,
                    tone == 0 ? "교체 생각" : tone == 2 ? "부상" : tone == 3 ? "퇴장" + d.Marks[i].Red : "경고" + d.Marks[i].Yellow);
                bool cond = p.HasCond && p.Cond > 0 && !p.Red, low = cond && p.Cond < limit;
                string condText = cond ? ScoreText(p.Cond) + "%" : "";
                if (row.CondCache != condText) row.Fill.style.width = new StyleLength(Length.Percent(cond ? Mathf.Clamp(p.Cond, 0, 100) : 0));
                SetPpText(row.Cond, ref row.CondCache, condText);
                if (row.CondTone != (low ? 1 : 0))
                {
                    row.CondTone = low ? 1 : 0;
                    var ink = P4Stock ? P4Grey : _ppLook.Dim;
                    if (low) ink = !P4Stock && _ppLook.Light ? _ppLook.CancelEdge : PpRedRing;
                    row.Cond.style.color = new StyleColor(ink);
                    row.Fill.style.backgroundColor = new StyleColor(ink);
                }
                P4Show(row.More, found > shown);
                SetPpText(row.More, ref row.MoreCache, n == shown - 1 && found > shown ? "+" + ScoreText(found - shown) : "");
            }
        }

        private static void ApplyPp4Scroll(Pp4View v, bool repeat)
        {
            // A tab switch invalidates the scroller's previous maximum. Apply now
            // and once after layout to accommodate UI Toolkit's range clamping.
            v.List.scrollOffset = new Vector2(0, Mathf.Clamp(v.ScrollTarget, 0, Mathf.Max(0, v.ScrollH - v.ListHeight)));
            v.RepeatScroll = repeat;
        }

        private void FitPp4List(float zoom, bool frameChanged = false)
        {
            var v = _pp4;
            if (v?.List == null || v.FixedH <= 0) return;
            float room = Mathf.Max(0, Pp4Room() / zoom - v.FixedH);
            bool table = v.Tab == 0 && v.TableRows > 0;
            float detail = v.OpenRow >= 0 ? v.DetailH : 0f;
            float natural = Mathf.Min(table ? v.BaseRowH * v.TableRows + detail : v.ScrollH, room);
            float h = Mathf.Clamp((v.FixedH + natural) * _mvPp.HeightRatio - v.FixedH,
                Mathf.Min(natural, (P4RowH + P4DrawerH) * v.Unit), room);
            if (table)
            {
                // Give spare height to the actual rows. Keep the 30px photo ring,
                // the two baselines and the open drawer intact, then scroll the rest.
                float rowH = Mathf.Clamp(v.BaseRowH + (h - natural) / v.TableRows, 28f * v.Unit, 48f * v.Unit);
                if (rowH != v.RowH)
                {
                    v.RowH = rowH;
                    foreach (var row in v.Rows)
                        if (row != null) { row.Root.style.height = rowH; P4RowTall(v, row); }
                }
                v.ScrollH = rowH * v.TableRows + detail;
                h = Mathf.Min(h, v.ScrollH);
                float top = (v.OpenRow + 1) * rowH;
                if (v.OpenRow >= 0 && v.DetailTop != top)
                {
                    v.DetailTop = top;
                    v.Detail.style.top = top;
                    v.Reveal = true;
                }
            }
            if (h != v.ListHeight || frameChanged)
            {
                if (h != v.ListHeight) v.List.style.height = v.ListHeight = h;
                if (_ppVisible) InvalidateSubPlacement();
                _mvPp.ApplyPlace();
            }
        }

        // One bounded history per view, separate from the reordered row cache.
        // PlayerSnap only provides the FM feed. No extra formula is inferred.
        private bool BindPp4Trend(Pp4View v, PpData d, string team)
        {
            int clock = PpFour.Order(d.Min);
            if (v.Tab != 0 || _mvPp.Folded || v.RatingHeading == null ||
                v.RatingHeading.style.display == DisplayStyle.None || d.Held || d.Detail.done == true || clock < 0)
            {
                v.TrendCount = 0; v.TrendUntil = default; return false;
            }
            if (v.TrendDay != d.Detail.date || v.TrendTeam != team || clock < v.TrendClock)
            {
                v.TrendCount = 0; v.TrendUntil = default;
            }
            v.TrendDay = d.Detail.date; v.TrendTeam = team; v.TrendClock = clock;
            DateTime now = DateTime.UtcNow;
            bool busy = now < v.SignalUntil;
            int best = -1, prior = 0, current = 0;
            bool keep = false;
            for (int i = 0; i < d.Total; ++i)
            {
                var p = d.Players[i];
                if (!p.HasRating || p.SubbedOff || p.Red || string.IsNullOrEmpty(p.Name)) continue;
                int n = Mathf.RoundToInt(10f * p.Rating);
                if (n <= 0 || n > 100) continue;
                int a = 0;
                for (int j = 0; j < v.TrendCount; ++j)
                {
                    var old = v.Ratings[j];
                    if (old.Shirt != p.No || old.Name != p.Name) continue;
                    if (a != 0) { a = 0; break; }
                    a = old.Value;
                }
                if (a <= 0 || busy) continue;
                bool unique = true;
                for (int j = 0; j < d.Total; ++j)
                    if (i != j && d.Players[j].No == p.No && d.Players[j].Name == p.Name) { unique = false; break; }
                if (!unique) continue;
                if (v.TrendName == p.Name && v.TrendShirt == p.No && v.TrendValue == n) keep = true;
                if (Math.Abs(n - a) <= Math.Abs(current - prior)) continue;
                best = i; prior = a; current = n;
            }
            v.TrendCount = 0;
            for (int i = 0; i < d.Total; ++i)
            {
                var p = d.Players[i];
                if (v.TrendCount < v.Ratings.Length && p.HasRating && !p.SubbedOff && !p.Red && p.Rating > 0 && p.Rating <= 10)
                    v.Ratings[v.TrendCount++] = (p.Name, p.No, Mathf.RoundToInt(10f * p.Rating));
            }
            if (best >= 0)
            {
                var player = d.Players[best];
                v.TrendName = player.Name; v.TrendShirt = player.No; v.TrendValue = current;
                v.TrendLine = FormattableString.Invariant($"{d.ShortNames[best]}  FM  {prior / 10f:0.0} → {current / 10f:0.0} ({(current - prior) / 10f:+0.0;-0.0})");
                v.TrendTag = FormatMinute(d.Min);
                v.TrendUntil = now.AddSeconds(4);
            }
            else if (!keep) v.TrendUntil = default;
            if (v.TrendUntil <= now) return false;
            P4Show(v.Ticker, v.HasTicker = true);
            if (v.TagTone != 0) P4TickerTag(v, 0);
            SetPpText(v.Tag, ref v.TagCache, v.TrendTag);
            SetPpText(v.Tick, ref v.TickCache, v.TrendLine);
            return true;
        }

        private void BindPp4Ticker(Pp4View v, PpFour.Mark last, string line)
        {
            P4Show(v.Ticker, v.HasTicker = !string.IsNullOrEmpty(last.Time));
            if (!v.HasTicker) return;
            int tone = last.Label == "퇴장" ? 2 : last.Label == "경고" ? 1 : 0;
            if (tone != v.TagTone) P4TickerTag(v, tone);
            SetPpText(v.Tag, ref v.TagCache, last.Time + " " + last.Label.TrimEnd('!'));
            SetPpText(v.Tick, ref v.TickCache, line);
        }

        private void P4TickerTag(Pp4View v, int tone)
        {
            v.TagTone = tone;
            bool family = _ppLook.Family;
            var ink = tone == 2 ? PpSubOffFg : tone == 1 ? P4Yellow : family ? _ppLook.Accent : P4Green;
            var paper = tone == 2 ? PpSubOffBg : tone == 1 ? P4YellowBg : family ? Color.clear : P4GreenBg;
            v.Tag.style.color = new StyleColor(ink);
            v.Tag.style.backgroundColor = new StyleColor(paper);
            Round(v.Tag, (family ? Mathf.Min(6, _ppLook.Radius) : 3) * v.Unit);
        }

        private void BindPp4Tile(Pp4Tile tile, LiveMatch.PlayerSnap p, bool compact, bool keeper = false,
            bool numbered = false, string preparedName = null, string preparedRating = null)
        {
            if (tile.Player != p.Name || tile.Shirt != p.No || (preparedName != null && preparedName != tile.NameCache))
            {
                tile.Player = p.Name;
                tile.Shirt = p.No;
                tile.Key = p.Name + "|" + p.No;
                string name = preparedName ?? (compact ? PpShortOutInName(p.Name) : PpName(p.Name));
                if (numbered && p.No > 0) name = "#" + p.No + " " + name;
                tile.NameCache = name;
                P4FitName(tile);
                if (tile.No != null && !tile.TableRow) SetPpText(tile.No, ref tile.NoCache, PpTabDigits(p.No > 0 ? ScoreText(p.No) : "–", "0.54em"));
            }
            if (tile.No != null && tile.Keeper != keeper)
            {
                tile.Keeper = keeper;
                P4NumberSkin(tile, compact);
            }
            tile.LastCond = p.Cond;
            if (tile.Ring != null) ApplyPpFitnessRing(tile.Ring, ref tile.RingKey, p.Cond, tile.Arc);
            bool changed = tile.LastRating != p.Rating;
            tile.LastRating = p.Rating;
            if (tile.Rating == null) return;
            // FM may deliver an updated palette while the numerical score stays put.
            if (!tile.TableRow) P4Rate(tile, false);
            if (!changed) return;
            SetPpText(tile.Rating, ref tile.RatingCache, preparedRating ?? PpTabDigits(p.HasRating ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "—", "0.57em"));
        }

        private static int P4On(int index, LiveMatch.PlayerSnap p) =>
            p.On > 0 ? p.On : index >= 11 && !p.Red && !p.Yellow && !p.SubbedOff ? p.Mt : 0;
        private static int P4Off(LiveMatch.PlayerSnap p) =>
            p.Off > 0 ? p.Off : p.SubbedOff && !p.Yellow && !p.Red && p.On <= 0 ? p.Mt : 0;

        private static string P4Pass(LiveMatch.PlayerSnap p) =>
            p.Passes > 0 && p.PassesOk >= 0 && p.PassesOk <= p.Passes ?
                "패스 " + (int)Math.Round(100.0 * p.PassesOk / p.Passes, MidpointRounding.AwayFromZero) + "%" : null;

        private static string P4Summary(LiveMatch.PlayerSnap p, LiveMatch.Man man, string pos, int group, bool came)
        {
            string first = null, second = null;
            void Add(string s)
            {
                if (string.IsNullOrEmpty(s)) return;
                if (first == null) first = s;
                else if (first != s && second == null) second = s;
            }
            void Count(string title, int? n) { if (second == null && n > 0) Add(title + " " + n); }
            void Extra(string title, string key)
            {
                if (second == null && man?.x != null && man.x.TryGetValue(key, out double x) && x > 0 && x < 1000)
                    Count(title, (int)x);
            }
            string aerial = p.Aerial > 0 && p.AerialOk >= 0 && p.AerialOk <= p.Aerial ? "공중볼 " + p.AerialOk + "/" + p.Aerial : null;
            if (came) Add("교체 투입");
            switch (group)
            {
                case 0:
                    if (man?.saves >= 0) Add("선방 " + man.saves);
                    break;
                case 1:
                    Extra("클리어", "Clearances");
                    Extra("차단", "ShotsBlockedDefending");
                    Count("태클", man?.tackles);
                    Add(aerial);
                    Count("가로채기", man?.interceptions);
                    break;
                case 2:
                    if (pos == "DM")
                    {
                        Count("가로채기", man?.interceptions);
                        Extra("회수", "PossessionWon");
                        Count("태클", man?.tackles);
                    }
                    Extra("크로스", "CrossesCompleted");
                    Count("드리블", man?.dribbles);
                    Count("키패스", man?.keyPasses);
                    Extra("기회", "ChancesCreated");
                    Add(aerial);
                    break;
                case 3:
                    if (p.Shots >= 0) Add("슛 " + p.Shots);
                    if (p.Xg >= 0 && float.IsFinite(p.Xg)) Add("xG " + p.Xg.ToString("0.00", CultureInfo.InvariantCulture));
                    break;
            }
            if (second != null) return first + " · " + second;
            string passes = P4Pass(p);
            Add(passes);
            if (p.Passes >= 0 && passes == null) Add("패스 " + p.Passes);
            Count("슛", p.Shots);
            Add(aerial);
            if (p.OnTarget > 0) Count("유효 슛", p.OnTarget);
            return first == null ? "" : first + (second == null ? "" : " · " + second);
        }

        private void BindPp4Detail(Pp4View v, LiveMatch.PlayerSnap p, string pos)
        {
            int used = 0;
            void Add(string title, string stat, bool digits = true)
            {
                if (string.IsNullOrWhiteSpace(stat)) return;
                int n = used++;
                if (v.Stat[n].enableRichText != digits) v.Stat[n].enableRichText = digits;
                SetPpText(v.Stat[n], ref v.StatsCache[n], digits ? PpTabDigits(stat.Replace("/", " / "), "0.57em") : stat);
                SetPpText(v.StatTitle[n], ref v.TitleCache[n], title);
            }
            Add("슛 / 유효", PpFour.Stat(p, 0));
            Add("개인 xG", PpFour.Stat(p, 1));
            Add(P4Pass(p) ?? "패스", PpFour.Stat(p, 2));
            Add("공중 경합", PpFour.Stat(p, 3));
            if (used == 0)
            {
                Add("포지션", pos, false);
                if (p.No > 0) Add("등번호", ScoreText(p.No));
                if (p.HasCond) Add("체력", p.Cond + "%");
                if (p.Rating > 0) Add("평점", p.Rating.ToString("0.0", CultureInfo.InvariantCulture));
                if (used == 0) Add("선수 기록", "집계 중", false);
            }
            for (int i = 0; i < v.Cells.Length; i++) P4Show(v.Cells[i], i < used);
        }

        private IEnumerable<(string Piece, string Op)> BindPp4Rows(Pp4View v, int total, PpData d)
        {
            int openRow = -1;
            bool narrow = v.Width < (_ppColBody ? 440f : 400f) * v.Unit;
            bool fresh = v.SignalUntil > DateTime.UtcNow;
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var r = v.Rows[i];
                bool visible = i < total;
                if (r.Visible != visible)
                {
                    P4Show(r.Root, visible);
                    r.Visible = visible;
                    if (!visible)
                    {
                        if (r.Hot) { r.Hot = false; P4RowColour(r); P4HoverLeave(v, r.Root); }
                        r.Stamp = null;
                        if (r.Expanded == true) { r.Expanded = null; r.Root.style.marginBottom = 0; }
                        yield return ("pp", "HideRow");
                    }
                }
                if (!visible) continue;
                int index = v.Order[i];
                var p = _ppBuf[index];
                string pos = v.Position[index];
                bool left = v.Group[index] == 5;
                bool expand = openRow < 0 && v.Expanded != null && v.Expanded == p.Name + "|" + p.No;
                if (expand) openRow = i;
                bool dim = p.SubbedOff || p.Red;
                int when = left ? P4Off(p) : P4On(index, p);
                var marks = d.Marks[index];
                var stats = expand ? new Pp4DetailStamp(p.Shots, p.OnTarget, p.Xg, p.Passes, p.PassesOk, p.Aerial, p.AerialOk) : default;
                Color rateBg = default, rateFg = default;
                if (r.Rating != null) P4RatingColours(p.Rating, out rateBg, out rateFg);
                var cue = dim ? P4Cue.None :
                    fresh && d.LastPlayer == index && d.Last.Label == "골!" ? P4Cue.Goal :
                    !v.HideFitness && _ppColCond && p.HasCond && p.Cond is > 0 and <= 40 ? P4Cue.Low :
                    fresh && when > 0 && d.Last.Order / 100 == when &&
                        (d.Last.Label is "교체" or "교체 투입") ? P4Cue.Enter : P4Cue.None;
                var key = new Pp4Stamp(p.Name, p.No, d.Display[index], pos, d.Summary[index], d.Word[index],
                    p.Cond, _ppColCond && p.Cond > 0 ? PackPpColor32(PpCondColour(p.Cond)) : 0, p.Rating,
                    PackPpColor32(rateBg), PackPpColor32(rateFg), p.Goals, p.Assists,
                    when, left, p.Red, p.Yellow, p.Red ? marks.Red : marks.Yellow, p.Injured, dim, expand, narrow, stats, cue, left ? 0f : _ppForm.Moved(p.Name, p.Rating) ?? 0f);
                if (r.Stamp == key) { _ppSkips++; continue; }
                _ppWrites++;
                // Make the cold text and counter binders separate queue turns only once
                // per hidden tree. A 1 Hz sample expiry must not keep restarting the split.
                bool first = !_ppVisible && !v.SplitFirstBind && !r.Stamp.HasValue;
                if (first) v.SplitFirstBind = true;
                if (first) yield return ("pp", "PrepareFirstRow");
                BindPp4RowValues(v, r, i, key);
                if (first) yield return ("pp", "FirstRowText");
                BindPp4Badges(v, r, i, key);
                r.Stamp = key;
                if (r.Hot) P4HoverRebind(v, r.Root);
                yield return ("pp", first ? "FirstRowBadges" : "BindPp4Row");
            }
            v.PreviousCount = total;
            for (int i = 0; i < total; i++)
            {
                var r = v.Rows[i];
                v.Previous[i] = (r.Tile.Player, r.Tile.Shirt, r.Goal?.Value ?? -1, r.Assist?.Value ?? -1);
            }
            P4Show(v.Detail, openRow >= 0);
            if (openRow < 0) v.Expanded = null;
            v.TableRows = total; v.OpenRow = openRow;
            v.ScrollH = total * v.RowH + (openRow >= 0 ? v.DetailH : 0);
        }

        private void BindPp4RowValues(Pp4View v, Pp4Row r, int i, in Pp4Stamp key)
        {
            int index = v.Order[i];
            var p = _ppBuf[index];
            var d = _ppPending;
            bool expand = key.Expanded, dim = key.Dim;
            string pos = key.Position;
            var stats = key.Stats;
            var old = r.Stamp;
            if (r.Cond != null && old?.Cond != key.Cond)
                SetPpText(r.Cond, ref r.CondCache, d.Fitness[index]);
            bool cueChanged = r.Tile.Cue != key.Cue;
            r.Tile.Cue = key.Cue;
            SetPpText(r.No, ref r.ChipCache, string.IsNullOrEmpty(pos) ? "–" : pos);
            if (old?.Name != p.Name) P4RowFace(r, p.Name);
            BindPp4Tile(r.Tile, p, false, pos == "GK", preparedName: d.Display[index], preparedRating: d.Rating[index]);
            if (cueChanged) P4RowSkin(r);
            if (P4Meter && !cueChanged && old?.Cond != key.Cond)
                P4GroundFitness(r, p.Cond);
            if (!P4Meter && r.Ring != null && (!cueChanged || old == null) && (old?.Cond != key.Cond || old?.Ring != key.Ring))
                ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond, r.RingArc, _ppLook.Family ? key.Cue : P4Cue.None);
            bool highChanged = old == null || (old.Value.Rating >= 7f) != (p.Rating >= 7f);
            if (r.Rating != null && (cueChanged || highChanged || old?.RateBg != key.RateBg || old?.RateFg != key.RateFg))
                P4Rate(r.Tile, false);
            if (expand && (old?.Expanded != true || old?.Stats != stats || old?.Name != p.Name || old?.Shirt != p.No ||
                old?.Position != pos || old?.Cond != p.Cond || old?.Rating != p.Rating))
                BindPp4Detail(v, p, pos);
            if (cueChanged || expand != r.Expanded || r.Dim != dim || highChanged)
            {
                r.Dim = dim;
                if (expand != r.Expanded) r.Root.style.marginBottom = expand ? v.DetailH : 0;
                r.Expanded = expand;
                P4RowColour(r);
            }
            // pp-up-v1: default look only. A rating move stays about two minutes; a tired
            // starter gets a red edge; pass accuracy is a thin bar under the stat line.
            bool same = old.HasValue && old.Value.Name == p.Name && old.Value.Shirt == p.No;
            if (same && old.Value.Rating > 0 && p.Rating > 0 && Mathf.Abs(p.Rating - old.Value.Rating) >= .05f)
            {
                r.TrendBy = p.Rating - old.Value.Rating;
                r.TrendAt = DateTime.UtcNow;
            }
            else if (!same) r.TrendBy = 0f;
            bool moved = P4Stock && r.TrendBy != 0f && (DateTime.UtcNow - r.TrendAt).TotalSeconds < 150;
            bool tired = !dim && !v.HideFitness && p.HasCond && p.Cond > 0 && p.Cond < v.TiredAt;
            if (tired != r.Tired)
            {
                r.Tired = tired;
                P4RowColour(r);
                P4GroundFitness(r, p.Cond);
            }
            P4MoveText(r, key.Moved);
            if (r.PassBar != null)
            {
                // pp-tidy-v1: the pass bar only shows on the opened row, where the drawer names the figure.
                int pct = P4Stock && expand && p.Passes >= 3 && p.PassesOk >= 0 && p.PassesOk <= p.Passes ? Mathf.RoundToInt(20f * p.PassesOk / p.Passes) * 5 : -1;
                if (pct != r.PassPct)
                {
                    r.PassPct = pct;
                    P4Show(r.PassBar, pct >= 0);
                    if (pct >= 0)
                    {
                        r.PassBar.style.width = new StyleLength(Length.Percent(pct * .6f));
                        r.PassBar.style.backgroundColor = new StyleColor(pct >= 85 ? P4Green : pct < 65 ? PpRedRing : P4Yellow);
                    }
                }
            }
            string line = d.Summary[index];
            if (moved) line = (r.TrendBy > 0 ? "<color=#78eacf>▲" : "<color=#ff9f9f>▼") + Mathf.Abs(r.TrendBy).ToString("0.0", CultureInfo.InvariantCulture) + "</color> · " + line;
            if (tired) line = (P4Stock ? "<color=#ff9f9f>교체 생각</color> · " : "교체 생각 · ") + line;
            SetPpText(r.Summary, ref r.SummaryCache, line);
        }

        private void BindPp4Badges(Pp4View v, Pp4Row r, int i, in Pp4Stamp key)
        {
            var p = _ppBuf[v.Order[i]];
            var old = r.Stamp;
            bool left = key.Left;
            int when = key.When;
            // Preserve the card and direction on a busy line. Omit only
            // their minutes if there would be little room for the name.
            bool compact = key.Narrow || p.Injured ||
                r.Tile.NameCache?.Length > 12 || ((p.Red || p.Yellow) && (left || when > 0));
            bool hasSub = left || when > 0;
            if (old == null || (old.Value.Left || old.Value.When > 0) != hasSub || old.Value.Cue != key.Cue)
            {
                if (hasSub) P4Show(r.Sub, true);
                else P4CueBadge(r);
            }
            if (hasSub && (old == null || old.Value.Narrow != key.Narrow || old.Value.Left != left || old.Value.When != when || old.Value.Display != key.Display ||
                old.Value.Injured != p.Injured || old.Value.Red != p.Red || old.Value.Yellow != p.Yellow))
            {
                if (old == null || old.Value.Left != left || (!left && old.Value.When <= 0))
                {
                    r.Sub.style.color = new StyleColor(left ? PpSubOffFg : P4Green);
                    r.Sub.style.backgroundColor = new StyleColor(left ? PpSubOffBg : P4GreenBg);
                }
                string arrow = left ? "↓" : "↑";
                SetPpText(r.Sub, ref r.SubCache, !compact && when > 0 ? arrow + when + "′" : arrow);
            }
            if (r.Booking != null)
            {
                bool booked = p.Yellow || p.Red;
                if (old?.Red != p.Red || old?.Yellow != p.Yellow)
                {
                    P4Show(r.Booking, booked);
                    if (booked) r.Booking.style.backgroundColor = new StyleColor(p.Red ? PpCardRed : PpCardYellow);
                }
                SetPpText(r.Card, ref r.CardCache, booked && !compact ? key.Minute : "");
            }
            if (old?.Injured != p.Injured) P4Show(r.Injury, p.Injured);
            if (old?.Name != p.Name || old?.Shirt != p.No || old?.Goals != p.Goals || old?.Assists != p.Assists)
                BindPp4Counts(v, r, i, p);
            // Keep the optional body cell in the grid even for an empty value.
            if (r.Body != null && old?.Body != key.Body) SetPpText(r.Body, ref r.BodyCache, key.Body);
        }

        private static string P4Initials(string raw)
        {
            string name = (raw ?? "").Trim();
            if (name.Length < 2) return name;
            string first = StringInfo.GetNextTextElement(name);
            int split = name.LastIndexOf(' ');
            int next = split > 0 ? split + 1 : first.Length;
            return (first + (next < name.Length ? StringInfo.GetNextTextElement(name, next) : "")).ToUpperInvariant();
        }

        private string BindPp4Bench(Pp4View v, LiveMatch.Detail det, int total, bool viewHome, bool viewOurs)
        {
            int n = 0;
            var subs = viewHome ? det?.hBench : det?.aBench;
            if (subs != null)
                foreach (var sub in subs)
                {
                    if (sub == null || string.IsNullOrWhiteSpace(sub.name) || PpIsAlreadyInMen(sub.name)) continue;
                    if (v.Tab == 2 && n < v.Bench.Length)
                    {
                        var player = new P4HoverPlayer(sub.name, sub.no ?? 0, null, sub.cond ?? -1, -1);
                        if (v.Reserves[n] != player)
                        {
                            v.Reserves[n] = player;
                            SetPpText(v.Bench[n], ref v.BenchNames[n], P4Initials(sub.name));
                            P4HoverRebind(v, v.Bench[n]);
                        }
                    }
                    n++;
                }
            string count = subs == null ? "–" : ScoreText(n);
            SetPpText(v.Tabs[2], ref v.SubsCache, (v.Width < 337 * v.Unit ? "후보" : "후보 " + count) + (v.Tab == 2 ? " ▴" : " ▾"));
            if (v.Tab == 0) return "";
            int used = 0, latest = 0, incoming = -1, outgoing = -1;
            for (int i = 0; i < total; i++)
            {
                var p = _ppBuf[i];
                int on = P4On(i, p);
                if (on > 0) used++;
                latest = Math.Max(latest, Math.Max(on, p.Red ? 0 : P4Off(p)));
            }
            // A simultaneous double change has no reliable pairing by minute.
            // Keep the count and the expandable OUT list, never invent a pairing.
            if (latest > 0)
                for (int i = 0; i < total; i++)
                {
                    var p = _ppBuf[i];
                    if (P4On(i, p) == latest) incoming = incoming == -1 ? i : -2;
                    if (!p.Red && P4Off(p) == latest) outgoing = outgoing == -1 ? i : -2;
                }
            bool pair = v.HasOff && incoming >= 0 && outgoing >= 0 && incoming != outgoing;
            SetPpText(v.SubTime, ref v.SubTimeCache, (latest > 0 ? latest + "′ " : "") + (pair ? "교체" : "교체된 선수 보기"));
            for (int i = 0; i < 2; i++)
            {
                var tile = v.Swaps[i];
                P4Show(tile.Root, pair);
                if (pair) BindPp4Tile(tile, _ppBuf[i == 0 ? incoming : outgoing], true, false, true);
            }
            if (v.Tab != 2) return "";
            for (int i = 0; i < v.Bench.Length; i++)
            {
                if (i >= n && v.Reserves[i].Name != null)
                {
                    v.Reserves[i] = default;
                    P4HoverLeave(v, v.Bench[i]);
                }
                P4Show(v.Bench[i], i < n);
            }
            P4Show(v.More, n > v.Bench.Length);
            if (n > v.Bench.Length) SetPpText(v.More, ref v.MoreCache, "외 " + (n - v.Bench.Length) + "명");
            int left = viewOurs ? det?.qsSubs ?? -1 : -1;
            int stops = viewOurs ? det?.qsStops ?? -1 : -1;
            SetPpText(v.BenchSummary[0], ref v.BenchCounts[0], subs == null ? "–" : count + "명");
            SetPpText(v.BenchSummary[1], ref v.BenchCounts[1], left >= 0 ? left + "명" : "–");
            SetPpText(v.BenchSummary[2], ref v.BenchCounts[2], stops >= 0 ? stops + "회" : "–");
            return "교체 " + used + (left >= 0 ? " / " + (used + left) : "");
        }

        private IEnumerable<(string Piece, string Op)> BindPp4Pitch(Pp4View v, PpData d)
        {
            // Spatial order comes from FM's IP slots, never the table's grouping,
            // current sort order, nominal player position or the OOP formation.
            // form-all-v1: the match mask also says which man of a central pair he is (0x100000 left, 0x200000 right),
            // so two centre-backs no longer swap places by list order and a lone left holder stands left.
            static int Side(string p, int mask) => p is "DL" or "WBL" or "ML" or "AML" ? -2 :
                p is "DR" or "WBR" or "MR" or "AMR" ? 2 : ((mask >> 20) & 3) switch { 1 => -1, 2 => 1, _ => 0 };
            int total = d.PitchReady ? d.Total : 0;
            Array.Clear(v.Lanes);
            Array.Fill(v.Lane, -1);
            for (int i = 0; i < total; i++)
            {
                int lane = d.PitchSlot[i] switch
                {
                    "GK" => 5, "DL" or "DR" or "DC" or "SW" => 4,
                    "WBL" or "WBR" or "DM" => 3, "ML" or "MR" or "MC" => 2,
                    "AML" or "AMR" or "AMC" => 1, "ST" => 0, _ => -1
                };
                if (lane < 0) continue;
                v.Lane[i] = lane;
                v.Lanes[lane]++;
            }
            int rows = 0;
            for (int i = 0; i < v.Lanes.Length; i++)
                if (v.Lanes[i] > 0) v.LaneRow[i] = rows++;
            float u = v.Unit;
            int t = 0;
            for (int i = 0; i < total; i++)
            {
                int lane = v.Lane[i];
                if (lane < 0) continue;
                int n = v.Lanes[lane], k = 0, side = Side(d.PitchSlot[i], d.Players[i].PosMask);
                bool hasLeft = false, hasRight = false;
                for (int j = 0; j < total; j++)
                {
                    if (v.Lane[j] != lane) continue;
                    int other = Side(d.PitchSlot[j], d.Players[j].PosMask);
                    hasLeft |= other == -2; hasRight |= other == 2;
                    if (other < side || (other == side && j < i)) k++;
                }
                // Preserve side lanes in asymmetric shapes (e.g. a lone RWB).
                if (hasLeft || hasRight)
                {
                    if (!hasLeft) { ++n; ++k; }
                    if (!hasRight) ++n;
                    if (n == 2) { ++n; if (side == 2) ++k; }
                }
                else if (n == 1 && side != 0) { n = 2; k = side > 0 ? 1 : 0; }
                var tile = v.Pitch[t++];
                P4Show(tile.Root, true);
                float inset = n == 2 ? 15 : 1;
                float width = (100 - 2 * inset) / n;
                bool narrow = n >= 5 || n >= 4 && (v.Width < 337 * u || v.FieldH + P4LegendH * u > Pp4Room() / _mvPp.Pp4Scale - P4Fixed(v));
                var geometry = (n, k, v.LaneRow[lane], rows, narrow);
                if (tile.Geometry != geometry)
                {
                    tile.Geometry = geometry;
                    tile.Root.style.width = new StyleLength(Length.Percent(width));
                    tile.Root.style.left = new StyleLength(Length.Percent(inset + width * k));
                    tile.Root.style.top = (8 + (v.LaneRow[lane] + .5f) * 350 / rows - 26.5f) * u;
                    tile.Rating.style.marginLeft = (narrow ? 2 : 10) * u;
                    tile.Event.style.marginRight = (narrow ? 10 : 14) * u;
                }
                var p = _ppBuf[i];
                BindPp4Tile(tile, p, true, lane == 5);
                bool caution = _ppColCard && p.Yellow;
                bool goal = _ppColGoal && p.Goals > 0;
                bool assist = _ppColAst && p.Assists > 0;
                string mark = caution ? "" : goal ? p.Goals + "골" : assist ? "도움" : P4On(i, p) > 0 ? "↑" : null;
                P4Show(tile.Event, mark != null);
                if (mark != null && mark != tile.EventCache)
                {
                    SetPpText(tile.Event, ref tile.EventCache, mark);
                    P4Event(tile.Event, assist && !goal);
                    if (caution) tile.Event.style.backgroundColor = new StyleColor(PpCardYellow);
                    tile.Event.style.minWidth = (caution ? 9 : 13) * u;
                }
                yield return ("pp", "PitchTile");
            }
            P4Show(v.PitchNotice, t == 0);
            for (int i = t; i < v.Pitch.Length; i++) P4Show(v.Pitch[i].Root, false);
        }
    }
}
