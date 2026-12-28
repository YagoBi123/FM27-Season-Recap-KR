using System;
using System.Globalization;
using System.Text.Json;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // line-v1 (jacob 12-24 19:29 KST "C. 얇은 한 줄"): the substitution, the shootout, the short notice, the card before kick-off and the goal or red card of the quiet
    // board are one thin line. BoardArt.Line paints it on a worker, one picture a line; here it lies on the place of the older piece, which keeps its position, its
    // size, fold and close. The older piece stays for a line with a letter the pack does not know, a card with a table, and when anything here fails.
    internal sealed partial class ReportPanel
    {
        private sealed class LineView
        {
            internal VisualElement Box; internal Texture2D Tex; internal BoardArt.Line1 Line;
            internal Task<LineMade> Job; internal string Shown, Asked; internal DateTime At; internal float W = 1f, Tab = 78f, High = BoardArt.Line1.H; internal bool Good;
        }
        private sealed class LineMade { internal string Stamp; internal BoardArt.Line1 Line; internal BoardArt.Picture Picture; internal float W, Tab, High; }
        private enum LineTurn { Plain, Wait, Show }

        private string _lineBroken;
        /// <summary>One unit of a line in panel units: a pixel of a 1920 screen, more on a small one, where the smallest words would fall under 11.5 real pixels.</summary>
        private static float LineUnit() => Mathf.Max(1f / InFmTextK(), 11.5f / (14f * PpPanelScale()));

        private static LineView MakeLine(VisualElement host)
        {
            var v = new LineView { Box = BandBox(host) }; v.Box.SendToBack(); DeskShow(v.Box, false); return v;
        }

        // The stock look is the purple (or the club's colour) of the board; a broadcast style and a worn set bring their own.
        private BoardArt.Tone LineTone(InFmLook look) => look.Id == "muk" ? ClubTone() ?? _artTones["lab"] : LookTone(look);

        // Show = the picture of this very line is on. Wait = it is being painted (what stood before may stay). Plain = the older piece draws.
        private LineTurn StepLine(LineView v, BoardArt.Line1 line, BoardArt.Tone tone, float k, DateTime now)
        {
            if (_lineBroken != null) return LineTurn.Plain;
            try
            {
                float scale = Mathf.Clamp(k * PpPanelScale(), .7f, 2.6f);
                line.For(tone); string stamp = tone.Id + "|" + scale.ToString("0.##", CultureInfo.InvariantCulture) + "|" + line.Stamp;
                if (v.Job?.IsCompleted == true)
                {
                    var job = v.Job; v.Job = null;
                    if (!job.IsCompletedSuccessfully) { FailLine(job.Exception?.GetBaseException().Message ?? "painting stopped"); return LineTurn.Plain; }
                    var made = job.Result; v.Shown = made.Stamp; v.Good = made.Picture.Rgba != null;
                    if (v.Good)
                    {
                        var old = v.Tex; v.Tex = ArtTexture(made.Picture); SetPicture(v.Box, v.Tex); DropBandTexture(ref old);
                        v.W = made.W; v.Tab = made.Tab; v.High = made.High; v.Line = made.Line;
                    }
                }
                if (v.Shown == stamp) return v.Good ? LineTurn.Show : LineTurn.Plain;
                if (v.Asked != stamp) { v.Asked = stamp; v.At = now; }
                if (v.Job == null)
                {
                    var letters = ArtLetters();
                    if (letters.IsFaulted || letters.IsCanceled) { FailLine(letters.Exception?.GetBaseException().Message ?? "no letters"); return LineTurn.Plain; }
                    if (letters.IsCompleted)
                    {
                        var art = letters.Result;
                        v.Job = Task.Run(() =>   // System only on this worker
                        {
                            var face = art.Faced(tone.Wear); var made = new LineMade { Stamp = stamp, Line = line }; if (!line.Can(face)) return made;
                            made.W = line.W(face); made.Tab = Math.Max(78f, line.TabW(face)); made.High = line.Tall; made.Picture = BoardArt.Lay(line.Paint(face, scale, tone)); return made;
                        });
                    }
                }
                return (now - v.At).TotalSeconds < 1.5 ? LineTurn.Wait : v.Good && v.Tex != null && v.Line != null && v.Line.Kind == line.Kind ? LineTurn.Wait : LineTurn.Plain;
            }
            catch (Exception e) { FailLine(e.GetBaseException().Message); return LineTurn.Plain; }
        }

        private void FailLine(string why)
        {
            if (_lineBroken != null) return;
            _lineBroken = why;
            try { Plugin.L.LogWarning("[line] off, the older pieces stay: " + why); } catch (Exception) { }
        }

        private static void FreeLine(ref LineView view)
        {
            var v = view; view = null; if (v == null) return;
            try { v.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None); v.Box.RemoveFromHierarchy(); } catch (Exception) { }
            DropBandTexture(ref v.Tex);
        }

        private static void LayLine(LineView v, float k) => BandRect(v.Box, 0f, 0f, v.W * k, v.High * k);

        // The picture brings its own plate, edge and corners.
        private static void BareFrame(VisualElement box)
        {
            var s = box.style; s.borderTopWidth = s.borderLeftWidth = s.borderRightWidth = s.borderBottomWidth = new StyleFloat(0f);
            s.backgroundColor = new StyleColor(Color.clear); Round(box, 0f);
        }

        // ---- the two badges of the match, small, for the painter ----
        private string _lineBadgeOf; private Task<BoardArt.Picture[]> _lineBadgeJob; private readonly BoardArt.Picture[] _lineBadge = new BoardArt.Picture[2];
        /// <summary>False = they are being read. A club without a badge gives an empty picture and the line writes its name.</summary>
        private bool LineBadges(out BoardArt.Picture home, out BoardArt.Picture away)
        {
            home = away = default; var m = LiveMatch.MatchNow; if (m == null) return true;
            string match = m.date + "|" + m.home + "|" + m.away;
            if (_lineBadgeJob?.IsCompleted == true)
            {
                var job = _lineBadgeJob; _lineBadgeJob = null;
                for (int i = 0; i < 2; i++) _lineBadge[i] = job.IsCompletedSuccessfully ? job.Result[i] : default;
            }
            if (_lineBadgeOf != match && _lineBadgeJob == null)
            {
                var data = LiveHub.LastSeasonData; var art = data?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork; if (art == null) return true;
                ArtworkImage Badge(long? raw, string club) =>
                    art.ClubLogo(raw is long v && v > 0 && v <= uint.MaxValue ? (uint)v : data != null && club != null && data.TeamIds.TryGetValue(club, out var known) ? known : (uint?)null);
                var both = new[] { Badge(m.homeLogo, m.home) ?? (m.mineHome ? art.Crest : null), Badge(m.awayLogo, m.away) ?? (m.mineHome ? null : art.Crest) };
                try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return true; }
                _lineBadgeOf = match;
                _lineBadgeJob = Task.Run(() =>   // System and SeasonReview.Core only on this worker
                {
                    var made = new BoardArt.Picture[2];
                    using (DiskWrites.Forbid(PanelRead.Reason))
                        for (int i = 0; i < 2; i++)
                            try
                            {
                                if (both[i]?.Bytes == null) continue;
                                var p = ArtworkPixels.Decode(both[i], 96); if (p == null) continue;
                                made[i] = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(made[i]);   // decoded lowest row first
                            }
                            catch (Exception) { }
                    return made;
                });
            }
            if (_lineBadgeJob != null) return false;
            if (_lineBadgeOf == match) { home = _lineBadge[0]; away = _lineBadge[1]; }
            return true;
        }

        // ---- a notice, or the card before kick-off, from the page ----
        // The page sends the pieces in "line"; an older sender only has a title and a sentence, and then the title is the tab.
        private static BoardArt.Line1 LineOf(JsonElement item, string kind, BoardArt.Picture badge, string club)
        {
            if (item.TryGetProperty("rows", out var table) && table.ValueKind == JsonValueKind.Array && table.GetArrayLength() > 0 && kind == "notice") return null;
            if (item.TryGetProperty("line", out var line) && line.ValueKind == JsonValueKind.Object)
            {
                string S(string name) => NoEmoji(PlainPushText(JsonStr(line, name) ?? "")).Trim();
                if (kind == "card") { var pre = BoardArt.Line1.Before(badge, club, S("place"), S("form"), S("watch"), S("note")).Below(S("under")); return pre; }
                string tab = S("tab"); return tab == "" ? null : BoardArt.Line1.Note(tab, line.TryGetProperty("warn", out var w) && w.ValueKind == JsonValueKind.True, S("name"), S("note")).Below(S("under"));
            }
            if (kind != "notice" || !item.TryGetProperty("lines", out var lines) || lines.ValueKind != JsonValueKind.Array || lines.GetArrayLength() != 1) return null;
            var one = lines[0]; string said = one.ValueKind == JsonValueKind.String ? one.GetString() : one.ValueKind == JsonValueKind.Object ? JsonStr(one, "t") : null;
            if (string.IsNullOrWhiteSpace(said)) return null;
            string title = JsonStr(item, "title") ?? "", kept = "알림";
            foreach (string word in new[] { "부상", "영입", "이적", "계약", "업적", "기록" }) if (title.Contains(word, StringComparison.Ordinal)) { kept = word; break; }
            return BoardArt.Line1.Note(kept, kept == "부상", "", NoEmoji(PlainPushText(said)).Trim());
        }

        // Called four times a second for a slot with something in it. False = its picture is a moment away and nothing stands there yet.
        private bool StepPushLine(IpSlot slot, DateTime now)
        {
            var turn = slot.Line == null ? LineTurn.Plain : StepLine(slot.LineView ??= MakeLine(slot.Card), slot.Line, LineTone(NoticeLook(slot, true)), LineUnit() * _mvPush[slot.Index].Pp4Scale, now);
            if (turn == LineTurn.Wait) { _ipNextLook = now.AddMilliseconds(40); return slot.Visible; }
            bool on = turn == LineTurn.Show;
            if (on != slot.LineOn) { slot.LineOn = on; slot.LineWide = 0f; DressPushLine(slot); if (!on) { slot.NoticeDirty = true; SetPushShape(slot, slot.Shape, slot.Folded); } }
            if (on) LinePushShape(slot);
            return true;
        }

        private void DressPushLine(IpSlot slot)
        {
            bool line = slot.LineOn && !slot.Folded;
            slot.HeadRow.style.opacity = slot.BodyRow.style.opacity = slot.RowsWrap.style.opacity = new StyleFloat(line ? 0f : 1f);
            if (slot.LineView != null) DeskShow(slot.LineView.Box, line);
            if (line) { BareFrame(slot.Card); return; }
            var look = NoticeLook(slot, true); ApplyPushFramePalette(slot, look, slot.NoticeOurs ? PushEdge(look) : look.OpponentEdge, false);
        }

        private void LinePushShape(IpSlot slot)
        {
            float k = LineUnit(), wide = slot.LineView.W * k, high = slot.LineView.High * k; if (slot.LineWide == wide && slot.LineHigh == high && slot.HasShape) return;
            slot.LineWide = wide; slot.LineHigh = high; slot.HasShape = true; _mvPush[slot.Index].BindReflow(wide, high, slot.Reflow);
        }

        // A drag of the edge changes the width; the line keeps its proportions and grows with it.
        private static void LayPushLine(IpSlot slot, float width)
        {
            float k = width / slot.LineView.W; var s = slot.Card.style; Pad(slot.Card, 0f, 0f);
            s.width = s.minWidth = s.maxWidth = new StyleLength(width); s.height = slot.LineView.High * k; LayLine(slot.LineView, k);
        }

        // ---- the substitution ----
        private BoardArt.Line1 _subLine; private LineView _subLineView; private bool _subLineOn; private float _subLineWide, _subLineHigh; private VisualElement _subMid, _subSlot;
        private Func<BoardArt.Picture, BoardArt.Line1> _subLineOf;

        private bool StepSubLine(DateTime now)
        {
            if (_subLineOf != null && LineBadges(out var home, out var away)) { _subLine = _subLineOf(_subActive.Home ? home : away); _subLineOf = null; }
            var turn = _subLineOf != null ? LineTurn.Wait : _subLine == null ? LineTurn.Plain
                : StepLine(_subLineView ??= MakeLine(_subBox), _subLine, LineTone(_igLook.Id == "muk" ? FamilyLook("other") : _igLook), LineUnit() * _mvSub.Pp4Scale, now);
            if (turn == LineTurn.Wait)
            {
                if (_subLineOn && _subLineView?.Line == _subLine) return true;   // only its size or look is being painted again
                if (_subLineOf == null || (now - _subStart).TotalSeconds < 1) { _subEnd = now.AddSeconds(_subLine?.Tall > BoardArt.Line1.H ? 8 : 6); return false; }
                _subLine = _subLineOf(default); _subLineOf = null; return false;
            }
            bool on = turn == LineTurn.Show; float wide = on ? _subLineView.W * LineUnit() : 0f, high = on ? _subLineView.High : 0f;
            if (on == _subLineOn && wide == _subLineWide && high == _subLineHigh) return true;
            _subLineOn = on; _subLineWide = wide; _subLineHigh = high; ShapeSub(_mvSub.Folded); InvalidateSubPlacement();
            return false;
        }

        private void ShapeSub(bool folded)
        {
            float u = _subUnit; var s = _subBox.style; bool line = _subLineOn && _subLineView != null;
            SetFtDisplay(_subTab, !line); SetFtDisplay(_subMid, !line && !folded); SetFtDisplay(_subSlot, !line && !folded);
            if (_subLineView != null) DeskShow(_subLineView.Box, line);
            if (line)
            {
                float k = LineUnit(); BareFrame(_subBox); LayLine(_subLineView, k);
                s.width = new StyleLength((folded ? _subLineView.Tab : _subLineView.W) * k); s.height = new StyleLength((folded ? BoardArt.Line1.H : _subLineView.High) * k); return;
            }
            StyleTeamNotice(_subBox, _igLook, u);
            s.width = new StyleLength((folded ? 160f : 480f) * u); s.height = new StyleLength(folded ? Mathf.Max(38f * u, _subFontFloor * 2.8f) : 64f * u);
        }

        // ---- the shootout ----
        private BoardArt.Line1 _pkLine; private LineView _pkLineView; private string _pkLineKey; private string _pkUnderOf, _pkUnder; private DateTime _pkUnderAt; private bool _pkLineOn; private float _pkLineWide, _pkLineHigh;

        // The last five kicks of each side. False = the picture is a moment away and nothing stands there yet.
        private bool StepPkLine(LiveMatch.Detail m, InFmLook look, DateTime now)
        {
            if (!LineBadges(out var home, out var away)) { _pkNextLook = now.AddMilliseconds(40); return _pkVisible; }
            int most = Math.Max(_pkSpoilHN, _pkSpoilAN), rounds = Math.Max(5, most + (!_pkEnded && _pkSpoilHN == _pkSpoilAN && most >= 5 ? 1 : 0)), from = rounds - 5;
            string h = PkKicks(_pkSpoilH, _pkSpoilHN, from, !_pkEnded && _pkSpoilHN <= _pkSpoilAN), a = PkKicks(_pkSpoilA, _pkSpoilAN, from, !_pkEnded && _pkSpoilAN < _pkSpoilHN);
            string score = ScoreText(Math.Max(0, _pkSpoilPh)) + ":" + ScoreText(Math.Max(0, _pkSpoilPa)), kicks = _lineBadgeOf + h + score + a;
            if (_pkUnderOf != kicks || now >= _pkUnderAt) { _pkUnderOf = kicks; _pkUnderAt = now.AddSeconds(2); _pkUnder = PkUnder(m); }
            string under = _pkUnder, key = _lineBadgeOf + h + score + a + under;
            if (_pkLineKey != key) { _pkLineKey = key; _pkLine = BoardArt.Line1.Shootout(home, NoEmoji(ShortClub(m.home)), h, score, a, away, NoEmoji(ShortClub(m.away))).Below(under); }
            var turn = StepLine(_pkLineView ??= MakeLine(_pkCard), _pkLine, LineTone(look), LineUnit() * _mvPk.Pp4Scale, now);
            if (turn == LineTurn.Wait) { _pkNextLook = now.AddMilliseconds(40); return _pkVisible; }
            bool on = turn == LineTurn.Show; float wide = on ? _pkLineView.W * LineUnit() : 0f, high = on ? _pkLineView.High * LineUnit() : 0f;
            if (on != _pkLineOn || on && (wide != _pkLineWide || high != _pkLineHigh)) { _pkLineOn = on; _pkLineWide = wide; _pkLineHigh = high; DressPk(_mvPk.Folded); BindPkSize(); }
            return true;
        }

        // under-v1: what the next kick decides, and the best of our men who have not kicked yet (FM does not say who is next). Nothing is said while a kick is still unread.
        private string PkUnder(LiveMatch.Detail m)
        {
            if (_pkEnded) return "";
            static int Scored(byte[] kicks, int taken) { int n = 0; for (int i = 0; i < taken; i++) { if (i >= kicks.Length || kicks[i] is not (2 or 3)) return -1; if (kicks[i] == 2) n++; } return n; }
            int h = Scored(_pkSpoilH, _pkSpoilHN), a = Scored(_pkSpoilA, _pkSpoilAN); if (h < 0 || a < 0 || h != _pkSpoilPh || a != _pkSpoilPa) return "";
            string say = m.mineHome ? ShootoutWords.Say(h, _pkSpoilHN, a, _pkSpoilAN) : ShootoutWords.Say(a, _pkSpoilAN, h, _pkSpoilHN);
            int taken = m.mineHome ? _pkSpoilHN : _pkSpoilAN; string best = null; double top = 0;
            var men = m.mineHome ? m.hMen : m.aMen; var kicks = m.mineHome ? m.hInc : m.aInc; if (men == null || taken >= 5) return say;
            int named = 0; if (kicks != null) foreach (var i in kicks) if (i?.type?.Trim() is "7" or "8" && !string.IsNullOrWhiteSpace(i.p)) named++;
            if (named < taken) return say;   // a kick without its name: he may be the one
            foreach (var man in men)
            {
                if (man == null || string.IsNullOrWhiteSpace(man.name) || man.red || man.off > 0 || man.gone == true) continue;
                int seen = 0; bool done = false;
                if (kicks != null) foreach (var i in kicks) if (i?.type?.Trim() is "7" or "8" && seen++ < taken && i.p == man.name) { done = true; break; }
                if (done || P4FindPlayer(LiveHub.LastSeasonData, man.name.Trim(), (LiveHub.FullName(man.name.Trim()) ?? man.name).Trim(), man.no ?? 0) is not { } p) continue;
                if (p.AttrRange?.ContainsKey("PenaltyTaking") == true || !p.Attributes.TryGetValue("PenaltyTaking", out double skill) || skill <= top) continue;
                top = skill; best = man.name;
            }
            if (best == null) return say;
            return (say == "" ? "" : say + "|") + "아직 안 찬 선수 *" + NoEmoji(LastPersonToken(best)) + "* 페널티킥 *" + ScoreText((int)Math.Round(top)) + "*";
        }

        private static string PkKicks(byte[] kicks, int taken, int from, bool next)
        {
            var s = new char[5];
            for (int i = 0; i < 5; i++)
            {
                int at = from + i; byte v = at < taken && at < kicks.Length ? kicks[at] : (byte)1;
                s[i] = v == 2 ? 'o' : v == 3 ? 'x' : next && at == taken ? 'n' : '_';
            }
            return new string(s);
        }

        private void DressPk(bool folded)
        {
            bool line = _pkLineOn && !folded;
            _pkWrap.style.display = folded || _pkLineOn ? DisplayStyle.None : DisplayStyle.Flex;
            if (_pkLineView != null) DeskShow(_pkLineView.Box, line);
            if (line) BareFrame(_pkCard); else RefreshPkLook();
        }

        // ---- a goal or a red card on the quiet board ----
        private LineView _flashLine; private bool _flashOn; private int _flashOf; private string _flashTold;

        // The page sends what happened in pieces; without them the board keeps its card. The words are taken out here, before the message is gone.
        private static Func<BoardArt.Picture, BoardArt.Picture, BoardArt.Line1> FlashLine(JsonElement item)
        {
            if (!item.TryGetProperty("line", out var line) || line.ValueKind != JsonValueKind.Object) return null;
            string S(string name) => NoEmoji(PlainPushText(JsonStr(line, name) ?? "")).Trim();
            string tab = S("tab"), who = S("name"), minute = S("min"), note = S("note"), score = S("score"), home = NoEmoji(ShortClub(S("home"))), away = NoEmoji(ShortClub(S("away")));
            bool warn = line.TryGetProperty("warn", out var w) && w.ValueKind == JsonValueKind.True; if (tab == "") return null;
            string under = S("under");
            return (h, a) => BoardArt.Line1.Big(tab, warn, who, minute, note, h, home, score, a, away).Below(under);
        }

        // The width and height the line takes, in panel units; (0, 0) = it does not stand there.
        private (float W, float H) StepFlash(InfoView d, BoardModel page, float tall, DateTime now)
        {
            var turn = LineTurn.Plain; bool mine = _deskQuiet && page?.LineOf != null && !_mvBoard.Folded;
            if (mine)
            {
                if (page.Line == null && LineBadges(out var home, out var away)) page.Line = page.LineOf(home, away);
                turn = page.Line == null ? LineTurn.Wait : StepLine(_flashLine ??= MakeLine(_boardCard), page.Line, PieceStock("board") ? LineTone(FamilyLook("board")) : LookTone(d.BoardLook), LineUnit() * tall, now);
                if (turn == LineTurn.Wait) _deskNextPaint = now.AddMilliseconds(40);
            }
            bool on = turn == LineTurn.Show || turn == LineTurn.Wait && _flashOn && _flashOf == page.Revision; if (on) _flashOf = page.Revision;
            if (on != _flashOn) { _flashOn = on; if (_flashLine != null) DeskShow(_flashLine.Box, on); }
            if (!on) return turn == LineTurn.Wait ? (-1f, 0f) : (0f, 0f);
            float k = LineUnit() * tall; LayLine(_flashLine, k); return (_flashLine.W * k, _flashLine.High * k);
        }
    }
}
