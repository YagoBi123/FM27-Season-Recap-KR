using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;
using System.Threading;

namespace SeasonReview
{
    // The menu reads the same fields as mod-ovck. No arrangement profile is saved.
    // Each press produces a single inverse, including when the press changed a group.
    internal static partial class ArrangeRows
    {
        private static int _revision;
        internal static int Revision => Volatile.Read(ref _revision);
        internal static void Changed() => Interlocked.Increment(ref _revision);
        internal static string[] Legacy;   // active pieces for TXT-only users, captured on the FM thread
        internal static bool Busy => InFmCfg.RowsBusy;
        internal static volatile string Error = "";

        private static string Read(string id, string key) => InFmCfg.RowValue(id, key);
        private static string Ui(string key) => Read("ui", key) ?? "";
        private static Action Set(string id, string key, object value) => InFmCfg.EditRows((id, key, value));

        // TIMES in mod-ovck.js; the GOAL without a value stays 5 s as FM plays it. A missing value means the default, not the smallest value.
        private static (int Low, int High, int First) Seconds(string id) => id switch
        {
            "board" => (4, 30, 8), "cap" or "scorer" => (5, 30, 15), "goal" => (3, 20, 5), _ => default
        };
        internal static int Time(string id)
        {
            var (low, high, first) = Seconds(id);
            return int.TryParse(Read(id, id == "board" ? "rot" : "hold"), NumberStyles.Integer, CultureInfo.InvariantCulture, out int n) && n > 0
                ? Math.Clamp(n, low, high) : first;
        }
        internal static Action SetTime(string id, int seconds)
        {
            var (low, high, _) = Seconds(id);
            int to = Math.Clamp(seconds, low, high);
            return high == 0 || to == Time(id) ? null : Set(id, id == "board" ? "rot" : "hold", to);
        }
        internal static bool Joined => Read("cap", "where") == "one";
        internal static Action SetJoined(bool on) => on == Joined ? null : Set("cap", "where", on ? "one" : "board");
        internal static bool English => Read("goal", "lang") == "en";
        internal static Action SetEnglish(bool on) => on == English ? null : Set("goal", "lang", on ? "en" : "ko");

        internal static Action Toggle(string id, bool on)
        {
            string kind = id switch
            {
                "subcard" => "kick", "mosave" => "save", "morank" => "rank",
                "mocup" => "cup", "barlow" => "change", "barmid" => "bell", _ => null
            };
            if (kind != null)
            {
                string old = Ui("mooff"), list = InFmCfg.OffList.With(old, kind, on);
                if (id != "subcard") return list == old ? null : Set("ui", "mooff", list);
                // One atomic change preserves independently configured switches on undo.
                if (list == old) return InFmCfg.EditRows(("subcard", "on", on), ("notice", "on", on));
                return InFmCfg.EditRows(("subcard", "on", on), ("notice", "on", on), ("ui", "mooff", list));
            }
            if (id != null && id.StartsWith("push-", StringComparison.Ordinal)) id = "mcard";
            return Array.IndexOf(InFmCfg.QuickIds, id) < 0 ? null : Set(id, "on", on);
        }

        // Same two caps as the three match presets. A custom pair has no selected preset.
        internal static int Amount
        {
            get
            {
                string caps = Ui("castmax");
                return (CastAmount.Cap(caps, "shot"), CastAmount.Cap(caps, "flow")) switch
                {
                    (3, 1) => 0, (6, 4) => 1, (12, 8) => 2, _ => -1
                };
            }
        }
        internal static Action SetAmount(int level)
        {
            if (level is < 0 or > 2 || level == Amount) return null;
            string caps = level switch { 0 => "shot:3,flow:1", 1 => "shot:6,flow:4", _ => "shot:12,flow:8" };
            foreach (string part in Ui("castmax").Split(',', StringSplitOptions.RemoveEmptyEntries))
                if (!part.StartsWith("shot:", StringComparison.Ordinal) && !part.StartsWith("flow:", StringComparison.Ordinal)) caps += "," + part;
            return Set("ui", "castmax", caps);
        }

