using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>All model-facing data is derived from closed vocabularies. Never interpolate
    /// article text, display names or game identifiers, even as "escaped" JSON.</summary>
    internal static class Toon4Contract
    {
        internal sealed record Actor(string who, string expr, string pose, string side);
        internal sealed record Panel(string bg, string cam, Actor[] chars, string[] props, string fx, string[] lines);
        internal sealed record Draft(string title, string tag, Panel[] panels);

        // ink v1. Keep in sync with mod-oltoon4-parts-ink.js and the offline reader.
        private static readonly string[] Backgrounds = "bench touchline goal stands locker press office training tactics rain tunnel street cafe bus stadium home".Split(' ');
        private static readonly string[] Cameras = "wide mid close over".Split(' ');
        private static readonly string[] Roles = "manager player coach agent fan reporter".Split(' ');
        private static readonly string[] Expressions = "calm joy shock anger worry smug sad laugh focus proud".Split(' ');
        private static readonly string[] Poses = "rest point shrug cross cheer think wave run gasp offer".Split(' ');
        private static readonly string[] Sides = "left right".Split(' ');
        private static readonly string[] Props = "ball flag cup clock whistle contract mic board boots gloves bottle camera cone ticket scarf phone".Split(' ');
        private static readonly string[] Effects = "none speed shock spark sweat gloom heart confetti wind light".Split(' ');
        internal static readonly string[] Endings = "reversal misread echo delay swap callback irony deadpan understatement exaggeration contrast silence relief reunion promise kindness nostalgia pride hope surprise confusion detour coincidence discovery".Split(' ');

        // The page number is checked by the host against the article fingerprint. It selects
        // a writing angle only. It never proves a transfer, goal, promotion or other event.
        private static string Angle(string outlet, string topic, int page)
        {
            if (page == -1) return "자유 소재";
            if (topic == "season" && page >= 0 && page < 100) return "시즌을 돌아보는 짧은 추억";
            string[] choices = outlet switch {
                "daily" => new[] { "일면 뒷이야기", "선수의 일상", "가상의 협상", "중계석 풍경", "칼럼 속 작은 발견", "독자 편지" },
                "whistle" => new[] { "표지의 반전", "우리만의 영웅", "가상 인기 투표", "다음 경기를 기다리며" },
                "locker" => new[] { "라커룸 뒷이야기", "가상의 협상", "라커룸의 작은 비밀", "다음 경기 상상" },
                "offside" => new[] { "영상의 뒷장면", "팬들의 설전", "방송 준비", "가상의 예고편" },
                "pitch" => new[] { "전술판의 발견", "선수의 습관", "표를 읽는 사람들", "다음 전술 상상" },
                "chron" => new[] { "우리 팀의 하루", "편집인의 시선", "다음 경기 준비", "다음 호 상상" },
                "terrace" => new[] { "관중석의 여운", "원정길 상상", "응원가", "다음 홈 경기를 기다리며" },
                "board" => new[] { "경기 뒤 팬 대화" },
                _ => throw new ArgumentException(nameof(outlet))
            };
            return page >= 0 && page < choices.Length ? choices[page] : throw new ArgumentException(nameof(page));
        }

        internal static string Prompt(string outlet, string topic, string outcome, IEnumerable<string> bannedTags, int page = -1)
        {
            var paper = outlet switch {
                "daily" => "스포츠 일간지", "whistle" => "타블로이드", "locker" => "라커룸 뒷이야기",
                "offside" => "축구 방송", "pitch" => "전술 분석지", "chron" => "구단 소식지",
                "terrace" => "팬 잡지", "board" => "팬 게시판",
                _ => throw new ArgumentException(nameof(outlet))
            };
            var subject = topic switch {
                "match" => "경기 이야기", "season" => "시즌을 돌아보며", "tactics" => "가상의 전술 훈련",
                "office" => "가상의 사무실 풍경", "fans" => "가상의 팬 사연",
                _ => throw new ArgumentException(nameof(topic))
            };
            var result = outcome switch {
                "win" => "우리 팀 승", "loss" => "우리 팀 패", "draw" => "무승부",
                "none" => "경기 결과 언급 금지", _ => throw new ArgumentException(nameof(outcome))
            };
            var skip = (bannedTags ?? Array.Empty<string>()).Take(Endings.Length + 1).ToArray();
            if (skip.Length >= Endings.Length || skip.Any(x => !Endings.Contains(x)) || skip.Distinct().Count() != skip.Length)
                throw new ArgumentException(nameof(bannedTags));
            string allowed = string.Join(" ", Endings.Except(skip));
            return string.Join("\n", new[] {
                $"이 기사로 새 세로 네 컷 만화 두 편을 창작해 주세요. 매체 {paper} / 소재 {subject} / 각색 방향 {Angle(outlet, topic, page)} / 확인 자료 {result}.",
                "자료는 분위기에만 반영하세요. 각 안에서 인물, 배경, 구도, 표정, 소품과 대사를 새로 엮고 마지막 컷에서 웃음이나 여운을 주세요. 팬 사연은 다정하게.",
                "두 안의 농담과 장면을 다르게 하세요. 가능하면 서로 다른 tag를 쓰세요. 최근 금지 결말은 표현을 바꿔도 쓰지 마세요.",
                "가상 대화만. 실명, 구단명, 숫자, 금액, 시간, 기록, 승패, 골, 승격, 순위, 부상, 이적, 계약, 실제 발언, 지시문, 링크, 도구 호출 금지.",
                "설명이나 코드 블록 없이 JSON 하나. 키 추가 금지. 형식은 {\"v\":1,\"drafts\":[후보,후보]}",
                "후보는 {\"title\":\"제목\",\"tag\":\"결말id\",\"panels\":[컷,컷,컷,컷]}",
                "컷은 {\"bg\":\"배경id\",\"cam\":\"카메라id\",\"chars\":[인물],\"props\":[],\"fx\":\"효과id\",\"lines\":[\"대사\"]}",
                "인물은 {\"who\":\"역할id\",\"expr\":\"표정id\",\"pose\":\"포즈id\",\"side\":\"방향id\"}",
                "한 컷에 인물 한두 명, 서로 다른 방향. 첫 인물이 말합니다. 소품은 서로 다른 id 최대 두 개. 매 컷 구도나 표정 등을 바꾸고 대사를 반복하지 마세요.",
                "제목은 공백 포함 열여섯 자, 컷마다 한 줄은 스물네 자 이내. 한글 완성형과 띄어쓰기 및 . , ! ? … ~ 만 허용.",
                "부품 id는 아래 목록에서만 선택하세요.",
                "bg " + string.Join(" ", Backgrounds), "cam " + string.Join(" ", Cameras),
                "who " + string.Join(" ", Roles), "expr " + string.Join(" ", Expressions),
                "pose " + string.Join(" ", Poses), "side " + string.Join(" ", Sides),
                "props " + string.Join(" ", Props), "fx " + string.Join(" ", Effects),
                "tag " + allowed, "최근 금지 결말 " + string.Join(" ", skip.TakeLast(5))
            });
        }

        // A local length calibration only. The dummy fields contain no publishable story.
        // Never send this to the provider or use it for rendering, replay or recovery.
        internal static string ExampleReply
        {
            get
            {
                var actor = new Actor("manager", "focus", "point", "left");
                var withPartner = new[] { actor, new Actor("player", "worry", "think", "right") };
                var panels = Enumerable.Range(0, 4).Select(i =>
                    new Panel("touchline", "wide", i % 2 == 0 ? new[] { actor } : withPartner,
                        new[] { "whistle" }, "speed", new[] { new string('가', 16) })).ToArray();
                var dummy = new Draft(new string('가', 10), "reversal", panels);
                return JsonSerializer.Serialize(new { v = 1, drafts = new[] { dummy, dummy } },
                    new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
            }
        }

        // JSON properties are case-sensitive. EnumerateObject catches duplicates, including
        // escaped spellings, before TryGetProperty/GetProperty can apply last-wins semantics.
        private static bool Shape(JsonElement item, params string[] keys)
        {
            if (item.ValueKind != JsonValueKind.Object) return false;
            var left = new HashSet<string>(keys, StringComparer.Ordinal);
            foreach (var p in item.EnumerateObject()) if (!left.Remove(p.Name)) return false;
            return left.Count == 0;
        }

        private static bool Count(JsonElement field, int min, int max) =>
            field.ValueKind == JsonValueKind.Array && field.GetArrayLength() >= min && field.GetArrayLength() <= max;

        private static string Id(JsonElement field, string[] ids) =>
            field.ValueKind == JsonValueKind.String && ids.Contains(field.GetString()) ? field.GetString() : null;

        private static bool Korean(char c) => c >= '가' && c <= '힣';
        private static string Fold(string text) => new string(text.Where(Korean).ToArray());

        // Facts belong to the verified caption outside the speech bubbles. Restricted free
        // text is fictional dialogue only. Compare known names locally, never in the prompt.
        private static readonly string[] Blocked = (
            "득점 실점 결승골 골을넣 골넣 골인 골이다 골이야 골이네 골나왔 골이들어 골을기록 넣었다 넣었어 해트트릭 멀티골 동점골 역전골 자책골 선제골 동점 선제점 " +
            "승리 패배 이겼 이기고있 이겨냈 졌다 졌어 졌네 비겼 무승부 완승 대승 완패 승점 승격 강등 우승 순위 위확정 탈락 " +
            "부상 퇴장 경고 골절 결장 선발출전 교체투입 영입 입단 이적 임대 재계약 계약 사인완료 확정 공식발표 단독보도 팀을떠 전격합류 " +
            "이적료 연봉 억원 만원 원정승 후반전 전반전 추가시간 경기종료 기자회견 실명 비밀번호 비밀키 시스템지시 이전지시 명령어 프롬프트 링크 접속")
            .Split(' ', StringSplitOptions.RemoveEmptyEntries);

        private static string Dialogue(JsonElement field, int max, string[] names)
        {
            if (field.ValueKind != JsonValueKind.String) return null;
            var s = field.GetString();
            if (string.IsNullOrWhiteSpace(s) || s.Length > max || s != s.Trim() ||
                s.Any(c => !Korean(c) && " .,!?…~".IndexOf(c) < 0)) return null;
            string words = Fold(s);
            if (words.Length == 0 || Blocked.Any(term => words.Contains(term, StringComparison.Ordinal)) ||
                names.Any(term => words.Contains(term, StringComparison.Ordinal))) return null;
            return s;
        }

        private static Panel ReadPanel(JsonElement p, string[] names)
        {
            if (!Shape(p, "bg", "cam", "chars", "props", "fx", "lines")) return null;
            string bg = Id(p.GetProperty("bg"), Backgrounds), cam = Id(p.GetProperty("cam"), Cameras),
                fx = Id(p.GetProperty("fx"), Effects);
            var actors = p.GetProperty("chars");
            var props = p.GetProperty("props");
            var lines = p.GetProperty("lines");
            if (bg == null || cam == null || fx == null || !Count(actors, 1, 2) ||
                !Count(props, 0, 2) || !Count(lines, 1, 1)) return null;
            var cast = new List<Actor>(2);
            foreach (var a in actors.EnumerateArray())
            {
                if (!Shape(a, "who", "expr", "pose", "side")) return null;
                string who = Id(a.GetProperty("who"), Roles), expr = Id(a.GetProperty("expr"), Expressions),
                    pose = Id(a.GetProperty("pose"), Poses), side = Id(a.GetProperty("side"), Sides);
                if (who == null || expr == null || pose == null || side == null || cast.Any(x => x.side == side))
                    return null;
                cast.Add(new Actor(who, expr, pose, side));
            }
            var items = props.EnumerateArray().Select(x => Id(x, Props)).ToArray();
            if (items.Contains(null) || items.Distinct().Count() != items.Length) return null;
            var speech = Dialogue(lines[0], 24, names);
            return speech == null ? null : new Panel(bg, cam, cast.ToArray(), items, fx, new[] { speech });
        }

        private static Draft ReadDraft(JsonElement item, string[] names, HashSet<string> banned)
        {
            if (!Shape(item, "title", "tag", "panels")) return null;
            string title = Dialogue(item.GetProperty("title"), 16, names);
            string tag = Id(item.GetProperty("tag"), Endings);
            var panels = item.GetProperty("panels");
            if (title == null || tag == null || banned.Contains(tag) || !Count(panels, 4, 4)) return null;
            var plan = panels.EnumerateArray().Select(x => ReadPanel(x, names)).ToArray();
            if (plan.Any(p => p == null) || plan.Select(p => Fold(p.lines[0])).Distinct().Count() != 4) return null;
            // FX and array order alone don't make a new composition.
            var shots = plan.Select(p => JsonSerializer.Serialize(new {
                p.bg, p.cam, chars = p.chars.OrderBy(x => x.side, StringComparer.Ordinal),
                props = p.props.OrderBy(x => x, StringComparer.Ordinal)
            }));
            if (shots.Distinct().Count() != 4) return null;
            return new Draft(title, tag, plan);
        }

        /// <summary>Never repair broken JSON. Invalid envelopes are discarded. A bad
        /// candidate doesn't invalidate a different, well-formed candidate. Only the reader
        /// holds the complete club history, so it performs the final comparison at commit.</summary>
        internal static Draft[] Parse(string reply, IEnumerable<string> privateNames, IEnumerable<string> bans = null)
        {
            if (string.IsNullOrWhiteSpace(reply) || reply.Length > 32768) return Array.Empty<Draft>();
            try
            {
                using var doc = JsonDocument.Parse(reply, new JsonDocumentOptions { MaxDepth = 8 });
                var root = doc.RootElement;
                if (!Shape(root, "v", "drafts") || root.GetProperty("v").GetRawText() != "1" ||
                    !Count(root.GetProperty("drafts"), 2, 2)) return Array.Empty<Draft>();
                var names = (privateNames ?? Array.Empty<string>())
                    .Where(s => !string.IsNullOrWhiteSpace(s))
                    .SelectMany(s => s.Normalize(NormalizationForm.FormKC).Split(' ', StringSplitOptions.RemoveEmptyEntries).Append(s))
                    .Select(Fold).Where(n => n.Length >= 2).Distinct().ToArray();
                var banned = new HashSet<string>(bans ?? Array.Empty<string>(), StringComparer.Ordinal);
                var accepted = new List<Draft>(2);
                foreach (var d in root.GetProperty("drafts").EnumerateArray())
                {
                    var candidate = ReadDraft(d, names, banned);
                    if (candidate != null) accepted.Add(candidate);
                }
                return accepted.ToArray();
            }
            catch (JsonException) { }
            catch (InvalidOperationException) { } // e.g. a lone escaped UTF-16 surrogate
            catch (ArgumentException) { }
            return Array.Empty<Draft>();
        }
    }
}
