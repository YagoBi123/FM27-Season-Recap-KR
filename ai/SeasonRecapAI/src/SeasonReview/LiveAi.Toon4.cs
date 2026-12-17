using System;
using System.IO;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    internal static partial class LiveAi
    {
        // All work here runs on the existing HTTP thread or a one-shot worker. Only copy
        // immutable, already-published values. No game reads, ticking, CLI or provider checks.
        private static bool _starting, _toonBusy;
        private static class ToonStore
        {
            internal static readonly Toon4Consent Consent = new();
            // Status polling should parse each immutable publication at most once, without
            // holding on to a past save or paying for any startup/refresh subscriptions.
            private sealed record Owner(string Scope);
            private static readonly ConditionalWeakTable<string, Owner> Owners = new();
            internal static string ScopeOf(string data) => Owners.GetValue(data, static raw =>
            {
                using var current = JsonDocument.Parse(raw);
                return new Owner(Toon4Source.Owner(current.RootElement));
            }).Scope;

            internal static string Folder
            {
                get
                {
                    string dir = Path.GetDirectoryName(AiUsage.UsagePath);
                    if (string.IsNullOrWhiteSpace(dir) || !Path.IsPathFullyQualified(dir)) throw new IOException();
                    return Path.Combine(dir, "toon4");
                }
            }
        }

        private static string ToonFail(string error) => JsonSerializer.Serialize(new { ok = false, error });
        private const string ToonChanged = "기사, 구단 또는 설정이 바뀌었거나 확인 시간이 지났어요. 다시 확인해 주세요.";
        private const string ToonOccupied = "이미 AI 작업이 진행 중이에요. 끝난 뒤 새로 확인해 주세요.";
        private const string ToonUnavailable = "경기 중이거나 구단 기록을 확인할 수 없어요. 경기 종료 후 기록이 갱신되면 다시 열어 주세요.";

        private static string PublishedSource(bool writing)
        {
            lock (LivePublished.Gate)
            {
                if (LivePublished.GameGone || LivePublished.NoClubJson != "{\"noClub\":false}") return null;
                if (writing && (LiveMatch.LiveNow || (LivePublished.HasMatchPayload &&
                    DateTime.UtcNow - LivePublished._matchAt < TimeSpan.FromMinutes(2)))) return null;
                return LivePublished._json;
            }
        }

        private static bool Busy() => _toonBusy || _task != null || _askTask != null || _wanted || _starting;

        private static string ToonRoute(string action, string value, int session)
        {
            string attempted = null;
            try
            {
                var store = ToonStore.Consent;
                if (action == "status")
                {
                    if (!Toon4Source.IsId(value)) return ToonFail(ToonChanged);
                    string published = PublishedSource(false);
                    if (published == null) return ToonFail(ToonUnavailable);
                    string scope = ToonStore.ScopeOf(published);
                    string cached = store.Status(value, session, scope);
                    if (cached != null) return cached;
                    // After restart or eviction only the accounting outcome is recoverable.
                    // Never reconstruct a prompt or dispatch work from this endpoint.
                    if (!Toon4Consent.WasSubmitted(ToonStore.Folder, value, scope)) return ToonFail(ToonChanged);
                    return JsonSerializer.Serialize(new
                    {
                        ok = true, id = value, state = "error", drafts = Array.Empty<object>(),
                        receipt = AiUsage.ToonReceipt(value),
                        error = "이전 요청의 대본은 서버에 남아 있지 않아요. 저장된 판본과 사용량을 확인해 주세요. 다시 전송하지 않았어요."
                    });
                }

                if (action is not ("preview" or "confirm")) return ToonFail(ToonChanged);
                // Any well-addressed confirmation spends the capability, even on a rejected
                // preflight. A stale button cannot be revived by reverting a setting.
                if (action == "confirm")
                {
                    using var auth = JsonDocument.Parse(value, new JsonDocumentOptions { MaxDepth = 5 });
                    attempted = auth.RootElement.GetProperty("id").GetString();
                    if (!Toon4Source.IsId(attempted)) return ToonFail(ToonChanged);
                }
                long generation = store.Generation;
                lock (Gate) if (Busy()) return ToonFail(ToonOccupied);
                string raw = PublishedSource(true);
                if (raw == null) return ToonFail(ToonUnavailable);
                Toon4Source source;
                using (var snap = JsonDocument.Parse(raw))
                    source = Toon4Source.Verify(value, action == "confirm", snap.RootElement);

                Toon4Transport.Plan plan;
                try { plan = Toon4Transport.Quote(AiApi.GetEngine(), source.Prompt); }
                catch (InvalidOperationException e) { return ToonFail(e.Message); }
                if (action == "preview")
                {
                    var quote = store.Issue(generation, session, source, plan, DateTime.UtcNow);
                    if (quote == null) return ToonFail(ToonOccupied);
                    return JsonSerializer.Serialize(new
                    {
                        ok = true, id = quote.Id, token = quote.Token, expires = quote.Expires,
                        provider = plan.Provider, model = plan.Model, input = plan.Input,
                        example = plan.Example, limit = plan.Limit, fact = source.Summary
                    });
                }

                int timeout = Plugin.AiTimeoutSeconds?.Value ?? 120;
                Toon4Consent.Ticket ticket;
                lock (Gate)
                {
                    // Only the in-memory claim is made under the existing AI lock.
                    if (Busy()) return ToonFail(ToonOccupied);
                    ticket = store.Claim(session, source, plan, DateTime.UtcNow);
                    if (ticket == null) return ToonFail(ToonChanged);
                    _toonBusy = true;
                }
                try
                {
                    Toon4Consent.Save(ToonStore.Folder, ticket, "pending");
                    _ = Task.Run(() => RunToon(ticket, source, plan, timeout, raw));
                }
                catch (Exception)
                {
                    store.Finish(ticket, null);
                    lock (Gate) _toonBusy = false;
                    return ToonFail("요청을 기록할 수 없어 보내지 않았어요. 저장 공간을 확인해 주세요.");
                }
                return JsonSerializer.Serialize(new { ok = true, id = ticket.Id, state = "running" });
            }
            catch (Exception) { return ToonFail(ToonChanged); }
            finally { if (attempted != null) ToonStore.Consent.Discard(attempted); }
        }

        private static void RunToon(Toon4Consent.Ticket ticket, Toon4Source source, Toon4Transport.Plan plan, int timeout, string raw)
        {
            string id = ticket.Id;
            string error = null;
            Toon4Transport.Receipt receipt = null;
            var drafts = Array.Empty<Toon4Contract.Draft>();
            try
            {
                // Recheck after durable admission and immediately before dispatch. Send rechecks
                // the exact engine/setup, price policy and budget atomically before its sole POST.
                bool StillCurrent() => LiveServer.Running && DateTime.UtcNow < ticket.Expires &&
                    ReferenceEquals(PublishedSource(true), raw);
                if (!StillCurrent())
                    error = ToonChanged;
                else
                {
                    var reply = Toon4Transport.Send(id, plan, timeout, stillCurrent: StillCurrent);
                    receipt = reply.Usage;
                    error = reply.Error;
                    if (error == null)
                    {
                        drafts = Toon4Contract.Parse(reply.Text, source.Names, source.Bans);
                        if (drafts.Length == 0)
                            error = "두 대본 모두 내용이나 그림 조건을 통과하지 못했어요. 기존 편을 보존했어요.";
                    }
                }
            }
            catch (Exception)
            {
                try { receipt ??= AiUsage.ToonReceipt(id); } catch (Exception) { }
                error = "요청을 마치지 못했어요. 사용량이 생겼을 수 있어요. 자동 재시도는 없어요.";
            }
            finally
            {
                string state = error == null ? "done" : "error";
                string result = null;
                try
                {
                    result = JsonSerializer.Serialize(new { ok = true, id, state, drafts, receipt, error });
                    Toon4Consent.Save(ToonStore.Folder, ticket, state);
                }
                catch (Exception) { /* the durable pending marker remains, never eligible for retry */ }
                finally
                {
                    ToonStore.Consent.Finish(ticket, result);
                    lock (Gate) _toonBusy = false;
                }
            }
        }
    }
}
