using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading;

namespace SeasonReview
{
    /// <summary>Interview answers and a short column written by the AI, shown on the fans page.</summary>
    internal sealed class AiCorner : Block
    {
        public string Title, InterviewTitle, ColumnTitle, Byline, Note, ManagerLabel;
        public ArtworkImage Crest;
        /// <summary>The press conference: who asked (reporter, outlet), the question and the manager's answer.</summary>
        public readonly List<(string Reporter, string Outlet, string Question, string Answer)> Interview = new();
        /// <summary>The column: headline, columnist, outlet, a pull quote and its paragraphs.</summary>
        public string Headline, Columnist, Outlet, PullQuote;
        public readonly List<string> Column = new();
    }

    /// <summary>Fans of the clubs we beat, written by the AI.</summary>
    internal sealed class RivalFanFeed : Block
    {
        public string Title, Note;
        public readonly List<(string Team, string Nick, string Text)> Posts = new();
    }

    /// <summary>"If this season were a documentary": title, tagline and episodes, written by the AI.</summary>
    internal sealed class AiDocumentary : Block
    {
        public string Kicker, Title, Tagline, EpisodesLabel, Note;
        public readonly List<(string Title, string Summary)> Episodes = new();
    }

    internal sealed class AiRivalPost
    {
        public string Team { get; set; }
        public string Nick { get; set; }
        public string Text { get; set; }
    }

    internal sealed class AiDoc
    {
        public string Title { get; set; }
        public string Tagline { get; set; }
        public List<AiQa> Episodes { get; set; } = new();
    }

    /// <summary>
    /// What one AI answer gave us: fan posts, the front page, an interview and a column. Any part
    /// may be missing; whatever is there replaces the made-up text of the report.
    /// </summary>
    internal sealed class AiResult
    {
        public string Engine { get; set; }
        public DateTime Created { get; set; }
        /// <summary>Written for the final (season-end) review; an earlier answer is replaced at the season end.</summary>
        public bool Final { get; set; }
        /// <summary>The in-game date the answer was written for, as text.</summary>
        public string GameDate { get; set; }
        public List<AiPost> Fans { get; set; } = new();
        public AiPaper Newspaper { get; set; }
        public List<AiQa> Interview { get; set; } = new();
        public List<string> Column { get; set; } = new();
        public string ColumnTitle { get; set; }
        public string Columnist { get; set; }
        public string ColumnOutlet { get; set; }
        public string PullQuote { get; set; }
        public List<AiRivalPost> RivalFans { get; set; } = new();
        public AiDoc Documentary { get; set; }
        /// <summary>For the dashboard (Yagobi): the last match, the next one, and a verdict on each signing.</summary>
        public AiPiece LastMatch { get; set; }
        public AiPiece NextMatch { get; set; }
        public List<AiPiece> Signings { get; set; } = new();
        /// <summary>A short terrace chant about the team (dashboard).</summary>
        public string Chant { get; set; }
        /// <summary>v5.1: a studio panel of invented pundits, each with a voice (dashboard paper).</summary>
        public List<AiPundit> Pundits { get; set; } = new();

        public bool IsEmpty => Fans.Count == 0 && Newspaper == null && Interview.Count == 0 && Column.Count == 0 && RivalFans.Count == 0 && Documentary == null
            && LastMatch == null && NextMatch == null && (Signings == null || Signings.Count == 0);
    }

    internal sealed class AiPost
    {
        public string Nick { get; set; }
        public string Text { get; set; }
        public string Tone { get; set; }
        public string Persona { get; set; }
        public string Player { get; set; }
        public int Likes { get; set; }
        public List<AiReply> Replies { get; set; } = new();
    }

    internal sealed class AiReply
    {
        public string Nick { get; set; }
        public string Text { get; set; }
    }

    internal sealed class AiPaper
    {
        public string Headline { get; set; }
        public string Subhead { get; set; }
        public string Lead { get; set; }
        public string Quote { get; set; }
    }

    /// <summary>A short piece for the dashboard: a title, a few sentences, and who it is about.</summary>
    internal sealed class AiPundit
    {
        public string Name { get; set; }
        public string Role { get; set; }
        public string Text { get; set; }
    }

    internal sealed class AiPiece
    {
        public string Title { get; set; }
        public string Text { get; set; }
        public string Player { get; set; }
        /// <summary>What it is about (the match's opponent and date, as given), so the dashboard can match it.</summary>
        public string About { get; set; }
    }

    internal sealed class AiQa
    {
        public string Reporter { get; set; }
        public string Outlet { get; set; }
        public string Q { get; set; }
        public string A { get; set; }
    }

    /// <summary>
    /// The AI edition: the request (prompt) built from the report, reading the answer, putting it
    /// into the report, and keeping it next to the season's report so it is written only once.
    /// Nothing here talks to the network itself: the person's own AI tool or chat does that.
    /// </summary>
    internal static class AiEdition
    {
        /// <summary>The reports folder (set by the plugin at start-up); answers are kept below it.</summary>
        public static string Root;

        /// <summary>The person's own wishes for the writing (tone, length), from the config file.</summary>
        public static string ExtraRequest;

        /// <summary>
        /// The latest news for the dashboard (last match, next match, signings), as plain lines; set
        /// only while the dashboard asks, so the season review's request stays as it was.
        /// </summary>
        public static string LiveFacts;

        // ── The request ────────────────────────────────────────────────────

