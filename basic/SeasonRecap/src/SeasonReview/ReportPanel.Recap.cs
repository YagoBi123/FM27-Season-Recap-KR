using System;
using System.Runtime.CompilerServices;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-only-v1 (jacob 12-06 "설치할 때 게임 안 시즌 결산만"): the 결산만 install's settings, opened from the
    // ⚙ 설정 button in the title bar. Each choice is saved to the config file at once; nothing else changes.
    internal sealed partial class ReportPanel
    {
        private bool _recapSettings;

        // potm-v1: bind the published Y.potm.recap line to this report only.
        // The report host calls this on the main thread before Render, passing null for no award.
        private static readonly ConditionalWeakTable<object, string> PotmLines = new ConditionalWeakTable<object, string>();

        internal static void SetPotmLine(object model, string line)
        {
            if (model == null) return;
            PotmLines.Remove(model);
            if (string.IsNullOrWhiteSpace(line) || line.Length > 1024) return;
            string plain = line.Replace('\r', ' ').Replace('\n', ' ').Replace('<', '＜').Replace('>', '＞').Trim();
            PotmLines.Add(model, plain);
        }

        private void AddPotmLine(VisualElement row)
        {
            if (_model == null || !(PotmLines.TryGetValue(_model, out string line) || (_model.Source != null && PotmLines.TryGetValue(_model.Source, out line)))) return;
            var summary = Text(line, 14f, TextColor);
            summary.style.marginBottom = new StyleLength(6f);
            Try(() => summary.style.width = new StyleLength(Length.Percent(100f)));
            Try(() => summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
            row.Add(summary);
        }

        // capsule-v1. The host binds only counts from the matching career, club and
        // season's preview book to its finished report. Never retain a global last
        // result across saves. No FM access or Unity calls in the data handoff.
        private static readonly System.Runtime.CompilerServices.ConditionalWeakTable<object, string>
            CapsuleLines = new System.Runtime.CompilerServices.ConditionalWeakTable<object, string>();

        internal static void BindCapsule(object report, int hit, int total)
        {
            if (report == null) return;
            lock (CapsuleLines)
            {
                CapsuleLines.Remove(report);
                if (total >= 3 && total <= 5 && hit >= 0 && hit <= total)
                    CapsuleLines.Add(report, $"시즌 전 내 예상: {total}개 중 {hit}개 적중");
            }
        }

        private void AddCapsuleLine(VisualElement row)
        {
            if (_model == null || !(CapsuleLines.TryGetValue(_model, out var summary) || (_model.Source != null && CapsuleLines.TryGetValue(_model.Source, out summary)))) return;
            var label = Text(summary, 14f, AccentColor);
            label.style.marginBottom = new StyleLength(6f);
            Try(() => label.style.width = new StyleLength(Length.Percent(100f)));
            row.Add(label);
        }

        private VisualElement RecapSettingsRow()
        {
            var strings = Plugin.LoadStrings();
            var row = new VisualElement();
            row.style.flexShrink = new StyleFloat(0f);
            row.style.backgroundColor = new StyleColor(TitleBg);
            row.style.borderTopWidth = new StyleFloat(1f);
            row.style.borderTopColor = new StyleColor(CardBorder);
            Pad(row, 10f, 6f);
            if (_rows)
            {
                row.style.flexDirection = _rowDirection;
                Try(() => row.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            }

            void Toggle(BepInEx.Configuration.ConfigEntry<bool> entry, string key, Action after = null)
            {
                if (entry == null) return;
                Button button = null;
                string Caption() => strings.Get(key + (entry.Value ? ".on" : ".off"));
                button = MakeButton(Caption(), TabBg, () =>
                {
                    entry.Value = !entry.Value;
                    button.text = ReportPanel.NoEmoji(Caption());
                    after?.Invoke();
                });
                button.style.marginRight = new StyleLength(8f);
                button.style.marginBottom = new StyleLength(4f);
                button.style.fontSize = new StyleLength(13f);
                if (!_rows) button.style.width = new StyleLength(240f);
                row.Add(button);
            }

            // recap-info-v1 (screens-up ⑥): the 결산만 ⚙ row is the whole app for these players, so it also says which version this is
            // and links what the full 야고비 has in its own menu: 이번에 바뀐 것, 자주 묻는 질문, 오류 신고, and the key that opens the panel.
            string avail = UpdateNotice.Available;
            var ver = Text(strings.Format("recap.set.ver", ("ver", Plugin.Version)) + "  " + (avail != null ? strings.Format("recap.set.newer", ("ver", avail)) : strings.Get("recap.set.latest"))
                + "  ·  " + strings.Format("recap.set.key", ("key", Plugin.PanelHotkeyText.Value ?? Plugin.DefaultPanelHotkey)), 14f, avail != null ? AccentColor : TextColor);
            ver.style.marginBottom = new StyleLength(6f);
            Try(() => ver.style.width = new StyleLength(Length.Percent(100f)));
            row.Add(ver);
            AddPotmLine(row);
            AddCapsuleLine(row);
            string panelStatus = InFmCfg.PanelStatus;
            if (!string.IsNullOrEmpty(panelStatus))
            {
                var status = Text(panelStatus, 14f, NoticeColor);
                Try(() => status.style.width = new StyleLength(Length.Percent(100f)));
                row.Add(status);
            }
            void Link(string key, Func<string> url, Action after = null)
            {
                var b = MakeButton(strings.Get(key), TabBg, () =>
                {
                    try { string u = url(); if (!string.IsNullOrEmpty(u) && !UpdateInstaller.LaunchOutside(u, System.IO.Path.GetTempPath())) Application.OpenURL(u); after?.Invoke(); }
                    catch (Exception e) { Plugin.L.LogWarning("Recap settings link " + key + ": " + e.Message); }
                });
                b.style.marginRight = new StyleLength(8f);
                b.style.marginBottom = new StyleLength(4f);
                b.style.fontSize = new StyleLength(13f);
                if (!_rows) b.style.width = new StyleLength(240f);
                row.Add(b);
            }
            if (Plugin.Overlays)
            {
                var overlays = MakeButton("오버레이 설정", TabBg, () => { _closeAsk = true; AskOvSettings(); });
                overlays.style.marginRight = new StyleLength(8f);
                overlays.style.marginBottom = new StyleLength(4f);
                overlays.style.fontSize = new StyleLength(13f);
                if (!_rows) overlays.style.width = new StyleLength(240f);
                row.Add(overlays);
            }
            Toggle(Plugin.AutoOpenPanel, "recap.set.autoopen");
            Toggle(Plugin.MidSeasonPopup, "recap.set.midseason");
            Toggle(Plugin.MonthPopup, "recap.set.month");
            Toggle(Plugin.AchievementToasts, "toast.toggle", () => { if (!Plugin.AchievementToasts.Value) HideToast(); });
            Toggle(Plugin.RecapAutoInstall, "recap.set.autoupdate");
            Toggle(Plugin.PanelArt, "recap.set.art", () => { try { if (_model != null) Render(_model, _pageIndex); } catch (Exception) { } });   // mg-art-v1

            // set-tabs-v1 (jacob 12-12 settings tidy): the switches come first, then 이번에 바뀐 것 · 자주 묻는 질문 · 오류 신고.
            Link("recap.set.notes", () => UpdateNotice.Page);
            Link("recap.set.faq", () => "https://github.com/" + UpdateNotice.Repository + "/blob/main/FAQ.md");
            Link("recap.set.bug", () =>
            {
                string file = Diagnostics.Bundle("");   // the same zip as 야고비's 🐞 button: logs + settings, no save files
                if (file != null) TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "/select,\"" + file + "\""), "explorer");
                return "https://github.com/" + UpdateNotice.Repository + "/issues/new/choose";
            });

            var hint = Text(strings.Get(Plugin.Overlays ? "recap.set.hint.ov" : "recap.set.hint"), 14f, NoticeColor);
            hint.style.marginTop = new StyleLength(2f);
            Try(() => hint.style.width = new StyleLength(Length.Percent(100f)));
            row.Add(hint);
            string numline = NumlineRecap(_model);
            if (numline != null)
            {
                var shirt = Text(numline, 14f, TextColor);
                shirt.style.marginTop = new StyleLength(4f);
                Try(() => shirt.style.width = new StyleLength(Length.Percent(100f)));
                row.Add(shirt);
            }
            return row;
        }

        // numline-v1. Read only the already prepared report DTO. Accept the
        // squad on the model or a season snapshot; omit the row if neither has it.
        private static string NumlineRecap(object model)
        {
            object Read(object dto, string name)
            {
                if (dto == null) return null;
                const System.Reflection.BindingFlags flags = System.Reflection.BindingFlags.Instance
                    | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.IgnoreCase;
                var type = dto.GetType();
                var prop = type.GetProperty(name, flags);
                if (prop != null && prop.CanRead && prop.GetIndexParameters().Length == 0)
                    return prop.GetValue(dto);
                return type.GetField(name, flags)?.GetValue(dto);
            }
            object Squad(object dto) => Read(dto, "Squad") ?? Read(dto, "Players");

            try
            {
                var rows = (Squad(model) ?? Squad(Read(model, "Snapshot")) ?? Squad(Read(model, "Data"))) as System.Collections.IEnumerable;
                if (rows == null || rows is string) return null;
                int number = 0, apps = -1, goals = 0, seen = 0;
                string name = null;
                foreach (object p in rows)
                {
                    if (++seen > 128) break;
                    if (!int.TryParse(Convert.ToString(Read(p, "Number") ?? Read(p, "ShirtNumber") ?? Read(p, "SquadNumber")), out int n)
                        || n < 1 || n > 99 || (number == 10 && n != 10)) continue;
                    if (!int.TryParse(Convert.ToString(Read(p, "Apps") ?? Read(p, "Appearances")), out int a) || a < 0
                        || !int.TryParse(Convert.ToString(Read(p, "Goals")), out int g) || g < 0) continue;
                    string who = Read(p, "Name") as string;
                    if (string.IsNullOrWhiteSpace(who) || ((n != 10 || number == 10) && a <= apps)) continue;
                    name = who.Trim().Replace('<', '〈').Replace('>', '〉').Replace('\r', ' ').Replace('\n', ' ');
                    number = n;
                    apps = a;
                    goals = g;
                }
                return name == null ? null : $"올해의 {number}번: {name} · {goals}골";
            }
            catch (Exception) { return null; } // Earlier report formats may not carry squad numbers.
        }

        // Kept for the legacy host only. The standalone recap has no full-app link.
        private void LegacyFullLink(VisualElement row, Strings strings)
        {
            // Back to the whole of 야고비: the setup program on this PC (installed with 야고비 설치·관리), else the
            // download page. Both start outside the game, so Steam does not count them as part of FM27.
            var full = MakeButton(strings.Get("recap.set.full"), TabBg, OpenFullYagobi);
            full.style.marginRight = new StyleLength(8f);
            full.style.marginBottom = new StyleLength(4f);
            full.style.fontSize = new StyleLength(13f);
            full.style.color = new StyleColor(AccentColor);
            if (!_rows) full.style.width = new StyleLength(240f);
            row.Add(full);
        }

        private static void OpenFullYagobi()
        {
            try
            {
                string manager = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "Programs", "Yagobi", "Yagobi-Setup.exe");
                if (System.IO.File.Exists(manager) && UpdateInstaller.RunOutside(manager, "--edition basic", "Yagobi-full")) return;
                string page = UpdateNotice.Page;
                if (!UpdateInstaller.LaunchOutside(page, System.IO.Path.GetTempPath())) Application.OpenURL(page);
            }
            catch (Exception e) { Plugin.L.LogWarning("Could not open 야고비 설치·관리: " + e.Message); }
        }
    }
}
