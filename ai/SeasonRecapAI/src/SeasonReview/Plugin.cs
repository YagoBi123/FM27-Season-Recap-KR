using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
using BepInEx;
using BepInEx.Configuration;
using BepInEx.Logging;
using BepInEx.Unity.IL2CPP;

namespace SeasonReview
{
    /// <summary>
    /// hot-v1: the mod's body ("core"). Since 6.0.x it is not a BepInEx plugin of its own: the small loader plugin
    /// (YagobiLoader, installed as SeasonRecapAI.dll) loads it from bytes and can swap it for a newer one while FM27
    /// runs (see <see cref="YagobiCore"/>). Everything that used BasePlugin's Log / Config gets them from the loader.
    /// </summary>
    public class Plugin
    {
        public const string Guid = "fm27.seasonrecap.ko.ai";
        public const string Name = "Season Recap KR AI";
        /// <summary>From the project's &lt;Version&gt; (generated at build time; never edit by hand).</summary>
        public const string Version = BuildInfo.Version;

        internal static ManualLogSource L;
        internal static ConfigEntry<bool> Enabled;
        internal static ConfigEntry<bool> AutoReport;
        internal static ConfigEntry<string> Language;
        internal static ConfigEntry<string> OutputFolder;
        internal static ConfigEntry<string> HotkeyText;
        internal static ConfigEntry<bool> ProbeHotkey;
        internal static ConfigEntry<bool> LiveMatchTable;
        internal static ConfigEntry<string> CaPaMode;
        internal static ConfigEntry<string> MatchPerfPreset;
        internal static ConfigEntry<bool> MatchPerfPitch, MatchPerfStats, MatchPerfTable;
        internal static ConfigEntry<bool> RawDump;
        internal static ConfigEntry<bool> PanelEnabled;
        internal static ConfigEntry<bool> AutoOpenPanel;
        internal static ConfigEntry<bool> PanelArt;   // mg-art-v1
        internal static ConfigEntry<bool> PanelFastRead, PanelPrefetch;   // recap-fast-v1, recap-pre-v1
        internal static ConfigEntry<string> PanelHotkeyText;
        internal static ConfigEntry<string> PanelPositionText;
        internal static ConfigEntry<bool> FullScreenPanel;
        internal static ConfigEntry<string> PanelSizeText;
        internal static ConfigEntry<bool> MidSeasonPopup;
        internal static ConfigEntry<bool> AchievementToasts;
        internal static ConfigEntry<bool> CareerCheckToast;
        internal static ConfigEntry<bool> InFmCard;   // infm-v1 (lab)
        internal static ConfigEntry<bool> InFmGoal;   // infm-goal-v1 (lab)
        internal static ConfigEntry<bool> InFmBar;    // infm-bar-v1 (lab)
        internal static ConfigEntry<bool> InFmInfo;   // infm-info-v1 (lab)
        internal static ConfigEntry<bool> InFmScorer; // infm-scorer-v1 (lab)
        internal static ConfigEntry<bool> InFmPp;     // infm-pp-v1 (lab)
        internal static ConfigEntry<bool> InFmSubcard;
        internal static ConfigEntry<bool> InFmPush;   // infm-push-v1 (lab)
        internal static ConfigEntry<bool> InFmMcard;  // infm-mcard-v1 (lab)
        internal static ConfigEntry<bool> InFmNotice; // infm-notice-v1 (lab)
        internal static ConfigEntry<bool> InFmSets;   // infm-sets-v1 (lab)
        internal static ConfigEntry<bool> InFmHt;     // infm-ht-v1 (lab)
        internal static ConfigEntry<bool> InFmFt;     // infm-ft-v1 (lab)
        internal static ConfigEntry<bool> InFmCap;    // infm-cap-v1 (lab)
        internal static ConfigEntry<bool> InFmNote;   // infm-note-v1 (lab)
        internal static ConfigEntry<bool> InFmRecap;  // infm-recap-v1 (lab)
        internal static ConfigEntry<bool> InFmMove;   // infm-move-v1 (lab)
        internal static ConfigEntry<bool> InFmFmmodal; // infm-fmmodal-v1 (lab)
        internal static ConfigEntry<bool> InFmParts;  // infm-parts-v1 (lab)
        internal static ConfigEntry<bool> InFmMonth;  // infm-month-v1 (lab)
        internal static ConfigEntry<bool> InFmOthergoal, InFmFlow;
        internal static ConfigEntry<bool> InFmWeblook; // infm-weblook-v1 (lab)
        internal static ConfigEntry<bool> InFmSbskin; // infm-sbskin-v1 (lab)
        internal static ConfigEntry<bool> InFmLineup; // infm-lineup-v1 (lab)
        internal static ConfigEntry<bool> InFmPktrack; // infm-pktrack-v1 (lab)
        internal static ConfigEntry<bool> PanelArrowKeys;
        internal static ConfigEntry<int> AchievementCheckDays;
        internal static ConfigEntry<int> PanelTextScale;
        internal static ConfigEntry<string> PanelFont;
        internal static ConfigEntry<bool> UpdateCheckEnabled;
        internal static ConfigEntry<string> PanelTheme;
        internal static ConfigEntry<bool> LiveEnabled;
        internal static ConfigEntry<int> LivePort;
        internal static ConfigEntry<string> UpdateRepository;
        internal static ConfigEntry<bool> RecapAutoInstall;
        /// <summary>recap-only-v1: the 결산만 install (recap-only.txt beside the DLL). Yagobi, its dashboard and every
        /// in-match read stay off; only the in-game season recap runs. Updates install themselves after FM27 closes.</summary>
        internal static bool RecapOnly { get; private set; }
        internal const string RecapMarker = "recap-only.txt";
        internal static ConfigEntry<string> TrophyPackFolder;
        internal static ConfigEntry<string> LogoPackFolder;
        internal static ConfigEntry<string> FacePackFolder;
        internal static ConfigEntry<string> AiEngine;
        internal static ConfigEntry<bool> AiAtSeasonEnd;
        internal static ConfigEntry<int> AiTimeoutSeconds;
        internal static ConfigEntry<string> AiExtraRequest;
        private static bool _artworkDecoderLoaded;

