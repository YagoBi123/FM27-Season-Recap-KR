using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    // Per-server capabilities. No polling loop, restored approval, or retry path. Two tabs may
    // preview in parallel. Claiming invalidates *all* competing quotes, even those still being built.
    internal sealed class Toon4Consent
    {
        internal sealed record Ticket(string Id, string Token, int Session, long Generation,
            string Binding, string Scope, string Article, DateTime Expires);
        private sealed record Completed(string Scope, int Session, string Json);
        private readonly object gate = new();
        private readonly Dictionary<string, Ticket> quotes = new(StringComparer.Ordinal);
        private readonly Dictionary<string, Completed> results = new(StringComparer.Ordinal);
        private readonly Queue<string> order = new();
        private long generation = DateTime.UtcNow.Ticks;
        private Ticket active;

        internal long Generation { get { lock (gate) return generation; } }
        private static string Nonce() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        private static string Bind(Toon4Source source, Toon4Transport.Plan plan) =>
            Toon4Source.Hash(new { source.Binding, plan.Fingerprint, plan.Model, plan.Provider,
                plan.Input, plan.Example, plan.Limit, kind = "toon4-text-v1" });

        internal Ticket Issue(long expected, int session, Toon4Source source, Toon4Transport.Plan plan, DateTime now)
        {
            var binding = Bind(source, plan);
            lock (gate)
            {
                if (expected != generation || active != null) return null;
                foreach (var key in quotes.Values.Where(q => q.Expires <= now).Select(q => q.Id).ToArray())
                    quotes.Remove(key);
                if (quotes.Count >= 32) quotes.Remove(quotes.Values.OrderBy(q => q.Expires).First().Id);
                var q = new Ticket(Nonce(), Nonce(), session, generation, binding, source.Scope, source.Article, now.AddSeconds(90));
                quotes.Add(q.Id, q);
                return q;
            }
        }

        internal Ticket Claim(int session, Toon4Source source, Toon4Transport.Plan plan, DateTime now)
        {
            var binding = Bind(source, plan);
            lock (gate)
            {
                if (active != null || !quotes.Remove(source.Id, out var q) || q.Session != session ||
                    q.Generation != generation || now >= q.Expires || q.Binding != binding ||
                    !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(q.Token), Encoding.ASCII.GetBytes(source.Token)))
                    return null;
                quotes.Clear();
                generation++;
                return active = q;
            }
        }

        internal void Discard(string id)
        {
            lock (gate) quotes.Remove(id);
        }

        internal void Finish(Ticket q, string status)
        {
            lock (gate)
            {
                if (active != q) return;
                active = null;
                if (status == null) return;
                while (order.Count >= 12) results.Remove(order.Dequeue());
                order.Enqueue(q.Id);
                results[q.Id] = new Completed(q.Scope, q.Session, status);
            }
        }

        internal string Status(string id, int session, string scope)
        {
            lock (gate)
            {
                if (active != null && active.Id == id && active.Scope == scope && active.Session == session)
                    return JsonSerializer.Serialize(new { ok = true, id, state = "running" });
                if (results.TryGetValue(id, out var hit) && hit.Scope == scope && hit.Session == session)
                    return hit.Json;
                return null;
            }
        }

        // Write a durable intent before scheduling any transport. Neither tokens nor prompt,
        // names, messages or generated drafts go into the journal. The ledger owns the receipt.
        internal static void Save(string folder, Ticket q, string state)
        {
            Directory.CreateDirectory(folder);
            string path = Path.Combine(folder, q.Id + ".json");
            string tmp = path + ".tmp";
            byte[] b = JsonSerializer.SerializeToUtf8Bytes(new
            {
                id = q.Id, generation = q.Generation, scope = q.Scope, article = q.Article,
                state, at = DateTime.UtcNow, receiptRef = q.Id
            });
            using (var file = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                file.Write(b, 0, b.Length);
                file.Flush(true);
            }
            File.Move(tmp, path, overwrite: state != "pending");
        }

        internal static bool WasSubmitted(string folder, string id, string scope)
        {
            if (!Toon4Source.IsId(id)) return false;
            var file = new FileInfo(Path.Combine(folder, id + ".json"));
            if (!file.Exists || file.Length > 2048) return false;
            using var row = JsonDocument.Parse(File.ReadAllBytes(file.FullName));
            return row.RootElement.GetProperty("scope").GetString() == scope &&
                row.RootElement.GetProperty("id").GetString() == id;
        }
    }
}