        public static string Prompt(ReportDocument doc, Strings s)
        {
            var facts = new StringBuilder();
            void Line(string text)
            {
                if (!string.IsNullOrWhiteSpace(text) && facts.Length < 6000) facts.AppendLine("- " + text.Replace('\n', ' ').Trim());
            }
            Line((doc.Club ?? "?") + " · " + (doc.CoverTitle ?? doc.Season));
            foreach (var (label, value) in doc.Tiles) Line(label + ": " + value);
            foreach (var section in doc.Sections)
            {
                foreach (var block in section.Blocks)
                {
                    switch (block)
                    {
                        case Paragraph p when section.Id == "summary": Line(p.Text); break;
                        case TrophyShelf t when t.Competitions.Count > 0: Line(t.Title + ": " + string.Join(", ", t.Competitions)); break;
                        case Keywords k when k.Items.Count > 0: Line("키워드: " + string.Join(" ", k.Items)); break;
                        case ManagerLevelCard level when section.Id == "career": Line(level.LevelText + " " + level.Title); break;
                        case SeasonMvp mvp: Line(mvp.Title + ": " + mvp.Name + " (" + mvp.StatsSummary + ")"); break;
                        case AwardsCeremony awards:
                            foreach (var award in awards.Awards.Take(10)) Line(award.Award + ": " + award.Winner + " — " + award.Detail);
                            break;
                        case BigMatches matches:
                            foreach (var match in matches.Matches) Line(match.Label + ": " + match.Score + " " + match.Opponent + " (" + match.Meta + ") " + string.Join(", ", match.Reasons));
                            break;
                        case GradeCard grade: Line(grade.Title + ": " + grade.Grade + " — " + grade.Detail); break;
                        case AwayConquest conquest: Line(conquest.Title + ": " + conquest.Grade + " — " + conquest.Summary); break;
                        case TeamStyleCard style: Line("팀 성향: " + style.Code + " " + style.Name + " — " + style.Summary); break;
                        case MvpVote vote when vote.Candidates.Count > 0:
                            Line(vote.Title + ": " + string.Join(", ", vote.Candidates.Select(c => c.Name + " " + c.Share + "% (" + c.Line + ")")));
                            break;
                        case FanFeed feed:
                            Line(feed.MoodTitle + ": " + feed.MoodLabel + " " + feed.MoodText);
                            foreach (var post in feed.Posts.Take(14)) Line("팬 글 소재: " + post.Text);
                            break;
                        case Newspaper paper: Line("신문 헤드라인 초안: " + paper.Headline + " / " + paper.Lead); break;
                        case DerbyCard derby: Line("더비 상대: " + derby.Team + " — 통산 " + derby.Won + "승 " + derby.Drawn + "무 " + derby.Lost + "패, 이번 시즌 " + string.Join(", ", derby.Matches.Select(x => x.Venue + " " + x.Score))); break;
                        case MonthReport months: Line("월별 성적: " + string.Join(" / ", months.Months.Select(x => x.Label + " " + x.Grade + " (" + x.Won + "승" + x.Drawn + "무" + x.Lost + "패, 최고 " + x.Best + ")"))); break;
                        case StockBoard stocks: Line("영입 평가: " + string.Join(", ", stocks.Rows.Take(6).Select(x => x.Name + " " + x.Buy + "→" + x.Now + " (" + x.Grade + ")"))); break;
                        case ManagerTypeCard mtypeCard: Line("감독 유형: " + mtypeCard.Code + " " + mtypeCard.Name + " — " + mtypeCard.Text); break;
                        case JinxReport jinxReport: Line("징크스: " + string.Join(" / ", jinxReport.Findings)); break;
                        case SeasonWeather weatherReport: Line("시즌 날씨(월별 흐름): " + weatherReport.Headline); break;
                        case BlackMuseum museumHall: Line("흑역사: " + string.Join(" / ", museumHall.Exhibits.Select(y => y.Title + " " + y.Value))); break;
                        case FutSquad futSquad when futSquad.Mvp != null:
                            Line("선수 카드 MVP: " + futSquad.Mvp.Name + " OVR " + futSquad.Mvp.Overall + (futSquad.Lines.Count > 0 ? ", 올해의 팀: " + string.Join(", ", futSquad.Lines.SelectMany(y => y).Select(y => y.Position + " " + y.Name)) : ""));
                            break;
                        case Headlines news:
                            foreach (var story in news.Stories.Take(6)) Line(story.Kicker + ": " + story.Title + " — " + story.Text);
                            break;
                    }
                }
            }
            string extra = AiNotes.Block(ExtraRequest, "추가 요청"); // v5.22 (#2): + the story notes written in 야고비
            string live = string.IsNullOrWhiteSpace(LiveFacts) ? "" :
@"
[최근 소식] 아래 항목도 JSON에 함께 넣어. 기록에 있는 사실만으로.
  ""lastmatch"": { ""about"": ""상대 팀 이름"", ""title"": ""직전 경기 기사 제목"", ""text"": ""경기 기사 2~3문장"", ""player"": ""이 경기의 주인공 선수(기록에 있는 이름, 모르면 빈 문자열)"" },
  ""nextmatch"": { ""about"": ""상대 팀 이름"", ""title"": ""다음 경기 프리뷰 제목"", ""text"": ""프리뷰 2문장(관전 포인트)"", ""player"": ""주목할 우리 선수"" },
  ""signings"": [ { ""player"": ""영입 선수 이름"", ""title"": ""한 줄 평가(재치 있게, 15자 안팎)"", ""text"": ""평가 1~2문장: 이적료 대비 활약"" } ],
  ""chant"": ""우리 팀 응원가 가사 2줄 (실존 노래 가사 인용 금지, 새로 지은 것)"",
  ""pundits"": [ { ""name"": ""가상 해설가 이름"", ""role"": ""경력·성격 한 줄(예: 전 국가대표 수비수 · 독설가)"", ""text"": ""우리 팀에 대한 한마디 1~2문장"" } ]
- pundits는 방송 스튜디오 해설진 3~4명. 모두 지어낸 가상 인물이야: 실존 선수·감독·해설가의 이름, 별명, 유명한 말버릇은 쓰지 마.
  성격을 서로 다르게: 매운맛 독설가, 차분한 전술 분석가, 공격수 출신 열정파, 유머러스한 진행자 등. 기록에 있는 사실만 근거로, 비하·욕설 없이.
- signings는 아래 영입 목록의 선수만, 활약이 좋으면 칭찬, 부진하면 유쾌하게 꼬집기(비하 금지).
" + LiveFacts.Trim() + "\n";
            return
$@"너는 축구 게임 Football Manager 27 속 세계의 스포츠 미디어 작가야. 아래 [시즌 기록]은 이 세계에서 실제로 일어난 일이야.
- 기록에 있는 사실만 써. 기록에 없는 선수, 점수, 사건, 이적은 지어내지 마.
- 게임 속 세계 안에서 쓰는 글이야. '결산 화면', '화면', '표', '기록', '데이터', '순위표를 읽는다', '숫자를 본다' 같은 화면·문서 이야기는 절대 쓰지 마. 실제 기자·팬·칼럼니스트처럼 경기와 선수 이야기를 해.
- 기록의 '-'는 알 수 없다는 뜻이야. 언급하지 마.
- 치른 경기가 0이거나 아주 적으면 시즌 개막 전/초반이야. 0승 0무 0패, 득실 0 같은 숫자를 강조하지 말고 기대·전망·영입·과제 위주로 써.
- 욕설·비하·혐오, 실존 기자·실존 매체 이름은 쓰지 마. 기자와 매체는 그럴듯한 가상의 이름으로.
- 지어낸 사람 이름(기자, 칼럼니스트, 해설가)은 한국식 이름 말고 외국 이름을 한글로 적어. 예: 톰 하퍼, 루카 베네티, 헬렌 매커보이.

출력은 아래 모양의 JSON 하나만. 코드 블록, 설명, 인사말 없이 JSON만.
{{
  ""fans"": [ {{ ""nick"": ""팬 닉네임"", ""persona"": ""팬 유형"", ""player"": ""(onepick일 때만) 좋아하는 선수"", ""text"": ""팬 글 1~2문장"", ""tone"": ""pos 또는 neg 또는 mid"", ""likes"": 숫자, ""replies"": [ {{ ""nick"": ""닉네임"", ""text"": ""댓글"" }} ] }} ],
  ""newspaper"": {{ ""headline"": ""신문 1면 제목"", ""subhead"": ""부제"", ""lead"": ""리드 2~3문장"", ""quote"": ""감독 한마디"" }},
  ""interview"": [ {{ ""reporter"": ""기자 이름"", ""outlet"": ""가상 매체 이름"", ""q"": ""질문 1~2문장"", ""a"": ""감독 답변 2~3문장"" }} ],
  ""column"": {{ ""title"": ""칼럼 제목"", ""columnist"": ""칼럼니스트 이름"", ""outlet"": ""가상 매체 이름"", ""pullquote"": ""본문에서 뽑은 인상적인 한 문장"", ""paragraphs"": [ ""문단"" ] }},
  ""rivalfans"": [ {{ ""team"": ""우리에게 진 상대 팀 이름"", ""nick"": ""그 팀 팬 닉네임"", ""text"": ""그 팀 팬의 반응 1~2문장"" }} ],
  ""documentary"": {{ ""title"": ""이 시즌이 다큐멘터리라면 제목"", ""tagline"": ""포스터 한 줄 소개"", ""episodes"": [ {{ ""title"": ""에피소드 제목"", ""summary"": ""한두 문장 줄거리"" }} ] }}
}}
- fans는 12~16개, 닉네임은 모두 다르게, 각 글에 댓글 0~2개. 기쁜 글과 화난 글을 시즌 상황에 맞게 섞어.
- fans의 persona는 아래 중 하나로, 최소 7종류 이상 섞어서 각자 말투가 확 다르게 써:
  hooligan(거칠고 매운 열성 서포터. 분노·도발·응원가 느낌, 단 욕설·혐오·폭력 조장은 금지), casual(가볍게 보는 라이트팬, 축구 잘 모름),
  onepick(특정 선수 한 명만 좋아하는 팬, player에 [시즌 기록]에 있는 선수 이름), analyst(숫자·전술로 따지는 분석러), oldfan(수십 년 응원한 올드팬, 옛날 얘기),
  transfer(이적시장·재계약 얘기만 하는 덕후), joker(드립·밈 위주), optimist(무조건 긍정), pessimist(무조건 비관), youth(유망주·유스 덕후).
- hooligan과 onepick은 각각 2개 이상 넣어.
- interview는 기자회견처럼 서로 다른 기자 4명이 각자 다른 매체에서 하나씩 질문해. 질문 성격(전술, 선수, 이적, 팬·분위기)을 나눠.
- rivalfans는 4~6개: [시즌 기록]에서 우리가 이긴 상대 팀 팬들이 쓴 글. 억울함·자조·인정·복수 다짐 등 다양하게, 비하·욕설 없이. 팀 이름은 기록에 있는 상대만.
- documentary는 스트리밍 다큐 포스터처럼: 강렬한 제목, 한 줄 소개, 에피소드 4~6개(시즌 흐름 순서).
- column은 전문 칼럼처럼 4문단: 시즌 총평 → 전술·경기력 분석 → 핵심 선수와 스쿼드 → 다음 과제와 전망. 차분하고 분석적인 문체.
{extra}{live}
[시즌 기록]
{facts}";
        }

