using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // ov-set-v1 (jacob 12-23 "야고비 안쓰는 시즌결산+오버레이면 저 만든 여러 테마들 그냥 설정 옵션에서 다 바꿀수있게하자", "다 정할수있게해"):
    // the settings of the overlay editions, inside FM. What shows, how it looks, for how long. Everything is free to pick.
    // Opened with the panel key (오버레이만), from the season recap's ⚙ row, or from 빠른 설정 and the sliders on a window.
    // Only the picked tab exists as elements, and nothing exists while the window is closed.
    internal sealed partial class ReportPanel
    {
        private const float OvsW = 640f, OvsH = 562f;

        private sealed class OvsView
        {
            internal GameObject Host; internal PanelSettings Settings;
            internal VisualElement Box, Body; internal Label Status;
            internal readonly Label[] Tabs = new Label[3];
            internal readonly List<object> Frame = new(), Events = new(); internal readonly OvsPreview Pre = new();
            internal int Tab, ScreenW, ScreenH; internal float K, U; internal bool Dirty, Saving;
        }

        private OvsView _ovs;
        private bool _ovsAsk, _ovsBroken, _ovsHinted;
        private int _ovsTab;

        private static readonly string[] OvsTabs = { "보여 줄 것", "모양", "시간 · 글자" };
        private static readonly (string Id, string Name)[] OvsThemes = {
            ("muk", "기본"), ("bcast", "방송"), ("sprint", "스프린트"), ("folio", "폴리오"), ("orbit", "오비트"),
            ("manga", "만화 한 컷"), ("arcade", "오락실 대전"), ("depart", "출발 안내판"), ("najeon", "나전칠기"), ("jersey", "유니폼"),
            ("alley", "네온 골목"), ("snack", "분식집 메뉴판"), ("bill", "영수증"), ("groovy", "70년대 포스터"), ("crst", "엠블럼"),
            ("hanji", "먹과 한지"), ("pure", "깔끔 화이트"), ("dlab", "데이터 분석실"), ("metro", "노선도"),
            ("isle", "잉글랜드 중계"), ("nova", "유럽 대항전 중계"), ("fcut", "축구 게임 카드"), ("term", "데이터 터미널"), ("duel", "라이벌전"), ("frost", "겨울 경기"), ("medal", "결승 무대"), ("debut", "개막전"), ("note", "감독 수첩"), ("pixel", "픽셀 타운")
        };
        private static readonly (string Id, string Name)[] OvsScenes = {
            ("", "테마 따라"), ("muk", "기본"), ("glass", "유리 와장창"), ("pulse", "심장박동"), ("grass", "잔디 페인트"), ("block", "입체 글자"),
            ("brush", "붓글씨"), ("manga", "만화"), ("arcade", "오락실"), ("depart", "안내판"), ("najeon", "나전칠기"), ("jersey", "유니폼"),
            ("alley", "네온"), ("snack", "분식집"), ("bill", "영수증"), ("groovy", "70년대"), ("crst", "엠블럼"), ("hanji", "먹과 한지"), ("pure", "화이트"), ("dlab", "분석실"), ("metro", "노선도"), ("isle", "잉글랜드"), ("nova", "유럽 대항전"), ("fcut", "게임 카드"), ("term", "터미널"), ("duel", "라이벌전"), ("frost", "겨울"), ("medal", "결승 무대"), ("debut", "개막전"), ("note", "감독 수첩"), ("pixel", "픽셀 타운"),
            ("net", "골망 출렁"), ("flood", "조명 번쩍"), ("mosaic", "카드섹션"), ("smoke", "연막 기둥"), ("shutter", "LED 셔터"), ("chant", "응원 띠"),
            ("wcup", "세계 대회"), ("kleague", "한국 리그"), ("news", "뉴스 속보"), ("arena", "e스포츠"), ("gift", "방송 알림"), ("variety", "예능 자막"), ("dragon", "드래곤"), ("space", "우주"), ("trophy", "황금 트로피")
        };
        private static readonly (string Kind, string Name, (string Id, string Name)[] Items)[] OvsMoments = {
            ("win", "승리", new[] { ("", "없음"), ("scarf", "머플러"), ("stamp", "결과지 도장"), ("fire", "불꽃놀이"), ("bus", "승리 버스"), ("flag", "큰 깃발"), ("magnet", "작전판 자석"), ("drum", "응원 북"), ("crstw", "엠블럼"), ("hanjiw", "먹과 한지"), ("purew", "깔끔 화이트"), ("dlabw", "데이터 분석실"), ("metrow", "노선도"), ("islew", "잉글랜드 중계"), ("novaw", "유럽 대항전 중계"), ("fcutw", "축구 게임 카드"), ("termw", "데이터 터미널"), ("duelw", "라이벌전"), ("frostw", "겨울 경기"), ("medalw", "결승 무대"), ("debutw", "개막전"), ("notew", "감독 수첩"), ("pixelw", "픽셀 타운") }),
            ("cup", "우승 · 승격", new[] { ("", "없음"), ("lift", "트로피 들기"), ("grave", "이름 새기기"), ("table", "순위표 돌파"), ("star", "별 하나 더"), ("cast", "황금 주조"), ("parade", "퍼레이드"), ("peak", "정상에 깃발"), ("crstc", "엠블럼"), ("hanjic", "먹과 한지"), ("purec", "깔끔 화이트"), ("dlabc", "데이터 분석실"), ("metroc", "노선도"), ("islec", "잉글랜드 중계"), ("novac", "유럽 대항전 중계"), ("fcutc", "축구 게임 카드"), ("termc", "데이터 터미널"), ("duelc", "라이벌전"), ("frostc", "겨울 경기"), ("medalc", "결승 무대"), ("debutc", "개막전"), ("notec", "감독 수첩"), ("pixelc", "픽셀 타운") }),
            ("mom", "MOM", new[] { ("", "없음"), ("card", "카드 뒤집기"), ("stage", "무대 주인공"), ("mag", "잡지 표지") }),
            ("save", "선방", new[] { ("", "없음"), ("glove", "철벽 장갑"), ("shut", "골문 셔터"), ("octo", "문어 골키퍼"), ("crsts", "엠블럼"), ("hanjis", "먹과 한지"), ("pures", "깔끔 화이트"), ("dlabs", "데이터 분석실"), ("metros", "노선도"), ("isles", "잉글랜드 중계"), ("novas", "유럽 대항전 중계"), ("fcuts", "축구 게임 카드"), ("terms", "데이터 터미널"), ("duels", "라이벌전"), ("frosts", "겨울 경기"), ("medals", "결승 무대"), ("debuts", "개막전"), ("notes", "감독 수첩"), ("pixels", "픽셀 타운") }),
            ("more", "그 밖의 순간", new[] { ("", "없음"), ("all", "모두 켜기"), ("big", "특별한 승리만"), ("live", "경기 중만") })
        };
        // The limits are those of InFmCfg.TimeKeys, so a value picked here is the value used. The start value is what the pieces use without one.
        private static readonly (string Key, string Name, int Start, int Least, int Most)[] OvsTimes = {
            ("board.rot", "정보판이 다음 카드로 넘어가는 시간", 8, 4, 30), ("scorer.hold", "득점 카드가 떠 있는 시간", 15, 5, 30),
            ("goal.hold", "골 장면이 떠 있는 시간", 5, 3, 20), ("cap.hold", "비서 말풍선이 떠 있는 시간", 15, 5, 30),
            ("notice.hold", "짧은 알림이 떠 있는 시간", 6, 3, 20), ("mcard.hold", "경기 카드가 떠 있는 시간", 20, 8, 40)
        };

        private static readonly string[] OvsTimeSay = {
            "상자는 그대로 있고 안의 카드가 이 시간마다 바뀌어요.", "골이 들어간 뒤 이만큼 떠 있다가 사라져요.", "골 장면이 이만큼 나온 뒤 사라져요.",
            "길수록 천천히 읽을 수 있어요. 다 읽기 전에는 다음 말로 넘어가지 않아요.", "알림 하나가 이만큼 떠 있어요.", "하프타임과 경기 끝에 이만큼 떠 있어요."
        };
        private static readonly string[] OvsMomentSay = {
            "이기면 경기 끝에 나와요. 없음이면 나오지 않아요.", "우승하거나 승격하면 나와요. 없음이면 나오지 않아요.",
            "우리 선수가 경기 최우수 선수가 되면 나와요. 없음이면 나오지 않아요.", "우리 골키퍼가 크게 막으면 나와요. 없음이면 나오지 않아요.",
            "역전승, 더비, 연승, 극장골, 퇴장, 순위 변동 같은 16가지예요. 특별한 승리는 그날 승리 장면 대신 나와요."
        };

        internal void AskOvSettings() => _ovsAsk = true;
        partial void AskOvSettingsBack() { if (_ovs == null) _ovsAsk = true; }

        /// <summary>Called every frame of an overlay edition; two field reads while the window is closed.</summary>
        private void TickOvSettings()
        {
            var v = _ovs;
            if (v == null && !_ovsAsk) return;
            try
            {
                if (_ovsAsk)
                {
                    if (_open && _closeAsk) return;   // ovs-after-close (PC 12-24): the review's own button closes it later in this frame; the ask waits for that
                    _ovsAsk = false;
                    if (v != null || _ovsBroken) { DropOvSettings(); return; }
                    if (_open || Screen.width < 480 || Screen.height < 300) return;
                    BuildOvSettings(); return;
                }
                if (_open || v.ScreenW != Screen.width || v.ScreenH != Screen.height) { DropOvSettings(); return; }
                if (v.Saving && !InFmCfg.QuickBusy)
                {
                    v.Saving = false; v.Dirty = true;
                    string error = InFmCfg.QuickError;
                    v.Status.text = string.IsNullOrEmpty(error) ? "저장했어요. 경기 화면에 바로 반영돼요." : error;
                }
                if (v.Dirty) { v.Dirty = false; PaintOvSettings(v); v.Pre.Dirty = true; }
                PumpFace(DateTime.UtcNow); TickOvsPreview(v);
            }
            catch (Exception e)
            {
                _ovsBroken = true; DropOvSettings();
                try { Plugin.L.LogWarning("[ovset] the settings window is off until FM27 restarts: " + e.GetBaseException().Message); } catch (Exception) { }
            }
        }

        // 오버레이만 has no other screen of ours, so the first loaded career says once how to get here.
        private void OvSettingsHint()
        {
            if (_ovsHinted || _toastObject != null || !GameHasFocus() || _controller.GameBusy()) return;
            _ovsHinted = true;
            if (InFmCfg.GetBool("board", "hinted", false)) return;
            ShowToast(new AchievementToast("야고비 오버레이가 켜졌어요", "경기를 시작하면 정보판이 나와요.",
                (Plugin.PanelHotkeyText.Value ?? Plugin.DefaultPanelHotkey) + "  오버레이 설정", new List<ToastBadge>()));
            InFmCfg.QueueEdits(new[] { ("board.hinted", (object)true) });
        }

        private void DropOvSettings()
        {
            var v = _ovs; _ovs = null;
            if (v == null) return;
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Settings != null) UnityEngine.Object.Destroy(v.Settings); } catch (Exception) { }
            v.Events.Clear(); v.Frame.Clear(); DropOvsPreview(v);
        }

        private void BuildOvSettings()
        {
            InFmCfg.ReloadFromDisk(true);
            var v = _ovs = new OvsView { ScreenW = Screen.width, ScreenH = Screen.height, K = PpPanelScale(), Tab = _ovsTab };
            v.U = Mathf.Min(Mathf.Clamp(v.ScreenH / 819f, .8f, 1.45f), Mathf.Min((v.ScreenH - 16f) / OvsH, (v.ScreenW - 16f) / (OvsW + OvsPane))) / v.K;
            float u = v.U;
            var (host, root, _) = CreateDocument(OwnName + "OvSettings", 3.2f, out var settings);
            v.Host = host; v.Settings = settings;
            root.pickingMode = PickingMode.Ignore;
            var box = v.Box = QuickBox(root, u, (v.ScreenW / v.K / u - OvsW - OvsPane) / 2f, (v.ScreenH / v.K / u - OvsH) / 2f, OvsW + OvsPane, OvsH);
            box.pickingMode = PickingMode.Position;
            box.style.backgroundColor = new StyleColor(P4Rgb(0x121C28));
            box.style.overflow = _hidden;
            Round(box, 9 * u);
            QuickSliders(box, u, 14, 3);
            QuickLabel(box, u, 44, 0, 300, 44, "오버레이 설정", 17, QuickText);
            var close = QuickLabel(box, u, OvsW + OvsPane - 46, 5, 34, 34, "×", 20, QuickText, true);
            OvsBind(v, v.Frame, close, () => _ovsAsk = true);
            for (int i = 0; i < OvsTabs.Length; i++)
            {
                int tab = i;
                v.Tabs[i] = OvsChip(box, u, 14 + i * 124, 46, 118, 32, OvsTabs[i], 13.5f);
                OvsBind(v, v.Frame, v.Tabs[i], () => { v.Tab = _ovsTab = tab; OvsPreviewStart(v); v.Dirty = true; });
            }
            v.Status = QuickLabel(box, u, 16, OvsH - 32, OvsW - 32, 26, "고르면 바로 저장돼요. 창을 옮기거나 크기를 바꾸는 건 경기 중에 그 창에서 해요.", 12, QuickMute);
            OvsPreviewStart(v); PaintOvSettings(v);
        }

        private Label OvsChip(VisualElement parent, float u, float x, float y, float w, float h, string text, float font)
        {
            var chip = QuickLabel(parent, u, x, y, w, h, text, font, QuickText, true);
            chip.style.backgroundColor = new StyleColor(P4Rgb(0x273644));
            Round(chip, 5 * u);
            return chip;
        }

        private static void OvsPick(Label chip, bool on)
        {
            chip.style.backgroundColor = new StyleColor(P4Rgb(on ? 0xFFCA64 : 0x273644));
            chip.style.color = new StyleColor(on ? QuickInk : QuickText);
        }

        // The press only marks work; the next tick rebuilds, so no element is removed from inside its own event.
        private void OvsBind(OvsView v, List<object> keep, VisualElement b, Action act)
        {
            b.pickingMode = PickingMode.Position;
            var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0 || !ReferenceEquals(_ovs, v) || !GameHasFocus()) return;
                e.StopPropagation();
                try { act(); } catch (Exception) { _ovsAsk = true; }
            }));
            b.RegisterCallback(cb, TrickleDown.TrickleDown);
            keep.Add(cb);
        }

        private static void OvsSave(OvsView v, params (string Key, object Value)[] edits)
        {
            if (v.Saving) return;
            v.Saving = InFmCfg.QueueEdits(edits);
            v.Status.text = v.Saving ? "저장 중…" : "잠시 뒤에 다시 눌러 주세요";
        }

        private void PaintOvSettings(OvsView v)
        {
            v.Body?.RemoveFromHierarchy(); v.Events.Clear();
            v.Body = QuickBox(v.Box, v.U, 0, 86, OvsW, OvsH - 120);
            for (int i = 0; i < v.Tabs.Length; i++)
            {   // a tab is a place, not a choice: no gold
                v.Tabs[i].style.backgroundColor = new StyleColor(P4Rgb(i == v.Tab ? 0x486079 : 0x1D2935));
                v.Tabs[i].style.color = new StyleColor(i == v.Tab ? QuickText : QuickMute);
            }
            if (v.Tab == 0) OvsPieces(v); else if (v.Tab == 1) OvsLooks(v); else OvsTimesPage(v);
        }

        private void OvsPieces(OvsView v)
        {
            float u = v.U; var b = v.Body;
            (string Name, Func<string, bool> On)[] sets = {
                ("정보판만", id => id == "board"), ("추천", id => Array.IndexOf(InFmCfg.OverlayStart, id) >= 0),
                ("모두 켜기", id => true), ("모두 끄기", id => false)
            };
            for (int i = 0; i < sets.Length; i++)
            {
                var set = sets[i]; bool worn = true;
                foreach (string id in InFmCfg.QuickIds) if (id != "recap" && InFmCfg.PieceOn(id) != set.On(id)) worn = false;
                var chip = OvsChip(b, u, 14 + i * 154, 2, 148, 38, set.Name, 14); OvsPick(chip, worn);
                OvsBind(v, v.Events, chip, () => OvsSave(v, Array.ConvertAll(Array.FindAll(InFmCfg.QuickIds, id => id != "recap"), id => (id + ".on", (object)set.On(id)))));
            }
            int slot = 0;
            void Row(string id, string name, string note, bool on, Action act)
            {
                var cell = QuickBox(b, u, 14 + slot % 2 * 308, 52 + slot / 2 * 53, 302, 47); slot++;
                cell.style.backgroundColor = new StyleColor(P4Rgb(on ? 0x204443 : 0x1D2935)); Round(cell, 6 * u);
                QuickLabel(cell, u, 12, 4, 226, 22, name, 14, QuickText);
                QuickLabel(cell, u, 12, 24, 226, 19, note, 11.8f, QuickMute);
                QuickLabel(cell, u, 246, 0, 46, 47, on ? "켬" : "끔", 14, on ? QuickMint : QuickMute, true);
                OvsBind(v, v.Events, cell, act); OvsHover(v, cell, id, note: id == "goal" && note != OvsPieceRows[2].Note ? "끄면 상대가 넣은 골에는 골 장면이 나오지 않아요." : null);
            }
            foreach (var (id, name, note) in OvsPieceRows)
                Row(id, name, note, InFmCfg.PieceOn(id), () => OvsSave(v, (id + ".on", !InFmCfg.PieceOn(id))));
            bool theirs = InFmCfg.GetBool("goal", "theirs", true);
            Row("goal", "상대 팀 골도", "실점해도 골 장면이 나와요", theirs, () => OvsSave(v, ("goal.theirs", !theirs), ("scorer.theirs", !theirs)));
        }

        private static readonly (string Id, string Name, string Note)[] OvsPieceRows = {
            ("board", "정보판", "기록, 순위, 흐름이 돌아가며 나와요"), ("cap", "비서", "지금 상황을 말풍선으로 알려 줘요"),
            ("goal", "골 장면", "골이 들어가면 가운데에 크게 나와요"), ("scorer", "득점 카드", "넣은 선수의 기록과 이야기"),
            ("pp", "선수 기록 판", "뛰는 선수의 평점과 체력 표"), ("subcard", "교체 카드", "들어온 선수와 나간 선수"),
            ("mcard", "경기 카드", "하프타임과 경기 끝 요약"), ("notice", "짧은 알림", "부상, 기록, 타 구장 소식"),
            ("pktrack", "승부차기 판", "차는 순서와 결과"), ("info", "경기 기록", "오른쪽 위 작은 기록 표")
        };

        private void OvsLooks(OvsView v)
        {
            float u = v.U; var b = v.Body;
            QuickLabel(b, u, 14, 0, 500, 22, "테마 · 모든 창에 한 번에 입혀요", 12.5f, QuickMute);
            string worn = InFmCfg.SetId ?? "muk";
            for (int i = 0; i < OvsThemes.Length; i++)
            {
                var (id, name) = OvsThemes[i]; var look = InFmLook.FromName(id, out _);
                // A small piece of the theme itself: its own ground, line and letters. The picked one wears a gold rim.
                var tile = QuickBox(b, u, 14 + i % 5 * 123, 24 + i / 5 * 38, 117, 34);
                Color ground = look.Bg; ground.a = 1f;
                tile.style.backgroundColor = new StyleColor(ground); Round(tile, 6 * u);
                bool on = id == worn; float rim = (on ? 3f : 1f) * u; var edge = new StyleColor(on ? P4Rgb(0xFFCA64) : P4Rgb(0x3A4A5A));
                tile.style.borderTopWidth = tile.style.borderBottomWidth = tile.style.borderLeftWidth = tile.style.borderRightWidth = new StyleFloat(rim);
                tile.style.borderTopColor = tile.style.borderBottomColor = tile.style.borderLeftColor = tile.style.borderRightColor = edge;
                var bar = QuickBox(tile, u, 7, 8, 4, 16); bar.style.backgroundColor = new StyleColor(look.Accent);
                QuickLabel(tile, u, 16, 0, 96, 31, name, 12.5f, look.Text);
                OvsBind(v, v.Events, tile, () => OvsSave(v, ("set", id))); OvsHover(v, tile, "board", theme: id, whole: true);
            }
            QuickLabel(b, u, 14, 180, 500, 22, "골 장면", 12.5f, QuickMute);
            var place = OvsChip(b, u, 454, 178, 172, 22, "골 장면 자리 · 크기 맞추기", 11.8f);
            place.style.color = new StyleColor(QuickMint);
            OvsHover(v, place, "goal", note: "시험 골 장면을 띄워요. 끌어서 옮기고 모서리로 크기를 바꾼 뒤 다 됐어요를 누르면 여기로 돌아와요.");
            OvsBind(v, v.Events, place, () =>
            {
                if (!InFmCfg.PieceOn("goal")) { v.Status.text = "골 장면을 먼저 켜 주세요"; return; }
                _gtBack = true; InFmCfg.AskGoalTest(true); _ovsAsk = true;   // this window makes room
            });
            string scene = InFmCfg.GetStr("goal", "scene", "");
            for (int i = 0; i < OvsScenes.Length; i++)
            {
                string id = OvsScenes[i].Id;
                var chip = OvsChip(b, u, 14 + i % 8 * 76.8f, 203 + i / 8 * 33, 73, 28, OvsScenes[i].Name, 11.6f); OvsPick(chip, id == scene);
                OvsBind(v, v.Events, chip, () => OvsSave(v, ("goal.scene", id)));
                OvsHover(v, chip, "goal", scene: id, note: id == "" ? "고른 테마에 맞는 골 장면이 나와요." : "골이 들어가면 이 장면이 나와요. 아래에 득점 선수와 도움 선수가 붙어요.");
            }
            QuickLabel(b, u, 14, 337, 500, 22, "특별한 순간 장면", 12.5f, QuickMute);
            for (int i = 0; i < OvsMoments.Length; i++)
            {
                var (kind, name, items) = OvsMoments[i]; string now = InFmCfg.GetStr("goal", kind, "");
                int at = Math.Max(0, Array.FindIndex(items, x => x.Id == now));
                OvsStep(v, 14 + i % 2 * 308, 359 + i / 2 * 32, 302, name, items[at].Name, 118, 120,
                    by => OvsSave(v, ("goal." + kind, items[(at + by + items.Length) % items.Length].Id)), "‹", "›", "goal", OvsMomentSay[i]);
            }
        }

        private void OvsStep(OvsView v, float x, float y, float w, string name, string value, float valueW, float nameW, Action<int> move, string less, string more, string piece = null, string note = null)
        {
            float u = v.U;
            var row = QuickBox(v.Body, u, x, y, w, 29); row.style.backgroundColor = new StyleColor(P4Rgb(0x1D2935)); Round(row, 5 * u);
            QuickLabel(row, u, 11, 0, nameW, 29, name, 12.8f, QuickText);
            float right = w - 34;
            var up = OvsChip(row, u, right, 2, 31, 25, more, 16); var down = OvsChip(row, u, right - valueW - 33, 2, 31, 25, less, 16);
            QuickLabel(row, u, right - valueW, 0, valueW - 4, 29, value, 12.8f, QuickMint, true);
            if (piece != null) { row.pickingMode = PickingMode.Position; OvsHover(v, row, piece, note: note); }
            OvsBind(v, v.Events, up, () => move(1)); OvsBind(v, v.Events, down, () => move(-1));
        }

        // 비서 사진: the folder, how close the face is, and with or without it.
        private void OvsFaceRow(OvsView v, float y)
        {
            float u = v.U; bool off = InFmCfg.GetStr("cap", "face", "on") == "off", some = _ownFace?.Name != null;
            string say = _ownFace?.Trouble ?? (off && some ? "넣은 사진을 쓰지 않고 있어요. 말 상자만 나와요." : OwnPhoto ? "이 얼굴이 비서 말 옆에 나와요. 다른 사진을 넣으면 새 사진으로 바뀌어요."
                : "사진 폴더에 jpg나 png를 넣으면 비서 얼굴로 나와요. 없으면 말 상자만 나와요.");
            void Show(VisualElement b) => OvsHover(v, b, "cap", scene: "photo", note: say);
            var name = QuickLabel(v.Body, u, 25, y, 170, 32, "비서 사진", 12.8f, QuickText); name.pickingMode = PickingMode.Position; Show(name);
            var open = OvsChip(v.Body, u, 506, y, 120, 32, "사진 폴더 열기", 13); OvsBind(v, v.Events, open, () => OpenOwnFaceFolder(v)); Show(open);
            if (!some) return;
            var use = OvsChip(v.Body, u, 380, y, 120, 32, off ? "사진 쓰기" : "사진 빼기", 13);
            OvsBind(v, v.Events, use, () => { _ownFaceNext = default; OvsSave(v, ("cap.face", off ? "on" : "off")); }); Show(use);
            if (!OwnPhoto) return;
            int zoom = Math.Clamp(InFmCfg.GetInt("cap", "facezoom", 100), 100, 400);
            void Step(float x, string sign, int by)
            {
                var chip = OvsChip(v.Body, u, x, y, 32, 32, sign, 16); Show(chip);
                OvsBind(v, v.Events, chip, () => { int next = Math.Clamp(zoom + by, 100, 400); if (next == zoom) return; _ownFaceNext = default; OvsSave(v, ("cap.facezoom", next)); });
            }
            Step(212, "-", -25); QuickLabel(v.Body, u, 246, y, 92, 32, "얼굴 " + zoom + "%", 12.8f, QuickMint, true); Step(340, "+", 25);
        }

        private void OvsTimesPage(OvsView v)
        {
            float u = v.U;
            for (int i = 0; i < OvsTimes.Length; i++)
            {
                var (key, name, start, least, most) = OvsTimes[i]; int dot = key.IndexOf('.');
                int now = Math.Clamp(InFmCfg.GetInt(key.Substring(0, dot), key.Substring(dot + 1), start), least, most);
                OvsStep(v, 14, 2 + i * 36, 612, name, now + "초", 70, 380, by => { int next = Math.Clamp(now + by, least, most); if (next != now) OvsSave(v, (key, next)); }, "-", "+", key.Substring(0, dot), OvsTimeSay[i]);
            }
            void Choice(float y, string name, string key, string now, (string Id, string Name)[] items, string piece = null, Func<string, string> say = null)
            {
                QuickLabel(v.Body, u, 25, y, 200, 32, name, 12.8f, QuickText);
                for (int i = 0; i < items.Length; i++)
                {
                    string id = items[i].Id;
                    var chip = OvsChip(v.Body, u, 632 - (items.Length - i) * 126, y, 120, 32, items[i].Name, 13); OvsPick(chip, id == now);
                    OvsBind(v, v.Events, chip, () => OvsSave(v, (key, id)));
                    if (piece != null) OvsHover(v, chip, piece, note: say(id), seat: id);
                }
            }
            string where = InFmCfg.GetStr("cap", "where", "board"); if (where is not ("solo" or "one")) where = "board";
            Choice(222, "장면 글자", "goal.lang", InFmCfg.GetStr("goal", "lang", "ko") == "en" ? "en" : "ko", new[] { ("ko", "한국어"), ("en", "English") });
            Choice(257, "비서 자리", "cap.where", where, new[] { ("board", "정보판 아래"), ("one", "정보판에 합치기"), ("solo", "따로") }, "cap", id => id == "one" ? "정보판과 비서 말을 한 판으로 붙여요. 가리는 자리가 줄어요." : id == "solo" ? "비서만 화면 아래쪽에 따로 떠요." : "정보판과 비서가 위아래 두 상자로 나와요.");
            OvsFaceRow(v, 292);
            QuickLabel(v.Body, u, 25, 327, 340, 32, "창들의 자리와 크기", 12.8f, QuickText);
            var arrange = OvsChip(v.Body, u, 380, 327, 120, 32, "배치 바꾸기", 13);   // arrange-v1
            arrange.style.color = new StyleColor(QuickMint);
            OvsHover(v, arrange, "board", note: "켜 둔 창이 모두 테두리와 함께 떠요. 끌어서 옮기고 노란 모서리로 크기를 바꾼 뒤 다 됐어요를 누르면 여기로 돌아와요.");
            OvsBind(v, v.Events, arrange, () => { _arBack = true; InFmCfg.AskArrange(true); _ovsAsk = true; });   // this window makes room
            var reset = OvsChip(v.Body, u, 506, 327, 120, 32, "처음 자리로", 13);
            OvsBind(v, v.Events, reset, () =>
            {
                _ = System.Threading.Tasks.Task.Run(() => InFmCfg.SaveHttpJson("{\"resetPlace\":[\"board\",\"cap\",\"info\",\"pp\",\"goal\",\"scorer\",\"subcard\",\"pktrack\",\"quick\"]}"));
                v.Status.text = "창들을 처음 자리로 돌려놨어요";
            });
        }
    }
}
