using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // Shared match formatting, recap rows, panel recovery and placement helpers.
    internal sealed partial class ReportPanel
    {
        private static string CurrentInFmMatchKey() => LiveMatch.CardNow is { } c ? (c.Home ?? "") + "|" + (c.Away ?? "") : null;

        private static bool CanRunInFmPiece(string piece, DateTime now, ref bool broken, ref string errMatch, ref int errCount, ref DateTime retryAt)
        {
            if (!broken) return now >= retryAt;
            if (now < retryAt) return false; retryAt = now.AddSeconds(1); string mk = CurrentInFmMatchKey();
            if (string.IsNullOrEmpty(mk) || mk == errMatch) return false;
            broken = false; errMatch = mk; errCount = 0; retryAt = DateTime.MinValue;
            try { Plugin.L.LogInfo("In-FM " + piece + ": new match started, trying again after previous error."); } catch (Exception) { }
            return true;
        }

        private static void OnInFmPieceError(string piece, Exception e, DateTime now, ref bool broken, ref string errMatch, ref int errCount, ref DateTime retryAt)
        {
            string mk = CurrentInFmMatchKey() ?? ""; if (mk != errMatch) { errMatch = mk; errCount = 0; } retryAt = now.AddSeconds(1);
            if (++errCount >= 2) { broken = true; try { Plugin.L.LogWarning("In-FM " + piece + " switched off for this match after 2nd error: " + e.Message); } catch (Exception) { } }
            else { try { Plugin.L.LogWarning("In-FM " + piece + " error (will retry once): " + e.Message); } catch (Exception) { } }
        }

        private static string Short3Club(string raw)
        {
            string s = ShortClub(raw).Replace(" ", "");
            if (s.Length == 0) return "?";
            bool ascii = true;
            for (int i = 0; i < s.Length; i++) if (s[i] > 127) { ascii = false; break; }
            if (ascii) return (s.Length <= 3 ? s : s.Substring(0, 3)).ToUpperInvariant();
            return s.Length <= 3 ? s : s.Substring(0, 3);
        }

        private static string FormatFixedKoreanPeriod(string period, string min)
        {
            // Bug fix: when FM leaves period empty, never mislabel 90+ stoppage time (> 90) as '연장'.
            string p = (period ?? "").Trim();
            if (p.Length == 0) {
                string m = (min ?? "").Trim(); if (m.Length == 0) return "";
                if (m.StartsWith("120+", StringComparison.Ordinal)) return "연장 후반";
                if (m.StartsWith("105+", StringComparison.Ordinal)) return "연장 전반";
                if (m.StartsWith("45+", StringComparison.Ordinal)) return "전반";
                int n = FirstMinuteNumber(m); return n > 45 ? "후반" : n >= 0 ? "전반" : "";
            }
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("승부", StringComparison.Ordinal) >= 0) return "승부차기";
            if (p.IndexOf("extra", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("연장", StringComparison.Ordinal) >= 0 || p.Equals("ET1", StringComparison.OrdinalIgnoreCase) || p.Equals("ET2", StringComparison.OrdinalIgnoreCase))
            {
                if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0 || p.EndsWith("2", StringComparison.Ordinal)) return "연장 후반";
                if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0 || p.EndsWith("1", StringComparison.Ordinal)) return "연장 전반";
                int em = FirstMinuteNumber(min); return em >= 106 ? "연장 후반" : em >= 90 ? "연장 전반" : "연장";
            }
            if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0) return "후반";
            if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0) return "전반";
            return "";
        }

        private static Color BoardColor(string raw, Color fallback)
        {
            if (string.IsNullOrWhiteSpace(raw)) return fallback;
            var s = raw.AsSpan().Trim();
            if (s.StartsWith("#")) s = s.Slice(1);
            if (s.Length == 8) s = s.Slice(0, 6); // RRGGBBAA
            if (s.Length == 6 && uint.TryParse(s, NumberStyles.HexNumber, CultureInfo.InvariantCulture, out uint rgb))
                return new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, 1);
            if (!s.StartsWith("RGBA(", StringComparison.OrdinalIgnoreCase) || s[s.Length - 1] != ')') return fallback;
            s = s.Slice(5, s.Length - 6);
            Span<float> channels = stackalloc float[3];
            for (int i = 0; i < 3; i++) {
                int end = s.IndexOf(',');
                if (end < 0 || !float.TryParse(s.Slice(0, end), NumberStyles.Float, CultureInfo.InvariantCulture, out float value) ||
                    !float.IsFinite(value) || value < 0f || value > 1f) return fallback;
                channels[i] = value; s = s.Slice(end + 1);
            }
            return new Color(channels[0], channels[1], channels[2], 1);
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct PanelLastInput { public uint Size, Time; }

        [DllImport("user32.dll", EntryPoint = "GetLastInputInfo", ExactSpelling = true)]
        private static extern bool ReadPanelLastInput(ref PanelLastInput info);

        private static readonly Regex FmClockRx = new(@"^\d{1,3}:\d{2}$", RegexOptions.Compiled);

        // The optional diagnostic for the bottom controls is used by the player panel.
        private string _fmBottomMatch;
        private int _fmBottomTries;

        private void ProbeFmBottom(string matchKey)
        {
            if (matchKey == null || _fmBottomMatch == matchKey || _fmBottomTries > 3) return;
            _fmBottomTries++;
            long t0 = Stopwatch.GetTimestamp();
            var sb = new StringBuilder("[fmbottom] ");
            int shown = 0, visited = 0;
            try
            {
                var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                for (int d = 0; all != null && d < all.Length && shown < 40; d++)
                {
                    var doc = all[d]?.TryCast<UIDocument>(); if (doc == null || !doc.isActiveAndEnabled) continue;
                    string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                    if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                    VisualElement root = null; try { root = doc.rootVisualElement; } catch (Exception) { }
                    if (root == null) continue;
                    var rb = root.worldBound; if (rb.height < 100f) continue;
                    var q = new Queue<(VisualElement El, int Depth, string Path)>(); q.Enqueue((root, 0, ""));
                    while (q.Count > 0 && visited < 8000 && shown < 40)
                    {
                        var (el, dep, path) = q.Dequeue(); visited++;
                        if (!FmLabelShown(el)) continue;
                        Rect r; try { r = el.worldBound; } catch (Exception) { continue; }
                        string nm = el.name ?? ""; string here = path.Length > 0 ? path + "/" + (nm.Length > 0 ? nm : "·") : (nm.Length > 0 ? nm : "·");
                        bool bottom = r.yMin >= rb.yMin + rb.height * 0.72f && r.height < rb.height * 0.3f && r.width > 40f;
                        if (bottom && dep <= 14 && (nm.Length > 0 || dep <= 9))
                        {
                            string t = null; try { t = el.TryCast<TextElement>()?.text; } catch (Exception) { }
                            int kids = 0; try { kids = el.hierarchy.childCount; } catch (Exception) { }
                            sb.Append(gname).Append(':').Append(here.Length > 90 ? "…" + here.Substring(here.Length - 90) : here)
                              .Append(' ').Append((r.xMin / rb.width).ToString("0.00")).Append(',').Append((r.yMin / rb.height).ToString("0.00"))
                              .Append(' ').Append(r.width.ToString("0")).Append('x').Append(r.height.ToString("0")).Append(" k").Append(kids)
                              .Append(t != null ? " '" + (t.Length > 24 ? t.Substring(0, 24) : t) + "'" : "").Append(" | ");
                            shown++;
                        }
                        int n = 0; try { n = el.hierarchy.childCount; } catch (Exception) { }
                        for (int i = 0; i < n && i < 60; i++) { VisualElement c = null; try { c = el.hierarchy.ElementAt(i); } catch (Exception) { } if (c != null) q.Enqueue((c, dep + 1, here)); }
                    }
                }
            }
            catch (Exception e) { sb.Append("error ").Append(e.Message); }
            if (shown == 0) { if (_fmBottomTries <= 3) Plugin.L.LogInfo("[fmbottom] nothing in the bottom band yet (" + visited + " nodes)."); return; }
            _fmBottomMatch = matchKey;
            sb.Append(visited).Append(" nodes, ").Append(((Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency).ToString("0.0")).Append(" ms");
            Plugin.L.LogInfo(sb.ToString());
        }

        private static bool FmLabelShown(VisualElement el)
        {
            try { return el.visible && el.resolvedStyle.display != DisplayStyle.None && el.resolvedStyle.visibility == Visibility.Visible && el.resolvedStyle.opacity > 0.02f; }
            catch (Exception) { return false; }
        }

        private static float FtPx(float px1080) => px1080 / InFmTextK();

        internal readonly struct FtGoalRow
        {
            public readonly string Main, Assist;
            public FtGoalRow(string m, string a) { Main = m; Assist = a; }
        }

        private static string InitName(string name)
        {
            string n = (name ?? "").Trim();
            int sp = n.LastIndexOf(' ');
            return sp > 0 && n.Length > 8 ? n.Substring(sp + 1) : n;
        }

        private static string FtName(string name) => InitName(name);

        private static Color OppClubRing(InFmLook look) =>
            look.Light ? Color.Lerp(look.OpponentEdge, new Color(0.18f, 0.38f, 0.68f, 1f), 0.48f)
                       : Color.Lerp(look.OpponentEdge, new Color(0.40f, 0.60f, 0.88f, 1f), 0.45f);

        private static string AvatarInitials(string name)
        {
            string s = NoEmoji(ShortPerson(name ?? "")).Trim();
            if (s.Length == 0) return "?";
            if (char.IsSurrogate(s[0])) return StringInfo.GetNextTextElement(s);
            char c0 = char.ToUpperInvariant(s[0]);
            if (c0 > 0x2E7F) return c0.ToString();
            int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1)
            {
                char c1 = char.ToUpperInvariant(s[sp + 1]);
                if (c1 <= 0x2E7F && char.IsLetter(c1)) return new string(new[] { c0, c1 });
            }
            return c0.ToString();
        }

        private void BindFtFace(VisualElement box, VisualElement face, Label init, string name, Color ringCol)
        {
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = box.style.borderLeftColor = new StyleColor(ringCol);
            box.style.backgroundColor = new StyleColor(Set51.Cell);
            SetFtDisplay(face, false);
            SetFtDisplay(init, true);
            if (init != null)
            {
                init.style.color = new StyleColor(Set51.Text);
                string ini = AvatarInitials(name);
                if (init.text != ini) init.text = ini;
            }
        }

        internal static void ResolveFtOutcome(LiveMatch.Detail d, int hs, int @as, out int tone, out string badge, out string pkSuffix)
        {
            int us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs;
            pkSuffix = "";
            if (us != them) { tone = us > them ? 1 : -1; badge = tone > 0 ? "승" : "패"; return; }
            int ph = -1, pa = -1;
            if (!TryParseBracketPk(d.mscore, out ph, out pa)) TryParseBracketPk(d.period, out ph, out pa);
            if (ph < 0 || ph == pa)
            {
                int h7 = CountIncType(d.hInc, "7"), a7 = CountIncType(d.aInc, "7"), h8 = CountIncType(d.hInc, "8"), a8 = CountIncType(d.aInc, "8");
                if (h7 + a7 + h8 + a8 > 0)
                {
                    bool pick8 = d.homeWon ? (h8 > a8 && h7 <= a7) : d.awayWon ? (a8 > h8 && a7 <= h7) : (h7 == a7 || (h8 != a8 && h8 + a8 > h7 + a7));
                    ph = pick8 ? h8 : h7; pa = pick8 ? a8 : a7;
                }
            }
            bool hasPkScore = ph >= 0 && pa >= 0 && ph != pa;
            int pkWin = hasPkScore ? ((d.mineHome ? ph > pa : pa > ph) ? 1 : -1) : (d.homeWon != d.awayWon ? ((d.mineHome ? d.homeWon : d.awayWon) ? 1 : -1) : 0);
            if (pkWin != 0)
            {
                tone = pkWin;
                badge = pkWin > 0 ? "승 (승부차기)" : "패 (승부차기)";
                if (hasPkScore) pkSuffix = " (PK " + ScoreText(ph) + "-" + ScoreText(pa) + ")";
                return;
            }
            tone = 0; badge = "무";
        }

        private static int CountIncType(List<LiveMatch.Inc> list, string t)
        {
            int n = 0;
            if (list != null) for (int i = 0; i < list.Count; i++) if (list[i]?.type?.Trim() == t) n++;
            return n;
        }

        private static bool TryParseBracketPk(string s, out int h, out int a)
        {
            h = a = -1;
            if (string.IsNullOrEmpty(s)) return false;
            int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1;
            if (rp < 0) return false;
            string sub = s.Substring(lp + 1, rp - lp - 1);
            int sep = sub.IndexOfAny(new[] { '-', ':' });
            if (sep <= 0) return false;
            return int.TryParse(sub.Substring(0, sep).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out h)
                && int.TryParse(sub.Substring(sep + 1).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out a);
        }

        // Preserved for ReportPanel.InFmRecap.cs
        internal static void CollectFtSides(LiveMatch.Detail d, List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            hGoals.Clear(); aGoals.Clear(); hReds.Clear(); aReds.Clear();
            if (d == null) return;
            for (int side = 0; side < 2; side++)
            {
                bool srcHome = side == 0;
                var list = srcHome ? d.hInc : d.aInc;
                var ownMen = srcHome ? d.hMen : d.aMen;
                var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen;
                var oppBench = srcHome ? d.aBench : d.hBench;
                var redDst = srcHome ? hReds : aReds;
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
                            bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                            string min = FormatMinute(inc.time), who = InitName(inc.p) + (kind == 2 ? " (자책)" : pen ? " (P)" : "");
                            string main = min.Length > 0 ? min + " " + who : who;
                            string ast = kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase)
                                ? "도움 " + InitName(inc.p2) : "";
                            (forHome ? hGoals : aGoals).Add(new FtGoalRow(main, ast));
                        }
                        else if (LiveMatch.IsRedIncidentForSide(inc, ownMen))
                        {
                            string min = FormatMinute(inc.time), line = (min.Length > 0 ? min + " " : "") + ShortPerson(inc.p);
                            if (!redDst.Contains(line)) redDst.Add(line);
                        }
                    }
                }
                if (redDst.Count == 0 && ownMen != null)
                    for (int i = 0; i < ownMen.Count && redDst.Count < 3; i++)
                        if (ownMen[i]?.red == true && !string.IsNullOrWhiteSpace(ownMen[i].name)) redDst.Add(ShortPerson(ownMen[i].name));
            }
        }

        private static bool ScorerMarkedPen(string scorers, string player, string time)
        {
            if (string.IsNullOrWhiteSpace(scorers) || !LiveMatch.IsPenaltyGoalText(scorers)) return false;
            string p = ShortPerson(player), m = FirstMinuteNumber(time) is int mn && mn > 0 ? mn.ToString(CultureInfo.InvariantCulture) : "";
            foreach (var tok in scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries))
                if (LiveMatch.IsPenaltyGoalText(tok) && ((p.Length > 0 && tok.IndexOf(p, StringComparison.OrdinalIgnoreCase) >= 0) || (m.Length > 0 && System.Text.RegularExpressions.Regex.IsMatch(tok, "(?<!\\d)" + m + "(?!\\d)"))))
                    return true;
            return false;
        }

        // Preserved for ReportPanel.InFmRecap.cs
        private static void PickFtTop3(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3) =>
            PickFtTop4(men, out m1, out m2, out m3, out _);

        private static void PickFtTop4(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3, out LiveMatch.Man m4)
        {
            m1 = m2 = m3 = m4 = null;
            if (men == null) return;
            double r1 = -1, r2 = -1, r3 = -1, r4 = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || !(m.rating is double r) || r <= 0) continue;
                if (r > r1) { r4 = r3; m4 = m3; r3 = r2; m3 = m2; r2 = r1; m2 = m1; r1 = r; m1 = m; }
                else if (r > r2) { r4 = r3; m4 = m3; r3 = r2; m3 = m2; r2 = r; m2 = m; }
                else if (r > r3) { r4 = r3; m4 = m3; r3 = r; m3 = m; }
                else if (r > r4) { r4 = r; m4 = m; }
            }
        }

        private void BuildFtFace(InFmLook look, float size, out VisualElement box, out VisualElement face, out Label init) => BuildFtFace(size, Mathf.Max(10f, size * 0.36f), out box, out face, out init);

        private void BuildFtFace(float size, float initFs, out VisualElement box, out VisualElement face, out Label init)
        {
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.width = b.style.height = new StyleLength(size);
            b.style.flexShrink = new StyleFloat(0f);
            b.style.backgroundColor = new StyleColor(Set51.Cell);
            b.style.borderTopWidth = b.style.borderRightWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = new StyleFloat(FtPx(2f));
            b.style.borderTopColor = b.style.borderRightColor = b.style.borderBottomColor = b.style.borderLeftColor = new StyleColor(Set51.Gold);
            b.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => b.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(b, size * 0.5f);
            if (_clip) b.style.overflow = _hidden;

            VisualElement fc;
            try { fc = new Image(); } catch (Exception) { fc = new VisualElement(); }
            fc.pickingMode = PickingMode.Ignore;
            float inner = size - FtPx(4f);
            fc.style.width = fc.style.height = new StyleLength(inner);
            fc.style.display = DisplayStyle.None;
            Round(fc, inner * 0.5f);

            var lbl = GoalLabel("", initFs, Set51.Text, bold: true);
            Try(() => lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            b.Add(fc);
            b.Add(lbl);
            box = b; face = fc; init = lbl;
        }

        private static VisualElement MakeFtRow()
        {
            var r = new VisualElement { pickingMode = PickingMode.Ignore };
            r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            return r;
        }

        private static VisualElement MakeFtCol()
        {
            var c = new VisualElement { pickingMode = PickingMode.Ignore };
            c.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            return c;
        }

        private void AllowWrap(Label l)
        {
            if (l != null && _wrap) Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
        }

        // Preserved for ReportPanel.InFmRecap.cs
        private static VisualElement MakeFtSep(InFmLook look)
        {
            var s = new VisualElement { pickingMode = PickingMode.Ignore };
            s.style.height = new StyleLength(1f);
            s.style.marginTop = s.style.marginBottom = new StyleLength(8f);
            s.style.backgroundColor = new StyleColor(look.Divider);
            return s;
        }

        private static void SetFtDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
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

        private static readonly (string Key1, string Key2, string Label, int Kind)[] HtStatDefs =
        {
            ("TotalShots", "Shots", "슈팅", 0),
            ("ShotsOnTarget", "ShotsOnTarget", "유효 슈팅", 0),
            ("ExpectedGoals", "ExpectedGoals", "xG", 1),
            ("TotalPossession", "Possession", "점유율", 2),
        };

        private static LiveMatch.StatSnap HtStatOf(LiveMatch.Detail d, int i)
        {
            var def = HtStatDefs[i];
            return LiveMatch.ReadStat(d?.hStats, d?.aStats, def.Key1, def.Key2, (byte)(def.Kind == 1 ? 2 : 0), def.Kind == 2);
        }

        // Negative means no comparison. Do not paint an advantage when one side is missing.
        private static int HtBarPercent(in LiveMatch.StatSnap s) =>
            !s.Both || s.Home + s.Away <= 0 ? -1 :
            Mathf.Clamp(Mathf.RoundToInt((float)(100 * s.Home / (s.Home + s.Away))), 0, 100);

        private static void PickHtPlayers(List<LiveMatch.Man> men, out LiveMatch.Man best, out LiveMatch.Man warn)
        {
            best = warn = null;
            if (men == null) return;
            double bestR = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m != null && !string.IsNullOrWhiteSpace(m.name) && m.rating is double r && r > bestR && r > 0) { bestR = r; best = m; }
            }
            int worst = int.MaxValue;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || m.red || m.gone == true || m.off.HasValue) continue;
                if (ReferenceEquals(m, best) && men.Count > 1) continue;
                if (!m.yellow && !m.cond.HasValue) continue;
                int score = (m.cond ?? 100) - (m.yellow ? 25 : 0);
                if (score < worst) { worst = score; warn = m; }
            }
        }

        private static string FormatHtMan(LiveMatch.Man m, bool showCard)
        {
            string value = m.rating is double rv && rv > 0 ? rv.ToString("0.0", CultureInfo.InvariantCulture) : "";
            if (m.cond.HasValue) value += (value.Length > 0 ? " · " : "") + m.cond.Value.ToString(CultureInfo.InvariantCulture) + "%";
            return showCard && m.yellow ? (value.Length > 0 ? "경고 · " + value : "경고") : value;
        }
    }
}
