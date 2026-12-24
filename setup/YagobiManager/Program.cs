using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Threading;
using System.Windows.Forms;
using YagobiManager.Core;
using YagobiManager.Engine;
using YagobiManager.UI;

namespace YagobiManager
{
    internal static class Program
    {
        /// <summary>True while drawing the screens to pictures (--shots): no timers, no network.</summary>
        public static bool Shots;

        [STAThread]
        private static int Main(string[] args)
        {
            var a = new List<string>(args ?? new string[0]);
            Func<string, string> value = name => { int i = a.FindIndex(x => string.Equals(x, name, StringComparison.OrdinalIgnoreCase)); return i >= 0 && i + 1 < a.Count ? a[i + 1] : null; };
            Func<string, bool> flag = name => a.Any(x => string.Equals(x, name, StringComparison.OrdinalIgnoreCase));

            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException += (s, e) => Crash(e.Exception);
            AppDomain.CurrentDomain.UnhandledException += (s, e) => Crash(e.ExceptionObject as Exception);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            if (flag("--shots")) return ShotsMode(value("--shots") ?? "shots");
            if (flag("--selftest")) return SelfTest(value("--selftest"), value("--edition"), value("--action"));

            // One window at a time.
            bool first;
            using (var mutex = new Mutex(true, @"Local\Yagobi-Setup", out first))
            {
                // A setup program that hands over (update, going back) starts the next one and then closes:
                // the new one waits for it instead of saying "already open".
                if (!first && flag("--install"))
                {
                    try { first = mutex.WaitOne(TimeSpan.FromSeconds(30)); }
                    catch (AbandonedMutexException) { first = true; }
                }
                // auto-update-v1: hidden, started by Yagobi.exe; busy (a window or another update open) = try another time.
                if (flag("--auto"))
                {
                    if (!first) return AutoUpdate.Nothing;
                    return AutoUpdate.Run(value("--edition"), flag("--auto-fail-test"), value("--game"), !flag("--no-reopen"), flag("--hot"));
                }
                if (!first)
                {
                    MessageBox.Show("야고비 설치·관리가 이미 열려 있어요.", "야고비", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return 1;
                }
                if (flag("--uninstall") && flag("--quiet"))
                {
                    // del-v2: --quiet keeps the records (기록 남기고 지우기); --all removes every file 야고비 made (싹 다 지우기).
                    // --report <file> writes what is still there afterwards (CI proves it is 0).
                    bool keepRecords = !flag("--all");
                    string gameDir = Game.Remembered();
                    var notes = Uninstaller.Run(gameDir, keepRecords);
                    string report = value("--report");
                    if (!string.IsNullOrEmpty(report))
                    {
                        try { System.IO.File.WriteAllLines(report, notes.Concat(new[] { "--- leftovers ---" }).Concat(Uninstaller.Leftovers(gameDir, keepRecords)), new System.Text.UTF8Encoding(false)); }
                        catch (Exception) { }
                    }
                    Uninstaller.CleanUpAfterExit();
                    return 0;
                }

                var form = new MainForm();
                form.State = Game.Inspect(null);
                form.Past = History.Load();
                string edition = value("--edition");
                if (edition != null) form.Chosen = Editions.Parse(edition);
                else if (form.State.Edition != Edition.None) form.Chosen = form.State.Edition;

                bool installed = Shell.AppInstalled || form.State.Edition != Edition.None;
                form.Shown += (s, e) =>
                {
                    if (flag("--uninstall")) { form.PreferAll = flag("--all"); form.ShowUninstall(); }
                    else if (flag("--install") && form.State.GameProblem == null) form.StartInstall(value("--action") ?? "업데이트");
                    else if (installed && form.State.GameProblem == null) { form.ShowManage(); form.CheckOnline(); }
                    else form.ShowCheck();
                };
                form.Show();
                // Draw something at once (the first screen comes in Shown).
                Application.Run(form);
            }
            return 0;
        }

        /// <summary>
        /// Draws every screen with made-up data into PNG files (the GitHub workflow's look check). Nothing is installed.
        /// </summary>
        private static int ShotsMode(string folder)
        {
            Shots = true;
            Directory.CreateDirectory(folder);
            var fake = new GameState
            {
                GameDir = @"C:\Program Files (x86)\Steam\steamapps\common\Football Manager 27",
                FoundBySteam = true,
                LoaderInstalled = true,
                LoaderBuild = 785,
                InteropReady = true,
                Edition = Edition.Ai,
                ModVersion = new Version(5, 17, 4),
                OtherMods = new List<string> { "UnityExplorer", "FMRealNames" },
                LogoFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), @"Sports Interactive\Football Manager 27\graphics\logos"),
                LogoCount = 21480,
                FaceFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), @"Sports Interactive\Football Manager 27\graphics\faces"),
                FaceCount = 48210,
                SdkCached = false,
            };
            var notes = "- 경기 중 화면: 팬 채팅, 2D 피치, 대회별 스코어보드\n- 비서: 데이터 근거 대화, 조언 기록표, 업적\n- FM27이 꺼지면 구경/종료 선택 창\n- 버그 14개 수정";
            var shots = new List<KeyValuePair<string, Action<MainForm>>>
            {
                new KeyValuePair<string, Action<MainForm>>("1-check", f => { f.State.Edition = Edition.None; f.ShowCheck(); }),
                new KeyValuePair<string, Action<MainForm>>("1b-check-notfound", f => { f.State = new GameState { GameProblem = "Steam · 게임패스에서 FM27을 찾지 못했어요" }; f.ShowCheck(); }),
                new KeyValuePair<string, Action<MainForm>>("1c-check-gamepass", f => { f.State = new GameState { GameDir = @"D:\XboxGames\Football Manager 27\Content", FoundByXbox = true, LoaderBuild = 0, OtherMods = new List<string>(), SdkCached = true }; f.ShowCheck(); }),
                new KeyValuePair<string, Action<MainForm>>("2-edition", f => { f.Chosen = Edition.Basic; f.ShowEdition(); }),
                new KeyValuePair<string, Action<MainForm>>("2b-edition-recap", f => { f.Chosen = Edition.Recap; f.ShowEdition(); }),
                new KeyValuePair<string, Action<MainForm>>("2c-edition-overlay", f => { f.Chosen = Edition.Overlay; f.ShowEdition(); }),
                new KeyValuePair<string, Action<MainForm>>("3-progress", f =>
                {
                    f.Chosen = Edition.Basic;
                    f.Job = new InstallJob(new InstallOptions());
                    var st = f.Job.Steps;
                    st[0].State = StepState.Done; st[0].Detail = "4.18.1";
                    st[1].State = StepState.Done; st[1].Detail = @"AppData\Local\Programs\Yagobi";
                    st[2].State = StepState.Done; st[2].Detail = @"be.785 → be.793 (BepInEx\backup-be785)";
                    st[3].State = StepState.Active; st[3].Detail = "1~3분";
                    f.ShowProgress();
                    SetWaiting(f.Job, "firstrun");
                }),
                new KeyValuePair<string, Action<MainForm>>("4-done", f => { f.Chosen = Edition.Ai; f.ShowDone(); }),
                new KeyValuePair<string, Action<MainForm>>("4c-done-recap", f => { f.Chosen = Edition.Recap; f.ShowDone(); }),
                new KeyValuePair<string, Action<MainForm>>("4d-done-overlay", f => { f.Chosen = Edition.Overlay; f.ShowDone(); }),
                new KeyValuePair<string, Action<MainForm>>("4b-failed", f =>
                {
                    f.Chosen = Edition.Basic;
                    f.Job = new InstallJob(new InstallOptions());
                    var st = f.Job.Steps;
                    for (int i = 0; i < 5; i++) st[i].State = i == 3 || i == 4 ? StepState.Skipped : StepState.Done;
                    st[5].State = StepState.Failed; st[5].Detail = "빌드 실패";
                    SetError(f.Job, "시즌 결산 빌드에 실패했습니다. (CET 관련 오류라면 윈도우 업데이트를 모두 설치한 뒤 다시 실행해 주세요.)");
                    f.ShowFailed();
                }),
                new KeyValuePair<string, Action<MainForm>>("5-manage", f =>
                {
                    f.State.GameRunning = true;
                    f.Online = new UpdateCheck
                    {
                        Offered = new Release
                        {
                            Tag = "v5.18.1", Version = new Version(5, 18, 1), Body = notes, Published = new DateTime(2026, 12, 2, 6, 0, 0, DateTimeKind.Utc),
                            Assets = new List<ReleaseAsset> { new ReleaseAsset { Name = "Yagobi-Setup-v5.18.1.exe", Size = 14_200_000 } },
                        },
                    };
                    f.Past = new List<HistoryEntry>
                    {
                        new HistoryEntry { When = new DateTime(2026, 12, 1, 23, 10, 0), Version = "5.17.4", Edition = Edition.Ai, Action = "업데이트" },
                        new HistoryEntry { When = new DateTime(2026, 12, 1, 19, 30, 0), Version = "5.16.9", Edition = Edition.Ai, Action = "업데이트", SetupCopy = "x" },
                        new HistoryEntry { When = new DateTime(2026, 11, 30, 21, 5, 0), Version = "5.12.0", Edition = Edition.Ai, Action = "설치", SetupCopy = "x" },
                    };
                    f.ShowManage();
                }),
                new KeyValuePair<string, Action<MainForm>>("5b-manage-latest", f =>
                {
                    f.State.GameRunning = false;
                    f.State.ModVersion = new Version(5, 18, 1);
                    f.Online = new UpdateCheck { Offered = new Release { Tag = "v5.18.1", Version = new Version(5, 18, 1), Body = notes } };
                    f.ShowManage();
                }),
                new KeyValuePair<string, Action<MainForm>>("6-uninstall", f => { f.ShowUninstall(); }),
                new KeyValuePair<string, Action<MainForm>>("6b-uninstalled", f => { f.UninstallNotes = new List<string> { @"지움: plugins\SeasonRecapAI", "지움: 야고비 프로그램 · 바로가기 · 시작 메뉴 · 앱 목록", "지움: 설정 · 로그 · 화면 캐시 · 업데이트 파일 (기록 · Y코인 · 카드는 남김)", "확인: 남은 야고비 파일 0개" }; f.ShowUninstalled(); f.RemoveLeftovers = false; }),
            };
            foreach (var shot in shots)
            {
                using (var f = new MainForm())
                {
                    f.State = Clone(fake);
                    f.StartPosition = FormStartPosition.Manual;
                    f.Location = new Point(-4000, -4000);
                    f.ShowInTaskbar = false;
                    f.Show();
                    shot.Value(f);
                    f.Tick();
                    Application.DoEvents();
                    using (var bmp = new Bitmap(f.Width, f.Height))
                    {
                        f.DrawToBitmap(bmp, new Rectangle(Point.Empty, f.Size));
                        bmp.Save(Path.Combine(folder, shot.Key + ".png"), ImageFormat.Png);
                    }
                    f.Job = null;
                    f.RemoveLeftovers = false;
                    f.Close();
                }
            }
            Console.WriteLine("shots: " + shots.Count);
            return 0;
        }

        /// <summary>Anything unexpected: written to the log folder and shown plainly instead of the WinForms crash box.</summary>
        private static void Crash(Exception e)
        {
            string file = null;
            try
            {
                Directory.CreateDirectory(Shell.LogFolder);
                file = Path.Combine(Shell.LogFolder, "error-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".log");
                File.WriteAllText(file, e?.ToString() ?? "(unknown)", new System.Text.UTF8Encoding(true));
            }
            catch (Exception) { }
            if (Shots) return;
            try
            {
                MessageBox.Show("예상하지 못한 문제가 생겼어요. 게임과 세이브는 그대로예요.\n\n" + (e?.Message ?? "") + (file != null ? "\n\n기록: " + file : ""),
                    "야고비", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            catch (Exception) { }
        }

        private static GameState Clone(GameState s)
        {
            return new GameState
            {
                GameDir = s.GameDir, FoundBySteam = s.FoundBySteam, FoundByXbox = s.FoundByXbox, LoaderInstalled = s.LoaderInstalled, LoaderBuild = s.LoaderBuild, InteropReady = s.InteropReady,
                Edition = s.Edition, ModVersion = s.ModVersion, OtherMods = new List<string>(s.OtherMods), LogoFolder = s.LogoFolder, LogoCount = s.LogoCount, FaceFolder = s.FaceFolder, FaceCount = s.FaceCount, SdkCached = s.SdkCached,
            };
        }

        private static void SetWaiting(InstallJob job, string kind)
        {
            typeof(InstallJob).GetProperty("Waiting").SetValue(job, kind);
        }

        private static void SetError(InstallJob job, string error)
        {
            typeof(InstallJob).GetProperty("Error").SetValue(job, error);
            typeof(InstallJob).GetProperty("Finished").SetValue(job, true);
        }

        /// <summary>
        /// Installs into the given (test) game folder without a window and prints each step; exit code 0 when it
        /// finished. Used by the GitHub workflow with a fake FM27 folder.
        /// </summary>
        private static int SelfTest(string gameDir, string edition, string action = null)
        {
            try { Console.SetOut(new StreamWriter(Console.OpenStandardOutput(), new System.Text.UTF8Encoding(false)) { AutoFlush = true }); } catch (Exception) { }
            var job = new InstallJob(new InstallOptions
            {
                GameDir = gameDir,
                Edition = Editions.Parse(edition),
                DesktopShortcut = false,
                Action = string.IsNullOrEmpty(action) ? "설치" : action,   // CI: --action 되돌리기 = the history's "이 버전으로 되돌리기" without its window
            });
            job.Line += l => Console.WriteLine("  | " + l);
            string last = "";
            job.Changed += () =>
            {
                string now = string.Join(" ", job.Steps.Select(s => s.Id + ":" + s.State)) + (job.Waiting != null ? " wait:" + job.Waiting : "");
                if (now != last) { last = now; Console.WriteLine(now); }
            };
            job.Start();
            while (!job.Finished) Thread.Sleep(200);
            Console.WriteLine(job.Error == null ? "OK" : "FAILED: " + job.Error);
            Console.WriteLine("log: " + job.LogFile);
            return job.Error == null ? 0 : 2;
        }
    }
}
