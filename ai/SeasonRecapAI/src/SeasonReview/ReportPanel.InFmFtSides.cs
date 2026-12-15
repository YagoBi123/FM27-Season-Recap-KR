using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-ftdesk-v3 (55 ftdesk3): pixel-drawn icons (ball, star, triangles, arrow — zero missing font glyphs),
    /// sub-header goals/assists/PK/red-card row helpers, cup-other font floor sync, and Recap side columns.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private static Texture2D _ftTexBall, _ftTexStar, _ftTexUpGreen, _ftTexUpGold, _ftTexDownRed, _ftTexArrowGold, _ftTexGoldFade;
        private Texture2D _ftHdrGradTex;
        private Color _ftHdrGradKey = new(-1f, -1f, -1f, -1f);
        private float _ftCupMinFs;

        private static void EnsureFtPixelIcons()
        {
            if (_ftTexBall != null) return;
            _ftTexBall = BakeFtIcon(14, 14, (x, y) =>
            {
                float dx = x - 6.5f, dy = y - 6.5f, d = Mathf.Sqrt(dx * dx + dy * dy);
                if (d > 6.1f) return Color.clear;
                float aa = Mathf.Clamp01(6.1f - d + 0.5f);
                bool pent = d < 2.15f
                    || (d > 3.9f && d < 5.3f && (
                        (Mathf.Abs(dx) < 1.0f && dy > 2.5f) ||
                        (dx > 2.2f && dy > 0.4f && dy < 2.6f) ||
                        (dx < -2.2f && dy > 0.4f && dy < 2.6f) ||
                        (dx > 1.2f && dy < -2.2f) ||
                        (dx < -1.2f && dy < -2.2f)));
                Color baseC = pent ? new Color(0.14f, 0.15f, 0.18f, 1f) : new Color(0.93f, 0.94f, 0.96f, 1f);
                baseC.a = aa;
                return baseC;
            });

            _ftTexStar = BakeFtIcon(14, 14, (x, y) =>
            {
                float nx = (x - 6.5f) / 6.0f, ny = (y - 6.5f) / 6.0f;
                float r = Mathf.Sqrt(nx * nx + ny * ny);
                if (r > 1.02f) return Color.clear;
                float ang = Mathf.Atan2(ny, nx) - Mathf.PI * 0.5f;
                float seg = Mathf.PI * 2f / 5f;
                float a = Mathf.Repeat(ang, seg) - seg * 0.5f;
                float u = Mathf.Abs(a) / (seg * 0.5f);
                float edge = Mathf.Lerp(0.96f, 0.40f, u);
                if (r > edge + 0.08f) return Color.clear;
                float aa = Mathf.Clamp01((edge + 0.08f - r) / 0.14f);
                return new Color(0.949f, 0.694f, 0.204f, aa); // #f2b134
            });

            _ftTexUpGreen = BakeFtTriangle(up: true, new Color(0.247f, 0.816f, 0.478f, 1f));
            _ftTexUpGold = BakeFtTriangle(up: true, new Color(0.949f, 0.694f, 0.204f, 1f));
            _ftTexDownRed = BakeFtTriangle(up: false, new Color(0.878f, 0.322f, 0.388f, 1f));

            _ftTexArrowGold = BakeFtIcon(12, 10, (x, y) =>
            {
                float cy = 4.5f, dy = Mathf.Abs(y - cy);
                bool shaft = x >= 1 && x <= 8 && dy <= 0.95f;
                bool head = x >= 6 && x <= 10 && dy <= (10.3f - x) * 0.95f && dy >= (8.2f - x) * 0.85f;
                if (!shaft && !head) return Color.clear;
                return new Color(0.949f, 0.694f, 0.204f, 1f);
            });

            _ftTexGoldFade = new Texture2D(32, 1, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            for (int i = 0; i < 32; i++)
            {
                float t = i / 31f;
                float a = t >= 0.75f ? 0f : (1f - t / 0.75f);
                _ftTexGoldFade.SetPixel(i, 0, new Color(0.949f, 0.694f, 0.204f, a));
            }
            _ftTexGoldFade.Apply(false, false);
        }

        private static Texture2D BakeFtTriangle(bool up, Color col)
        {
            return BakeFtIcon(10, 10, (x, y) =>
            {
                float row = up ? (8.5f - y) : (y - 0.5f);
                if (row < 0f || row > 7.5f) return Color.clear;
                float half = 0.55f + row * 0.52f;
                float dx = Mathf.Abs(x - 4.5f);
                if (dx > half + 0.4f) return Color.clear;
                float aa = Mathf.Clamp01(half + 0.4f - dx);
                return new Color(col.r, col.g, col.b, aa);
            });
        }

        private static Texture2D BakeFtIcon(int w, int h, Func<int, int, Color> fn)
        {
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false)
            {
                wrapMode = TextureWrapMode.Clamp,
                filterMode = FilterMode.Bilinear,
            };
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    tex.SetPixel(x, y, fn(x, y));
            tex.Apply(false, false);
            return tex;
        }

        private void EnsureFtHeaderGradient(Color? clubPrimary)
        {
            Color c0 = ResolveFtHeaderBandColor(clubPrimary);
            if (_ftHdrGradTex != null && Mathf.Abs(c0.r - _ftHdrGradKey.r) < 0.005f && Mathf.Abs(c0.g - _ftHdrGradKey.g) < 0.005f && Mathf.Abs(c0.b - _ftHdrGradKey.b) < 0.005f)
                return;
            _ftHdrGradKey = c0;
            if (_ftHdrGradTex == null)
                _ftHdrGradTex = new Texture2D(32, 1, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            Color cMid = new(c0.r * 0.54f, c0.g * 0.54f, c0.b * 0.58f, 0.96f);
            Color cEnd = new(c0.r * 0.42f, c0.g * 0.42f, c0.b * 0.48f, 0.36f);
            for (int i = 0; i < 32; i++)
            {
                float t = i / 31f;
                Color px = t <= 0.60f ? Color.Lerp(c0, cMid, t / 0.60f) : Color.Lerp(cMid, cEnd, (t - 0.60f) / 0.40f);
                _ftHdrGradTex.SetPixel(i, 0, px);
            }
            _ftHdrGradTex.Apply(false, false);
        }

        /// <summary>
        /// Clamps club primary colour for the top header band so 17 px white club text &amp; 34 px white score keep &gt;= 4.5:1 contrast.
        /// Fallback is Bradford claret <c>#6d1a26</c> from <c>mock/ft3.html</c>.
        /// </summary>
        private static Color ResolveFtHeaderBandColor(Color? raw)
        {
            Color fallback = Pc(109, 26, 38); // #6d1a26
            if (raw == null || raw.Value.a < 0.05f) return fallback;
            Color c = new(raw.Value.r, raw.Value.g, raw.Value.b, 1f);
            Color.RGBToHSV(c, out float h, out float s, out float v);
            if (s < 0.12f && v > 0.72f) return fallback;
            if (v < 0.18f) c = Color.HSVToRGB(h, Mathf.Min(s, 0.45f), 0.22f);
            else if (v > 0.52f) c = Color.HSVToRGB(h, Mathf.Clamp(s, 0.35f, 0.92f), 0.44f);
            for (int guard = 0; guard < 6 && RelativeLum(c) > 0.165f; guard++)
                c = new Color(c.r * 0.82f, c.g * 0.82f, c.b * 0.82f, 1f);
            return c;
        }

        private static float RelativeLum(Color c)
        {
            static float Lin(float u) => u <= 0.03928f ? u / 12.92f : Mathf.Pow((u + 0.055f) / 1.055f, 2.4f);
            return 0.2126f * Lin(c.r) + 0.7152f * Lin(c.g) + 0.0722f * Lin(c.b);
        }

        private static VisualElement MakeFtIconImg(Texture2D tex, float w, float h, float ml = 0f, float mr = 0f)
        {
            VisualElement el;
            try
            {
                var img = new Image { image = tex };
                el = img;
            }
            catch (Exception)
            {
                el = new VisualElement();
                if (tex != null) el.style.backgroundImage = new StyleBackground(tex);
            }
            el.pickingMode = PickingMode.Ignore;
            el.style.width = new StyleLength(w);
            el.style.height = new StyleLength(h);
            el.style.flexShrink = new StyleFloat(0f);
            if (ml != 0f) el.style.marginLeft = new StyleLength(ml);
            if (mr != 0f) el.style.marginRight = new StyleLength(mr);
            return el;
        }

        private static VisualElement MakeFtRedCardRect(float w, float h, float ml, float mr)
        {
            var rc = new VisualElement { pickingMode = PickingMode.Ignore };
            rc.style.width = new StyleLength(w);
            rc.style.height = new StyleLength(h);
            rc.style.flexShrink = new StyleFloat(0f);
            if (ml != 0f) rc.style.marginLeft = new StyleLength(ml);
            if (mr != 0f) rc.style.marginRight = new StyleLength(mr);
            rc.style.backgroundColor = new StyleColor(Pc(224, 53, 63));
            Round(rc, FtPx(1.5f));
            return rc;
        }

        /// <summary>
        /// Collects structured per-side goals (with assist from <c>inc.p2</c> or <c>InFmFjStore</c> + PK/OG tag)
        /// and red-card strings (<c>선수 80′</c>) for the sub-header row under the scoreboard band.
        /// </summary>
        private static void BuildFtSubSideStrings(LiveMatch.Detail d, bool wantHome, out string goalsRich, out string redsText)
        {
            goalsRich = "";
            redsText = "";
            if (d == null) return;

            var goalParts = new List<string>(6);
            var redParts = new List<string>(3);

            for (int side = 0; side < 2; side++)
            {
                bool srcHome = side == 0;
                var list = srcHome ? d.hInc : d.aInc;
                var ownMen = srcHome ? d.hMen : d.aMen;
                var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen;
                var oppBench = srcHome ? d.aBench : d.hBench;
                if (list != null)
                {
                    for (int i = 0; i < list.Count; i++)
                    {
                        var inc = list[i];
                        if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                        int kind = LiveMatch.GoalIncidentKind(inc.type);
                        if (kind == 1 || kind == 2)
                        {
                            bool forHome = kind == 1 ? srcHome : (LiveMatch.SideHasPlayer(oppMen, oppBench, inc.p) ? srcHome : !LiveMatch.SideHasPlayer(ownMen, ownBench, inc.p) && !srcHome);
                            if (kind == 2 && LiveMatch.SideHasPlayer(d.hMen, d.hBench, inc.p)) forHome = false;
                            else if (kind == 2 && LiveMatch.SideHasPlayer(d.aMen, d.aBench, inc.p)) forHome = true;
                            if (forHome != wantHome) continue;

                            bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                            string min = FormatMinute(inc.time);
                            string who = FtSurnameOrShort(inc.p).Replace("<", "").Replace(">", "");
                            string astRaw = (kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase))
                                ? inc.p2.Trim() : "";
                            if (astRaw.Length == 0 && kind == 1 && !pen && forHome == d.mineHome)
                            {
                                int mNum = FirstMinuteNumber(inc.time);
                                if (mNum >= 0 && InFmFjStore.TryGet(inc.p.Trim(), mNum, out var fj) && !string.IsNullOrWhiteSpace(fj?.Ast))
                                    astRaw = fj.Ast.Trim();
                            }
                            string paren = kind == 2 ? " <color=#8d929a>(자책)</color>"
                                : pen ? " <color=#8d929a>(PK)</color>"
                                : astRaw.Length > 0 ? " <color=#8d929a>(" + FtSurnameOrShort(astRaw).Replace("<", "").Replace(">", "") + ")</color>"
                                : "";
                            string piece = who + (min.Length > 0 ? " " + min : "") + paren;
                            if (goalParts.Count < 4) goalParts.Add(piece);
                            else if (goalParts.Count == 4) goalParts.Add("+");
                        }
                        else if (srcHome == wantHome && LiveMatch.IsRedIncidentForSide(inc, ownMen))
                        {
                            string min = FormatMinute(inc.time);
                            string rPiece = FtSurnameOrShort(inc.p).Replace("<", "").Replace(">", "") + (min.Length > 0 ? " " + min : "");
                            if (!redParts.Contains(rPiece) && redParts.Count < 2) redParts.Add(rPiece);
                        }
                    }
                }
                if (srcHome == wantHome && redParts.Count == 0 && ownMen != null)
                {
                    for (int i = 0; i < ownMen.Count && redParts.Count < 2; i++)
                        if (ownMen[i]?.red == true && !string.IsNullOrWhiteSpace(ownMen[i].name))
                            redParts.Add(FtSurnameOrShort(ownMen[i].name).Replace("<", "").Replace(">", ""));
                }
            }

            if (goalParts.Count > 0) goalsRich = string.Join(" · ", goalParts);
            if (redParts.Count > 0) redsText = string.Join(" · ", redParts);
        }

        private static string FtSurnameOrShort(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string full = LiveHub.FullName(raw.Trim()) ?? raw.Trim();
            string s = ShortPerson(full);
            int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1)
            {
                string tail = s.Substring(sp + 1).Trim();
                if (tail.Length >= 2) return tail;
            }
            return s;
        }

        // The mover scales the whole document after layout. Keep the other-grounds results >= 12 real px even at 80% zoom or 720p.
        private void SyncFtCupFonts()
        {
            float scale = PpPanelScale();
            try
            {
                float zoom = _ftHolder.style.scale.value.value.x;
                if (zoom >= 0.8f && zoom < 1f) scale *= zoom;
            }
            catch (Exception) { }
            float floor = 12f / scale;
            if (Mathf.Abs(_ftCupMinFs - floor) < 0.01f) return;
            float baseFs = Mathf.Max(FtPx(12.5f), floor);
            for (int i = 0; i < FtOthRows; i++)
            {
                if (_ftOthHome[i] == null) continue;
                _ftOthHome[i].style.fontSize = _ftOthAway[i].style.fontSize = new StyleLength(baseFs);
                _ftOthPk[i].style.fontSize = new StyleLength(Mathf.Max(FtPx(11f), floor));
                _ftOthScore[i].style.fontSize = new StyleLength(baseFs);
                _ftOthScore[i].style.minWidth = new StyleLength(Mathf.Max(FtPx(46f), Mathf.Ceil(2.8f * baseFs) + 6f));
            }
            _ftCupMinFs = floor;
        }

        // Preserved for ReportPanel.InFmRecap.cs ('결산만' recap tab)
        private void RebuildFtSidesDom(VisualElement host, InFmLook look, Color edge, bool mineHome, string homeClub, string awayClub,
            List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            host.Clear();
            var cols = MakeFtRow(); cols.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            cols.Add(BuildFtSideCol(look, mineHome ? edge : OppClubRing(look), ShortClub(homeClub), mineHome, hGoals, hReds, 10f));
            cols.Add(BuildFtSideCol(look, mineHome ? OppClubRing(look) : edge, ShortClub(awayClub), !mineHome, aGoals, aReds, 0f));
            host.Add(cols);
        }

        private VisualElement BuildFtSideCol(InFmLook look, Color barCol, string club, bool ours, List<FtGoalRow> goals, List<string> reds, float mr)
        {
            float minFs = 12f / PpPanelScale();
            var col = MakeFtCol();
            col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.flexBasis = new StyleLength(0f); col.style.minWidth = new StyleLength(0f);
            if (mr > 0f) col.style.marginRight = new StyleLength(mr);
            var hdr = MakeFtRow(); hdr.style.marginBottom = new StyleLength(4f);
            var mark = new VisualElement { pickingMode = PickingMode.Ignore };
            mark.style.width = new StyleLength(3f); mark.style.height = new StyleLength(13f); mark.style.marginRight = new StyleLength(6f); mark.style.flexShrink = new StyleFloat(0f);
            mark.style.backgroundColor = new StyleColor(barCol); Round(mark, 1.5f);
            Color mainCol = ours ? look.Text : Color.Lerp(look.Text, look.Dim, 0.36f);
            hdr.Add(mark); hdr.Add(GoalLabel(club, Mathf.Max(15f, minFs), ours ? look.Text : look.Dim, bold: ours)); col.Add(hdr);

            if (goals.Count == 0) col.Add(GoalLabel("—", Mathf.Max(15f, minFs), look.Dim, bold: false));
            else
            {
                int show = goals.Count > 6 ? 5 : goals.Count;
                for (int i = 0; i < show; i++)
                {
                    var g = GoalLabel(goals[i].Main, Mathf.Max(14.5f, minFs), mainCol, bold: ours); AllowWrap(g);
                    if (i > 0) g.style.marginTop = new StyleLength(3f);
                    col.Add(g);
                    if (!string.IsNullOrEmpty(goals[i].Assist))
                    {
                        var a = GoalLabel(goals[i].Assist, Mathf.Max(13.5f, minFs), look.Dim, bold: false); AllowWrap(a);
                        a.style.marginLeft = new StyleLength(8f); col.Add(a);
                    }
                }
                if (goals.Count > 6)
                {
                    var more = GoalLabel("+" + ScoreText(goals.Count - 5) + "골", Mathf.Max(14.5f, minFs), look.Accent, bold: true);
                    more.style.marginTop = new StyleLength(3f); col.Add(more);
                }
            }
            for (int i = 0; i < reds.Count; i++)
            {
                var rRow = MakeFtRow(); rRow.style.marginTop = new StyleLength(i == 0 ? 5f : 2f);
                var rc = new VisualElement { pickingMode = PickingMode.Ignore };
                rc.style.width = new StyleLength(8f); rc.style.height = new StyleLength(11f); rc.style.marginRight = new StyleLength(5f); rc.style.flexShrink = new StyleFloat(0f);
                rc.style.backgroundColor = new StyleColor(look.CancelEdge); Round(rc, 1.5f);
                var rl = GoalLabel(reds[i], Mathf.Max(13.5f, minFs), look.CancelEdge, bold: false); AllowWrap(rl);
                rRow.Add(rc); rRow.Add(rl); col.Add(rRow);
            }
            return col;
        }

        private static double? FindManRating(List<LiveMatch.Man> h, List<LiveMatch.Man> a, string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            for (int s = 0; s < 2; s++)
            {
                var list = s == 0 ? h : a;
                if (list == null) continue;
                for (int i = 0; i < list.Count; i++)
                    if (list[i] != null && string.Equals(list[i].name, name, StringComparison.OrdinalIgnoreCase)) return list[i].rating;
            }
            return null;
        }
    }
}
