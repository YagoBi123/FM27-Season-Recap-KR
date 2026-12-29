using System;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// fm-link-v1 (jacob 12-25 23:02 KST "1번 + 2번 같이"): Yagobi and FM follow each other. This is the part the web server
    /// touches: what FM shows now (goes out with /api/version) and the one screen the page asks FM to open.
    /// The game side is FmLink (plugin). Opening a screen is what a click in FM does; no game value is written.
    /// </summary>
    internal static class FmLinkState
    {
        private static readonly object Gate = new();

        // ---- what FM shows ----
        private static volatile string _view; // {"k":"p","id":…,"n":"…"} or null (a menu screen, a match, no page watching)
        internal static string View => _view;

        internal static void Show(string kind, uint? id, string name, string date = null, string away = null)
        {
            var b = new System.Text.StringBuilder(96).Append("{\"k\":\"").Append(kind).Append('"');
            if (id is uint n) b.Append(",\"id\":").Append(n.ToString(CultureInfo.InvariantCulture));
            if (name != null) b.Append(",\"n\":").Append(JsonSerializer.Serialize(name));
            if (away != null) b.Append(",\"a\":").Append(JsonSerializer.Serialize(away));
            if (date != null) b.Append(",\"d\":").Append(JsonSerializer.Serialize(date));
            _view = b.Append('}').ToString();
        }
        internal static void Hide() => _view = null;
        /// <summary>side-v1: a menu screen, by the number of FM's main tab. Kinds: p player, c club, l competition, m match, t tab.</summary>
        internal static void ShowTab(int tab) => _view = "{\"k\":\"t\",\"t\":" + tab.ToString(CultureInfo.InvariantCulture) + "}";

        // The page says every so often that it follows; without that nothing is read in the game.
        private static long _wantAt = long.MinValue / 2;
        internal static void Want(bool on) => System.Threading.Volatile.Write(ref _wantAt, on ? Environment.TickCount64 : long.MinValue / 2);
        internal static bool Wanted => Environment.TickCount64 - System.Threading.Volatile.Read(ref _wantAt) < 90000;

        // ---- opening a screen ----
        internal sealed class Ask { public int N; public string Kind; public uint Id; public string Screen; }

        /// <summary>The screens a page may ask for: the word the page uses → FM's own name of the bookmark.</summary>
        internal static string Bookmark(string screen) => screen switch
        {
            "training" => "TrainingBookmark",
            "squad" => "FirstTeamBookmark",
            "transfer" => "TransferActivityBookmark",
            "fixtures" => "FixtureScheduleBookmark",
            "scout" => "PlayerRecommendationsBookmark",
            "shortlist" => "PlayerShortlistBookmark",
            "search" => "PlayerDatabaseBookmark",
            "youth" => "YouthSetupBookmark",
            "setpieces" => "SetPiecesBookmark",
            "finance" => "FinancesBookmark",
            "messages" => "MessagesBookmark",
            _ => null,
        };
        /// <summary>FM's 전술 screen is a main tab, not a bookmark.</summary>
        internal const string Tactics = "tactics", TacticsPanel = "TacticalPlannerTool";

        private static Ask _ask;
        private static int _n;
        private static DateTime _askedAt = DateTime.MinValue;
        private static string _status = "{\"n\":0,\"state\":\"idle\"}";

        /// <summary>POST /api/fm/open. {"player":123} or {"screen":"training"}.</summary>
        public static string Queue(string body)
        {
            var ask = new Ask();
            try
            {
                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;
                if (root.TryGetProperty("player", out var p) && (p.ValueKind == JsonValueKind.Number ? p.TryGetUInt32(out uint id)
                    : uint.TryParse(p.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out id)) && id > 0) { ask.Kind = "player"; ask.Id = id; }
                else if (root.TryGetProperty("screen", out var s) && s.GetString() is string name && (name == Tactics || Bookmark(name) != null)) { ask.Kind = "screen"; ask.Screen = name; }
            }
            catch (Exception) { }
            if (ask.Kind == null) return "{\"n\":0,\"state\":\"fail\",\"why\":\"bad\"}";
            lock (Gate)
            {
                // A double click opens it once.
                if ((DateTime.UtcNow - _askedAt).TotalMilliseconds < 400) return "{\"n\":" + _n + ",\"state\":\"wait\"}";
                _askedAt = DateTime.UtcNow; ask.N = ++_n; _ask = ask;
                return _status = "{\"n\":" + _n + ",\"state\":\"wait\"}";
            }
        }

        /// <summary>The waiting request, once. One older than five seconds is dropped: nobody expects FM to jump later.</summary>
        internal static Ask Take()
        {
            if (_ask == null) return null;
            lock (Gate)
            {
                var a = _ask; _ask = null;
                if (a != null && (DateTime.UtcNow - _askedAt).TotalSeconds > 5) { _status = "{\"n\":" + a.N + ",\"state\":\"fail\",\"why\":\"late\"}"; return null; }
                return a;
            }
        }

        /// <summary>why: match, busy, player, screen, error; null = opened.</summary>
        internal static void Done(Ask a, string why)
        {
            lock (Gate) if (a.N == _n) _status = "{\"n\":" + a.N + ",\"state\":\"" + (why == null ? "ok" : "fail") + "\"" + (why == null ? "" : ",\"why\":\"" + why + "\"") + "}";
        }
        public static string Status { get { lock (Gate) return _status; } }
    }
}