        /// <summary>Default panel key. Not F8 (Heffem Nations Draw), F9 (FM View Exporter, FM27
        /// Player Export) or F10 (ManagerLife, which always listens to F10).</summary>
        internal const string DefaultPanelHotkey = "Ctrl+F6";

        /// <summary>From the loader: its BepInEx log and config (the same .cfg file as before) and the plugin folder.</summary>
        internal static ManualLogSource Log;
        internal static ConfigFile Config;
        /// <summary>BepInEx/plugins/SeasonRecapAI: live/, lang/ and StbImageSharp.dll (the core itself is loaded from bytes and has no Location).</summary>
        internal static string Folder;
        private static EventHandler _themeChanged;

        internal static void Load()
        {
            L = Log;
            Trail.Start();
            Diagnostics.Start();

            Enabled = Config.Bind("General", "Enabled", true,
                "Turn the mod on or off.");
            AutoReport = Config.Bind("General", "AutoReport", true,
                "Write one final review on or after June 1 after your club's scheduled competitive fixtures are complete.");
            Language = Config.Bind("General", "Language", "ko",
                "Report language: ko (한국어), en (English), or tr (Türkçe).");
            OutputFolder = Config.Bind("General", "OutputFolder", "",
                "Where reports are saved. Empty = Documents/Sports Interactive/Football Manager 27/SeasonReviews-KO.");
            HotkeyText = Config.Bind("General", "Hotkey", "Ctrl+F11",
                "Writes a report for the season so far. Use Off to disable the key. Format: [Ctrl+][Shift+][Alt+]<F1-F24, A-Z or 0-9>.");
            ProbeHotkey = Config.Bind("Developer", "ProbeHotkey", false,
                "Shift+<Hotkey> writes discovery dumps of the current screen to BepInEx/SeasonReview/ (names only, hidden values skipped). For adapting the mod after game updates.");
            RawDump = Config.Bind("Developer", "RawDump", false,
                "Also write everything that was read, unformatted, to raw-data.txt next to the reports.");

            PanelEnabled = Config.Bind("Panel", "PanelEnabled", true,
                "Show the season review inside the game.");
            PanelArt = Config.Bind("Panel", "BackgroundArt", true,
                "mg-art-v1: a dimmed stadium picture behind the cover card (dark looks only). Off = plain card.");
            PanelFastRead = Config.Bind("Panel", "FastRead", true,
                "recap-fast-v1: while you wait on the panel's loading line (game idle, never in a match), read more per frame. Off = the old pace.");
            PanelPrefetch = Config.Bind("Panel", "PreRead", true,
                "recap-pre-v1: once a save is loaded and the game sits idle for a few seconds, read the review quietly so Ctrl+F6 opens at once.");
            AutoOpenPanel = Config.Bind("Panel", "AutoOpenPanel", true,
                "Open the final review on the management screen once its June 1 date and fixture conditions are met. Requires AutoReport.");
            PanelHotkeyText = Config.Bind("Panel", "PanelHotkey", DefaultPanelHotkey,
                "Opens and closes the in-game panel (Esc also closes it). Use Off to disable the key. Same format as Hotkey.");
            var hotkeyUpdated = Config.Bind("Internal", "PanelHotkeyV043", false,
                "Tracks the one-time default hotkey update. Leave this value unchanged.");
            if (!hotkeyUpdated.Value)
            {
                if (Hotkey.TryParse(PanelHotkeyText.Value, out var previous) && previous.ToString() == "Ctrl+F7")
                    PanelHotkeyText.Value = DefaultPanelHotkey;
                hotkeyUpdated.Value = true;
            }
            PanelPositionText = Config.Bind("Panel", "PanelPosition", "Center",
                "Where the panel appears: Center, TopLeft, TopRight, BottomLeft or BottomRight.");
            PanelSizeText = Config.Bind("Panel", "PanelSize", "Full",
                "Panel size: Full (the whole game viewport, the default), Large (a centred window over most of the screen) or Small (a compact window placed by PanelPosition). The window button in the review switches Full and Large.");
            // win-full-v1 (jacob 12-09 '화면 꽉 채우게'): installs still on the old default Large move to Full once
            var sizeMovedFull = Config.Bind("Internal", "PanelSizeFullV6", false,
                "Tracks the one-time move of the panel size default to Full. Leave this value unchanged.");
            if (!sizeMovedFull.Value)
            {
                if (string.Equals((PanelSizeText.Value ?? "").Trim(), "Large", StringComparison.OrdinalIgnoreCase)) PanelSizeText.Value = "Full";
                sizeMovedFull.Value = true;
            }
            MidSeasonPopup = Config.Bind("Panel", "MidSeasonPopup", true,
                "Open an interim review once at the midpoint of the season (1 January for seasons such as 2026/27, 1 July for calendar-year seasons). Requires AutoReport.");
            PanelArrowKeys = Config.Bind("Panel", "PanelArrowKeys", true,
                "While the panel is open, Left/Right arrow keys turn the pages and Up/Down scroll. The game may also see these keys; set false if that gets in the way.");
            CareerCheckToast = Config.Bind("Panel", "CareerCheckToast", true,
                "Show a seven-second Yagobi check once per career load, even when the review panel is off.");
            AchievementToasts = Config.Bind("Panel", "AchievementToasts", true,
                "Show a small notice in the corner of the screen when the club earns a new achievement (also after the hotkey review and the final review).");
            InFmCard = Config.Bind("Lab", "InFmCard", false,
                "LAB test (off by default): draw a slim score strip and a GOAL card inside FM itself during our match, instead of a separate window. The file BepInEx\\config\\yagobi-infm.txt ('1' / '0', optional place tc|tr|bl, dN hold seconds) switches it without a restart.");
            InFmGoal = Config.Bind("Lab", "InFmGoal", false,
                "LAB test (off by default): draw Yagobi's GOAL box inside FM itself during our match (replaces InFmCard's prototype GOAL card when 'goal' is listed in BepInEx\\config\\yagobi-infm.txt, e.g. '1 tc goal').");
            InFmBar = Config.Bind("Lab", "InFmBar", false,
                "LAB test (off by default): draw Yagobi's broadcast score bar inside FM itself during our match (switch word 'bar' in BepInEx\\config\\yagobi-infm.txt, e.g. '1 tc bar').");
            InFmInfo = Config.Bind("Lab", "InFmInfo", false,
                "LAB test (off by default): draw Yagobi's rotating match numbers and 5-row live table card inside FM itself during our match (switch word 'info' in BepInEx\\config\\yagobi-infm.txt).");
            InFmScorer = Config.Bind("Lab", "InFmScorer", false,
                "LAB test (off by default): draw Yagobi's goal-scorer card inside FM itself after our goal (switch word 'scorer' in BepInEx\\config\\yagobi-infm.txt).");
            InFmSubcard = Config.Bind("Lab", "InFmSubcard", false, "Six-second substitution card (subcard, -subtheirs for our side only).");
            InFmPp = Config.Bind("Lab", "InFmPp", false,
                "LAB test (off by default): draw Yagobi's read-only player stats board inside FM itself during our match (switch word 'pp' in BepInEx\\config\\yagobi-infm.txt).");
            InFmPush = Config.Bind("Lab", "InFmPush", false,
                "LAB test (off by default): accept app->DLL draw payloads over POST /api/infm/push when 'push' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmMcard = Config.Bind("Lab", "InFmMcard", false,
                "LAB test (off by default): push pre-match, half-time, and full-time cards from Yagobi into FM when 'mcard' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmNotice = Config.Bind("Lab", "InFmNotice", false,
                "LAB test (off by default): show short 6 s non-overlapping notices (injuries, completed transfers, milestones, imminent contracts) inside FM when 'notice' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmSets = Config.Bind("Lab", "InFmSets", false,
                "LAB test (off by default): apply Yagobi's 7 coin-shop broadcast colour sets (night, hall, terrace, chalk, led, paper, day) to in-FM cards via 'sets' / 'set=<id>' in BepInEx\\config\\yagobi-infm.txt.");
            InFmHt = Config.Bind("Lab", "InFmHt", false,
                "LAB test (off by default): draw a C#-only half-time stats card inside FM itself at top-right during half-time when 'ht' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmFt = Config.Bind("Lab", "InFmFt", false,
                "LAB test (off by default): draw a C#-only full-time result card inside FM itself for 25 s when our match ends (also works in RecapOnly mode) when 'ft' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmCap = Config.Bind("Lab", "InFmCap", false,
                "LAB test (off by default): draw Yagobi's assistant caption inside FM itself at bottom-centre above the control bar when 'cap' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmNote = Config.Bind("Lab", "InFmNote", false,
                "LAB test (off by default): draw Yagobi's story cards from the top info board inside FM itself, alternating with 'info' when both are active (switch word 'note' in BepInEx\\config\\yagobi-infm.txt).");
            InFmRecap = Config.Bind("Lab", "InFmRecap", false,
                "LAB test (off by default): keep the last 5 matches' FT result and HT summary in memory (zero disk writes, RecapOnly-ready) and show a collapsible '최근 경기' section at the bottom of Ctrl+F6 when 'recap' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmMove = Config.Bind("Lab", "InFmMove", false,
                "LAB test (off by default): add header drag, '–' fold, '×' close-for-match, and saved placement to every in-FM overlay piece when 'move' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmFmmodal = Config.Bind("Lab", "InFmFmmodal", false,
                "LAB test (off by default): inspect FM's UI Toolkit panels every 0.5 s (read-only) during a match and step aside whenever an FM modal/dialog/popup is open (switch word 'fmmodal' in BepInEx\\config\\yagobi-infm.txt, also logs visible panel roots every 5 s up to 30 times).");
            InFmParts = Config.Bind("Lab", "InFmParts", false,
                "LAB test (off by default): apply Yagobi's 14 coin-shop overlay part skins (5 ovgoal, 9 ovtop) to in-FM GOAL, info, and score bar cards when 'parts' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmMonth = Config.Bind("Lab", "InFmMonth", false,
                "LAB test (off by default): show a C#-only monthly summary card (on month change) and season summary card (after final league match) inside FM, including RecapOnly mode, when 'month' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmFlow = Config.Bind("Lab", "InFmFlow", false, "Read-only 15-minute match flow cards at 15, 30, 60 and 75 minutes (flow).");
            InFmOthergoal = Config.Bind("Lab", "InFmOthergoal", false, "Show live league rival goals for five seconds (othergoal, optional otherall).");
            InFmWeblook = Config.Bind("Lab", "InFmWeblook", false,
                "LAB test (off by default): style every in-FM overlay piece 1:1 after Yagobi's web overlays (ov-one-v1 / fjq / ic2-v1 / v6-ovsets.css) when 'weblook' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmSbskin = Config.Bind("Lab", "InFmSbskin", false,
                "LAB test (off by default): draw the in-FM score bar in a chosen broadcast skin via 'sbskin=<fm|band|slim|led|paper|stack|ribbon|split|wings>' in BepInEx\\config\\yagobi-infm.txt (default 'fm' keeps FM's own scoreboard and draws nothing).");
            InFmLineup = Config.Bind("Lab", "InFmLineup", false,
                "LAB test (off by default): show a 520 px pre-match line-up and formation card inside FM for 20 s around kick-off when 'lineup' is listed in BepInEx\\config\\yagobi-infm.txt.");
            InFmPktrack = Config.Bind("Lab", "InFmPktrack", false,
                "LAB test (off by default): draw a live penalty shoot-out tracker (5+ sudden-death kick circles, PK score, next kicker, 3 s win/loss handoff) inside FM when 'pktrack' is listed in BepInEx\\config\\yagobi-infm.txt.");
            PanelTheme = Config.Bind("Panel", "Theme", "muk",
                "Colours of the review (in the game and in the browser): muk (먹빛 ink greys, the default), muk-light (먹빛, light), club (the club's own colours), classic (navy and gold) or paper (a light newspaper look). The 🎨 button switches it.");
            // recap-muk-v1: "club" was the old default, so a file that still says it moves to 먹빛 once.
            var themeMoved = Config.Bind("Panel", "ThemeMuk", false, "Internal: true once the review moved to the 먹빛 look (6.0.x).");
            if (!themeMoved.Value)
            {
                if (PanelTheme.Value == "club") PanelTheme.Value = "muk";
                themeMoved.Value = true;
            }
            LiveEnabled = Config.Bind("Live", "Enabled", true,
                "Yagobi: a dashboard of the running season on this PC only (http://127.0.0.1:port/). Open it from the review window's Yagobi button.");
            LiveMatchTable = Config.Bind("Live", "MatchTable", true,
                "During a match, read the live league table and the other scores for Yagobi every 20 seconds (only while Yagobi is open). false = never read during matches.");
            MatchPerfPreset = Config.Bind("Live", "MatchPerf", "normal",
                "How much Yagobi reads during a match (its settings → 경기 중 성능): light (least, for slower PCs), normal, rich (most often).");
            MatchPerfPitch = Config.Bind("Live", "MatchPitch2D", false, "During a match, read the game's 2D match picture for Yagobi's live pitch (the heaviest read; off by default, on with the rich preset).");
            MatchPerfStats = Config.Bind("Live", "MatchStats", true, "During a match, read ratings, player stats and benches for Yagobi (the clock, score and team numbers are always read).");
            MatchPerfTable = Config.Bind("Live", "MatchLiveTable", true, "During a match, read the live league table and the other scores for Yagobi.");
            MatchPerf.Load();
            CaPaMode = Config.Bind("Live", "CaPaMode", "off",
                "CA/PA in Yagobi (the person's own choice in its settings): off = never read (default), ca = current ability only, both = current and potential ability.");
            HiddenValues.AbilityMode = CaPaMode.Value == "both" ? 2 : CaPaMode.Value == "ca" ? 1 : 0;
            HiddenValues.ProbeWanted = HiddenValues.AbilityMode >= 1; // capa-probe-v1
            LivePort = Config.Bind("Live", "Port", 27027,
                "Port of the Yagobi dashboard on this PC (1024-65535). Change it only if another program already uses 27027.");
            HtmlRenderer.DefaultTheme = PanelPalette.Normalize(PanelTheme.Value);
            _themeChanged = (_, _) => HtmlRenderer.DefaultTheme = PanelPalette.Normalize(PanelTheme.Value); PanelTheme.SettingChanged += _themeChanged;
            UpdateCheckEnabled = Config.Bind("Update", "Check", true,
                "Every hour while the game is open (and 45 s after it starts), look on GitHub whether a newer version of this mod is out, and if so show a notice and a 'new version' button in the review window (it only opens the download page; nothing is installed automatically).");
            UpdateRepository = Config.Bind("Update", "Repository", "YagoBi123/FM27-Season-Recap-KR",
                "GitHub repository (owner/name) whose releases are checked.");
            RecapAutoInstall = Config.Bind("Update", "RecapAutoInstall", true,
                "결산만 (recap-only) installs only: download a newer version in the background and install it after FM27 is closed. false = only show the 'new version' button.");
            try { RecapOnly = File.Exists(Path.Combine(Path.GetDirectoryName(typeof(Plugin).Assembly.Location) ?? "", RecapMarker)); }
            catch (Exception) { RecapOnly = false; }
            if (RecapOnly) L.LogInfo("결산만 (recap-only): Yagobi and its in-match reads stay off; the in-game season recap runs as usual.");
            PanelFont = Config.Bind("Panel", "Font", "system",
                "Font of the in-game review: system (the Windows Korean font, Malgun Gothic; the default because some skins show no Korean with the game font), auto (a font the game uses for Korean, with its fallbacks) or theme (the game theme's own font).");
            // Earlier versions defaulted to auto, which shows no Korean with some skins: move those installs to system once.
            var fontDefaultMoved = Config.Bind("Panel", "FontDefaultMoved", false,
                "Internal: set after the font default was moved from auto to system. Leave as is.");
            if (!fontDefaultMoved.Value)
            {
                if (string.Equals((PanelFont.Value ?? "").Trim(), "auto", StringComparison.OrdinalIgnoreCase))
                    PanelFont.Value = "system";
                fontDefaultMoved.Value = true;
            }
            PanelTextScale = Config.Bind("Panel", "TextScale", 100,
                "Text size of the in-game review in percent: 90, 100 or 115 (the button in the review switches it).");
            AchievementCheckDays = Config.Bind("Panel", "AchievementCheckDays", 30,
                "During the season, look for new achievements every this many game days with a background read (default 30, about once a month). 0 turns the automatic check off; notices still follow the hotkey and final reviews.");
            FullScreenPanel = Config.Bind("Panel", "FullScreen", true,
                "Fill the game viewport. When false, use the smaller window and PanelPosition.");
            TrophyPackFolder = Config.Bind("Artwork", "TrophyPackFolder", "",
                "Optional trophy pack folder. Empty searches the FM27 user graphics folder and skin trophy folders.");
            LogoPackFolder = Config.Bind("Artwork", "LogoPackFolder", "",
                "Optional logo pack folder. Empty searches standard FM27 graphics folders.");
            // face-dir-v1: a face pack outside the FM27 user folder (another drive); 「설치·관리」 writes it.
            FacePackFolder = Config.Bind("Artwork", "FacePackFolder", "",
                "Optional face pack folder (several: separate with ;). Empty searches standard FM27 graphics folders only.");
            LiveHub.Trace = text => L.LogInfo(text);
            TrophyPack.ReverseOrder = Config.Bind("Artwork", "PackOrderReverse", true,
                "When two face/logo/trophy packs have the same picture, use the one whose folder name sorts last (FM26/FM27 order). false = the old A to Z order.").Value;

            AiEngine = Config.Bind("AI", "Engine", "auto",
                "Which AI tool writes the fan posts, front page and interview, signed in with your own account: auto (the first one installed), claude (Claude Code), codex (Codex CLI / ChatGPT), gemini (Gemini CLI), api (an AI picked in Yagobi's ⚙️ AI 고르기 with your own API key, or one on your own PC: Claude, ChatGPT, Gemini, Grok, DeepSeek, OpenRouter, Ollama, LM Studio, any OpenAI-compatible address), manual (copy and paste the request yourself) or off.");
            AiApi.GetEngine = () => AiEngine.Value;
            AiApi.SetEngine = v => { try { AiEngine.Value = v; Config.Save(); } catch (Exception) { } };
            AiAtSeasonEnd = Config.Bind("AI", "WriteAtSeasonEnd", true,
                "When the final season review is written, ask the AI tool once (in the background) and keep its answer. Uses your AI plan's allowance once per season.");
            AiTimeoutSeconds = Config.Bind("AI", "TimeoutSeconds", 300,
                "How long to wait for the AI tool before giving up (the report keeps its ordinary texts).");
            AiExtraRequest = Config.Bind("AI", "ExtraRequest", "",
                "Your own wishes for the AI's writing, e.g. 'more jokes', 'polite tone', 'write like an English tabloid'. Empty = the default style.");
            AiEdition.ExtraRequest = AiExtraRequest.Value;
            try { AiEdition.Root = ReportFolder(); } catch (Exception) { }
            try { CareerLinks.Root = ReportFolder(); } catch (Exception) { }   // cid-gen-v1

            if (!Enabled.Value)
            {
                L.LogInfo("Season Review is disabled in the config.");
                return;
            }

            CheckLoader();
            Compat.Start();   // FM build now vs last start (patch safety)
            try { YagobiCore.CreateHost(); }
            catch (Exception e)
            {
                // v5.17.4 (GitHub #4): an older copy of this mod (same class names) loaded first and took the names, so
                // this copy cannot run. Say which file it is, in the log and on Yagobi's waiting screen, instead of
                // leaving Yagobi at "FM27을 기다리고 있어요" with nothing to go on.
                string others = OtherCopies();
                L.LogError("Season Review could not start: " + e.Message + (others.Length > 0
                    ? " Another copy of Season Recap is installed and loaded first: " + others + ". Delete it (or rename .dll to .dll.off) and restart FM27."
                    : " Another mod may use the same names."));
                LiveHub.Problem = "dup|" + (others.Length > 0 ? others : "?");
                LiveServer.Start(); // only so Yagobi can show the reason
                return;
            }
            UpdateNotice.Start();
            try { LiveAi.Install(); } catch (Exception e) { L.LogWarning("Yagobi AI: " + e.Message); }
            LiveServer.Start();
            L.LogInfo($"Season Review {Version}{BuildCommit()} loaded (reports: {ReportFolder()})");
            L.LogInfo($"Automatic season review: report {AutoReport.Value}, popup {PanelEnabled.Value && AutoOpenPanel.Value}.");
        }

        /// <summary>v5.17.4 (GitHub #5): BepInEx builds older than be.785 hand the game an empty name for every value
        /// this mod asks for, so nothing is ever read ("감독 중인 구단과 시즌을 확인할 수 없습니다"). Logged and kept
        /// for Yagobi's waiting screen; reading still goes ahead (a newer copy of the same build number may work).</summary>
        private static void CheckLoader()
        {
            try
            {
                var info = typeof(Paths).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "";
                var m = System.Text.RegularExpressions.Regex.Match(info, @"be\.(\d+)");
                if (!m.Success) return;
                int build = int.Parse(m.Groups[1].Value, System.Globalization.CultureInfo.InvariantCulture);
                if (build >= MinLoaderBuild) return;
                L.LogWarning($"BepInEx {info} is older than be.{MinLoaderBuild}: this mod may not be able to read the game with it. Run Install_FM27 again to update BepInEx.");
                LiveHub.Problem = "oldloader|be." + build;
            }
            catch (Exception) { }
        }

        internal const int MinLoaderBuild = 785;

        /// <summary>hot-v1: undoes what <see cref="Load"/> hooked into shared objects (the config file is the loader's).</summary>
        internal static void Unhook()
        {
            try { if (_themeChanged != null && PanelTheme != null) PanelTheme.SettingChanged -= _themeChanged; } catch (Exception) { }
            _themeChanged = null;
        }

        /// <summary>Other Season Recap DLLs in the plugins folder (paths relative to it), "" when none.</summary>
        private static string OtherCopies()
        {
            try
            {
                string own = Path.Combine(Folder ?? "", "SeasonRecapAI.dll");   // hot-v1: the loader
                string root = Paths.PluginPath;
                var found = new List<string>();
                foreach (string f in Directory.GetFiles(root, "*.dll", SearchOption.AllDirectories))
                {
                    if (string.Equals(Path.GetFullPath(f), Path.GetFullPath(own), StringComparison.OrdinalIgnoreCase)) continue;
                    string name = Path.GetFileNameWithoutExtension(f);
                    string product = "";
                    try { var vi = System.Diagnostics.FileVersionInfo.GetVersionInfo(f); product = (vi.ProductName ?? "") + " " + (vi.FileDescription ?? ""); } catch (Exception) { }
                    bool ours = name.StartsWith("SeasonRecap", StringComparison.OrdinalIgnoreCase) || name.StartsWith("SeasonReview", StringComparison.OrdinalIgnoreCase)
                        || product.IndexOf("Season Recap", StringComparison.OrdinalIgnoreCase) >= 0 || product.IndexOf("SeasonReview", StringComparison.OrdinalIgnoreCase) >= 0;
                    if (ours) found.Add(f.Substring(root.Length).TrimStart('\\', '/'));
                }
                return string.Join(", ", found.Take(4));
            }
            catch (Exception) { return ""; }
        }

        /// <summary>" (abc1234)": the commit the DLL was built from, so an outdated copy in the
        /// plugins folder shows in the log. Empty if the build did not record one.</summary>
        private static string BuildCommit()
        {
            try
            {
                var info = typeof(Plugin).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
                int plus = info?.IndexOf('+') ?? -1;
                if (plus < 0 || plus + 1 >= info.Length) return "";
                var commit = info.Substring(plus + 1);
                return " (" + (commit.Length > 7 ? commit.Substring(0, 7) : commit) + ")";
            }
            catch (Exception) { return ""; }
        }

        internal static string ReportFolder()
        {
            if (!string.IsNullOrWhiteSpace(OutputFolder.Value)) return OutputFolder.Value.Trim();
            // Under Proton this resolves to C:\users\steamuser\Documents inside the game's prefix.
            return Path.Combine(DefaultUserDataFolder(), "SeasonReviews-KO");
        }

        internal static ArtworkFolders ArtworkLocations()
        {
            var folders = new List<string> { UserDataFolder(), DefaultUserDataFolder() };
            foreach (var variable in new[] { "OneDrive", "OneDriveConsumer", "OneDriveCommercial" })
            {
                var oneDrive = Environment.GetEnvironmentVariable(variable);
                if (!string.IsNullOrWhiteSpace(oneDrive))
                    folders.Add(Path.Combine(oneDrive, "Documents", "Sports Interactive", "Football Manager 27"));
            }
            folders.Add(Paths.GameRootPath);
            return new ArtworkFolders(folders.Where(Directory.Exists).Distinct(StringComparer.OrdinalIgnoreCase).ToArray(),
                TrophyPackFolder.Value, LogoPackFolder.Value, FacePackSetting());
        }

        /// <summary>face-dir-v1: face pack folders from the config (「설치·관리」) plus the one picked in 야고비 ⚙️ 설정
        /// (%LOCALAPPDATA%\Yagobi\facepack.txt, written by Yagobi.exe), ';' between them. Read on every artwork load, so
        /// a new pick counts from the next refresh without restarting FM.</summary>
        internal static string FacePackSetting()
        {
            string fromConfig = FacePackFolder?.Value ?? "";
            string fromApp = "";
            try
            {
                string file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "facepack.txt");
                if (File.Exists(file)) fromApp = File.ReadAllText(file).Trim();
            }
            catch (Exception) { }
            return string.Join(";", new[] { fromApp, fromConfig }.Where(v => !string.IsNullOrWhiteSpace(v)));
        }