        // ── The answer ─────────────────────────────────────────────────────

        /// <summary>Reads an AI answer: the first JSON object in the text, however it is wrapped. Null when there is none.</summary>
        public static AiResult Parse(string answer, string engine)
        {
            if (string.IsNullOrWhiteSpace(answer)) return null;
            int start = answer.IndexOf('{'), end = answer.LastIndexOf('}');
            if (start < 0 || end <= start) return null;
            try
            {
                using var json = JsonDocument.Parse(answer.Substring(start, end - start + 1),
                    new JsonDocumentOptions { AllowTrailingCommas = true, CommentHandling = JsonCommentHandling.Skip });
                var root = json.RootElement;
                if (root.ValueKind != JsonValueKind.Object) return null;
                var result = new AiResult { Engine = engine, Created = DateTime.Now };
                string Str(JsonElement e, string name, int max)
                {
                    if (e.ValueKind != JsonValueKind.Object || !e.TryGetProperty(name, out var v)) return null;
                    string text = v.ValueKind == JsonValueKind.String ? v.GetString() : v.ValueKind == JsonValueKind.Number ? v.GetRawText() : null;
                    if (string.IsNullOrWhiteSpace(text)) return null;
                    text = text.Trim();
                    return text.Length > max ? text.Substring(0, max) + "…" : text;
                }
                if (root.TryGetProperty("fans", out var fans) && fans.ValueKind == JsonValueKind.Array)
                {
                    foreach (var f in fans.EnumerateArray().Take(20))
                    {
                        var text = Str(f, "text", 400);
                        if (text == null) continue;
                        var post = new AiPost { Nick = Str(f, "nick", 30) ?? "fan", Text = text, Tone = Str(f, "tone", 8) ?? "mid",
                            Persona = Str(f, "persona", 20)?.ToLowerInvariant(), Player = Str(f, "player", 40) };
                        if (f.TryGetProperty("likes", out var likes) && likes.ValueKind == JsonValueKind.Number && likes.TryGetInt32(out int n)) post.Likes = Math.Max(0, Math.Min(99999, n));
                        if (f.TryGetProperty("replies", out var replies) && replies.ValueKind == JsonValueKind.Array)
                            foreach (var r in replies.EnumerateArray().Take(3))
                                if (Str(r, "text", 200) is string reply) post.Replies.Add(new AiReply { Nick = Str(r, "nick", 30) ?? "fan", Text = reply });
                        result.Fans.Add(post);
                    }
                }
                if (root.TryGetProperty("newspaper", out var paper) && paper.ValueKind == JsonValueKind.Object)
                {
                    var p = new AiPaper { Headline = Str(paper, "headline", 120), Subhead = Str(paper, "subhead", 200), Lead = Str(paper, "lead", 800), Quote = Str(paper, "quote", 300) };
                    if (p.Headline != null || p.Lead != null) result.Newspaper = p;
                }
                if (root.TryGetProperty("interview", out var interview) && interview.ValueKind == JsonValueKind.Array)
                    foreach (var qa in interview.EnumerateArray().Take(8))
                        if (Str(qa, "q", 300) is string q && Str(qa, "a", 800) is string a)
                            result.Interview.Add(new AiQa { Q = q, A = a, Reporter = Str(qa, "reporter", 30), Outlet = Str(qa, "outlet", 40) });
                if (root.TryGetProperty("column", out var column))
                {
                    if (column.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var c in column.EnumerateArray().Take(6))
                        {
                            if (c.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(c.GetString())) result.Column.Add(Cut(c.GetString().Trim(), 1200));
                        }
                    }
                    else if (column.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(column.GetString()))
                    {
                        result.Column.Add(Cut(column.GetString().Trim(), 2400));
                    }
                    else if (column.ValueKind == JsonValueKind.Object)
                    {
                        result.ColumnTitle = Str(column, "title", 120);
                        result.Columnist = Str(column, "columnist", 30);
                        result.ColumnOutlet = Str(column, "outlet", 40);
                        result.PullQuote = Str(column, "pullquote", 200);
                        if (column.TryGetProperty("paragraphs", out var paragraphs) && paragraphs.ValueKind == JsonValueKind.Array)
                            foreach (var c in paragraphs.EnumerateArray().Take(6))
                            {
                                if (c.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(c.GetString())) result.Column.Add(Cut(c.GetString().Trim(), 1200));
                            }
                    }
                }
                if (root.TryGetProperty("rivalfans", out var rivals) && rivals.ValueKind == JsonValueKind.Array)
                    foreach (var r in rivals.EnumerateArray().Take(8))
                        if (Str(r, "text", 300) is string rivalText)
                            result.RivalFans.Add(new AiRivalPost { Team = Str(r, "team", 40) ?? "?", Nick = Str(r, "nick", 30) ?? "fan", Text = rivalText });
                if (root.TryGetProperty("documentary", out var docu) && docu.ValueKind == JsonValueKind.Object && Str(docu, "title", 80) is string docTitle)
                {
                    var documentary = new AiDoc { Title = docTitle, Tagline = Str(docu, "tagline", 200) };
                    if (docu.TryGetProperty("episodes", out var episodes) && episodes.ValueKind == JsonValueKind.Array)
                        foreach (var ep in episodes.EnumerateArray().Take(8))
                            if (Str(ep, "title", 80) is string epTitle) documentary.Episodes.Add(new AiQa { Q = epTitle, A = Str(ep, "summary", 300) ?? "" });
                    result.Documentary = documentary;
                }
                AiPiece Piece(JsonElement e, int max)
                {
                    if (e.ValueKind != JsonValueKind.Object) return null;
                    var piece = new AiPiece { Title = Str(e, "title", 120), Text = Str(e, "text", max), Player = Str(e, "player", 40), About = Str(e, "about", 60) };
                    return piece.Title == null && piece.Text == null ? null : piece;
                }
                if (root.TryGetProperty("lastmatch", out var last)) result.LastMatch = Piece(last, 600);
                if (root.TryGetProperty("nextmatch", out var next)) result.NextMatch = Piece(next, 400);
                if (root.TryGetProperty("signings", out var signings) && signings.ValueKind == JsonValueKind.Array)
                    foreach (var item in signings.EnumerateArray().Take(16))
                        if (Piece(item, 300) is { } signing && signing.Player != null) result.Signings.Add(signing);
                if (root.TryGetProperty("pundits", out var pundits) && pundits.ValueKind == JsonValueKind.Array)
                    foreach (var item in pundits.EnumerateArray().Take(5))
                        if (item.ValueKind == JsonValueKind.Object && Str(item, "text", 300) is string say)
                            result.Pundits.Add(new AiPundit { Name = Str(item, "name", 30) ?? "해설가", Role = Str(item, "role", 60), Text = say });
                if (root.TryGetProperty("chant", out var chant) && chant.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(chant.GetString()))
                    result.Chant = Cut(chant.GetString().Trim(), 200);
                return result.IsEmpty ? null : result;
            }
            catch (JsonException) { return null; }
        }

