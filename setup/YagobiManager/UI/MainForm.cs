using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using YagobiManager.Core;
using YagobiManager.Engine;

namespace YagobiManager.UI
{
    /// <summary>
    /// 야고비 설치·관리: one window for the first install (점검 → 판 고르기 → 설치 → 완료) and, once installed,
    /// the management screen (update, repair, edition switch, report, uninstall, going back to an earlier version).
    /// </summary>
    internal sealed partial class MainForm : Form
    {
        // Logical (96 dpi) layout; S() scales.
        private const int W = 960, H = 640, Side = 210, Pad = 28;
        private readonly float _s;
        private readonly Panel _side = new Panel();
        private readonly Panel _main = new Panel();
        private readonly Timer _poll = new Timer { Interval = 200 };

        internal GameState State;
        internal Edition Chosen = Edition.Basic;
        internal bool DesktopShortcut = true;
        internal bool ReplaceLoader = true;
        internal string PickedLogoFolder;
        internal string PickedFaceFolder;   // face-dir-v1
        internal InstallJob Job;
        internal string Action = "설치";
        internal UpdateCheck Online;
        internal bool Checking;
        internal List<HistoryEntry> Past = new List<HistoryEntry>();
        internal List<string> UninstallNotes;
        private Action _onTick;

        public MainForm()
        {
            AutoScaleMode = AutoScaleMode.None;
            _s = DeviceDpi / 96f;
            Text = "야고비 설치";
            BackColor = Theme.Bg;
            ForeColor = Theme.Text;
            Font = Theme.F(9.5f);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(S(W), S(H));
            // A screen too small for the window (e.g. 1366×768 at 125%): fit it and let the window scroll.
            try
            {
                var area = Screen.PrimaryScreen.WorkingArea;
                int frameW = Width - ClientSize.Width, frameH = Height - ClientSize.Height;
                if (Height > area.Height || Width > area.Width)
                {
                    AutoScroll = true;
                    ClientSize = new Size(Math.Min(ClientSize.Width, area.Width - frameW), Math.Min(ClientSize.Height, area.Height - frameH));
                }
            }
            catch (Exception) { }
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (Exception) { }
            _side.SetBounds(0, 0, S(Side), S(H));
            _side.BackColor = Theme.Surface;
            _side.Paint += (s, e) => { using (var p = new Pen(Theme.Border)) e.Graphics.DrawLine(p, _side.Width - 1, 0, _side.Width - 1, _side.Height); };
            _main.SetBounds(S(Side), 0, S(W - Side), S(H));
            _main.BackColor = Theme.Bg;
            Controls.Add(_main);
            Controls.Add(_side);
            _poll.Tick += (s, e) => { try { _onTick?.Invoke(); } catch (Exception) { } };
            _poll.Start();
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try { int on = 1; DwmSetWindowAttribute(Handle, 20, ref on, 4); } catch (Exception) { }
        }

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

        /// <summary>Runs the screen's periodic update once (for the --shots pictures).</summary>
        internal void Tick() { try { _onTick?.Invoke(); } catch (Exception) { } }

        internal int S(int v) { return (int)Math.Round(v * _s); }
        private int ContentW { get { return W - Side - Pad * 2; } }

        // ───────────────────────── building blocks ─────────────────────────

        /// <summary>Which screen is showing ("manage", "uninstall", ...): late answers redraw only their own screen.</summary>
        private string _screen;

        private void Clear(string title, string screen = null)
        {
            _screen = screen;
            _onTick = null;
            Text = title;
            _main.SuspendLayout();
            foreach (Control c in _main.Controls.Cast<Control>().ToList()) { _main.Controls.Remove(c); c.Dispose(); }
            _main.ResumeLayout();
        }

        internal Label L(Control parent, string text, int x, int y, int w, Font font, Color color, bool wrap = false, ContentAlignment align = ContentAlignment.TopLeft)
        {
            var l = new Label { Text = text, Font = font, ForeColor = color, UseMnemonic = false, TextAlign = align, BackColor = parent is Card c ? c.Fill : parent.BackColor };
            if (wrap)
            {
                l.AutoSize = true;
                l.MaximumSize = new Size(S(w), 0);
            }
            else
            {
                l.AutoSize = false;
                l.AutoEllipsis = true;
                l.Size = new Size(S(w), TextRenderer.MeasureText("가Ag", font).Height + S(2));
            }
            l.Location = new Point(S(x), S(y));
            parent.Controls.Add(l);
            return l;
        }

        internal Card C(Control parent, int x, int y, int w, int h, Color? fill = null, Color? edge = null)
        {
            var c = new Card();
            if (fill.HasValue) c.Fill = fill.Value;
            if (edge.HasValue) c.Edge = edge.Value;
            c.BackColor = parent is Card p ? p.Fill : parent.BackColor;
            c.SetBounds(S(x), S(y), S(w), S(h));
            parent.Controls.Add(c);
            return c;
        }

        internal Btn B(Control parent, string text, BtnKind kind, int x, int y, int w, int h, Action click)
        {
            var b = new Btn { Text = text, Kind = kind };
            b.SetBounds(S(x), S(y), S(w), S(h));
            if (click != null) b.Click += (s, e) => { if (b.Enabled) click(); };
            parent.Controls.Add(b);
            return b;
        }

        /// <summary>A chip whose right edge is at <paramref name="right"/>.</summary>
        internal Chip Ch(Control parent, string text, Tone tone, int right, int y)
        {
            var c = new Chip { Text = text, Tone = tone };
            parent.Controls.Add(c);
            c.Fit();
            c.Location = new Point(S(right) - c.Width, S(y));
            return c;
        }

        private CheckBox Check(Control parent, string text, bool value, int x, int y, int w, Action<bool> changed)
        {
            var c = new CheckBox
            {
                Text = text, Checked = value, ForeColor = Theme.Text2, Font = Theme.F(9.5f), FlatStyle = FlatStyle.Flat,
                AutoSize = false, UseMnemonic = false, BackColor = parent is Card k ? k.Fill : parent.BackColor,
            };
            c.FlatAppearance.BorderColor = Theme.Border2;
            c.FlatAppearance.CheckedBackColor = Theme.Accent;
            c.SetBounds(S(x), S(y), S(w), S(24));
            c.CheckedChanged += (s, e) => changed?.Invoke(c.Checked);
            parent.Controls.Add(c);
            return c;
        }

        private RadioButton Radio(Control parent, string text, bool value, int x, int y, int w, Action changed)
        {
            var r = new RadioButton
            {
                Text = text, Checked = value, ForeColor = Theme.Text, Font = Theme.F(10f), FlatStyle = FlatStyle.Flat,
                AutoSize = false, UseMnemonic = false, BackColor = parent is Card k ? k.Fill : parent.BackColor,
            };
            r.FlatAppearance.BorderColor = Theme.Border2;
            r.FlatAppearance.CheckedBackColor = Theme.Accent;
            r.SetBounds(S(x), S(y), S(w), S(26));
            r.CheckedChanged += (s, e) => { if (r.Checked) changed?.Invoke(); };
            parent.Controls.Add(r);
            return r;
        }

        private void Heading(string title, string sub, int y = 26)
        {
            L(_main, title, Pad, y, ContentW, Theme.F(15f, true), Theme.Text);
            if (sub != null) L(_main, sub, Pad, y + 34, ContentW, Theme.F(9.5f), Theme.Text2, true);
        }

        /// <summary>A row card: grey label on the left, value text, a chip on the right.</summary>
        private Card Row(int y, string label, string value, string chip, Tone tone, bool mono = false, int h = 46)
        {
            var c = C(_main, Pad, y, ContentW, h);
            L(c, label, 14, (h - 18) / 2, 120, Theme.F(9f), Theme.Text3);
            if (value != null) L(c, value, 136, (h - 20) / 2, ContentW - 136 - 14 - (chip == null ? 0 : 230), mono ? Theme.Mono(9f) : Theme.F(9.5f, true), mono ? Theme.Text2 : Theme.Text);
            if (chip != null) Ch(c, chip, tone, ContentW - 12, (h - 22) / 2);
            return c;
        }

        // ───────────────────────── sidebar ─────────────────────────

        private static readonly string[] Wizard = { "점검", "판 고르기", "설치", "완료" };

