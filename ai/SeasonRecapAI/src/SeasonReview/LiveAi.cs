using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// AI edition: lets the dashboard (Yagobi) ask the person's AI tool to write now — the front
    /// page, fans, interview and column as in the report, plus a match report, a preview of the next
    /// match, a verdict on each signing and a chant. The request is made on the game's thread from
    /// the last report the dashboard got; the AI runs in the background; the answer is kept like the
    /// report's own and the dashboard is read again so it shows up. Never throws into the game.
    /// </summary>
    internal static partial class LiveAi
    {
        private static readonly object Gate = new();
        private static ReportDocument _document;
        private static bool _wanted, _auto;
        private static Task<AiResult> _task;
        private static string _state = "idle", _engine, _error;
        private static DateTime _started, _finished;
        private const int CooldownSeconds = 90;

        /// <summary>Connects the dashboard's AI button. Called once at start-up.</summary>
        public static void Install()
        {
            LiveHub.AiPart = AiLive.Build;
            LiveServer.AiStatus = Status;
            LiveServer.AiStart = Request;
            LiveServer.AiAsk = Ask;
            LiveServer.AiToon4 = ToonRoute;
        }

        /// <summary>The latest report the dashboard was given (the request is built from it).</summary>
        public static void Remember(ReportDocument document)
        {
            lock (Gate) _document = document;
        }

        /// <summary>From the dashboard (server thread): write when the game's thread next gets to it.</summary>
        private static string Request(bool auto)
        {
            lock (Gate)
            {
                if (_task == null && !_wanted && !_toonBusy)
                {
                    bool cooling = _finished != default && (DateTime.UtcNow - _finished).TotalSeconds < CooldownSeconds;
                    if (!(auto && cooling)) { _wanted = true; _auto = auto; _error = null; }
                }
            }
            return Status();
        }

        private static string Status()
        {
            string engine = null;
            try { engine = AiEngines.Pick(Plugin.AiEngine?.Value); } catch (Exception) { }
            lock (Gate)
            {
                string state = _task != null ? "running" : _wanted ? "queued" : _state;
                return JsonSerializer.Serialize(new
                {
                    edition = true,
                    state,
                    engine = AiEdition.EngineLabel(_task != null ? _engine : engine),
                    ready = engine != null,
                    sees = AiEngines.Sees(engine), // shot-v1: the picked AI can read a pasted screenshot
                    toon4Ready = engine == "api",
                    error = _error,
                    started = _started == default ? null : _started.ToString("o", CultureInfo.InvariantCulture),
                    finished = _finished == default ? null : _finished.ToString("o", CultureInfo.InvariantCulture),
                    seconds = _task != null ? (int)(DateTime.UtcNow - _started).TotalSeconds : 0,
                    auto = _auto,
                    asking = _askKey,
                    pieces = true, // v5.18: the page may ask for any piece ("piece" kind, its own task and JSON)
                    askSeconds = _askTask != null ? (int)(DateTime.UtcNow - _askStarted).TotalSeconds : 0,
                    askError = _askError,
                    askErrorCode = _askErrorCode,   // ai-wait-v1
                    askFailed = _askFailed,
                    answers = StatusAnswers(),
                });
            }
        }

        /// <summary>Every frame on the game's thread: starts a waiting request and takes a finished answer.</summary>
        public static void Tick()
        {
            try
            {
                Task<AiResult> done = null;
                ReportDocument document = null;
                lock (Gate)
                {
                    if (_task != null && _task.IsCompleted) { done = _task; _task = null; }
                    else if (_task == null && _wanted && _document != null) { _wanted = false; _starting = true; document = _document; }
                    else if (_task == null && _wanted && _document == null) { _wanted = false; _state = "error"; _error = "아직 게임 정보를 받지 못했어요. 잠시 뒤 다시 눌러 주세요."; }
                }
                if (done != null) Finish(done);
                if (document != null)
                {
                    try { Start(document); }
                    finally { lock (Gate) _starting = false; }
                }
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi AI: " + e.Message); }
        }

        private static void Start(ReportDocument document)
        {
            string configured = Plugin.AiEngine?.Value ?? "auto";
            string engine = AiEngines.Pick(configured);
            if (engine == null)
            {
                lock (Gate)
                {
                    _state = "error";
                    _error = string.Equals(configured.Trim(), "off", StringComparison.OrdinalIgnoreCase)
                        ? "설정에서 AI가 꺼져 있어요 (AI 연결 도우미에서 켤 수 있어요)."
                        : "이 PC에서 AI 도구(Claude · Codex · Gemini)를 찾지 못했어요. AI_연결_도우미.cmd를 실행하거나, 야고비의 ⚙️ AI 고르기에서 API 키(Claude · ChatGPT · Gemini · Grok 등)나 내 PC의 AI(Ollama · LM Studio)를 연결해 주세요.";
                }
                return;
            }
            var strings = Plugin.LoadStrings();
            AiEdition.ExtraRequest = Plugin.AiExtraRequest?.Value;
            string prompt;
            try
            {
                AiEdition.LiveFacts = Facts();
                prompt = AiEdition.Prompt(document, strings);
            }
            finally { AiEdition.LiveFacts = null; }
            string cache = AiEdition.CachePath(document);
            int timeout = Plugin.AiTimeoutSeconds?.Value ?? 300;
            string gameDate = document.GameDateText;
            bool final = document.Banner != null && document.Banner == strings.Get("banner.final");
            Plugin.L.LogInfo($"Yagobi AI: asking {engine} (up to {timeout} s).");
            lock (Gate)
            {
                _engine = engine;
                _started = DateTime.UtcNow;
                _state = "running";
                _task = Task.Run(() => AiEngines.Ask(prompt, engine, timeout, cache, final, gameDate));
            }
        }

        private static void Finish(Task<AiResult> task)
        {
            bool ok = task.Status == TaskStatus.RanToCompletion && task.Result != null;
            lock (Gate)
            {
                _finished = DateTime.UtcNow;
                _state = ok ? "done" : "error";
                _error = ok ? null : "AI가 글을 쓰지 못했어요: " + (task.Exception?.GetBaseException().Message ?? "답이 없어요");
            }
            if (ok)
            {
                Plugin.L.LogInfo("Yagobi AI: answer kept; reading the dashboard again.");
                LiveHub.RequestRefresh(); // the next report picks up the kept answer
            }
            else Plugin.L.LogWarning("Yagobi AI failed: " + (task.Exception?.GetBaseException().Message ?? "no answer"));
        }

        // ── Short pieces on request: a diary, advice on a note, a briefing on the next opponent ──

        internal sealed class Answer
        {
            public string kind { get; set; }
            public string id { get; set; }
            public string title { get; set; }
            public string text { get; set; }
            public List<string> points { get; set; } = new();
            public string at { get; set; }
            public string engine { get; set; }
            /// <summary>v5.18 "piece": the AI's whole JSON answer, for the page to read.</summary>
            public string data { get; set; }
            /// <summary>When it was written (UTC ticks): the status carries only the newest pieces.</summary>
            public long t { get; set; }
        }

        private static Dictionary<string, Answer> _answers;
        private static string _answersPath, _askKey, _askError, _askErrorCode, _askFailed;

        /// <summary>ai-wait-v1: a short kind for the last failure: timeout, auth, limit, notfound (null = other).</summary>
        private static string ErrorCode(Exception ex)
        {
            if (ex == null) return null;
            if (ex is TimeoutException) return "timeout";
            string m = ex.Message ?? "";
            if (System.Text.RegularExpressions.Regex.IsMatch(m, "429|rate.?limit|quota|usage limit|한도", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return "limit";
            if (System.Text.RegularExpressions.Regex.IsMatch(m, "401|unauthori[sz]ed|expired|log ?in again|re-?login|not logged|sign ?in", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return "auth";
            if (System.Text.RegularExpressions.Regex.IsMatch(m, "is not installed|not found|is not recognized", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return "notfound";
            return null;
        }
        private static Task<Answer> _askTask;
        private static DateTime _askStarted;

        /// <summary>From the dashboard (server thread): {"kind":"diary|note|scout","id":"…","text":"…"}. Runs in the background.</summary>
        private static string Ask(string body)
        {
            string kind = null, id = null, text = null, pieceTask = null; int wait = 0; byte[] image = null; bool badImage = false;
            try
            {
                using var json = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                var root = json.RootElement;
                if (root.ValueKind == JsonValueKind.Object)
                {
                    if (root.TryGetProperty("kind", out var k) && k.ValueKind == JsonValueKind.String) kind = k.GetString();
                    if (root.TryGetProperty("id", out var i) && i.ValueKind == JsonValueKind.String) id = i.GetString();
                    if (root.TryGetProperty("text", out var t) && t.ValueKind == JsonValueKind.String) text = t.GetString();
                    if (root.TryGetProperty("task", out var tk) && tk.ValueKind == JsonValueKind.String) pieceTask = tk.GetString();
                    // ai-wait-v1 (6.1 pack ②): "⏱ 더 기다리며 다시" asks once with a longer limit (1–15 min); the setting stays as it is
                    if (root.TryGetProperty("timeout", out var to) && to.ValueKind == JsonValueKind.Number && to.TryGetInt32(out var tv)) wait = Math.Clamp(tv, 60, 900);
                    // shot-v1: one screenshot the manager pasted into the chat (base64 JPEG or PNG, made small by the page)
                    if (root.TryGetProperty("image", out var im) && im.ValueKind == JsonValueKind.String) { image = AiEngines.Picture(im.GetString()); badImage = image == null; }
                }
            }
            catch (Exception) { }
            if (badImage)
            {
                lock (Gate) _askError = "붙여 넣은 그림을 읽지 못했어요. 다시 찍어서 붙여 넣어 주세요.";
                return Status();
            }
            if (kind is not ("diary" or "note" or "scout" or "training" or "coach" or "toon" or "colines" or "piece") || string.IsNullOrWhiteSpace(text)
                || (kind == "piece" && string.IsNullOrWhiteSpace(pieceTask)))
            {
                lock (Gate) _askError = "요청을 읽지 못했어요.";
                return Status();
            }
            id = string.IsNullOrWhiteSpace(id) ? "main" : id.Length > 60 ? id.Substring(0, 60) : id;
            if (text.Length > 12000) text = text.Substring(0, 12000);
            if (pieceTask != null && pieceTask.Length > 4000) pieceTask = pieceTask.Substring(0, 4000);
            string engine = null;
            try { engine = AiEngines.Pick(Plugin.AiEngine?.Value); } catch (Exception) { }
            lock (Gate)
            {
                if (_askTask != null || _toonBusy) return Status(); // one at a time
                if (engine == null) { _askError = "이 PC에서 AI 도구를 찾지 못했어요. AI_연결_도우미.cmd를 실행하거나, 야고비의 ⚙️ AI 고르기에서 API 키(Claude · ChatGPT · Gemini · Grok 등)나 내 PC의 AI(Ollama · LM Studio)를 연결해 주세요."; _askErrorCode = "notfound"; _askFailed = kind + ":" + id; return Status(); }
                if (image != null && !AiEngines.Sees(engine)) { _askError = AiEdition.EngineLabel(engine) + "은(는) 그림을 읽지 못해요. ⚙️ AI 고르기에서 그림을 읽는 AI를 골라 주세요."; return Status(); }
                _askError = null;
                _askKey = kind + ":" + id;
                _askStarted = DateTime.UtcNow;
                string prompt = kind == "piece" ? PiecePrompt(pieceTask, text) : AskPrompt(kind, text);
                int timeout = Plugin.AiTimeoutSeconds?.Value ?? 300;
                if (wait > timeout) timeout = wait;
                _askErrorCode = null;
                string key = _askKey, askKind = kind, askId = id;
                _askTask = Task.Run(() => RunAsk(engine, prompt, timeout, askKind, askId, image));
                _askTask.ContinueWith(task => FinishAsk(task, key));
            }
            return Status();
        }

        private static Answer RunAsk(string engine, string prompt, int timeout, string kind, string id, byte[] image)
        {
            string answer = AiEngines.Run(engine, prompt, timeout, image: image);
            int start = answer.IndexOf('{'), end = answer.LastIndexOf('}');
            var result = new Answer { kind = kind, id = id, engine = AiEdition.EngineLabel(engine), at = GameDateOfSnapshot() };
            if (start >= 0 && end > start)
            {
                try
                {
                    using var json = JsonDocument.Parse(answer.Substring(start, end - start + 1), new JsonDocumentOptions { AllowTrailingCommas = true, CommentHandling = JsonCommentHandling.Skip });
                    var root = json.RootElement;
                    string Str(string name, int max) => root.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String
                        ? (v.GetString().Trim() is string x && x.Length > max ? x.Substring(0, max) + "…" : v.GetString().Trim()) : null;
                    if (kind == "piece")
                    {
                        string raw = answer.Substring(start, end - start + 1);
                        if (raw.Length <= 24000) result.data = raw;
                    }
                    result.title = Str("title", 120);
                    result.text = Str("text", 6000);
                    if (root.TryGetProperty("points", out var points) && points.ValueKind == JsonValueKind.Array)
                        foreach (var p in points.EnumerateArray().Take(8))
                            if (p.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(p.GetString())) result.points.Add(p.GetString().Trim());
                }
                catch (JsonException) { }
            }
            if (kind == "piece" && result.data == null) throw new InvalidOperationException("AI 답을 읽지 못했어요 (JSON이 아니에요)");
            if (result.text == null && result.points.Count == 0)
            {
                // Not JSON: keep the plain answer as the text.
                string plain = answer.Trim();
                if (plain.Length == 0) throw new InvalidOperationException("빈 답이 왔어요");
                result.text = plain.Length > 6000 ? plain.Substring(0, 6000) + "…" : plain;
            }
            return result;
        }

        private static void FinishAsk(Task<Answer> task, string key)
        {
            lock (Gate)
            {
                _askTask = null;
                _askKey = null;
                if (task.Status == TaskStatus.RanToCompletion && task.Result != null)
                {
                    LoadAnswers();
                    task.Result.t = DateTime.UtcNow.Ticks;
                    _answers[key] = task.Result;
                    SaveAnswers();
                    _askError = null;
                    _askErrorCode = null; _askFailed = null;
                }
                else
                {
                    var ex = task.Exception?.GetBaseException();
                    _askError = "AI가 답하지 못했어요: " + (ex?.Message ?? "답이 없어요");
                    _askErrorCode = ErrorCode(ex);   // ai-wait-v1: the page offers the fix that fits
                    _askFailed = key;
                }
            }
            LiveHub.Touch();
        }

        /// <summary>What the status carries: every short answer, but only the newest pieces (each piece can be long,
        /// and the page keeps its own copy of the pieces it has seen), so the status stays small.</summary>
        private static Dictionary<string, Answer> StatusAnswers()
        {
            var all = Answers();
            var keep = new HashSet<string>(all.Where(a => a.Value.kind == "piece").OrderByDescending(a => a.Value.t).ThenByDescending(a => a.Value.at ?? "").Take(6).Select(a => a.Key));
            var o = new Dictionary<string, Answer>();
            foreach (var a in all)
            {
                if (a.Value.kind != "piece") o[a.Key] = a.Value;
                else if (keep.Contains(a.Key)) o[a.Key] = new Answer { kind = a.Value.kind, id = a.Value.id, title = a.Value.title, at = a.Value.at, engine = a.Value.engine, data = a.Value.data, t = a.Value.t };
            }
            return o;
        }

        private static Dictionary<string, Answer> Answers()
        {
            LoadAnswers();
            return _answers;
        }

        /// <summary>Answers are kept per save and season, next to the AI's other writing (must hold Gate).</summary>
        private static void LoadAnswers()
        {
            string path = null;
            try { if (_document != null && AiEdition.CachePath(_document) is string cache) path = Path.Combine(Path.GetDirectoryName(cache), Path.GetFileNameWithoutExtension(cache) + "_yagobi.json"); }
            catch (Exception) { }
            if (_answers != null && path == _answersPath) return;
            _answersPath = path;
            _answers = new Dictionary<string, Answer>();
            try
            {
                if (path != null && File.Exists(path))
                    _answers = JsonSerializer.Deserialize<Dictionary<string, Answer>>(File.ReadAllText(path, Encoding.UTF8)) ?? new Dictionary<string, Answer>();
            }
            catch (Exception) { _answers = new Dictionary<string, Answer>(); }
        }

        private static void SaveAnswers()
        {
            try
            {
                if (_answersPath == null) return;
                // Keep the newest few per kind so the file stays small.
                foreach (var kind in new[] { "note", "scout", "diary", "training", "coach", "toon", "colines" })
                {
                    var old = _answers.Where(a => a.Value.kind == kind).OrderByDescending(a => a.Value.at ?? "").ThenByDescending(a => a.Key, StringComparer.Ordinal)
                        .Skip(kind == "note" || kind == "coach" ? 40 : 12).Select(a => a.Key).ToList();
                    foreach (var key in old) _answers.Remove(key);
                }
                // Pieces: the newest 16 of each family ("paper.…", "book.…"); the page keeps its own copy too.
                foreach (var family in _answers.Where(a => a.Value.kind == "piece").GroupBy(a => (a.Value.id ?? "").Split('.')[0]).ToList())
                {
                    var old = family.OrderByDescending(a => a.Value.at ?? "").ThenByDescending(a => a.Key, StringComparer.Ordinal).Skip(16).Select(a => a.Key).ToList();
                    foreach (var key in old) _answers.Remove(key);
                }
                Directory.CreateDirectory(Path.GetDirectoryName(_answersPath));
                File.WriteAllText(_answersPath, JsonSerializer.Serialize(_answers), new UTF8Encoding(false));
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi AI answer not kept: " + e.Message); }
        }

        private static string GameDateOfSnapshot()
        {
            try
            {
                using var doc = JsonDocument.Parse(LiveHub.Json ?? "{}");
                return doc.RootElement.TryGetProperty("gameDate", out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
            }
            catch (Exception) { return null; }
        }

        private const string Rules =
@"- 아래 [팀 상황]과 [요청 자료]에 있는 사실만 써. 없는 선수, 점수, 이적, 부상은 지어내지 마.
- 게임 속 세계 안의 사람처럼 써. '화면', '데이터', '기록을 보면', '표' 같은 말은 쓰지 마.
- 욕설·비하·혐오, 실존 인물·실존 매체 이름은 쓰지 마. 한국어로.
- 출력은 JSON 하나만. 코드 블록, 설명, 인사말 없이.";

        /// <summary>v5.18: a piece the page asks for. The page gives the task and the JSON shape; the rules and the team are always ours.</summary>
        private static string PiecePrompt(string task, string text)
        {
            string team = TeamFacts() ?? "";
            string extra = AiNotes.Block(Plugin.AiExtraRequest?.Value, "말투 요청"); // v5.22 (#2): + the story notes written in 야고비
            return "너는 축구 게임 Football Manager 27 속 세계에서 이 팀을 다루는 글쓴이야. 아래 [할 일]을 해.\n[할 일]\n" + task.Trim() + "\n[규칙]\n" + Rules
                + "\n- 숨겨진 능력치(잠재력, 성격 수치 같은 게임이 보여 주지 않는 값)는 말하지 마. 승부 조작·치트 같은 얘기도 하지 마."
                + "\n- 선수 이름은 자료에 적힌 그대로 써.\n" + extra + "\n[팀 상황]\n" + team + "\n[요청 자료]\n" + text.Trim() + "\n";
        }

        private static string AskPrompt(string kind, string text)
        {
            string team = TeamFacts() ?? "";
            string extra = AiNotes.Block(Plugin.AiExtraRequest?.Value, "말투 요청"); // v5.22 (#2): + the story notes written in 야고비
            string task = kind switch
            {
                "diary" =>
@"너는 축구 게임 Football Manager 27 속 이 팀의 감독이야. [요청 자료]는 감독 다이어리에 자동으로 적힌 일들과 감독이 직접 쓴 한 줄 일기야.
이걸 바탕으로 감독이 밤에 혼자 쓰는 일기 한 편을 1인칭으로 써. 기쁨, 고민, 선수 이야기, 다음 각오가 자연스럽게 섞이게.
{ ""title"": ""일기 제목"", ""text"": ""본문 4~6문단 (문단 사이는 빈 줄)"", ""points"": [ ""이 기간을 요약하는 한 줄"" 3개 ] }",
                "note" =>
@"너는 축구 게임 Football Manager 27 속 이 팀의 수석코치이자 단장 보좌야. [요청 자료]는 감독이 적어 둔 메모야.
팀 상황을 보고 그 메모에 대해 현실적인 조언을 해. 영입이면 필요한 포지션·나이·예산 감각, 전술이면 지금 팀에 맞는지, 목표면 가능성과 방법.
{ ""title"": ""조언 한 줄 요약"", ""text"": ""조언 2~3문단"", ""points"": [ ""바로 할 수 있는 행동"" 3~5개 ] }",
                "coach" =>
@"너는 축구 게임 Football Manager 27 속 감독의 전속 비서이자 오른팔이야(구단 스태프가 아니라 감독을 따라다니는 개인 비서). [요청 자료] 맨 위에 너의 이름과 말투가 있어. 그 말투를 끝까지 지켜.
감독이 사무실에 들러 너에게 말을 걸었어. [요청 자료]의 지난 대화를 이어서, 마지막 질문에 비서로서 직접 대답해.
유능한 오른팔처럼 구체적으로: 선수 이름, 숫자, 다음 경기, 할 일을 짚어. 모르는 건 모른다고 하고 지어내지 마. 레전드나 떠난 선수 이야기는 자료에 있을 때만.
대답은 2~5문장, 길어야 두 문단. 감독을 '감독님'이라고 불러(말투가 반말이면 편하게).
{ ""title"": ""한 줄 요약"", ""text"": ""비서의 대답"", ""points"": [ ""바로 할 일이 있으면 1~3개, 없으면 빈 배열"" ] }",
                "toon" =>
@"너는 축구 게임 Football Manager 27 속 세계의 스포츠 신문 만평가야. [요청 자료]는 이 팀의 지난 경기와 이번 주 상황이야.
오늘 신문에 실을 한 컷 만평의 제목과 대사를 써. 대사는 따옴표 속 짧은 대화 한두 마디(“…” “…”)로, 재치 있고 살짝 비꼬되 선수를 모욕하지 않게. 40~90자.
[최근에 쓴 만평]과 비슷한 말장난은 피하고, 그림은 [그림 목록]에서 상황에 가장 맞는 키 하나를 골라.
{ ""title"": ""만평 제목 2~8자"", ""text"": ""만평 대사"", ""points"": [ ""그림 키 하나 (예: rain)"" ] }",
                "colines" =>
@"너는 축구 게임 Football Manager 27 속 감독의 전속 비서이자 오른팔이야(구단 스태프가 아니라 감독을 따라다니는 개인 비서). [요청 자료] 맨 위에 너의 이름과 말투가 있어. 그 말투를 끝까지 지켜.
다음 경기 중에 벤치에서 감독에게 바로 할 짧은 한마디들을 미리 써 둬. 한 줄에 하나, 형식은 '키: 대사'. 대사는 15~60자, 서로 다 다르게, [최근에 한 말]과 겹치지 않게.
키와 개수: goal 8개(우리 골), first 3개(선제골), equal 3개(동점골), ahead 3개(역전·앞서가는 골), late 3개(85분 이후 우리 골), lead2 3개(두 골 차), conceded 8개(실점), equalC 3개(동점 허용), lateC 3개(85분 이후 실점).
점수는 {점수}, 득점한 선수 이름은 {득점자}로 써(우리 골에서만, 일부 줄에만). 상대 팀 이름과 [우리 선수] 이름은 써도 돼. 실점 대사엔 들뜬 말투를 쓰지 마.
{ ""title"": ""다음 경기 대사"", ""text"": ""키: 대사 줄들 (줄바꿈으로 구분)"", ""points"": [] }",
                "training" =>
@"너는 축구 게임 Football Manager 27 속 이 팀의 수석코치야. [요청 자료]는 이번 주 일정, 선수별 훈련 평점·경기 감각·지금 개인 훈련, 유망주와 홈그로운 현황이야.
감독에게 이번 주 훈련 계획을 제안해. 일반 훈련은 경기 사이 간격과 다음 상대에 맞춰 강도와 비중을 정하고, 개인 훈련은 선수마다 포지션·나이·약점에 맞는 종목(예: 18세 이하는 신체 위주)을, 가르칠 만한 플레이 스타일은 그 선수가 잘하는 것에 맞춰 이유와 함께. 출전이 부족한 유망주는 임대, 홈그로운 직전 선수는 지키기도 짚어.
따를 원칙(FM 커뮤니티 테스트와 가이드에서 정리): 휴식은 경기 다음 날에(경기 전날 말고). 한 주 3경기면 회복·경기 준비·로테이션만, 2경기 사이가 1~2일이면 그 사이는 휴식, 1경기 주간은 경기 다음 날 회복 뒤 이틀이 가장 강한 훈련이고 경기 전날은 경기 준비, 경기 없는 주는 고르게 부하를 올리는 성장 주간. 팀 강도는 보통 이하, 개인 강도는 자동이 기본이고 부하가 높으면 한 단계 낮춰. 추가 집중 훈련: 21세 이하 필드 선수는 신속함(가속도·주력) 1순위, 22~24세는 가속도·주력도 '중요'로 쳐서 역할 능력치 중 가장 낮은 것, 25세 이상은 역할의 중요·선호 능력치 중 가장 낮은 것, 골키퍼는 GK 훈련만(반사 신경·민첩성 우선, 판단력을 올리는 집중 훈련은 없음). 활동량 6 아래면 10 이상으로 올리기. 두 번째 포지션 숙련도 13 이상이면 그만(CA를 씀). 추가 집중·강도는 성장 총량이 아니라 방향만 바꿈. 포지션 훈련은 역할 없이 포지션만. 약발이 약한 젊은 선수는 약발 훈련. 15~17세는 훈련과 멘토링, 18~20세는 1군 출전이나 출전 보장 임대, 21세 이상은 꾸준히 뛰어야 해. 임대는 출전 시간이 첫째, 리그 수준이 둘째. 센터백에게 '태클 시 몸을 던짐' 같은 위험한 스타일, 시야가 낮은 선수에게 '킬러 패스를 자주 시도' 같은 스타일은 권하지 마. 부상 중엔 스타일 학습이 멈춰. 숨겨진 능력치(잠재력 등)는 말하지 마.
{ ""title"": ""이번 주 훈련 계획 한 줄"", ""text"": ""일반 훈련 계획 2~3문단"", ""points"": [ ""선수 이름: 개인 훈련 또는 플레이 스타일 추천과 이유"" 4~8개 ] }",
                _ =>
@"너는 축구 게임 Football Manager 27 속 이 팀의 수석코치야. [요청 자료]는 다음 상대 분석이야.
감독에게 하는 경기 전 브리핑을 써. 상대의 흐름과 강점·약점, 우리 팀이 노릴 점, 조심할 점, 우리 팀 키맨.
{ ""title"": ""브리핑 제목"", ""text"": ""브리핑 2~3문단"", ""points"": [ ""경기 플랜 핵심"" 3~5개 ] }",
            };
            return task + "\n" + Rules + "\n" + extra + "\n[팀 상황]\n" + team + "\n[요청 자료]\n" + text.Trim() + "\n";
        }

        /// <summary>The team in a few lines for short requests: club, league, standing, recent results, key players.</summary>
        private static string TeamFacts()
        {
            var json = LiveHub.Json;
            if (string.IsNullOrEmpty(json)) return null;
            var text = new StringBuilder();
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                string S(JsonElement e, string name) => e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v)
                    ? v.ValueKind == JsonValueKind.String ? v.GetString() : v.ValueKind == JsonValueKind.Number || v.ValueKind == JsonValueKind.True || v.ValueKind == JsonValueKind.False ? v.GetRawText() : null : null;
                text.AppendLine("- 팀: " + S(root, "club") + " · " + S(root, "division") + " · " + S(root, "season") + " · 게임 날짜 " + S(root, "gameDate"));
                if (root.TryGetProperty("status", out var st) && st.ValueKind == JsonValueKind.Object)
                    text.AppendLine("- 리그 " + S(st, "position") + "위 / " + S(st, "size") + "팀, " + S(st, "played") + "경기 " + S(st, "won") + "승 " + S(st, "drawn") + "무 " + S(st, "lost") + "패, 득점 " + S(st, "goalsFor") + " 실점 " + S(st, "goalsAgainst") + ", 승점 " + S(st, "points") + ", 최근 " + S(st, "form"));
                if (root.TryGetProperty("leagueObjective", out var obj) && obj.ValueKind == JsonValueKind.String) text.AppendLine("- 이사회 목표: " + obj.GetString());
                if (root.TryGetProperty("market", out var m) && m.ValueKind == JsonValueKind.Object)
                    text.AppendLine("- 남은 이적 예산 " + (S(m, "transferBudget") ?? "-") + ", 주급 " + (S(m, "wages") ?? "-") + " / 예산 " + (S(m, "wageBudget") ?? "-"));
                if (root.TryGetProperty("recent", out var recent) && recent.ValueKind == JsonValueKind.Array)
                    foreach (var g in recent.EnumerateArray().Take(5))
                        text.AppendLine("- 최근 경기: " + S(g, "date") + " vs " + S(g, "opp") + " " + S(g, "gf") + "-" + S(g, "ga") + " (" + S(g, "comp") + ")");
                if (root.TryGetProperty("squad", out var squad) && squad.ValueKind == JsonValueKind.Array)
                {
                    var players = squad.EnumerateArray().Select(p => (p, apps: double.TryParse(S(p, "apps"), NumberStyles.Float, CultureInfo.InvariantCulture, out var a) ? a : 0))
                        .OrderByDescending(x => x.apps).Take(16);
                    foreach (var (p, _) in players)
                        text.AppendLine("- 선수: " + S(p, "name") + " (" + S(p, "pos") + ", " + S(p, "age") + "세) " + S(p, "apps") + "경기 " + S(p, "goals") + "골 " + S(p, "assists") + "도움 평점 " + S(p, "rating") + (S(p, "contract") is string c ? ", 계약 " + c : ""));
                }
            }
            catch (Exception) { /* whatever was read is used */ }
            return text.ToString();
        }

        /// <summary>The dashboard's latest news as plain lines: last and next match, and the signings with how they play.</summary>
        private static string Facts()
        {
            var json = LiveHub.Json;
            if (string.IsNullOrEmpty(json)) return null;
            var text = new StringBuilder();
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                string S(JsonElement e, string name) => e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v)
                    ? v.ValueKind == JsonValueKind.String ? v.GetString() : v.ValueKind == JsonValueKind.Number || v.ValueKind == JsonValueKind.True || v.ValueKind == JsonValueKind.False ? v.GetRawText() : null : null;
                if (root.TryGetProperty("recent", out var recent) && recent.ValueKind == JsonValueKind.Array && recent.GetArrayLength() > 0)
                {
                    var g = recent[0];
                    text.AppendLine("- 직전 경기: " + S(g, "date") + " " + (S(g, "home") == "true" ? "홈" : "원정") + " vs " + S(g, "opp") + " " + S(g, "gf") + "-" + S(g, "ga")
                        + " (" + S(g, "comp") + (S(g, "stage") is string st && st.Length > 0 ? " " + st : "") + ")");
                    foreach (var older in recent.EnumerateArray().Skip(1).Take(4))
                        text.AppendLine("- 그 전 경기: " + S(older, "date") + " vs " + S(older, "opp") + " " + S(older, "gf") + "-" + S(older, "ga"));
                }
                if (root.TryGetProperty("next", out var next) && next.ValueKind == JsonValueKind.Array && next.GetArrayLength() > 0)
                {
                    var g = next[0];
                    text.AppendLine("- 다음 경기: " + S(g, "date") + " " + (S(g, "home") == "true" ? "홈" : "원정") + " vs " + S(g, "opp") + " (" + S(g, "comp") + ")");
                }
                if (root.TryGetProperty("status", out var status) && status.ValueKind == JsonValueKind.Object)
                    text.AppendLine("- 리그 " + S(status, "position") + "위, " + S(status, "played") + "경기 " + S(status, "won") + "승 " + S(status, "drawn") + "무 " + S(status, "lost") + "패, 승점 " + S(status, "points"));
                if (root.TryGetProperty("market", out var market) && market.ValueKind == JsonValueKind.Object
                    && market.TryGetProperty("arrivals", out var arrivals) && arrivals.ValueKind == JsonValueKind.Array)
                {
                    root.TryGetProperty("squad", out var squad);
                    foreach (var a in arrivals.EnumerateArray().Take(12))
                    {
                        string name = S(a, "player");
                        if (string.IsNullOrEmpty(name)) continue;
                        string price = S(a, "loan") == "true" ? "임대" : S(a, "free") == "true" ? "자유 이적" : S(a, "fee") ?? "";
                        string play = "아직 기록 없음";
                        if (squad.ValueKind == JsonValueKind.Array)
                        {
                            foreach (var p in squad.EnumerateArray())
                            {
                                if (S(p, "name") != name) continue;
                                play = S(p, "apps") + "경기 " + S(p, "goals") + "골 " + S(p, "assists") + "도움, 평점 " + S(p, "rating");
                                break;
                            }
                        }
                        text.AppendLine("- 영입: " + name + " (" + price + ", " + S(a, "club") + "에서) — " + play);
                    }
                }
            }
            catch (Exception) { /* whatever was read is used */ }
            return text.Length == 0 ? null : text.ToString();
        }
    }
}