        private static string Cut(string text, int max) => text.Length > max ? text.Substring(0, max) + "…" : text;

        /// <summary>Puts an answer into the report: the fan posts, the front page and the interview corner.</summary>
        public static void Apply(ReportDocument doc, Strings s, AiResult result)
        {
            if (doc == null || result == null || result.IsEmpty) return;
            doc.AiApplied = true;
            // The in-game date; answers kept by older versions only know the real time they were written.
            doc.AiWrittenAt = !string.IsNullOrEmpty(result.GameDate) ? result.GameDate
                : result.Created != default ? s.Format("ai.written.real", ("date", result.Created.ToString("M/d HH:mm", System.Globalization.CultureInfo.InvariantCulture)))
                : null;
            string engine = EngineLabel(result.Engine);
            ApplyExtras(doc, s, result, engine);
            var fansSection = doc.Sections.FirstOrDefault(section => section.Id == "fans");
            var feed = fansSection?.Blocks.OfType<FanFeed>().FirstOrDefault();
            if (feed == null && fansSection != null && result.Fans.Count > 0)
            {
                // Too early in the season for the ordinary feed: the AI's posts get a feed of their own.
                fansSection.Blocks.RemoveAll(block => block is Note);
                feed = new FanFeed
                {
                    Title = s.Get("fans.title"), MoodTitle = s.Get("fans.mood.title"), MoodLabel = s.Get("fans.mood.2"),
                    MoodText = s.Format("fans.mood.text", ("score", "50")), Mood = 50, MoodLevel = 2,
                    TrendTitle = s.Get("fans.trend"), FeedTitle = s.Get("fans.feed"), HotLabel = s.Get("fans.hot"),
                };
                fansSection.Blocks.Insert(0, feed);
            }
            if (feed != null && result.Fans.Count > 0)
            {
                string[] avatars = { "🦁", "🐯", "🦊", "🐻", "🐼", "🐸", "🐧", "🦉", "🐺", "🐙", "🦄", "🐝", "⚽", "🧢", "🧣", "📣" };
                var random = new Random(result.Fans.Count * 7919 + (doc.Club ?? "").Length);
                feed.Posts.Clear();
                foreach (var ai in result.Fans)
                {
                    var post = new FanPost
                    {
                        Nick = ai.Nick,
                        Avatar = avatars[random.Next(avatars.Length)],
                        Text = ai.Text,
                        Tone = ai.Tone == "pos" ? 1 : ai.Tone == "neg" ? -1 : 0,
                        Likes = ai.Likes > 0 ? ai.Likes : 20 + random.Next(400),
                        Ago = s.Format(random.Next(3) == 0 ? "fans.ago.hour" : "fans.ago.min", ("count", (1 + random.Next(50)).ToString())),
                    };
                    if (!string.IsNullOrEmpty(ai.Persona) && s.Has("fans.persona." + ai.Persona))
                    {
                        post.PersonaKey = ai.Persona;
                        post.Persona = ai.Persona == "onepick" && string.IsNullOrEmpty(ai.Player)
                            ? s.Get("fans.persona.onepick.any")
                            : s.Format("fans.persona." + ai.Persona, ("player", ai.Player ?? ""));
                    }
                    foreach (var reply in ai.Replies) post.Replies.Add(new FanReply(reply.Nick, reply.Text));
                    feed.Posts.Add(post);
                }
                feed.Posts.Sort((a, b) => b.Likes.CompareTo(a.Likes));
                for (int i = 0; i < feed.Posts.Count; i++) feed.Posts[i].Hot = i < 3;
                feed.Note = s.Format("ai.fans.note", ("engine", engine));
                if (!string.IsNullOrEmpty(result.GameDate)) feed.Note = s.Format("ai.written.at", ("date", result.GameDate)) + " · " + feed.Note;
            }
            if (result.Newspaper != null)
            {
                foreach (var paper in doc.Sections.SelectMany(section => section.Blocks).OfType<Newspaper>())
                {
                    if (result.Newspaper.Headline != null) paper.Headline = result.Newspaper.Headline;
                    if (result.Newspaper.Subhead != null) paper.Subhead = result.Newspaper.Subhead;
                    if (result.Newspaper.Lead != null) paper.Lead = result.Newspaper.Lead;
                    if (result.Newspaper.Quote != null) paper.Quote = result.Newspaper.Quote;
                }
            }
            if (fansSection != null && (result.Interview.Count > 0 || result.Column.Count > 0))
            {
                fansSection.Blocks.RemoveAll(block => block is AiCorner);
                var corner = new AiCorner
                {
                    Title = s.Get("ai.corner.title"),
                    InterviewTitle = s.Get("ai.corner.interview"),
                    ColumnTitle = s.Get("ai.corner.column"),
                    Byline = string.IsNullOrEmpty(result.GameDate) ? s.Format("ai.corner.byline", ("engine", engine))
                        : s.Format("ai.corner.byline.dated", ("engine", engine), ("date", result.GameDate)),
                    Note = s.Get("ai.corner.note"),
                    ManagerLabel = s.Get("ai.corner.manager"),
                    Crest = doc.Artwork?.Crest,
                    Headline = result.ColumnTitle,
                    Columnist = result.Columnist,
                    Outlet = result.ColumnOutlet,
                    PullQuote = result.PullQuote,
                };
                foreach (var qa in result.Interview) corner.Interview.Add((qa.Reporter, qa.Outlet, qa.Q, qa.A));
                corner.Column.AddRange(result.Column);
                fansSection.Blocks.Add(corner);
            }
        }