        /// <summary>The setup flow's step list in the sidebar; <paramref name="at"/> is 0-based, -1 for the manager.</summary>
        private void SideSteps(int at, string chosenNote = null)
        {
            foreach (Control c in _side.Controls.Cast<Control>().ToList()) { _side.Controls.Remove(c); c.Dispose(); }
            // Logo
            var logo = new LogoMark();
            logo.SetBounds(S(20), S(22), S(30), S(30));
            _side.Controls.Add(logo);
            L(_side, "야고비", 58, 20, 140, Theme.F(12f, true), Theme.Text);
            L(_side, at < 0 ? "설치 · 관리" : "설치", 58, 41, 140, Theme.F(8.5f), Theme.Text3);
            if (at >= 0)
            {
                for (int i = 0; i < Wizard.Length; i++)
                {
                    var row = new WizardStep { Number = i + 1, Title = Wizard[i] + (i == 1 && at > 1 && chosenNote != null ? " · " + chosenNote : ""), State = i < at ? 2 : i == at ? 1 : 0 };
                    row.SetBounds(S(12), S(84 + i * 42), S(Side - 24), S(36));
                    _side.Controls.Add(row);
                }
            }
            else
            {
                var rows = new[] { "상태 · 업데이트", "복구", "판 바꾸기", "문제 보고", "제거" };
                var tips = new[] { "버전 확인과 새 버전 받기", "빠진 파일 다시 넣기", "다섯 가지 중에서 고르기", "기록 묶어 보내기", "야고비 지우기" };
                for (int i = 0; i < rows.Length; i++)
                {
                    L(_side, rows[i], 22, 86 + i * 40, Side - 40, Theme.F(9.5f, i == 0), i == 0 ? Theme.Text : Theme.Text2);
                    L(_side, tips[i], 22, 104 + i * 40, Side - 40, Theme.F(8f), Theme.Text3);
                }
            }
            string ver = "설치 프로그램 v" + Releases.Show(Payload.Version);
            L(_side, ver, 20, H - 92, Side - 34, Theme.F(8.5f), Theme.Text3);
            L(_side, "무료 비상업 팬 프로젝트", 20, H - 72, Side - 34, Theme.F(8.5f), Theme.Text3);
            var about = B(_side, "알림 · 면책 고지", BtnKind.Link, 20, H - 52, Side - 34, 22, ShowAbout);
            about.Font = Theme.F(8.5f);
        }

        // ───────────────────────── ① 점검 ─────────────────────────

        internal void ShowCheck()
        {
            Clear("야고비 설치");
            SideSteps(0);
            var st = State;
            bool ok = st.GameProblem == null;
            Heading(ok ? "PC를 점검했어요" : "FM27 게임 폴더를 골라 주세요",
                ok ? "고칠 게 있으면 설치할 때 같이 처리해요. 따로 할 일은 없어요." : "Steam: 라이브러리에서 FM27 오른쪽 클릭 → 관리 → 로컬 파일 보기. 게임패스: X:\\XboxGames\\Football Manager 27\\Content (fm.exe가 있는 곳).");
            int y = 98;
            var game = C(_main, Pad, y, ContentW, 66, null, ok ? (Color?)null : Theme.Soft(Theme.Bad, 120));
            L(game, "FM27 게임 폴더", 14, 10, 200, Theme.F(9f), Theme.Text3);
            if (ok) Ch(game, st.FoundBySteam ? "✓ Steam에서 찾음" : st.FoundByXbox ? "✓ 게임패스에서 찾음" : "✓ FM27 폴더", Tone.Good, ContentW - 12, 8);
            else Ch(game, "! " + st.GameProblem, Tone.Bad, ContentW - 12, 8);
            L(game, st.GameDir ?? "찾지 못했어요", 14, 36, ContentW - 140, Theme.Mono(9f), Theme.Text2);
            B(game, "폴더 바꾸기", BtnKind.Secondary, ContentW - 104, 33, 92, 26, PickGameFolder).Font = Theme.F(8.5f, true);
            y += 76;
            if (ok)
            {
                if (!st.LoaderInstalled) Row(y, "모드 로더", "BepInEx 없음", "설치할 때 be." + Game.ShippedLoaderBuild + "을 넣어요", Tone.Info);
                else if (st.LoaderTooOld) Row(y, "모드 로더", "BepInEx be." + st.LoaderBuild, "! 오래됨 → be." + Game.ShippedLoaderBuild + "로 교체 (백업)", Tone.Warn);
                else Row(y, "모드 로더", "BepInEx " + (st.LoaderBuild > 0 ? "be." + st.LoaderBuild : "설치됨"), "✓ 그대로 사용", Tone.Good);
                y += 54;
                if (st.OtherMods.Count == 0) Row(y, "다른 모드", "없음", null, Tone.Muted);
                else Row(y, "다른 모드", st.OtherMods.Count + "개 · " + string.Join(", ", st.OtherMods.Take(4)) + (st.OtherMods.Count > 4 ? " …" : ""), "그대로 둬요", Tone.Good);
                y += 54;
                var logo = Row(y, "로고 팩", st.LogoFolder != null ? ShortPath(st.LogoFolder) + " · " + st.LogoCount.ToString("N0") + "개" : "찾지 못함 (없어도 돼요)",
                    st.LogoFolder != null || PickedLogoFolder != null ? "✓ 자동 연결" : "기본 엠블럼 사용", st.LogoFolder != null ? Tone.Good : Tone.Muted);
                if (PickedLogoFolder != null) logo.Controls.OfType<Label>().Skip(1).First().Text = ShortPath(PickedLogoFolder) + " (직접 고름)";
                y += 54;
                // face-dir-v1: the face pack row, same shape as the logo row.
                var face = Row(y, "얼굴 팩", st.FaceFolder != null ? ShortPath(st.FaceFolder) + " · " + st.FaceCount.ToString("N0") + "개" : "찾지 못함 (없어도 돼요)",
                    st.FaceFolder != null || PickedFaceFolder != null ? "✓ 자동 연결" : "이름 · 기록만 표시", st.FaceFolder != null ? Tone.Good : Tone.Muted);
                if (PickedFaceFolder != null) face.Controls.OfType<Label>().Skip(1).First().Text = ShortPath(PickedFaceFolder) + " (직접 고름)";
                y += 54;
                Row(y, "FM27", st.GameRunning ? "켜져 있음" : "꺼져 있음", st.GameRunning ? "설치 중 끄라고 알려 드려요" : "✓ 바로 설치 가능", st.GameRunning ? Tone.Warn : Tone.Good);
                y += 54;
                Row(y, "빌드 도구", st.SdkCached ? ".NET SDK 준비됨" : "처음 한 번 약 300MB 받아요", st.SdkCached ? "✓ 준비됨" : "인터넷 속도에 따라 수 분", st.SdkCached ? Tone.Good : Tone.Info);
                y += 54;
            }
            L(_main, "로고·얼굴 사진은 들어 있지 않아요. 내 PC에 있는 그래픽 팩만 읽어요.", Pad, H - 58, ContentW - 140, Theme.F(8.5f), Theme.Text3);
            var next = B(_main, "다음", BtnKind.Primary, W - Side - Pad - 110, H - 66, 110, 38, () => ShowEdition());
            next.Enabled = ok;
            var logoPick = B(_main, "로고 팩 폴더 고르기", BtnKind.Link, Pad, H - 82, 160, 20, PickLogoFolder);
            logoPick.Font = Theme.F(8.5f);
            logoPick.Visible = ok;
            var facePick = B(_main, "얼굴 팩 폴더 고르기", BtnKind.Link, Pad + 170, H - 82, 160, 20, PickFaceFolder);
            facePick.Font = Theme.F(8.5f);
            facePick.Visible = ok;
        }

        private static string ShortPath(string path)
        {
            try
            {
                string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
                if (path.StartsWith(docs, StringComparison.OrdinalIgnoreCase)) return "문서" + path.Substring(docs.Length);
            }
            catch (Exception) { }
            return path;
        }

        private void PickGameFolder()
        {
            using (var d = new FolderBrowserDialog { Description = "FM27의 fm.exe가 들어 있는 게임 폴더를 고르세요.", ShowNewFolderButton = false })
            {
                if (State?.GameDir != null && Directory.Exists(State.GameDir)) d.SelectedPath = State.GameDir;
                if (d.ShowDialog(this) != DialogResult.OK) return;
                State = Game.Inspect(d.SelectedPath);
                if (_managing) ShowManage(); else ShowCheck();
            }
        }