        internal static string[] Kinds => Catalog.Kinds;
        private static class Catalog
        {
            internal static readonly string[] Kinds = CastStore.Kinds.Split(',');
        }
        internal static string CastName(string kind) => kind switch
        {
            "long" => "길어지는 GOAL", "board" => "점수판에서 터지는 골", "film" => "영화 화면",
            "path" => "골이 된 길", "ghost" => "골 넣은 움직임", "hard" => "골 난이도", "lead" => "득점 순위",
            "wall" => "슛 앞에 선 수비", "open" => "노마크 거리", "mouth" => "골문 어디로", "miss" => "얼마나 빗나갔나",
            "bat" => "오늘 이 선수의 슛", "again" => "위에서 다시 보기", "free" => "프리킥 거리와 벽", "one" => "골키퍼와 1대1",
            "tail" => "긴 패스", "sprint" => "전력 질주", "dribble" => "몇 명 제쳤나", "chase" => "따라붙는 간격",
            "keeper" => "골키퍼가 나온 거리", "clutch" => "1 대 3을 막았다", "pull" => "누가 끌고 갔나", "score" => "맞대결 중간 점수",
            "xi" => "선발 명단", "dir" => "공격 방향", "ring" => "발밑 표시", "tag" => "머리 위 기록",
            "combo" => "패스 콤보", "siege" => "몰아붙인 시간", "back" => "바로 되찾기", "best" => "오늘 최고 기록 띠",
            "flow" => "흐름 뒤집힘", "tower" => "실시간 순위", "run" => "컵에서 여기까지 온 길", "point" => "우승·승격 포인트",
            "over" => "상대를 넘긴 패스", "more" => "수적 우위", "count" => "역습 시계", "turn" => "상대가 바꿨다",
            "after" => "전술 바꾼 뒤", "offside" => "오프사이드 선", "cross" => "크로스가 떨어진 자리",
            "pen" => "페널티킥 차기 직전", "duel" => "맞대결", "race" => "순위 경쟁", "climb" => "최근 순위 그래프", _ => kind
        };

        // Tray construction visits all 46 kinds. Expand an older list only once per change.
        private static string _cast, _full;
        private static string Active()
        {
            string text = Ui("cast");
            if (text != _cast) { _cast = text; _full = CastStore.Full(text); }
            return _full;
        }
        private static bool Has(string list, string kind)
        {
            var span = list.AsSpan();
            while (!span.IsEmpty)
            {
                int at = span.IndexOf(',');
                if (at < 0) return span.SequenceEqual(kind);
                if (span.Slice(0, at).SequenceEqual(kind)) return true;
                span = span.Slice(at + 1);
            }
            return false;
        }
        internal static int How(string kind) => !Has(Active(), kind) ? 2 : Has(Ui("castless"), kind) ? 1 : 0;
        private static List<string> CastListOf(string text)
        {
            var list = new List<string>(CastStore.Full(text).Split(',', StringSplitOptions.RemoveEmptyEntries));
            list.RemoveAll(k => k is "none" or "v2" or "v3" or "v4");
            return list;
        }
        // Keep both version markers even when enabling the first kind from 'none'.
        private static string CastText(List<string> list) => list.Count == 0 ? "none" : string.Join(",", list) + ",v2,v3,v4";
        internal static Action SetHow(string kind, int mode)
        {
            if (Array.IndexOf(Kinds, kind) < 0 || mode is < 0 or > 2 || mode == How(kind)) return null;
            var edits = new List<(string, string, object)>();
            string active = Active(), less = Ui("castless");
            if (Has(active, kind) == (mode == 2))
            {
                var list = CastListOf(active);
                list.RemoveAll(k => k == kind);
                if (mode != 2) list.Add(kind);
                edits.Add(("ui", "cast", CastText(list)));
            }
            if (Has(less, kind) != (mode == 1))
                edits.Add(("ui", "castless", mode == 1 ? CastAmount.With(less, kind) : CastAmount.Without(less, kind, "")));
            // castFlip on the web raises a zero budget when re-enabling a graphic.
            string group = kind == "best" ? "flow" : CastAmount.Group(kind), caps = Ui("castmax");
            if (mode != 2 && group != "" && CastAmount.Cap(caps, group) == 0)
                edits.Add(("ui", "castmax", caps.Replace(group + ":0", group == "shot" ? "shot:3" : "flow:1")));
            return InFmCfg.EditRows(edits.ToArray());
        }
        internal static Action SetCastAll(bool on)
        {
            // Only graphics of this screen. Keep today's choices for 맞대결 and
            // 순위 경쟁 even when they have changed since we put the group away.
            static bool InMatch(string k) => k is not ("duel" or "race") && Array.IndexOf(Kinds, k) >= 0;
            string now = Ui("cast");
            var current = CastListOf(now);
            if (on == current.Exists(InMatch)) return null;
            if (!on)
            {
                current.RemoveAll(InMatch);
                return InFmCfg.EditRows(("ui", "castwas", now), ("ui", "cast", CastText(current)));
            }
            var restore = CastListOf(Ui("castwas"));
            if (!restore.Exists(InMatch)) restore = CastListOf(CastStore.First);
            current.AddRange(restore.FindAll(InMatch));
            return Set("ui", "cast", CastText(current));
        }
    }