        private static void ApplyExtras(ReportDocument doc, Strings s, AiResult result, string engine)
        {
            var fansSection = doc.Sections.FirstOrDefault(section => section.Id == "fans");
            if (fansSection != null && result.RivalFans.Count > 0)
            {
                fansSection.Blocks.RemoveAll(block => block is RivalFanFeed);
                var rival = new RivalFanFeed { Title = s.Get("ai.rival.title"), Note = s.Format("ai.rival.note", ("engine", engine)) };
                foreach (var post in result.RivalFans) rival.Posts.Add((post.Team, post.Nick, post.Text));
                int at = fansSection.Blocks.FindIndex(block => block is FanFeed);
                fansSection.Blocks.Insert(at < 0 ? 0 : at + 1, rival);
            }
            var story = doc.Sections.FirstOrDefault(section => section.Id == "story");
            if (story != null && result.Documentary != null)
            {
                story.Blocks.RemoveAll(block => block is AiDocumentary);
                var docu = new AiDocumentary
                {
                    Kicker = s.Get("ai.docu.kicker"), Title = result.Documentary.Title, Tagline = result.Documentary.Tagline,
                    EpisodesLabel = s.Format("ai.docu.episodes", ("count", result.Documentary.Episodes.Count.ToString())),
                    Note = s.Format("ai.docu.note", ("engine", engine)),
                };
                foreach (var ep in result.Documentary.Episodes) docu.Episodes.Add((ep.Q, ep.A));
                int paper = story.Blocks.FindIndex(block => block is Newspaper);
                story.Blocks.Insert(paper < 0 ? 0 : paper + 1, docu);
            }
        }