        internal static string FmUserFolder() => UserDataFolder();   // tsc-v1

        private static string UserDataFolder()
        {
            const string option = "--user_data_location=";
            var args = Environment.GetCommandLineArgs();
            for (int i = 1; i < args.Length; i++)
            {
                if (args[i].StartsWith(option, StringComparison.OrdinalIgnoreCase) && args[i].Length > option.Length)
                    return args[i].Substring(option.Length).Trim('"');
                if (args[i].Equals("--user_data_location", StringComparison.OrdinalIgnoreCase) && i + 1 < args.Length)
                    return args[i + 1].Trim('"');
            }
            return DefaultUserDataFolder();
        }

        private static string DefaultUserDataFolder() => Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Sports Interactive", "Football Manager 27");

        internal static string StatePath() => Path.Combine(Paths.ConfigPath, Guid + ".reported.txt");
        internal static string PopupStatePath() => Path.Combine(Paths.ConfigPath, Guid + ".popup.txt");
        internal static string AchievementStatePath() => Path.Combine(Paths.ConfigPath, Guid + ".achievements.txt");

        internal static void LoadArtworkDecoder()
        {
            if (_artworkDecoderLoaded) return;
            var assembly = typeof(Plugin).Assembly;
            var context = AssemblyLoadContext.GetLoadContext(assembly) ?? AssemblyLoadContext.Default;
            if (!context.Assemblies.Any(a => a.GetName().Name == "StbImageSharp"))
            {
                var decoder = Path.Combine(Folder, "StbImageSharp.dll");
                context.LoadFromAssemblyPath(decoder);
            }
            _artworkDecoderLoaded = true;
        }

