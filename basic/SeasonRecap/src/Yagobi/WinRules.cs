namespace Yagobi
{
    /// <summary>win-v2 (jacob 12-07 "진행이랑 경기 중 전환 시스템 새로 만들어서 고쳐보자 · 에러 안 나게"): the rules of the
    /// FM ↔ 야고비 window pairing, as plain decisions with no Windows calls in them, so they run in a test on any machine
    /// (tests/WinRulesTests). MainForm (WinDirector.cs) asks here what to do and only carries it out.
    ///
    /// One idea holds the whole thing together: while FM works (a 3D clip, or processing days after 진행), FM stays the
    /// ACTIVE window. 야고비 is then a "layer": shown above FM, never activated by a click, and the keyboard stays in FM.
    /// The window activation is never passed back and forth while FM is busy (that passing is where the stalls and FM's grey
    /// screen came from, 12-02 … 12-06).</summary>
    internal static class WinRules
    {
        // The side window reuses the dashboard WebView. Keep its page and z-order when the host reconnects or reopens.
        // A regular mini also outlives a disconnect or a trip to the tray. The side view sets both flags.
        internal static string DashboardAddress(string main, bool side, bool mini = false) => side ? main + "?mini=1&side=1" : mini ? main + "?mini=1" : main;
        internal static bool RestoreTopmost(bool side, bool pinned, bool mini = false) => side || mini || pinned;
        // side-chat-v1 (PC 12-29): the side window ends just above the fan chat it would lie on, as long as a readable part is left.
        internal static int SideHeight(int left, int top, int width, int height, int chatLeft, int chatTop, int chatWidth, int chatHeight, int gap, int least)
        {
            if (chatWidth <= 0 || chatHeight <= 0) return height;
            bool over = left < chatLeft + chatWidth && chatLeft < left + width && top < chatTop + chatHeight && chatTop - gap < top + height;
            int room = chatTop - gap - top;
            return over && room >= least ? System.Math.Min(height, room) : height;
        }
        internal static bool WatchSide(bool side, bool visible, bool minimized) => side && visible && !minimized;

        /// <summary>Free: an ordinary window, nothing managed. Layer: above FM without the activation.</summary>
        internal enum Mode { Free, Layer }
        /// <summary>Why the layer is up. Match: between 3D clips / half-time. Post: after full time. Run: 진행 (날짜 넘기기).</summary>
        internal enum Why { None, Match, Post, Run }
        /// <summary>Who owns the window in front. Neutral: an overlay, a toast, an invisible focus stealer or one of 야고비's
        /// own small windows: never "another app the user went to".</summary>
        internal enum Fg { None, Me, Fm, Neutral, Other }
        internal enum Act { None, Refuse, Keep, Show, ShowAndHandOver, ToFree, BehindOther, StepBack }

        internal struct Env
        {
            internal Fg Fg, LastFg;
            internal bool Ready, Mini, Pinned, FmFound, FmIconic, FmHung;
            internal double KeepAge;   // seconds since the page last asked for the layer
            internal int OtherTicks;   // ticks in a row with another app in front
        }

        /// <summary>Seconds without a word from the page before a layer ends by itself (a closed or reloaded page).</summary>
        internal const double KeepSeconds = 15;
        /// <summary>Ticks (200 ms each) another app must stay in front before the pair steps behind it: a taskbar click
        /// or a toast only flashes in front.</summary>
        internal const int OtherTicksToYield = 6;

        /// <summary>The page asks for the layer.</summary>
        internal static Act Enter(Mode mode, Why why, Env e)
        {
            if (!e.Ready || e.Mini || e.Pinned || why == Why.None) return Act.Refuse;
            if (mode == Mode.Layer) return Act.Keep;
            if (why == Why.Run)
            {
                // 진행: FM must be there to take the keyboard, and able to answer (a hung FM is never touched).
                if (!e.FmFound || e.FmIconic || e.FmHung) return Act.Refuse;
                if (e.Fg == Fg.Me) return Act.ShowAndHandOver;        // the click on ▶ made 야고비 active: hand it to FM once, before FM starts working
                if (e.Fg == Fg.Fm || e.Fg == Fg.Neutral) return Act.Show;
                return Act.Refuse;                                    // another app in front (or nothing): leave the desktop alone
            }
            if (e.Fg == Fg.Me) return Act.None;                       // the user is in 야고비 already: it simply stays the front window
            if (e.Fg == Fg.Fm || e.Fg == Fg.Neutral) return Act.Show;
            return Act.Refuse;                                        // jacob: only FM and 야고비 swap; a browser in front stays in front
        }

        /// <summary>Every 200 ms while the layer is up.</summary>
        internal static Act Tick(Mode mode, Why why, Env e)
        {
            if (mode != Mode.Layer) return Act.None;
            if (e.Pinned || e.Mini) return Act.ToFree;
            if (e.KeepAge > KeepSeconds) return why == Why.Run ? Act.ToFree : Act.StepBack;
            // layer-click-v1 (PC 12-07: a click in the layer made 야고비 active, the layer ended and the click on
            // "FM 화면 보기" was lost): between clips the layer stays up when 야고비 becomes the active window, so its
            // buttons keep working; the next clip hands the keyboard to FM (FmFrontKind 2). 진행 still ends its layer:
            // FM must not start working while 야고비 holds the keyboard.
            if (e.Fg == Fg.Me) return why == Why.Run ? Act.ToFree : Act.Keep;
            if (e.Fg == Fg.Fm && e.FmIconic) return Act.StepBack;
            if (e.Fg == Fg.Fm && e.LastFg == Fg.Other) return Act.StepBack;   // FM picked from the taskbar: the user chose FM
            if (e.Fg == Fg.Other) return e.OtherTicks >= OtherTicksToYield ? Act.BehindOther : Act.Keep;
            return Act.Keep;
        }

        /// <summary>진행 layer: Space belongs to 야고비 (one day on) only while FM has the keyboard, the mouse is over 야고비
        /// and nothing is being typed. Anywhere else Space is FM's own.</summary>
        internal static bool SpaceKey(Mode mode, Why why, Fg fg, bool cursorOverMe, bool typing)
            => mode == Mode.Layer && why == Why.Run && fg == Fg.Fm && cursorOverMe && !typing;

        /// <summary>A 3D clip (or "FM 화면 보기"): what the hand-back to FM needs. 0 = nothing (another app in front),
        /// 1 = 야고비 only steps behind FM (FM is active already: no activation changes hands), 2 = 야고비 was the active
        /// window and gives the activation to FM, 3 = a focus stealer holds it and FM takes it back.</summary>
        internal static int FmFrontKind(Fg fg, bool pinned)
        {
            if (pinned) return 0;
            if (fg == Fg.Me) return 2;
            if (fg == Fg.Neutral) return 3;
            if (fg == Fg.Fm || fg == Fg.None) return 1;
            return 0;
        }

        internal static Why ParseWhy(string s) => s == "match" ? Why.Match : s == "post" ? Why.Post : s == "run" ? Why.Run : Why.None;
        internal static string Name(Why w) => w == Why.Match ? "match" : w == Why.Post ? "post" : w == Why.Run ? "run" : "";
    }
}
