using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The pause button, overlap selector and light samples. The menu/tray
    // controls are created for one session in ReportPanel.InFmArrangeMenu.cs.
    internal sealed partial class ReportPanel
    {
        private int _arLapLook;
        // ---- 겹침 ------------------------------------------------------------------------------------------------------------------

        // Two frames lie on each other when a good third of the smaller one is covered: from there on it is hard to take the right one.
        private static bool LieTogether(Rect a, Rect b)
        {
            float w = Mathf.Min(a.xMax, b.xMax) - Mathf.Max(a.xMin, b.xMin), h = Mathf.Min(a.yMax, b.yMax) - Mathf.Max(a.yMin, b.yMin);
            return w > 0f && h > 0f && w * h > .35f * Mathf.Min(a.width * a.height, b.width * b.height);
        }

        private Rect _arLapRect;
        private void PlaceLap()
        {
            int all = 0, at = 0;
            Rect r = default;
            bool haveCast = _castSample && CastSampleRect(out _);
            if (_arCast && haveCast) CastSampleRect(out r);
            else if (_arSel is { Up: true }) r = _arSel.Rect;
            if (_arPull == 0 && r.width > 0)
            {
                foreach (var p in _arPieces)
                    if (ReferenceEquals(p, _arSel)) at = ++all;
                    else if (p.Up && LieTogether(p.Rect, r)) all++;
                if (_arCast) at = ++all;
                else if (haveCast && CastSampleRect(out var c) && LieTogether(r, c)) all++;
            }
            int look = all < 2 ? 0 : at * 100 + all;
            if (look != _arLapLook)
            {
                if (look == 0 || _arLapLook == 0) P4Show(_arLap, look != 0);
                _arLapLook = look;
                if (look != 0) _arLap.text = "겹침 " + at + "/" + all + "  ›";
            }
            if (look == 0) { _arLapRect = default; return; }
            float w = 96 * _arU, h = 30 * _arU, sw = _arW / _arK;
            bool inside = _arCast || r.yMin < h + 2f * _arU || _arSel.TagLow || r.width < Mathf.Max(132f, TagWide(_arSel.Said ?? "")) * _arU + w + 6f * _arU;
            float x = Mathf.Clamp(r.xMax - w - (inside ? 4f * _arU : 0f), 0f, sw - w);
            float y = Mathf.Clamp(inside ? r.yMin + 4f * _arU : r.yMin - h - 2f * _arU, 0f, _arH / _arK - h);
            var rect = new Rect(x, y, w, h);
            if (rect != _arLapRect) { _arLapRect = rect; _arLap.style.left = x; _arLap.style.top = y; }
        }

        private void NextLap()
        {
            if (_arPull != 0 || !_arHasMenu) return;
            int n = _arPieces.Length, from = _arCast ? n : Array.IndexOf(_arPieces, _arSel);
            Rect r = _arSel?.Rect ?? default;
            if (_arCast && !CastSampleRect(out r)) return;
            for (int i = 1; i <= n; i++)
            {
                int j = (from + i) % (n + 1);
                if (j == n)
                {
                    if (_castSample && CastSampleRect(out var c) && LieTogether(c, r)) { SelectArrangeCast(); return; }
                    continue;
                }
                var p = _arPieces[j];
                if (p.Up && LieTogether(p.Rect, r)) { SelectArrange(p, true); return; }
            }
        }

        private Rect WithCastHandles(Rect card)
        {
            float u = _castView.U;
            var a = _castGrip.Strip; var b = _castGrip.Knob;
            float x = Mathf.Min(card.x, a.X * u), y = Mathf.Min(card.y, a.Y * u);
            return new Rect(x, y, Mathf.Max(a.X + a.W, b.X + b.W) * u - x, Mathf.Max(card.yMax, (a.Y + a.H) * u) - y);
        }

        private bool CastSampleRect(out Rect r)
        {
            r = default; if (_cast == null || _castView is not { } v || _castGrip.Card.W <= 0) return false;
            var c = _castGrip.Card; r = new Rect(c.X * v.U, c.Y * v.U, c.W * v.U, c.H * v.U); return true;
        }

        // ---- samples ---------------------------------------------------------------------------------------------------------------

        private static (string Head, string Line, string Under, string[] Rows) SampleWords(string id) => id switch
        {
            "board" => ("정보판", "순위 · 최근 다섯 경기 · 맞대결", "차례로 바뀌며 보여줘요", null),
            "cap" => ("비서", "오른쪽이 계속 뚫리고 있어요.", null, null),
            "goal" => ("GOAL", null, "골이 들어가면 여기에 떠요", null),
            "scorer" => ("득점 카드", null, "골 넣은 선수의 이번 시즌", null),
            "subcard" => ("교체", "들어옴 9번 · 나감 19번", "퇴장 · 부상 소식도 여기에 떠요", null),
            "pktrack" => ("승부차기", "3 : 2", "옮기기 전에는 정보판 자리에 떠요", null),
            "info" => ("경기 기록", null, null, new[] { "54|점유율|46", "9|슈팅|6", "4|유효 슈팅|2", "1.3|기대 득점|0.7", "87%|패스|81%", "5|코너킥|3", "8|반칙|11" }),
            "pp" => ("선수 기록", null, null, new[] { "1번|6.9|96%", "2번|6.7|81%", "5번|7.1|84%", "6번|6.8|85%", "3번|6.5|79%", "8번|7.0|76%", "4번|6.9|80%", "10번|7.4|74%", "7번|7.2|72%", "11번|6.6|77%", "9번|7.8|75%" }),
            "barlow" => ("교체 · 퇴장", "대회 모습의 띠", "선수가 바뀌거나 퇴장당하면 떠요", null),
            "barmid" => ("경기 종료", null, "경기 시작, 전반과 경기 종료, 우승 때 여기에 떠요", null),
            "mosave" => ("선방", "페널티킥을 막았어요", null, null),
            "morank" => ("순위 변동", null, null, new[] { "2|앞 팀|61", "3|우리 팀|59", "4|뒤 팀|58", "5|그다음 팀|56" }),
            "mocup" => ("우승", "시즌이 끝난 뒤 여기에 떠요", null, null),
            _ => ("경기 카드", "라인업 · 하프타임 · 결과", null, null)
        };

        private void MakeSample(ArPiece p)
        {
            var r = p.First(); float t = DeskUnit, z = Mathf.Max(.1f, p.Mover.R3Zoom); p.SampleW = r.width / z; p.SampleK = p.SampleSee = -1f;
            float w = p.SampleW / t, h = r.height / z / t; var (head, line, under, rows) = SampleWords(p.Id);
            var box = p.Sample = QuickBox(p.Frame, t, 0, 0, w, h);
            box.style.backgroundColor = new StyleColor(Set51.Panel); Round(box, 5f * t); if (_clip) box.style.overflow = _hidden;
            box.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(new Length(0f), new Length(0f), 0f));
            if (rows != null)
            {
                QuickBox(box, t, 0, 0, w, 32).style.backgroundColor = new StyleColor(Set51.Head);
                QuickLabel(box, t, 12, 0, w - 70, 32, head, 15f, Set51.Text); QuickLabel(box, t, w - 52, 0, 42, 32, "예시", 15f, Set51.Muted, true);
                const float high = 28f; int n = Math.Min(rows.Length, (int)((h - 36f) / high));
                for (int i = 0; i < n; i++)
                {
                    var cell = rows[i].Split('|'); float y = 35f + i * high;
                    if (i > 0) QuickBox(box, t, 10, y, w - 20, 1f).style.backgroundColor = new StyleColor(Set51.Line);
                    QuickLabel(box, t, 14, y, 60, high, cell[0], 15f, Set51.Text);
                    QuickLabel(box, t, 74, y, w - 148, high, cell[1], 15f, p.Id == "info" ? Set51.Muted : Set51.Text, true);
                    QuickLabel(box, t, w - 74, y, 60, high, cell[2], 15f, Set51.Text, true);
                }
                return;
            }
            if (line == null)   // a large scene
            {
                float big = Mathf.Min(h * .34f, 60f);
                QuickLabel(box, t, 0, h * .5f - big * 1.05f, w, big * 1.3f, head, big, Set51.Gold, true); QuickLabel(box, t, 0, h * .5f + big * .35f, w, 24, under, 15f, Set51.Muted, true);
                return;
            }
            float tag = TagWide(head) / 12.5f * 15f + 10f, mid = under != null && h >= 58f ? h * .5f - 12f : h * .5f;
            var plate = QuickLabel(box, t, 12, mid - 14f, tag, 28, head, 15f, Set51.Gold, true); plate.style.backgroundColor = new StyleColor(Set51.Head); Round(plate, 5f * t);
            QuickLabel(box, t, 22 + tag, mid - 14f, w - tag - 32, 28, line, 15f, Set51.Text);
            if (under != null && h >= 58f) QuickLabel(box, t, 12, mid + 15f, w - 24, 22, under, 15f, Set51.Muted);
        }

        // As large and as see-through as the piece will be.
        private void FitSample(ArPiece p)
        {
            float k = p.Rect.width / Mathf.Max(1f, p.SampleW), see = p.Mover.See;
            if (Mathf.Abs(k - p.SampleK) > .002f) { p.SampleK = k; p.Sample.style.scale = new StyleScale(new Scale(new Vector3(k, k, 1f))); }
            if (see != p.SampleSee) { p.SampleSee = see; p.Sample.style.opacity = new StyleFloat(see); }
        }

        // ---- the button ------------------------------------------------------------------------------------------------------------

        // jacob 12-27 "경기중 스페이스바누르고(일시정지하고) 모든 오버레이설정누르면": it is there only while the user has paused FM by himself, and nothing is sent to FM.
        private const float PauseAllW = 150f;
        private GameObject _paHost; private PanelSettings _paSettings; private Label _paBox; private object _paEvent;
        private bool _paUp, _paAsk, _paBroken; private int _paW, _paH, _paLook; private float _paU, _paK;

        private void TickPauseAll()
        {
            if (_paBroken || !_pauseHold && _paBox == null) return;
            if (_paAsk) { _paAsk = false; HidePauseAll(); AskArrange(true); return; }
            bool want = _pauseHold && !_arOn && !_open && !_ifAside && !_moveBroken && _quick?.Open != true;
            if (!want) { if (!LiveMatch.LiveNow) DropPauseAll(); else HidePauseAll(); return; }
            if (_paBox != null && (_paW != Screen.width || _paH != Screen.height || !Mathf.Approximately(_paK, PpPanelScale()))) DropPauseAll();
            if (_paBox == null) MakePauseAll();
            if (_paUp && Environment.TickCount - _paLook < 400) return;
            _paLook = Environment.TickCount; PlacePauseAll();
            if (!_paUp) { _paUp = true; P4Show(_paBox, true); }
        }

        private void MakePauseAll()
        {
            _paW = Screen.width; _paH = Screen.height; _paK = PpPanelScale();
            _paU = _quick?.U ?? Mathf.Clamp(_paH / 819f, 1f, 1.45f) / _paK;
            var (host, root, _) = CreateDocument(OwnName + "InFmPauseAll", 3.1f, out _paSettings);
            _paHost = host; root.pickingMode = PickingMode.Ignore;
            _paBox = QuickLabel(root, _paU, 0, 0, PauseAllW, 37, "모든 오버레이 설정", 14f, QuickInk, true);
            _paBox.style.backgroundColor = new StyleColor(P4Rgb(0xFFCA64)); Round(_paBox, 7 * _paU); _paBox.pickingMode = PickingMode.Position; P4Show(_paBox, false);
            var press = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0 || !_paUp || !GameHasFocus()) return;
                e.StopPropagation(); _paAsk = true;   // opened on the next frame, never inside the press
            }));
            _paBox.RegisterCallback(press, TrickleDown.TrickleDown); _paEvent = press;
        }

        // Beside 빠른 설정, wherever that was put; in its place while it is not shown.
        private void PlacePauseAll()
        {
            float sw = _paW / _paK, sh = _paH / _paK, w = PauseAllW * _paU, h = 37 * _paU, gap = 6 * _paU, x = 15 * _paU, y = 60 * _paU;
            if (_quick is { } q && q.Width > 0f)
            {
                x = q.X; y = q.Y;
                if (!q.GearHidden && !q.Parked)
                {
                    var pp = _ppVisible && _ppBuiltFour ? _quickPpBounds : default;
                    bool Free(float a, float b) => a >= 0f && b >= 0f && a + w <= sw && b + h <= sh && !(pp.width > 0f && a < pp.xMax && a + w > pp.xMin && b < pp.yMax && b + h > pp.yMin);
                    float right = q.X + q.Width + gap, left = q.X - gap - w, over = Mathf.Clamp(q.X, 0f, sw - w);
                    if (Free(right, q.Y)) x = right; else if (Free(left, q.Y)) x = left; else { x = over; y = Free(over, q.Y - gap - h) ? q.Y - gap - h : q.Y + q.Height + gap; }
                }
            }
            _paBox.style.left = Mathf.Clamp(x, 0f, sw - w); _paBox.style.top = Mathf.Clamp(y, 0f, sh - h);
        }

        private void HidePauseAll() { _paAsk = false; if (_paUp) { _paUp = false; P4Show(_paBox, false); } }
        private void DropPauseAll()
        {
            _paBox = null; _paEvent = null; _paUp = _paAsk = false;
            try { if (_paHost != null) UnityEngine.Object.Destroy(_paHost); } catch (Exception) { }
            try { if (_paSettings != null) UnityEngine.Object.Destroy(_paSettings); } catch (Exception) { }
            _paHost = null; _paSettings = null;
        }
        private void PauseAllFailed(Exception e)
        {
            DropPauseAll(); _paBroken = true;
            try { Plugin.L.LogWarning("[arrange] no button while FM is paused: " + e.GetBaseException().Message); } catch (Exception) { }
        }
    }
}
