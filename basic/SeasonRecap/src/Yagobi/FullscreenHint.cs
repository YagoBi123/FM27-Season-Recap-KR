using System;
using System.Globalization;
using System.IO;
using Microsoft.Win32;

namespace Yagobi
{
    /// <summary>fs-hint-v1 (6.1): FM27's own "전체화면" is a borderless window (Unity FullScreenWindow = 1), so the panels
    /// 야고비 draws on the game show. A launch option or an edited registry can put FM into exclusive fullscreen (0); then
    /// Windows draws no other window over the game and the fan chat / 비서 / top board stay hidden. When the dashboard
    /// connects, the mode is read once (one registry read, no game access) and, at most once a week, a quiet 🔔 알림함 line
    /// says how to change it. No pop-up, no toast.</summary>
    internal sealed partial class MainForm
    {
        private bool _fsChecked;

        private void FsHintOnce()
        {
            if (_fsChecked) return;
            _fsChecked = true;
            try
            {
                if (FmFullscreenMode() != 0) return;
                string stamp = Path.Combine(Settings.Folder, "fs-hint.txt");
                if (File.Exists(stamp) && DateTime.TryParse(File.ReadAllText(stamp).Trim(), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var last)
                    && DateTime.UtcNow - last < TimeSpan.FromDays(7)) return;
                File.WriteAllText(stamp, DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture));
                YLog.Write("[알림] FM27이 배타적 전체 화면이라 FM 위 패널이 가려질 수 있어요 (안내 1회)");
                if (_web != null && _web.CoreWebView2 != null)
                    _web.CoreWebView2.ExecuteScriptAsync("window.YG&&YG.onNote&&YG.onNote('🖥️','FM 위 패널이 가려질 수 있어요','FM27이 \\'배타적 전체 화면\\'으로 켜져 있어요. 이때는 경기 중 팬 채팅 · 비서 자막 · 위쪽 정보창이 게임에 가려져요. FM 설정의 화면 모드를 \\'전체화면\\'이나 \\'창 모드\\'로 다시 고르고, 실행 옵션에 -window-mode exclusive가 있으면 지워 주세요.','')");
            }
            catch (Exception e) { YLog.Write("[알림] 화면 모드 확인 실패: " + e.Message); }
        }

        /// <summary>Unity's saved "Screenmanager Fullscreen mode" for FM27 (0 exclusive, 1 borderless, 2 maximized, 3 window),
        /// or -1 when it can't be read. Unity keys the value name with a hash suffix, so every value with that prefix counts.</summary>
        internal static int FmFullscreenMode()
        {
            try
            {
                using (var si = Registry.CurrentUser.OpenSubKey(@"Software\Sports Interactive"))
                {
                    if (si == null) return -1;
                    foreach (var name in si.GetSubKeyNames())
                    {
                        if (name.IndexOf("27", StringComparison.Ordinal) < 0) continue;
                        using (var k = si.OpenSubKey(name))
                        {
                            if (k == null) continue;
                            foreach (var v in k.GetValueNames())
                                if (v.StartsWith("Screenmanager Fullscreen mode", StringComparison.OrdinalIgnoreCase) && !v.StartsWith("Screenmanager Fullscreen mode Default", StringComparison.OrdinalIgnoreCase)
                                    && k.GetValue(v) is int mode) return mode;
                        }
                    }
                }
            }
            catch (Exception) { }
            return -1;
        }
    }
}