        public static string EngineLabel(string engine) => (engine ?? "").ToLowerInvariant() switch
        {
            "claude" => "Claude" + AiApi.CliModelTag("claude"),
            "codex" => "ChatGPT (Codex)" + AiApi.CliModelTag("codex"),
            "gemini" => "Gemini" + AiApi.CliModelTag("gemini"),
            "manual" or "paste" => "AI",
            "api" => AiApi.Label(),
            _ => string.IsNullOrWhiteSpace(engine) ? "AI" : engine,
        };

        // ── Keeping answers ────────────────────────────────────────────────

        /// <summary>"…/careers/&lt;career&gt;/ai/&lt;Club_Season&gt;.json", or null without a reports folder.</summary>
        public static string CachePath(ReportDocument doc)
        {
            if (string.IsNullOrEmpty(Root) || doc == null) return null;
            string folder = Path.Combine(Root, doc.CareerFolder ?? "", "ai");
            return Path.Combine(folder, ReportFiles.BaseName(doc.Club, doc.Season, null) + ".json");
        }

        public static AiResult LoadCached(ReportDocument doc)
        {
            try
            {
                var path = CachePath(doc);
                if (path == null || !File.Exists(path)) return null;
                return JsonSerializer.Deserialize<AiResult>(File.ReadAllText(path, Encoding.UTF8));
            }
            catch (Exception) { return null; }
        }

        public static bool HasCached(ReportDocument doc)
        {
            try { return CachePath(doc) is string path && File.Exists(path); }
            catch (Exception) { return false; }
        }

        public static void Save(ReportDocument doc, AiResult result) => SaveTo(CachePath(doc), result);

        public static void SaveTo(string path, AiResult result)
        {
            if (path == null || result == null) return;
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            File.WriteAllText(path, JsonSerializer.Serialize(result, new JsonSerializerOptions { WriteIndented = true }), new UTF8Encoding(false));
        }

        /// <summary>Puts a kept answer into a freshly built report, if there is one. Never throws.</summary>
        public static void ApplyCached(ReportDocument doc, Strings s)
        {
            try { if (LoadCached(doc) is { } cached) Apply(doc, s, cached); }
            catch (Exception) { }
        }