        private void PickLogoFolder()
        {
            using (var d = new FolderBrowserDialog { Description = "로고 팩 폴더(예: 문서\\Sports Interactive\\Football Manager 27\\graphics\\logos)를 고르세요.", ShowNewFolderButton = false })
            {
                if (d.ShowDialog(this) != DialogResult.OK) return;
                PickedLogoFolder = d.SelectedPath;
                State.LogoFolder = d.SelectedPath;
                State.LogoCount = Game.CountPictures(d.SelectedPath, 200000);
                ShowCheck();
            }
        }

        private void PickFaceFolder()
        {
            using (var d = new FolderBrowserDialog { Description = "선수 얼굴 팩 폴더(예: D:\\FM 그래픽\\faces)를 고르세요. 안쪽 폴더도 전부 읽어요.", ShowNewFolderButton = false })
            {
                if (d.ShowDialog(this) != DialogResult.OK) return;
                PickedFaceFolder = d.SelectedPath;
                State.FaceFolder = d.SelectedPath;
                State.FaceCount = Game.CountPictures(d.SelectedPath, 200000);
                ShowCheck();
            }
        }

        // ───────────────────────── ② 판 고르기 ─────────────────────────

        private bool _choicesShown;

        internal void ShowEdition(bool switching = false)
        {
            Clear("야고비 설치", "edition");
            _choicesShown = true;
            if (switching) DesktopShortcut = Settings.DesktopShortcut;
            if (switching && State.LoaderTooOld) ReplaceLoader = Settings.ReplaceLoader;
            SideSteps(1);
            Heading(switching ? "판을 바꿀까요?" : "어떤 판으로 설치할까요?", "나중에 「야고비 설치·관리」에서 언제든 바꿀 수 있어요. 세이브와 기록은 그대로예요.");
            int tw = (ContentW - 14) / 2;
            Btn basic = null, ai = null, both = null, overlay = null, recap = null;
            CheckBox desk = null;
            Label optLabel = null;
            Action pick = () =>
            {
                basic.Selected = Chosen == Edition.Basic; ai.Selected = Chosen == Edition.Ai; recap.Selected = Chosen == Edition.Recap;
                both.Selected = Chosen == Edition.RecapOverlay; overlay.Selected = Chosen == Edition.Overlay;
                basic.Invalidate(); ai.Invalidate(); recap.Invalidate(); both.Invalidate(); overlay.Invalidate();
                // recap-v1: 결산만 has no program, so no desktop icon to make
                // (hidden rather than greyed out: a disabled box read as broken in the look check)
                if (desk != null) desk.Visible = !Editions.Light(Chosen);
                if (optLabel != null) optLabel.Visible = !Editions.Light(Chosen) || State.LoaderTooOld;
            };
            basic = B(_main, "기본판  ·  추천", BtnKind.Tile, Pad, 100, tw, 150, () => { Chosen = Edition.Basic; pick(); });
            basic.Sub = "AI 없이 바로 써요.\n\n• 실시간 대시보드 · 경기 중 화면\n• 시즌 결산 17페이지 · 카드 · 업적\n• 스카우팅 · 유소년 · 기록실\n\nv" + Releases.Show(Payload.EditionVersion(Edition.Basic));
            ai = B(_main, "AI판", BtnKind.Tile, Pad + tw + 14, 100, tw, 150, () => { Chosen = Edition.Ai; pick(); });
            ai.Sub = "기본판 전부 + 내가 쓰는 AI를 연결해요.\n\n• 비서와 데이터 근거 대화\n• 팬 게시판 · 기자회견 · 칼럼 새로 쓰기\n• AI 키는 내 PC에만 저장\n\nv" + Releases.Show(Payload.EditionVersion(Edition.Ai));
            // recap-v1 (jacob 12-06 "설치할 때 게임 안 시즌 결산만"): the first 시즌 결산 idea — only the review inside FM27
            // jacob 12-23 "설치 때 고르기": the kinds that live inside FM27 only stand in one row
            int tw3 = (ContentW - 28) / 3;
            both = B(_main, "시즌 결산 + 오버레이", BtnKind.Tile, Pad, 260, tw3, 82, () => { Chosen = Edition.RecapOverlay; pick(); });
            both.Sub = "야고비 프로그램 없이\n게임 안에서 결산과 정보판을 봐요";
            overlay = B(_main, "오버레이만", BtnKind.Tile, Pad + tw3 + 14, 260, tw3, 82, () => { Chosen = Edition.Overlay; pick(); });
            overlay.Sub = "정보판 · 골 카드 · 비서\n정보판 하나만 켤 수도 있어요";
            recap = B(_main, "시즌 결산만", BtnKind.Tile, Pad + 2 * (tw3 + 14), 260, tw3, 82, () => { Chosen = Edition.Recap; pick(); });
            recap.Sub = "가장 가벼워요\n경기 중에는 아무것도 안 나와요";
            int y = 356;
            optLabel = L(_main, "설치 옵션", Pad, y, 200, Theme.F(9f, true), Theme.Text2);
            y += 26;
            desk = Check(_main, "바탕화면에 Yagobi 바로가기 만들기", DesktopShortcut, Pad, y, ContentW, v => DesktopShortcut = v);
            pick();
            y += 28;
            if (State.LoaderTooOld)
            {
                Check(_main, "오래된 BepInEx(be." + State.LoaderBuild + ")를 be." + Game.ShippedLoaderBuild + "로 바꾸기 · 예전 것은 BepInEx\\backup 폴더에 보관", ReplaceLoader, Pad, y, ContentW, v => ReplaceLoader = v);
                y += 28;
                L(_main, "끄면 야고비가 게임 정보를 읽지 못할 수 있어요.", Pad + 20, y, ContentW, Theme.F(8.5f), Theme.Text3);
                y += 26;
            }
            var info = C(_main, Pad, Math.Max(y + 8, H - 170), ContentW, 72, Theme.Soft(Theme.Info, 22), Theme.Soft(Theme.Info, 70));
            L(info, "설치할 때 일어나는 일", 14, 10, 300, Theme.F(9f, true), Theme.Info);
            L(info, State.InteropReady
                    ? "FM27이 꺼져 있어야 게임 안 모드 파일을 바꿀 수 있어요. 켜져 있으면 끌 때까지 기다렸다가 이어서 설치해요."
                    : "처음 설치할 때 FM27이 한 번 저절로 켜져요(1~3분). 메인 메뉴가 나오면 게임을 끄면 이어서 설치해요.",
                14, 32, ContentW - 28, Theme.F(9f), Theme.Text2, true);
            B(_main, "이전", BtnKind.Secondary, Pad, H - 66, 90, 38, () => { if (_managing) ShowManage(); else ShowCheck(); });
            B(_main, switching ? "판 바꾸기" : "설치 시작", BtnKind.Primary, W - Side - Pad - 130, H - 66, 130, 38, () => { if (switching) SwitchOrRepair("판 바꾸기"); else StartInstall(Action); });
        }

        // ───────────────────────── ③ 설치 진행 ─────────────────────────