    internal static partial class InFmCfg
    {
        // One ordered worker for row presses. The FM thread can read a change or undo it
        // immediately. Under SaveGate we merge only the touched keys into the current file.
        private sealed class RowBatch
        {
            internal string Folder = ConfigFolder;
            internal string[] Seed = ArrangeRows.Legacy;
            internal (string Id, string Key, object Value)[] Edits;
            internal string[] Previous;
            internal JsonElement[] Saved;
            internal bool[] HadObject;
            internal bool HadPieces, HadUi, Committed;
        }
        private static Queue<(RowBatch Batch, bool Undo)> _rows;
        internal static bool RowsBusy { get { lock (Gate) return _rows != null; } }
        internal static string RowValue(string id, string key)
        {
            lock (Gate)
            {
                string value = GetStr(id, key, null);
                if (_rows != null)
                    foreach (var (batch, undo) in _rows)
                        for (int i = 0; i < batch.Edits.Length; i++)
                        {
                            var edit = batch.Edits[i];
                            if (edit.Id == id && edit.Key == key) value = undo ? batch.Previous[i] : Convert.ToString(edit.Value, CultureInfo.InvariantCulture);
                        }
                return value;
            }
        }
        internal static Action EditRows(params (string Id, string Key, object Value)[] edits)
        {
            if (edits.Length == 0 || MasterExplicitlyOff) return null;
            var batch = new RowBatch { Edits = edits, Previous = Array.ConvertAll(edits, row => RowValue(row.Id, row.Key)) };
            Submit(false);
            return () => Submit(true);

            void Submit(bool undo)
            {
                lock (Gate)
                {
                    bool first = _rows == null;
                    (_rows ??= new()).Enqueue((batch, undo));
                    if (first) _ = System.Threading.Tasks.Task.Run(WriteRows);
                }
                ArrangeRows.Changed();
            }
        }
        private static void WriteRows()
        {
            while (true)
            {
                RowBatch batch; bool undo;
                lock (Gate) (batch, undo) = _rows.Peek();
                bool done = false;
                try
                {
                    lock (SaveGate)
                        if (batch.Folder == ConfigFolder && JsonPath != null && (!undo || batch.Committed)) done = MergeRows(batch, undo);
                }
                catch (Exception) { } // invalid config, denied or locked: keep the previous file
                ArrangeRows.Error = done ? "" : "설정을 저장하지 못했어요";
                InFmPushStore.PollAsked = true;
                if (done) ArrangeRows.Refresh();
                lock (Gate)
                {
                    _rows.Dequeue();
                    if (_rows.Count == 0) _rows = null;
                    ArrangeRows.Changed();
                    if (_rows == null) return;
                }
            }
        }
        private static bool MergeRows(RowBatch batch, bool undo)
        {
            string path = JsonPath;
            if (ReadQuickSwitch(System.IO.Path.Combine(ConfigFolder, "yagobi-infm.txt"), out var words) < 0) return false;
            using var doc = JsonDocument.Parse(ReadCurrentConfig(path));
            var fields = QuickObject(doc.RootElement);
            var ui = QuickChild(fields, "ui");
            var pieces = QuickChild(fields, "pieces");
            if (!fields.TryGetValue("on", out var master))
            {
                if (undo || batch.Seed == null || !SeedQuickLegacy(words, batch.Seed, fields, ui, pieces)) return false;
                fields["on"] = JsonSerializer.SerializeToElement(true);
                fields["ui"] = JsonSerializer.SerializeToElement(ui);
                fields["pieces"] = JsonSerializer.SerializeToElement(pieces);
            }
            else if (master.ValueKind != JsonValueKind.True) return false;
            if (!undo)
            {
                batch.Saved = new JsonElement[batch.Edits.Length];
                batch.HadObject = new bool[batch.Edits.Length];
                batch.HadPieces = fields.ContainsKey("pieces"); batch.HadUi = fields.ContainsKey("ui");
            }

            for (int i = 0; i < batch.Edits.Length; ++i)
            {
                var (id, key, value) = batch.Edits[i];
                bool isUi = id == "ui";
                var parent = isUi ? fields : pieces;
                var target = isUi ? ui : QuickChild(pieces, id);
                if (!undo)
                {
                    batch.HadObject[i] = isUi ? batch.HadUi : parent.ContainsKey(id);
                    if (target.TryGetValue(key, out var old)) batch.Saved[i] = old.Clone();
                    target[key] = JsonSerializer.SerializeToElement(value);
                }
                else if (batch.Saved[i].ValueKind == JsonValueKind.Undefined) target.Remove(key);
                else target[key] = batch.Saved[i];
                if (undo && target.Count == 0 && !batch.HadObject[i]) parent.Remove(id);
                else parent[id] = JsonSerializer.SerializeToElement(target);
            }
            if (pieces.Count > 0 || batch.HadPieces) fields["pieces"] = JsonSerializer.SerializeToElement(pieces);
            else fields.Remove("pieces");
            batch.Committed = WriteConfig(path, fields);
            return batch.Committed;
        }
    }
}