        /// <summary>
        /// Small resource of its own so a load check never has to parse the entire report language.
        /// </summary>
        internal static Strings CheckStrings()
        {
            string code = string.Equals(Language.Value?.Trim(), "ko", StringComparison.OrdinalIgnoreCase) ? "ko" : "en";
            return Strings.Parse(code, ReadEmbedded("check-" + code));
        }

        /// <summary>
        /// Report text in the configured language. A lang/&lt;code&gt;.txt file next to the plugin
        /// wins over the built-in copy, so translations can be added without rebuilding.
        /// </summary>
        // lang-layer-v1 (PC 232 12-16: old lang\*.txt copies from 12-14 next to the core had no rcfm keys, so the AI 결산 showed raw
        // [rcfm.*] keys): a file on disk still wins key by key (a translator's copy), but any key it lacks comes from the language built
        // into this DLL, then English.
        internal static Strings LoadStrings()
        {
            var enEmb = Strings.Parse("en", ReadEmbedded("en") ?? "");
            var enDisk = ReadDisk("en");
            var english = enDisk != null ? Strings.Parse("en", enDisk, enEmb) : enEmb;
            var code = (Language.Value ?? "en").Trim().ToLowerInvariant();
            if (code == "en" || code.Length == 0) return english;
            var emb = ReadEmbedded(code);
            var codeEmb = emb != null ? Strings.Parse(code, emb, english) : null;
            var disk = ReadDisk(code);
            if (disk != null) return Strings.Parse(code, disk, codeEmb ?? english);
            if (codeEmb != null) return codeEmb;
            L.LogWarning($"Language '{code}' not found; using English.");
            return english;
        }

        private static string ReadDisk(string code)
        {
            try
            {
                var folder = Folder;
                if (!string.IsNullOrEmpty(folder))
                {
                    var file = Path.Combine(folder, "lang", code + ".txt");
                    if (File.Exists(file)) return File.ReadAllText(file);
                }
            }
            catch (Exception e) { L.LogWarning($"Could not read language file '{code}': {e.Message}"); }
            return null;
        }

        private static string ReadEmbedded(string code)
        {
            using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream($"SeasonReview.lang.{code}.txt");
            if (stream == null) return null;
            using var reader = new StreamReader(stream);
            return reader.ReadToEnd();
        }
    }
}