        /// <summary>Saves the request as a text file next to the kept answers (for copying by hand). Returns its path.</summary>
        public static string SavePrompt(ReportDocument doc, string prompt)
        {
            var path = CachePath(doc);
            if (path == null) return null;
            var file = Path.Combine(Path.GetDirectoryName(path), Path.GetFileNameWithoutExtension(path) + "_request.txt");
            Directory.CreateDirectory(Path.GetDirectoryName(file));
            File.WriteAllText(file, prompt, new UTF8Encoding(false));
            return file;
        }
    }

    /// <summary>
    /// The AI tools a person may have on their PC, each signed in with their own account:
    /// Claude Code (claude), Codex CLI (codex) and Gemini CLI (gemini). The request goes in on
    /// standard input and the answer comes back as text; nothing is sent anywhere else.
    /// </summary>
    internal static class AiEngines
    {
        public static readonly string[] All = { "claude", "codex", "gemini" };

        /// <summary>The tool to use: the configured one if it is installed; with "auto" the first installed one; else null.</summary>
        public static string Pick(string configured)
        {
            string wanted = (configured ?? "auto").Trim().ToLowerInvariant();
            if (wanted is "off" or "manual" or "paste") return null;
            if (All.Contains(wanted)) return Find(wanted) != null ? wanted : null;
            // v5.19: an AI the person reaches with an API key (or one on their own PC), picked in ⚙️ AI 고르기.
            if (wanted == "api") return AiApi.Ready() ? "api" : null;
            return All.FirstOrDefault(name => Find(name) != null) ?? (AiApi.ReadyForAuto() ? "api" : null);
        }

        // Read-only, once on load. Never launch a CLI, probe localhost or return any key material.
        internal static string KeyIssue(bool automatic)
        {
            try
            {
                var settings = AiApi.Load();
                var service = AiApi.Find(settings.Provider);
                if (service == null)
                {
                    if (!automatic) return "check.provider";
                    return All.Any(name => FindIn(name) != null) ? null : "check.auto";
                }
                string issue = AiApi.UrlFor(settings, service).Length == 0 ? "check.provider" :
                    service.NeedsKey && AiApi.KeyFor(settings, service, out _) == null ? "check.key" : null;
                // Auto prefers installed tools. A missing key for an unused fallback is harmless.
                if (issue != null && automatic && All.Any(name => FindIn(name) != null)) return null;
                return issue;
            }
            catch (Exception) { return "check.provider"; }
        }

        /// <summary>Full path of the tool's program or script, or null when it is not installed.</summary>
        public static string Find(string name)
        {
            var found = FindIn(name);
            // path-fresh-v1 (6.1 pack ②): a tool installed while Steam/FM was open is missing from the game's old PATH (Windows hands a
            // process the PATH of the moment it started), so "도구를 찾지 못했어요" asked for a Steam restart. Read the user's and the
            // machine's PATH again (at most every 20 s) and look once more: a fresh install is found at once.
            if (found == null && RefreshPath()) found = FindIn(name);
            return found;
        }

        private static long _pathAt;
        private static bool RefreshPath()
        {
            long now = Environment.TickCount64;
            if (_pathAt != 0 && now - Interlocked.Read(ref _pathAt) < 20000) return false;
            Interlocked.Exchange(ref _pathAt, now);
            try
            {
                string cur = Environment.GetEnvironmentVariable("PATH") ?? "";
                var have = new HashSet<string>(cur.Split(Path.PathSeparator).Select(x => x.Trim().TrimEnd('\\')), StringComparer.OrdinalIgnoreCase);
                var add = new List<string>();
                foreach (var target in new[] { EnvironmentVariableTarget.User, EnvironmentVariableTarget.Machine })
                    foreach (var f in (Environment.GetEnvironmentVariable("PATH", target) ?? "").Split(Path.PathSeparator))
                    {
                        string x = Environment.ExpandEnvironmentVariables(f.Trim());
                        if (x.Length > 0 && have.Add(x.TrimEnd('\\'))) add.Add(x);
                    }
                if (add.Count == 0) return false;
                Environment.SetEnvironmentVariable("PATH", cur.TrimEnd(Path.PathSeparator) + Path.PathSeparator + string.Join(Path.PathSeparator.ToString(), add));
                return true;
            }
            catch (Exception) { return false; }
        }

        private static string FindIn(string name)
        {
            var folders = new List<string>();
            folders.AddRange((Environment.GetEnvironmentVariable("PATH") ?? "").Split(Path.PathSeparator));
            string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            folders.Add(Path.Combine(appData, "npm"));
            folders.Add(Path.Combine(home, ".local", "bin"));
            folders.Add(Path.Combine(local, "Programs", name));
            foreach (var folder in folders.Where(f => !string.IsNullOrWhiteSpace(f)).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                foreach (var extension in new[] { ".exe", ".cmd", ".bat" })
                {
                    try
                    {
                        var path = Path.Combine(folder.Trim().Trim('"'), name + extension);
                        if (File.Exists(path)) return path;
                    }
                    catch (Exception) { }
                }
            }
            return null;
        }

        private static readonly HashSet<Process> Running = new();

        /// <summary>ai-quit-v1 (PC c28e: FM stayed alive ~4 min after quit while a 300 s codex ask ran;
        /// ProcessExit does not fire under IL2CPP): FM's quit hook ends every AI tool we started.</summary>
        public static void KillRunning()
        {
            Process[] left;
            lock (Running) left = Running.ToArray();
            foreach (var p in left) try { if (!p.HasExited) p.Kill(true); } catch (Exception) { }
        }
        private static int _exitWatched;
        private static void WatchExit()
        {
            if (Interlocked.Exchange(ref _exitWatched, 1) == 1) return;
            AppDomain.CurrentDomain.ProcessExit += (s, e) =>
            {
                Process[] left;
                lock (Running) left = Running.ToArray();
                foreach (var p in left) try { if (!p.HasExited) p.Kill(true); } catch (Exception) { }
            };
        }

        /// <summary>
        /// Runs the tool once with the request on standard input, in an empty working folder, and
        /// returns its answer. Throws with a short reason when the tool fails or takes too long.
        /// </summary>
        public static string Run(string engine, string prompt, int timeoutSeconds, CancellationToken cancel = default, byte[] image = null)
        {
            AiUsage.Check(); // v5.22: a reached day / month limit stops here (nothing is sent)
            if (engine == "api") return AiApi.Ask(prompt, timeoutSeconds, cancel, image);
            string said = RunTool(engine, prompt, timeoutSeconds, cancel, image);
            AiUsage.Record(AiEdition.EngineLabel(engine), image == null ? -1 : AiUsage.Estimate(prompt) + PictureTokens, -1, prompt, said); // the tools give no token counts: estimated
            return said;
        }

        /// <summary>shot-v1: about what one pasted screenshot costs (1400 × 800 at the usual one token per 750 pixels).</summary>
        internal const int PictureTokens = 1500;

        /// <summary>True when this AI can read a picture. The three tools can; an API model by its service or name.</summary>
        public static bool Sees(string engine) => engine switch { "claude" or "codex" or "gemini" => true, "api" => AiApi.Sees(), _ => false };

        /// <summary>The bytes of a pasted picture, or null when it is not a JPEG or PNG of a sensible size.</summary>
        internal static byte[] Picture(string base64)
        {
            if (string.IsNullOrEmpty(base64) || base64.Length > 1400 * 1024) return null;
            try
            {
                var b = Convert.FromBase64String(base64);
                return b.Length > 100 && Mime(b) != null ? b : null;
            }
            catch (FormatException) { return null; }
        }

        internal static string Mime(byte[] b) =>
            b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF ? "image/jpeg" : b[0] == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G' ? "image/png" : null;

        /// <summary>
        /// codex-quiet-v1 (seen on the PC 01-02): asked only for an answer, the tool tried to work the Windows desktop by itself. Yagobi wants an answer and
        /// nothing else, so the parts that act on the PC or on other accounts stay off for our runs. A version that does not know a name passes over it.
        /// </summary>
        internal static readonly string Quiet = string.Concat(new[] { "computer_use", "browser_use", "browser_use_external", "browser_use_full_cdp_access", "in_app_browser", "apps", "plugins", "hooks", "multi_agent", "shell_tool" }.Select(f => " -c features." + f + "=false")) + " -c notify=[]";

        private static string CodexHome => Environment.GetEnvironmentVariable("CODEX_HOME") is { Length: > 0 } h ? h : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".codex");

        /// <summary>The servers a person added to their own Codex: each is switched off by name for our run alone (their file is only read).</summary>
        internal static string Servers(string config) => config == null ? "" : string.Concat(System.Text.RegularExpressions.Regex.Matches(config, @"^\s*\[\s*mcp_servers\.([A-Za-z0-9_-]+)\s*\]", System.Text.RegularExpressions.RegexOptions.Multiline).Select(m => m.Groups[1].Value).Distinct().Take(40).Select(n => " -c mcp_servers." + n + ".enabled=false"));

        /// <summary>The tool's arguments. A picture lies in the working folder under a name we made, never one from the page.</summary>
        internal static string ToolArgs(string engine, string outFile, string picture) => engine switch
        {
            // Claude Code reads files of its own working folder in print mode once Read is allowed; nothing else is.
            "claude" => "-p --output-format text" + (picture != null ? " --allowedTools Read" : ""),
            // FM코리아 12-04 ("codex gave no answer (exit 1): WARNING: This thread is configured to ask a human for
            // approval"): a user's own Codex config can ask for approval, which `codex exec` cannot give. Yagobi only
            // wants text back, so every run is read-only and never asks. FM코리아 12-06: a user config with
            // model_reasoning_effort="xhigh" made short pieces time out, so effort is pinned to medium.
            // --image takes a list, so it stands before the other options, never next to the final "-".
            "codex" => "exec " + (picture != null ? "--image \"" + picture + "\" " : "") + "--skip-git-repo-check --ephemeral -c approval_policy=never -c sandbox_mode=read-only -c model_reasoning_effort=medium" + Quiet + " -o \"" + outFile + "\" -",
            "gemini" => "-p \"" + (picture != null ? "Look at the picture @" + picture + " first. " : "") + "Follow the instructions given on standard input and output only the JSON.\"",
            _ => throw new InvalidOperationException("unknown AI tool " + engine),
        };

        private static string RunTool(string engine, string prompt, int timeoutSeconds, CancellationToken cancel, byte[] image)
        {
            var exe = Find(engine) ?? throw new InvalidOperationException(engine + " is not installed");
            var work = Path.Combine(Path.GetTempPath(), "SeasonRecapAI", "work");
            Directory.CreateDirectory(work);
            string outFile = Path.Combine(work, "answer_" + Guid.NewGuid().ToString("N") + ".txt");
            string picture = null;
            if (image != null)
            {
                picture = "shot_" + Guid.NewGuid().ToString("N") + (Mime(image) == "image/png" ? ".png" : ".jpg");
                File.WriteAllBytes(Path.Combine(work, picture), image);
                if (engine == "codex") prompt += "\n\nAttached pictures, already on this PC: " + string.Join(", ", picture.Split('|').Select(p => Path.Combine(work, p)));   // its image tool wants the whole path, and it has no shell to ask for it
                if (engine == "claude") prompt = "먼저 Read 도구로 이 폴더의 그림 파일 " + picture + " 을 열어서 봐. 그다음 아래 지시를 따라.\n\n" + prompt;
            }
            try { return RunTool(engine, exe, work, outFile, ToolArgs(engine, outFile, picture), prompt, timeoutSeconds, cancel); }
            finally { if (picture != null) try { File.Delete(Path.Combine(work, picture)); } catch (Exception) { } }
        }

        private static string RunTool(string engine, string exe, string work, string outFile, string args, string prompt, int timeoutSeconds, CancellationToken cancel)
        {
            // v5.22 (GitHub #2): the model picked for this tool in ⚙️ AI 고르기 (empty = the tool's own default).
            string model = AiApi.CliModel(engine);
            if (model != null) args = (engine == "claude" ? "--model " : engine == "codex" ? "exec -m " : "-m ") + model + " " + (engine == "codex" ? args.Substring(5) : args);
            var start = new ProcessStartInfo
            {
                WorkingDirectory = work,
                UseShellExecute = false,
                RedirectStandardInput = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
                StandardInputEncoding = new UTF8Encoding(false),
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
            };
            if (engine == "codex") try { string cf = Path.Combine(CodexHome, "config.toml"), off = File.Exists(cf) ? Servers(File.ReadAllText(cf)) : ""; if (off.Length > 0) start.Arguments = args = args.Substring(0, args.LastIndexOf(" -o ", StringComparison.Ordinal)) + off + args.Substring(args.LastIndexOf(" -o ", StringComparison.Ordinal)); } catch (Exception) { }
            string ext = Path.GetExtension(exe).ToLowerInvariant();
            if (ext is ".cmd" or ".bat")
            {
                start.FileName = Path.Combine(Environment.SystemDirectory, "cmd.exe");
                start.Arguments = "/d /s /c \"\"" + exe + "\" " + args + "\"";
            }
            else
            {
                start.FileName = exe;
                start.Arguments = args;
            }
            using var process = Process.Start(start) ?? throw new InvalidOperationException("could not start " + engine);
            // If the game closes while the AI still writes, the tool goes with it (left running, Steam would
            // keep showing FM27 as running until it finished).
            lock (Running) Running.Add(process);
            WatchExit();
            var output = new StringBuilder();
            var errors = new StringBuilder();
            try
            {
                process.OutputDataReceived += (_, e) => { if (e.Data != null) lock (output) output.AppendLine(e.Data); };
                process.ErrorDataReceived += (_, e) => { if (e.Data != null) lock (errors) { if (errors.Length < 4000) errors.AppendLine(e.Data); } };
                process.BeginOutputReadLine();
                process.BeginErrorReadLine();
                process.StandardInput.Write(prompt);
                process.StandardInput.Close();
                var deadline = DateTime.UtcNow.AddSeconds(Math.Max(30, timeoutSeconds));
                while (!process.WaitForExit(500))
                {
                    if (cancel.IsCancellationRequested || DateTime.UtcNow > deadline)
                    {
                        try { process.Kill(true); } catch (Exception) { }
                        throw new TimeoutException(engine + " took too long (시간 초과, " + Math.Max(30, timeoutSeconds) + "초)");   // to-kr-v1: the 🛠️ help matches "시간 초과"
                    }
                }
                process.WaitForExit();
            }
            finally { lock (Running) Running.Remove(process); }
            string answer = null;
            try { if (File.Exists(outFile)) { answer = File.ReadAllText(outFile, Encoding.UTF8); File.Delete(outFile); } }
            catch (Exception) { }
            if (string.IsNullOrWhiteSpace(answer)) lock (output) answer = output.ToString();
            if (string.IsNullOrWhiteSpace(answer))
            {
                string reason;
                lock (errors) reason = errors.ToString().Trim();
                throw new InvalidOperationException(engine + " gave no answer (exit " + process.ExitCode + ")" + (reason.Length > 0 ? ": " + Cut(reason, 300) : ""));
            }
            return answer;
        }

        private static string Cut(string text, int max) => text.Length > max ? text.Substring(0, max) + "…" : text;

        /// <summary>
        /// Asks the tool with a request made earlier (on the game's thread), reads the answer and
        /// keeps it next to the season's report. Does not touch the report itself. Throws on failure.
        /// </summary>
        public static AiResult Ask(string prompt, string engine, int timeoutSeconds, string cachePath, bool final = false, string gameDate = null)
        {
            var answer = Run(engine, prompt, timeoutSeconds);
            var result = AiEdition.Parse(answer, engine) ?? throw new InvalidOperationException(engine + " did not answer in the expected form");
            result.Final = final;
            result.GameDate = gameDate;
            AiEdition.SaveTo(cachePath, result);
            return result;
        }
    }
}
