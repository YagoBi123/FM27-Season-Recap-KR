// The 정보판 and the GOAL scene. Run: python3 gen.py ai/SeasonRecapAI . && dotnet run (Gen.cs is the real ReportPanel.InFmGoalBoard.cs; same for basic/SeasonRecap)
using System;
struct Rect { public float x, y, width, height; public Rect(float a, float b, float c, float d) { x = a; y = b; width = c; height = d; }
    public float xMin => x; public float xMax => x + width; public float yMax => y + height; public float yMin { get => y; set { height += y - value; y = value; } } }
static class Time { public static int frameCount; }
static class Mathf { public static float Min(float a, float b) => MathF.Min(a, b); public static float Max(float a, float b) => MathF.Max(a, b); }
class BoardModel { }
class Box { public Rect worldBound; }
class Lab { public float U; }
class GoalBandView { public float Width, Height; public bool Folded, Styled; public Lab Lab = new(); }
class Spec { public float Y; }
class Art { public Spec Row; }
class Pair { public bool Pill, Over, Broken; public Art Art; }
class Mover { public Rect Seen, StripBounds; public bool SeenRect(out Rect r) { r = Seen; return true; } }
partial class ReportPanel
{
    enum IgMode { None, Var, Band, BandPullback, Moment, Check }
    const float PairWide = 1148f, PairLeft = 66f, PairSize = .7f, PairCell = 130f, SheetLeft = 26f, SheetWide = 1188f, RowHigh = 92f, LabTop = 112f, LabHigh = 134f, FxLeft = 20f, FxTop = 143f, DeskUnit = 1f;
    const double GoalFxIn = 1.7, PlateIn = 1.05;
    bool _igPlateUp, _gtUp, _igOn = true, _igBroken, _open, InFmStatsHeld, _deskBreak, GoalFxActive = true, GoalReplay, GoalLabOn = true, _boardOn = true;
    object _igObject = new(); Box _igCard = new(); GoalBandView _igBand; Pair _pair; Mover _mvBoard = new(), _mvGoal = new(); IgMode _igMode; string GoalFxId;
    int _igHs, _igAs; DateTime _igShownAt, _infoNextData, _deskNextPaint, _deskStripUntil; BoardModel _boardFlash, _turn = new();
    bool IsInFmGoalShowing => _igMode != IgMode.None;
    BoardModel StepInFmInfoRotation(DateTime now) => _turn;

    static int bad, n; static void Ok(bool c, string s) { n++; if (!c) { bad++; Console.WriteLine("FAIL " + s); } }

    // 1080p (2400 x 1350 panel units), the plate's upper left corner in pixels
    ReportPanel At(string scene, float px, float py, float zoom)
    {
        float u = .7237f, k = .8f; GoalFxId = scene;
        _igBand = new() { Width = 1240 * u, Height = 300 * u }; _igBand.Lab.U = u;
        float l = scene == null ? 26 : 38, t = scene == null ? 112 : 47, low = scene == null ? 54 : 0;
        _igCard.worldBound = new Rect(px / k - l * u * zoom, py / k - t * u * zoom, 1240 * u * zoom, 300 * u * zoom);
        _mvGoal.Seen = new Rect(px / k, py / k, (1240 - 2 * l) * u * zoom, (300 - t - low) * u * zoom);
        _igMode = IgMode.Band; _igPlateUp = true; Time.frameCount++; return this;
    }
    static void Main()
    {
        foreach (var scene in new[] { "glass", null })
        {
            var p = new ReportPanel(); p._mvBoard.StripBounds = new Rect(890, 8, 450, 100);   // the board's own place, 712 to 1072 px across, down to 86 px
            Ok(!p.At(scene, 560, 400, 1f).GoalOverBoard(), "in the middle they do not meet");
            Ok(p.At(scene, 920, 64, 1.25f).GoalOverBoard(), "right under FM's buttons the plate lies over the board");
            Ok(!p.At(scene, 1080, 64, 1f).GoalOverBoard(), "beside the board");
            Ok(!p.At(scene, 560, 120, 1f).GoalOverBoard(), "right below the board");
            p._mvBoard.StripBounds = new Rect(1000, 780, 450, 100);   // the board pulled down: only the names reach it
            Ok(p.At(scene, 560, 505, 1f).GoalOverBoard(), "the names lie over the board");
            Ok(!p.At(scene, 560, 720, 1f).GoalOverBoard(), "the plate below the board");
            var all = p.At(scene, 560, 400, 1f).GoalWithNames(p._mvGoal.Seen); var plate = p._mvGoal.Seen;
            Ok(MathF.Abs(all.x - plate.x) < .1f && MathF.Abs(all.width - plate.width) < .1f && all.y == plate.y && all.yMax > plate.yMax + 40f, "the frame takes the names in and is as wide as the plate");
            p._pair = new Pair { Over = true, Pill = scene == null }; all = p.GoalWithNames(plate); Ok(all.yMax == plate.yMax && all.y < plate.y - 40f, "also over the plate"); p._pair = null;
            p._igPlateUp = false; Time.frameCount++; Ok(!p.GoalOverBoard(), "nothing drawn yet, nothing covered");
        }
        var b = new ReportPanel { _igHs = 0, _igAs = 0 }; var t0 = new DateTime(2026, 1, 1); var now = t0;
        void Go(double s, int h, int a) { now = t0.AddSeconds(s); b.SampleGoalAhead(now, h, a); }
        Go(0, 0, 0); Ok(!b._goalAhead, "quiet play"); var card = b.StepBoardPage(now);
        Go(1, 1, 0); Ok(b._goalAhead, "FM has the goal, the scene has not looked");
        b._igHs = 1; b._igMode = IgMode.Band; Go(1.3, 1, 0); Ok(b._goalAhead, "the plate is being made ready");
        b._turn = new BoardModel(); Ok(b.StepBoardPage(now) == card, "the card does not turn meanwhile");
        b._igPlateUp = true; b._igShownAt = now; Go(2, 1, 0); Ok(b._goalAhead, "the plate is coming in");
        Go(3.2, 1, 0); Ok(!b._goalAhead, "the plate stands"); Ok(b.StepBoardPage(now) == b._turn, "and the board goes on");
        b._igMode = IgMode.None; b._igPlateUp = false; b.GoalReplay = true; b._turn = null; Go(12, 1, 0); Ok(!b._goalAhead && b.StepBoardPage(now) != null, "a replay keeps the card");
        Go(13, 0, 0); Ok(!b._goalAhead, "a replay with the older score is no news");
        Go(14, 2, 0); Ok(b._goalAhead, "a goal first seen in a replay waits"); Go(40, 2, 0); Ok(b._goalAhead, "for all of it");
        b.GoalReplay = false; b._igHs = 2; b._igMode = IgMode.Band; Go(41, 2, 0); Ok(b._goalAhead, "and for its plate");
        b._igMode = IgMode.None; Go(42, 2, 0); Ok(!b._goalAhead, "done");
        Go(50, 1, 0); Ok(b._goalAhead, "a goal taken back waits for its scene"); Go(59, 1, 0); Ok(!b._goalAhead, "but never for good");
        b._aheadSince = default; b._igOn = false; Go(60, 3, 0); Ok(!b._goalAhead, "GOAL switched off: the board is free");
        Console.WriteLine((n - bad) + "/" + n);
    }
}