        internal void StartInstall(string action)
        {
            if (!Payload.Complete && !Program.Shots)
            {
                MessageBox.Show(this, "이 설치 프로그램에는 설치할 파일이 들어 있지 않아요(개발용 빌드).\n릴리스 페이지에서 Yagobi-Setup을 받아 주세요.", "야고비", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            Action = action;
            RemoveLeftovers = false;
            if (_choicesShown)
            {
                // The person saw the options (first install, edition switch): keep them for repairs and updates.
                Settings.DesktopShortcut = DesktopShortcut;
                if (State.LoaderTooOld) Settings.ReplaceLoader = ReplaceLoader;
            }
            else
            {
                // Repair, update, going back: no options screen, so use what was chosen before. A desktop icon the
                // person deleted is not brought back.
                ReplaceLoader = Settings.ReplaceLoader;
                DesktopShortcut = Settings.DesktopShortcut && (action == "판 바꾸기" || File.Exists(Path.Combine(Shell.Desktop, "Yagobi.lnk")));   // 판 바꾸기 without the options screen = handed over from an older program (mgr-fresh-v1)
            }
            Job = new InstallJob(new InstallOptions
            {
                Edition = Chosen, GameDir = State.GameDir, ReplaceOldLoader = ReplaceLoader, DesktopShortcut = DesktopShortcut,
                Action = action, LogoFolder = PickedLogoFolder, FaceFolder = PickedFaceFolder,
            });
            ShowProgress();
            // Paint the progress screen before the work starts, so the window is never blank while the
            // payload is unpacked (a handover from an update starts here straight from Shown).
            Update();
            var job = Job;
            BeginInvoke((Action)(() => job.Start()));
        }

        internal void ShowProgress()
        {
            Clear("야고비 설치 중");
            SideSteps(2, History.Ko(Chosen));
            var job = Job;
            Heading(Action == "설치" ? "설치하고 있어요" : Action + " 중이에요", null);
            L(_main, History.Ko(Chosen) + " v" + Releases.Show(Payload.EditionVersion(Chosen)), Pad + 190, 31, 260, Theme.F(10f), Theme.Text3);
            var bar = new Bar();
            bar.SetBounds(S(Pad), S(70), S(ContentW), S(6));
            _main.Controls.Add(bar);
            var list = new StepList { Steps = job.Steps };
            list.SetBounds(S(Pad), S(90), S(ContentW), S(36 * job.Steps.Count));
            _main.Controls.Add(list);
            var log = new TextBox
            {
                Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical, BorderStyle = BorderStyle.None,
                BackColor = Theme.Surface, ForeColor = Theme.Text2, Font = Theme.Mono(8.5f), Visible = false, WordWrap = true,
            };
            log.SetBounds(S(Pad), S(90), S(ContentW), S(36 * job.Steps.Count));
            _main.Controls.Add(log);
            var lines = new List<string>();
            job.Line += line => { lock (lines) lines.Add(line); };

            int wy = 90 + 36 * job.Steps.Count + 14;
            var wait = C(_main, Pad, wy, ContentW, 74, Theme.Soft(Theme.Warn, 30), Theme.Soft(Theme.Warn, 100));
            var waitTitle = L(wait, "", 14, 10, ContentW - 190, Theme.F(10f, true), Theme.Text);
            var waitText = L(wait, "", 14, 34, ContentW - 190, Theme.F(9f), Theme.Text2, true);
            var waitBtn = B(wait, "", BtnKind.Secondary, ContentW - 164, 22, 150, 32, null);
            string waitKind = null;
            waitBtn.Click += (s, e) =>
            {
                if (waitKind == "firstrun-manual") { if (State != null && State.FoundBySteam) Shell.Open("steam://rungameid/" + Game.SteamAppId); else Shell.Open("msxbox://"); }
                else Shell.AskGameToClose();
            };
            wait.Visible = false;

            var toggle = B(_main, "자세한 기록 보기", BtnKind.Secondary, Pad, H - 66, 150, 38, null);
            toggle.Click += (s, e) => { log.Visible = !log.Visible; list.Visible = !log.Visible; toggle.Text = log.Visible ? "단계 보기" : "자세한 기록 보기"; };
            var cancel = B(_main, "멈추기", BtnKind.Secondary, W - Side - Pad - 100, H - 66, 100, 38, () =>
            {
                if (MessageBox.Show(this, "설치를 멈출까요? 지금까지 한 것은 그대로 두고, 다시 실행하면 이어서 설치해요.", "야고비", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes)
                    job.Cancel();
            });

            int shown = 0;
            _onTick = () =>
            {
                List<string> fresh;
                lock (lines) { fresh = lines.Skip(shown).ToList(); shown = lines.Count; }
                if (fresh.Count > 0) { log.AppendText(string.Join(Environment.NewLine, fresh) + Environment.NewLine); }
                list.Invalidate();
                var active = job.Steps.FirstOrDefault(x => x.State == StepState.Active);
                if (active != null && (active.Id == "sdk" || active.Id == "loader") && job.Percent > 0) bar.Value = job.Percent / 100.0;
                else
                {
                    double done = job.Steps.Count(x => x.State == StepState.Done || x.State == StepState.Skipped);
                    bar.Value = Math.Max(0.04, done / job.Steps.Count);
                }
                if (active != null && active.Id == "sdk" && job.Percent > 0) active.Detail = ".NET SDK 받는 중 " + job.Percent.ToString("0") + "%";
                string w = job.Waiting;
                if (w != waitKind)
                {
                    waitKind = w;
                    wait.Visible = w != null;
                    if (w == "game") { waitTitle.Text = "FM27이 켜져 있어요"; waitText.Text = "게임 안 모드 파일은 FM27을 끄면 바꿀 수 있어요. 끄는 순간 이어서 설치해요."; waitBtn.Text = "FM27 끄기 요청"; }
                    else if (w == "firstrun") { waitTitle.Text = "FM27이 처음 한 번 켜졌어요"; waitText.Text = "메인 메뉴가 나오면 게임을 꺼 주세요. 끄면 이어서 설치해요. 처음 설치할 때만 필요해요."; waitBtn.Text = "FM27 끄기 요청"; }
                    else if (w == "firstrun-manual") { bool xb = State != null && !State.FoundBySteam; waitTitle.Text = xb ? "Steam이나 Xbox 앱에서 FM27을 켜 주세요" : "Steam에서 FM27을 켜 주세요"; waitText.Text = "모드 로더가 처음 한 번 게임 파일을 읽어야 해요. 메인 메뉴가 나오면 게임을 끄면 이어서 설치해요."; waitBtn.Text = xb ? "Xbox 앱 열기" : "Steam으로 FM27 켜기"; }
                }
                cancel.Enabled = !job.Steps.Any(x => x.Id == "loader" && x.State == StepState.Active);
                if (job.Finished)
                {
                    _onTick = null;
                    if (job.Error == null) ShowDone(); else ShowFailed();
                }
            };
        }

        // ───────────────────────── ④ 완료 / 실패 ─────────────────────────

        internal void ShowDone()
        {
            Clear("야고비 설치 완료");
            SideSteps(3, History.Ko(Chosen));
            var mark = new BigMark { Good = true };
            mark.SetBounds(S(Pad), S(30), S(44), S(44));
            _main.Controls.Add(mark);
            L(_main, Action == "설치" ? "설치를 마쳤어요" : Action + "을 마쳤어요", Pad + 58, 30, ContentW - 60, Theme.F(15f, true), Theme.Text);
            L(_main, History.Ko(Chosen) + " v" + Releases.Show(Payload.EditionVersion(Chosen)) + " · 세이브와 기록은 그대로예요.", Pad + 58, 60, ContentW - 60, Theme.F(9.5f), Theme.Text2);
            var steps = C(_main, Pad, 100, ContentW, 168);
            L(steps, "이제 이렇게 하면 돼요", 16, 12, 300, Theme.F(10f, true), Theme.Text);
            bool recapDone = Editions.Light(Chosen);
            var todo = Chosen == Edition.Overlay || Chosen == Edition.RecapOverlay ? new[]
            {
                new[] { "1", "FM27을 켜고 커리어를 불러오세요.", "오버레이가 게임과 함께 켜져요. 야고비 창은 따로 없어요." },
                new[] { "2", "경기를 시작하면 정보판이 나와요", "골이 들어가면 골 장면과 득점 카드가, 중요한 순간에는 비서가 나와요." },
                Chosen == Edition.Overlay
                    ? new[] { "3", "게임 안에서 Ctrl+F6", "오버레이 설정이 열려요. 정보판만 켜기 · 테마 · 골 장면 · 시간을 골라요." }
                    : new[] { "3", "게임 안에서 Ctrl+F6", "시즌 결산이 열려요. 오버레이 설정은 결산 창의 「⚙ 설정」 안에 있어요." },
            } : recapDone ? new[]
            {
                // recap-v1: 결산만 has no program window; everything happens inside FM27
                new[] { "1", "FM27을 켜고 커리어를 불러오세요.", "시즌 결산 모드가 게임과 함께 켜져요. 야고비 창은 따로 없어요." },
                new[] { "2", "게임 안에서 Ctrl+F6", "지금까지의 시즌 결산이 열려요. 언제든 볼 수 있어요." },
                new[] { "3", "시즌 끝과 시즌 중간에는 저절로 떠요", "결산 창 위쪽 「⚙ 설정」에서 자동으로 뜨기 · 자동 업데이트를 켜고 끌 수 있어요." },
            } : new[]
            {
                new[] { "1", "FM27을 켜고 커리어를 불러오세요.", "모드가 게임과 함께 켜져요." },
                new[] { "2", "바탕화면의 Yagobi를 여세요.", "게임과 자동으로 연결돼요. FM27이 켜지면 저절로 열리게 할 수도 있어요." },
                new[] { "3", "게임 안에서 Ctrl+F6", "시즌 결산이 열려요. 언제든 볼 수 있어요." },
            };
            for (int i = 0; i < todo.Length; i++)
            {
                var n = new Chip { Text = todo[i][0], Tone = Tone.Good };
                steps.Controls.Add(n);
                n.SetBounds(S(16), S(44 + i * 40), S(22), S(22));
                L(steps, todo[i][1], 48, 42 + i * 40, ContentW - 70, Theme.F(10f, true), Theme.Text);
                L(steps, todo[i][2], 48, 62 + i * 40, ContentW - 70, Theme.F(8.5f), Theme.Text3);
            }
            var where = C(_main, Pad, 280, ContentW, 84);
            L(where, "설치된 곳", 16, 12, 200, Theme.F(9f), Theme.Text3);
            L(where, (recapDone ? "관리    " : "야고비  ") + Shell.AppFolder, 16, 34, ContentW - 32, Theme.Mono(8.5f), Theme.Text2);
            L(where, "모드    " + Path.Combine(State.GameDir ?? "", "BepInEx", "plugins", Editions.PluginFolder(Chosen)), 16, 54, ContentW - 32, Theme.Mono(8.5f), Theme.Text2);
            var more = C(_main, Pad, 376, ContentW, 92, Theme.Soft(Theme.Info, 22), Theme.Soft(Theme.Info, 70));
            L(more, "업데이트 · 복구 · 판 바꾸기 · 제거", 16, 12, 400, Theme.F(9f, true), Theme.Info);
            L(more, recapDone
                ? "새 버전은 게임 안에서 알아서 받아 두고 FM27을 끄면 바뀌어요. 되돌리기 · 야고비 전부로 바꾸기 · 제거는 시작 메뉴의 「야고비 설치·관리」에서 해요."
                : "시작 메뉴의 「야고비 설치·관리」를 열면 돼요. 새 버전이 나오면 버튼 하나로 업데이트하고, 문제가 생기면 예전 버전으로 되돌릴 수 있어요.", 16, 36, ContentW - 32, Theme.F(9f), Theme.Text2, true);
            if (Chosen == Edition.Ai)
                B(_main, "AI 연결 도우미 열기", BtnKind.Secondary, Pad, H - 66, 170, 38, () =>
                {
                    string helper = Path.Combine(Shell.AppFolder, "package", "ai", "AI_연결_도우미.cmd");
                    if (File.Exists(helper)) Shell.Open(helper);
                });
            if (recapDone) B(_main, "닫기", BtnKind.Primary, W - Side - Pad - 120, H - 66, 120, 38, Close);
            else
            {
                B(_main, "닫기", BtnKind.Secondary, W - Side - Pad - 250, H - 66, 100, 38, Close);
                B(_main, "야고비 열기", BtnKind.Primary, W - Side - Pad - 140, H - 66, 140, 38, () => { _appOpened = true; Shell.StartOutside(Shell.AppExe); Close(); });
            }
        }

        internal void ShowFailed()
        {
            Clear("야고비 설치");
            SideSteps(2, History.Ko(Chosen));
            var mark = new BigMark { Good = false };
            mark.SetBounds(S(Pad), S(30), S(44), S(44));
            _main.Controls.Add(mark);
            bool stopped = Job != null && Job.Cancelled;
            L(_main, stopped ? "설치를 멈췄어요" : "설치를 끝내지 못했어요", Pad + 58, 30, ContentW - 60, Theme.F(15f, true), Theme.Text);
            L(_main, "게임과 세이브는 그대로예요. 다시 시도하면 이어서 설치해요.", Pad + 58, 60, ContentW - 60, Theme.F(9.5f), Theme.Text2);
            var box = C(_main, Pad, 100, ContentW, 120, Theme.Soft(Theme.Bad, 22), Theme.Soft(Theme.Bad, 90));
            L(box, "무엇이 문제였나요", 16, 12, 300, Theme.F(9f, true), Theme.Bad);
            L(box, Job?.Error ?? "알 수 없는 문제", 16, 36, ContentW - 32, Theme.F(10f), Theme.Text, true);
            var list = new StepList { Steps = Job?.Steps ?? new List<StepInfo>() };
            list.SetBounds(S(Pad), S(232), S(ContentW), S(36 * list.Steps.Count));
            _main.Controls.Add(list);
            B(_main, "기록 열기", BtnKind.Secondary, Pad, H - 66, 100, 38, () => { if (Job?.LogFile != null) Shell.Open(Job.LogFile); });
            B(_main, "문제 보고", BtnKind.Secondary, Pad + 110, H - 66, 100, 38, Report);
            B(_main, "다시 시도", BtnKind.Primary, W - Side - Pad - 120, H - 66, 120, 38, () => StartInstall(Action));
        }

        // ───────────────────────── 관리 화면 ─────────────────────────

        private bool _managing;

        internal void ShowManage()
        {
            _managing = true;
            Clear("야고비 설치·관리", "manage");
            SideSteps(-1);
            var st = State;
            Version installed = st.ModVersion;
            Edition ed = st.Edition != Edition.None ? st.Edition : Past.Select(p => p.Edition).FirstOrDefault();
            if (ed == Edition.None) ed = Edition.Basic;
            Chosen = ed;
            Version mine = Payload.EditionVersion(ed);
            Release online = Online?.Offered;
            Version onlineEd = online == null ? null : ed == Edition.Ai ? online.Version : Payload.BasicOf(online.Version);
            bool recapNow = Editions.Light(ed);

            L(_main, "지금 설치된 버전", Pad, 24, 200, Theme.F(9f), Theme.Text3);
            L(_main, installed == null ? (st.Edition == Edition.None ? "모드 없음" : "확인 못 함") : "v" + Releases.Show(installed), Pad, 42, 200, Theme.F(22f, true), Theme.Text);
            L(_main, History.Ko(st.Edition == Edition.None ? ed : st.Edition), Pad + 4, 86, 200, Theme.F(9f), Theme.Text3);

            // What to offer.
            string targetText = null; Action go = null; string goText; bool goOn = true;
            bool onlineNewer = onlineEd != null && (installed == null || onlineEd > installed) && (mine == null || onlineEd > mine);
            bool mineNewer = mine != null && (installed == null || mine > installed) && Payload.Complete;
            if (onlineNewer)
            {
                targetText = "v" + Releases.Show(onlineEd);
                var asset = online.SetupAsset;
                goText = asset != null ? "업데이트 (" + (asset.Size / 1048576.0).ToString("0.0") + " MB)" : "릴리스 페이지에서 받기";
                go = () => UpdateFromOnline(online);
            }
            else if (mineNewer)
            {
                targetText = "v" + Releases.Show(mine);
                goText = "업데이트";
                go = () => { Action = "업데이트"; StartInstall("업데이트"); };
            }
            else
            {
                goText = Checking ? "새 버전 확인 중…" : Online?.Error != null ? "확인 못 함" : "최신 버전이에요";
                goOn = false;
            }
            if (targetText != null)
            {
                L(_main, "→", Pad + 190, 48, 40, Theme.F(16f), Theme.Text3, false, ContentAlignment.TopCenter);
                L(_main, "새 버전", Pad + 236, 24, 160, Theme.F(9f), Theme.Text3);
                L(_main, targetText, Pad + 236, 42, 200, Theme.F(22f, true), Theme.Accent);
            }
            var main = B(_main, goText, goOn ? BtnKind.Primary : BtnKind.Secondary, W - Side - Pad - 190, 34, 190, 46, go);
            main.Font = Theme.F(10.5f, true);
            main.Enabled = goOn;
            if (Online?.Error != null && !Checking) L(_main, Online.Error, W - Side - Pad - 260, 86, 260, Theme.F(8.5f), Theme.Text3, false, ContentAlignment.TopRight);

            // Notes of the version on offer (or of this program's own).
            int y = 112;
            var notesRelease = onlineNewer ? online : null;
            var notes = Releases.Highlights(notesRelease?.Body ?? Payload.Notes, 4);
            var nc = C(_main, Pad, y, ContentW, 138);
            string notesTitle = "v" + Releases.Show(notesRelease?.Version ?? Payload.Version) + " 바뀐 점";
            L(nc, notesTitle, 16, 12, 300, Theme.F(10f, true), Theme.Text);
            if (notesRelease != null && notesRelease.Published > DateTime.MinValue)
                Ch(nc, notesRelease.Published.ToLocalTime().ToString("M월 d일"), Tone.Info, ContentW - 14, 10);
            if (notes.Count == 0) notes.Add("릴리스 노트를 불러오지 못했어요.");
            for (int i = 0; i < Math.Min(5, notes.Count); i++)
                L(nc, "•  " + notes[i], 18, 40 + i * 19, ContentW - 140, Theme.F(9f), Theme.Text2);
            var all = B(nc, "전체 보기 ›", BtnKind.Link, ContentW - 104, 106, 92, 22, () => Shell.Open(notesRelease?.Page ?? Releases.Page));
            all.Font = Theme.F(8.5f);
            y += 148;

            if (st.GameRunning)
            {
                var warn = C(_main, Pad, y, ContentW, 44, Theme.Soft(Theme.Warn, 30), Theme.Soft(Theme.Warn, 100));
                L(warn, "FM27이 켜져 있어요. 야고비 창은 바로 바뀌고, 게임 안 모드는 FM27을 끄면 이어서 바뀌어요.", 14, 12, ContentW - 28, Theme.F(9f), Theme.Text);
                y += 54;
            }

            // Tools
            int tw = (ContentW - 3 * 10) / 4;
            string[][] tiles =
            {
                new[] { "복구", mine != null && installed != null && mine < installed ? "v" + Releases.Show(installed) + "로 다시 넣기" : "같은 버전으로 다시 넣기" },
                new[] { "판 바꾸기", "야고비 전부 · 게임 안에서만" },
                new[] { "문제 보고", "기록 묶어 보내기" },
                new[] { "제거", "기록 남길지 고르기" },
            };
            Action[] actions =
            {
                () => SwitchOrRepair("복구"),
                () => { Chosen = recapNow ? ed : ed == Edition.Ai ? Edition.Basic : Edition.Ai; ShowEdition(true); },
                Report,
                ShowUninstall,
            };
            for (int i = 0; i < 4; i++)
            {
                var t = B(_main, tiles[i][0], BtnKind.Tile, Pad + i * (tw + 10), y, tw, 64, actions[i]);
                t.Sub = tiles[i][1];
                if (i < 2) t.Enabled = Payload.Complete && st.GameProblem == null;
            }
            y += 76;

            // History
            var hc = C(_main, Pad, y, ContentW, Math.Max(70, H - 70 - y - 10));
            L(hc, "설치 기록", 16, 10, 200, Theme.F(10f, true), Theme.Text);
            L(hc, "문제가 생기면 예전 버전으로 되돌릴 수 있어요", ContentW - 330, 12, 316, Theme.F(8.5f), Theme.Text3, false, ContentAlignment.TopRight);
            int hy = 36;
            if (Past.Count == 0) L(hc, "이 PC에서 아직 기록이 없어요 (예전 설치 프로그램으로 설치했어요).", 16, hy, ContentW - 32, Theme.F(9f), Theme.Text3);
            foreach (var p in Past.Take(Math.Max(1, (int)((hc.Height / _s - 40) / 24))))
            {
                L(hc, "v" + p.Version, 16, hy, 70, Theme.Mono(9f), Theme.Text2);
                L(hc, p.When.ToString("M월 d일 HH:mm") + " · " + p.Action + " · " + History.Ko(p.Edition), 92, hy, 300, Theme.F(9f), Theme.Text2);
                bool current = installed != null && Releases.ParseVersion(p.Version) == installed && p.Edition == st.Edition;
                if (current) Ch(hc, "지금 사용 중", Tone.Good, ContentW - 14, hy - 2);
                else if (p.SetupCopy != null)
                {
                    var entry = p;
                    var back = B(hc, "이 버전으로 되돌리기 ›", BtnKind.Link, ContentW - 170, hy - 2, 156, 22, () => GoBack(entry));
                    back.Font = Theme.F(8.5f);
                }
                hy += 24;
            }

            var prev = Check(_main, "미리 보기(Pre-release)도 확인", Settings.Previews, Pad, H - 58, 240, v => { Settings.Previews = v; CheckOnline(); });
            L(_main, "게임 폴더  " + (st.GameDir ?? "없음"), Pad + 250, H - 55, ContentW - 360, Theme.Mono(8f), Theme.Text3);
            var change = B(_main, "폴더 바꾸기", BtnKind.Link, W - Side - Pad - 90, H - 58, 90, 22, PickGameFolder);
            change.Font = Theme.F(8.5f);
        }

        internal void CheckOnline()
        {
            if (Program.Shots) return;
            Checking = true;
            if (_screen == "manage") ShowManage();
            Task.Run(() => Updates.CheckAsync(Settings.Previews)).ContinueWith(t =>
            {
                try
                {
                    BeginInvoke((Action)(() =>
                    {
                        Checking = false;
                        Online = t.Status == TaskStatus.RanToCompletion ? t.Result : new UpdateCheck { Error = "확인하지 못했어요" };
                        if (_screen == "manage" && Job == null) ShowManage();
                    }));
                }
                catch (Exception) { }
            });
        }

        /// <summary>mgr-fresh-v1 (PC check 12-24): 야고비 was updated from inside the app, so this program carries an older version than
        /// the one installed. 판 바꾸기 · 복구 would put the old version back: the newer setup program is fetched and does it instead.
        /// Without internet the person is told it goes down and decides.</summary>
        private async void SwitchOrRepair(string action)
        {
            Version mine = Payload.EditionVersion(Chosen), installed = State.ModVersion;
            if (!Releases.WouldGoDown(mine, installed)) { StartInstall(action); return; }
            Edition chosen = Chosen;
            if (_choicesShown)
            {
                Settings.DesktopShortcut = DesktopShortcut;
                if (State.LoaderTooOld) Settings.ReplaceLoader = ReplaceLoader;
            }
            Clear("야고비 설치·관리");
            Heading("새 설치 프로그램을 찾고 있어요", "지금 설치된 v" + Releases.Show(installed) + "에 맞는 것으로 이어서 할게요.");
            if (Releases.NotOlder(Online?.Offered, installed) == null) Online = await Updates.CheckAsync(Settings.Previews);
            if (IsDisposed) return;
            Chosen = chosen;
            var release = Releases.NotOlder(Online?.Offered, installed);
            if (release != null) { UpdateFromOnline(release, action); return; }
            if (MessageBox.Show(this, "새 설치 프로그램을 찾지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.\n\n이대로 하면 v" + Releases.Show(installed) + "에서 v" + Releases.Show(mine) + "로 내려가요. 그래도 할까요?", "야고비",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes) StartInstall(action);
            else ShowManage();
        }

        private async void UpdateFromOnline(Release release, string action = "업데이트")
        {
            if (release.SetupAsset == null) { Shell.Open(release.Page); return; }
            Clear("야고비 업데이트");
            Heading("새 설치 프로그램을 받고 있어요", "v" + Releases.Show(release.Version) + " · 다 받으면 새 설치 프로그램이 이어서 해요.");
            var bar = new Bar { Value = 0 };
            bar.SetBounds(S(Pad), S(110), S(ContentW), S(8));
            _main.Controls.Add(bar);
            var pct = L(_main, "0%", Pad, 126, 200, Theme.F(9f), Theme.Text3);
            try
            {
                string file = await Updates.DownloadSetupAsync(release, p => { try { BeginInvoke((Action)(() => { bar.Value = p / 100.0; pct.Text = p + "%"; })); } catch (Exception) { } });
                Process.Start(new ProcessStartInfo(file, "--install --edition " + Editions.Arg(Chosen) + " --action \"" + action + "\"") { UseShellExecute = true });
                Close();
            }
            catch (Exception e)
            {
                MessageBox.Show(this, "업데이트 파일을 받지 못했어요.\n" + e.Message, "야고비", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                ShowManage();
            }
        }

        private void GoBack(HistoryEntry entry)
        {
            if (MessageBox.Show(this, "v" + entry.Version + " (" + History.Ko(entry.Edition) + ")로 되돌릴까요?\n새 버전에서 만든 기록은 남지만, 예전 버전이 일부를 읽지 못할 수 있어요.", "야고비",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
            try
            {
                var left = State.ModVersion;   // go-back-v1: 야고비's automatic update leaves the version being left alone (the next one comes in)
                Process.Start(new ProcessStartInfo(entry.SetupCopy, "--install --edition " + Editions.Arg(entry.Edition) + " --action 되돌리기") { UseShellExecute = true });
                if (left != null && Releases.ParseVersion(entry.Version) < left) AutoUpdate.Skip(left.ToString(3));
                Close();
            }
            catch (Exception e) { MessageBox.Show(this, e.Message, "야고비"); }
        }

        // ───────────────────────── 문제 보고 ─────────────────────────

        internal void Report()
        {
            var b = new StringBuilder();
            b.AppendLine("### 야고비 문제 보고");
            b.AppendLine("- 설치 프로그램 v" + Releases.Show(Payload.Version));
            b.AppendLine("- 모드: " + History.Ko(State.Edition) + " v" + Releases.Show(State.ModVersion));
            b.AppendLine("- BepInEx: " + (State.LoaderBuild > 0 ? "be." + State.LoaderBuild : State.LoaderInstalled ? "설치됨" : "없음") + (State.InteropReady ? " · interop 있음" : " · interop 없음"));
            b.AppendLine("- 다른 모드: " + (State.OtherMods.Count == 0 ? "없음" : string.Join(", ", State.OtherMods)));
            b.AppendLine("- Windows: " + Environment.OSVersion.VersionString);
            b.AppendLine();
            b.AppendLine("무슨 일이 있었는지 여기에 적어 주세요:");
            b.AppendLine();
            foreach (var file in RecentLogs())
            {
                b.AppendLine("<details><summary>" + Path.GetFileName(file) + "</summary>");
                b.AppendLine();
                b.AppendLine("```");
                b.AppendLine(Tail(file, 80));
                b.AppendLine("```");
                b.AppendLine("</details>");
            }
            string text = Redact(b.ToString());
            try { Clipboard.SetText(text); } catch (Exception) { }
            MessageBox.Show(this, "문제 보고 내용을 복사했어요. (내 PC 사용자 이름은 가렸어요)\n열리는 GitHub 이슈 화면에 붙여 넣어 주세요.", "야고비", MessageBoxButtons.OK, MessageBoxIcon.Information);
            Shell.Open(Releases.Issues);
        }

        private static IEnumerable<string> RecentLogs()
        {
            var list = new List<string>();
            try { if (Directory.Exists(Shell.LogFolder)) list.AddRange(new DirectoryInfo(Shell.LogFolder).GetFiles("setup-*.log").OrderByDescending(f => f.LastWriteTimeUtc).Take(1).Select(f => f.FullName)); } catch (Exception) { }
            try
            {
                string logs = Path.Combine(Game.LocalAppData, "FM27-SeasonRecap", "logs");
                if (Directory.Exists(logs)) list.AddRange(new DirectoryInfo(logs).GetFiles("install-*.log").OrderByDescending(f => f.LastWriteTimeUtc).Take(1).Select(f => f.FullName));
            }
            catch (Exception) { }
            try { string y = Path.Combine(Game.LocalAppData, "Yagobi", "Yagobi.log"); if (File.Exists(y)) list.Add(y); } catch (Exception) { }
            return list;
        }

        private static string Tail(string file, int lines)
        {
            try
            {
                using (var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                using (var r = new StreamReader(fs, Encoding.UTF8))
                {
                    var all = r.ReadToEnd().Replace("\r", "").Split('\n');
                    return string.Join("\n", all.Skip(Math.Max(0, all.Length - lines)));
                }
            }
            catch (Exception e) { return "(읽지 못함: " + e.Message + ")"; }
        }

        private static string Redact(string text)
        {
            try
            {
                string user = Environment.UserName;
                string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                if (!string.IsNullOrEmpty(home)) text = text.Replace(home, "%USERPROFILE%");
                if (!string.IsNullOrEmpty(user) && user.Length > 2) text = text.Replace(user, "<사용자>");
            }
            catch (Exception) { }
            return text;
        }

        // ───────────────────────── 제거 ─────────────────────────

        internal void ShowUninstall()
        {
            _managing = true;
            Clear("야고비 제거", "uninstall");
            SideSteps(-1);
            Heading("야고비를 지울까요?", "게임과 세이브는 건드리지 않아요. BepInEx는 다른 모드가 안 쓰면 같이 지우고, 쓰면 로그 창만 꺼요.");
            // del-v2 (jacob 12-05 "두가지안으로 싹다랑 기록남기기"): 기록 남기고 지우기 keeps only the records (Y코인, cards,
            // 기록실, season reports, 야고비 백업) so a reinstall picks up where it left off; 싹 다 지우기 leaves 0 files.
            // Both ask once more before anything goes ("확실히 물어보게").
            bool all = PreferAll;
            var keep = C(_main, Pad, 100, ContentW, 170);
            Radio(keep, "기록 남기고 지우기 (추천)", !all, 16, 14, ContentW - 40, () => all = false);
            L(keep, "기록 · Y코인 · 카드만 남기고 프로그램 · 설정 · 캐시 · 로그는 모두 지워요. 다시 설치하면 기록부터 이어져요.", 40, 40, ContentW - 60, Theme.F(8.5f), Theme.Text3);
            Radio(keep, "싹 다 지우기", all, 16, 72, ContentW - 40, () => all = true);
            L(keep, "기록 · Y코인 · 카드 · 시즌 결산까지, 야고비가 만든 파일을 하나도 남김없이 지워요.", 40, 98, ContentW - 60, Theme.F(8.5f), Theme.Text3);
            L(keep, "되돌릴 수 없어요. 세이브 파일은 지우지 않아요.", 40, 122, ContentW - 60, Theme.F(8.5f, true), Theme.Warn);
            int y = 284;
            var stays = C(_main, Pad, y, ContentW, 96);
            L(stays, "그대로 남는 것", 16, 12, 300, Theme.F(9f, true), Theme.Text2);
            // two fixed columns so the bullets line up (tidy pass 12-05)
            int col = (ContentW - 32) / 2;
            L(stays, "•  FM27 게임과 세이브", 16, 38, col, Theme.F(9f), Theme.Text2);
            L(stays, "•  다른 모드와 그 모드가 쓰는 BepInEx", 16 + col, 38, col, Theme.F(9f), Theme.Text2);
            L(stays, "•  로고 팩 · 페이스 팩", 16, 62, col, Theme.F(9f), Theme.Text2);
            L(stays, "•  다른 프로그램의 파일", 16 + col, 62, col, Theme.F(9f), Theme.Text2);
            y += 108;
            if (State.GameRunning)
            {
                var warn = C(_main, Pad, y, ContentW, 44, Theme.Soft(Theme.Warn, 30), Theme.Soft(Theme.Warn, 100));
                L(warn, "FM27이 켜져 있으면 게임 안 모드 파일을 지울 수 없어요. 먼저 FM27을 꺼 주세요.", 14, 12, ContentW - 28, Theme.F(9f), Theme.Text);
            }
            B(_main, "취소", BtnKind.Secondary, Pad, H - 66, 100, 38, () => { if (Shell.AppInstalled || State.Edition != Edition.None) ShowManage(); else Close(); });
            B(_main, "지우기", BtnKind.Danger, W - Side - Pad - 120, H - 66, 120, 38, () =>
            {
                State.GameRunning = Game.IsGameRunning(State.GameDir);
                if (State.GameRunning) { MessageBox.Show(this, "FM27을 끈 뒤 다시 눌러 주세요.", "야고비"); return; }
                string ask = all
                    ? "정말 싹 다 지울까요?\n\n기록, Y코인, 카드, 시즌 결산, 설정이 모두 사라지고 되돌릴 수 없어요.\n(FM27 세이브 파일과 다른 모드는 그대로예요. BepInEx는 다른 모드가 안 쓰면 같이 지워요.)"
                    : "정말 지울까요?\n\n기록 · Y코인 · 카드만 남기고 야고비의 나머지 파일을 모두 지워요.\n(FM27 세이브 파일과 다른 모드는 그대로예요. BepInEx는 다른 모드가 안 쓰면 같이 지워요.)";
                if (MessageBox.Show(this, ask, all ? "야고비 · 싹 다 지우기" : "야고비 · 기록 남기고 지우기",
                        MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
                Clear("야고비 제거", "removing");
                Heading("지우고 있어요", "잠깐이면 끝나요. 창을 닫지 마세요.");
                var bar = new Bar { Value = -1 };
                bar.SetBounds(S(Pad), S(110), S(ContentW), S(6));
                _main.Controls.Add(bar);
                string game = State.GameDir;
                Task.Run(() =>
                {
                    RemovedAll = all;
                    try { return Uninstaller.Run(game, !all); }
                    catch (Exception ex) { return new List<string> { "일부를 지우지 못했어요: " + ex.Message }; }
                }).ContinueWith(t =>
                {
                    try { BeginInvoke((Action)(() => { UninstallNotes = t.Result; ShowUninstalled(); })); } catch (Exception) { }
                });
            });
        }

        internal void ShowUninstalled()
        {
            Clear("야고비 제거", "removed");
            SideSteps(-1);
            var mark = new BigMark { Good = true };
            mark.SetBounds(S(Pad), S(30), S(44), S(44));
            _main.Controls.Add(mark);
            L(_main, "야고비를 지웠어요", Pad + 58, 30, ContentW - 60, Theme.F(15f, true), Theme.Text);
            L(_main, RemovedAll ? "그동안 함께해 줘서 고마워요. 야고비가 만든 파일을 모두 지웠어요." : "그동안 함께해 줘서 고마워요. 다시 설치하면 남겨 둔 기록부터 이어져요.", Pad + 58, 60, ContentW - 60, Theme.F(9.5f), Theme.Text2);
            // del-v2: the leftover check first (확인: 남은 야고비 파일 0개 / 남음: N개), then what was removed; at most 12 lines
            var shown = (UninstallNotes ?? new List<string>()).OrderBy(n => n.StartsWith("확인:") || n.StartsWith("남음:") ? 0 : 1).Take(12).ToList();
            var c = C(_main, Pad, 100, ContentW, 40 + 22 * Math.Max(1, shown.Count));
            int y = 14;
            foreach (var n in shown)
            {
                bool head = n.StartsWith("확인:") || n.StartsWith("남음:");
                L(c, "•  " + n, 16, y, ContentW - 32, Theme.F(9f, head), head ? (n.StartsWith("남음:") ? Theme.Warn : Theme.Text) : Theme.Text2); y += 22;
            }
            B(_main, "닫기", BtnKind.Primary, W - Side - Pad - 100, H - 66, 100, 38, () => { RemoveLeftovers = true; Close(); });
            RemoveLeftovers = true;
        }

        internal bool RemoveLeftovers;
        /// <summary>--all (야고비 설정 → 싹 다 지우기) opens the 제거 screen with that choice picked.</summary>
        internal bool PreferAll;
        internal bool RemovedAll;
        private bool _appOpened;

        // ───────────────────────── about ─────────────────────────

        internal void ShowAbout()
        {
            MessageBox.Show(this,
                "야고비는 비상업 무료 팬 프로젝트이며 Sports Interactive, SEGA 및 각 구단·리그와 관련이 없습니다. " +
                "공식 로고·상표를 포함하지 않으며, 로고는 사용자의 PC에 설치된 로고 팩에서만 읽습니다.\n\n" +
                "Yagobi is a free, non-commercial fan project and is not affiliated with Sports Interactive, SEGA, or any club or league. " +
                "No official logos or trademarks are included; logos are read only from logo packs installed on your own PC.\n\n" +
                "https://github.com/" + Releases.Repository,
                "야고비 · 알림", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (Job != null && !Job.Finished && !Program.Shots)
            {
                if (Job.Steps.Any(x => x.Id == "loader" && x.State == StepState.Active))
                {
                    MessageBox.Show(this, "모드 로더(BepInEx)를 바꾸는 중이에요. 다른 모드도 쓰는 파일이라 끝날 때까지 기다려 주세요. 보통 1분 안에 끝나요.", "야고비", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    e.Cancel = true;
                    return;
                }
                if (MessageBox.Show(this, "설치가 아직 끝나지 않았어요. 멈추고 닫을까요?", "야고비", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes) { e.Cancel = true; return; }
                Job.Cancel();
            }
            base.OnFormClosing(e);
        }

        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            if (Job != null && Job.Finished && Job.Error == null && Job.ReopenApp && !_appOpened) Shell.StartOutside(Shell.AppExe);
            if (RemoveLeftovers) Uninstaller.CleanUpAfterExit();
            base.OnFormClosed(e);
        }
    }

    /// <summary>The "Y" mark of the sidebar.</summary>
    internal sealed class LogoMark : Control
    {
        public LogoMark() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            g.Clear(Parent?.BackColor ?? Theme.Surface);
            using (var path = Theme.Round(new RectangleF(0, 0, Width - 1, Height - 1), Width * 0.26f))
            using (var b = new System.Drawing.Drawing2D.LinearGradientBrush(ClientRectangle, Theme.Accent, Color.FromArgb(0x1d, 0x7f, 0x5d), 45f))
                g.FillPath(b, path);
            TextRenderer.DrawText(g, "Y", Theme.F(12f, true), ClientRectangle, Theme.AccentDark, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        }
    }

    /// <summary>A sidebar step: number in a circle (✓ when done), title.</summary>
    internal sealed class WizardStep : Control
    {
        public int Number;
        public string Title;
        public int State; // 0 next, 1 now, 2 done

        public WizardStep() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            float s = DeviceDpi / 96f;
            g.Clear(Parent?.BackColor ?? Theme.Surface);
            if (State == 1)
                using (var path = Theme.Round(new RectangleF(0, 0, Width - 1, Height - 1), 6 * s))
                using (var b = new SolidBrush(Theme.Surface3))
                    g.FillPath(b, path);
            var circle = new RectangleF(10 * s, (Height - 20 * s) / 2, 20 * s, 20 * s);
            Color col = State == 0 ? Theme.Text3 : Theme.Accent;
            if (State == 2)
            {
                using (var b = new SolidBrush(Theme.Accent)) g.FillEllipse(b, circle);
                using (var p = new Pen(Theme.AccentDark, 1.8f * s) { StartCap = System.Drawing.Drawing2D.LineCap.Round, EndCap = System.Drawing.Drawing2D.LineCap.Round })
                    g.DrawLines(p, new[] { new PointF(circle.X + 5.5f * s, circle.Y + 10 * s), new PointF(circle.X + 8.5f * s, circle.Y + 13 * s), new PointF(circle.X + 14.5f * s, circle.Y + 7 * s) });
            }
            else
            {
                using (var p = new Pen(State == 1 ? Theme.Accent : Theme.Border2, 1.5f * s)) g.DrawEllipse(p, circle);
                TextRenderer.DrawText(g, Number.ToString(), Theme.F(8f, true), Rectangle.Round(circle), col, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
            }
            TextRenderer.DrawText(g, Title, Theme.F(9.5f, State == 1), new Rectangle((int)(40 * s), 0, Width - (int)(44 * s), Height),
                State == 0 ? Theme.Text3 : State == 1 ? Theme.Text : Theme.Text2, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
        }
    }

    /// <summary>The big round ✓ or ! at the top of the result screens.</summary>
    internal sealed class BigMark : Control
    {
        public bool Good = true;

        public BigMark() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            float s = DeviceDpi / 96f;
            g.Clear(Parent?.BackColor ?? Theme.Bg);
            Color c = Good ? Theme.Accent : Theme.Bad;
            using (var b = new SolidBrush(Theme.Soft(c, 46))) g.FillEllipse(b, 0, 0, Width - 1, Height - 1);
            using (var p = new Pen(c, 3f * s) { StartCap = System.Drawing.Drawing2D.LineCap.Round, EndCap = System.Drawing.Drawing2D.LineCap.Round })
            {
                float w = Width, h = Height;
                if (Good) g.DrawLines(p, new[] { new PointF(w * .28f, h * .52f), new PointF(w * .44f, h * .67f), new PointF(w * .73f, h * .35f) });
                else { g.DrawLine(p, w / 2, h * .26f, w / 2, h * .58f); g.DrawLine(p, w / 2, h * .73f, w / 2, h * .74f); }
            }
        }
    }

    /// <summary>The few things this program remembers (%LOCALAPPDATA%\Yagobi\setup\settings.txt).</summary>
    internal static class Settings
    {
        private static string File_ { get { return Path.Combine(History.Folder, "settings.txt"); } }

        private static string Get(string key)
        {
            try
            {
                if (!File.Exists(File_)) return null;
                foreach (var line in File.ReadAllLines(File_))
                    if (line.StartsWith(key + "=")) return line.Substring(key.Length + 1).Trim();
            }
            catch (Exception) { }
            return null;
        }

        private static void Set(string key, string value)
        {
            try
            {
                Directory.CreateDirectory(History.Folder);
                var lines = File.Exists(File_) ? File.ReadAllLines(File_).Where(l => !l.StartsWith(key + "=")).ToList() : new List<string>();
                lines.Add(key + "=" + value);
                File.WriteAllLines(File_, lines);
            }
            catch (Exception) { }
        }

        public static bool Previews { get { return Get("previews") == "1"; } set { Set("previews", value ? "1" : "0"); } }
        /// <summary>Whether the person wants the desktop icon (default yes).</summary>
        public static bool DesktopShortcut { get { return Get("desktop") != "0"; } set { Set("desktop", value ? "1" : "0"); } }
        /// <summary>Whether an old BepInEx (before be.785) may be replaced (default yes, as the console installer's answer).</summary>
        public static bool ReplaceLoader { get { return Get("replaceLoader") != "0"; } set { Set("replaceLoader", value ? "1" : "0"); } }
    }
}
