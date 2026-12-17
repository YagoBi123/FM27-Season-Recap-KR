using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    // This is the same lock, file and Record implementation as every other Yagobi AI request.
    // Only opaque host request IDs and accounting data belong here. Never store text or credentials.
    internal static partial class AiUsage
    {
        internal sealed class ToonEntry
        {
            public DateTime At { get; set; }
            public long Held { get; set; }
            public bool Finished { get; set; }
            public Toon4Transport.Receipt Receipt { get; set; }
        }

        private static long Held(Data d, string period) =>
            d.Toon4?.Values.Where(x => x != null && x.Held > 0 &&
                DayKey(x.At).StartsWith(period, StringComparison.Ordinal)).Sum(x => x.Held) ?? 0;

        private static long Committed(Data d, string period) =>
            checked(Sum(d, k => k.StartsWith(period, StringComparison.Ordinal)).Tok + Held(d, period));

        // Don't inherit Load's "new empty account on read failure" behaviour at a charging boundary.
        private static Data Ledger()
        {
            try
            {
                if (string.IsNullOrEmpty(UsagePath)) throw new IOException();
                Data d;
                try { d = JsonSerializer.Deserialize<Data>(File.ReadAllText(UsagePath, Encoding.UTF8)); }
                catch (FileNotFoundException) { d = new Data(); }
                catch (DirectoryNotFoundException) { d = new Data(); }
                if (d?.Days == null || d.Last == null || d.ByAi == null || d.Toon4 == null ||
                    d.DayLimit < 0 || d.MonthLimit < 0 || d.Toon4.Values.Any(x => x == null || x.Held < 0) ||
                    d.Days.Values.Any(x => x == null || x.In < 0 || x.Out < 0)) throw new IOException();
                return d;
            }
            catch (Exception) { throw new InvalidOperationException("사용량 기록을 확인할 수 없어 요청을 중단했어요."); }
        }

        // Without a receipt this is a read-only local quote. With one it is the final compare-and-reserve.
        internal static string ToonBudget(long amount, string expected = null, Toon4Transport.Receipt initial = null)
        {
            lock (Gate)
            {
                var d = Ledger();
                DateTime now = Now();
                string day = DayKey(now), month = day.Substring(0, 7);
                string policy = JsonSerializer.Serialize(new { d.DayLimit, d.MonthLimit, d.Mode, d.PriceIn, d.PriceOut, d.Currency, day });
                if (amount <= 0 || (expected != null && expected != policy))
                    throw new InvalidOperationException("사용량 설정이나 날짜가 달라졌어요. 다시 확인해 주세요.");
                if ((d.DayLimit > 0 && Committed(d, day) > d.DayLimit - amount) ||
                    (d.MonthLimit > 0 && Committed(d, month) > d.MonthLimit - amount))
                    throw new InvalidOperationException("오늘 또는 이번 달 잔여 한도가 부족해요. 전송 중이거나 사용량이 미확인인 건도 포함돼요.");
                if (initial == null) return policy;
                if (expected == null || d.Toon4.ContainsKey(initial.id))
                    throw new InvalidOperationException("이미 처리한 요청이에요.");
                foreach (string id in d.Toon4.Where(p => p.Value.At < now.AddDays(-400)).Select(p => p.Key).ToArray())
                    d.Toon4.Remove(id);
                d.Toon4.Add(initial.id, new ToonEntry { At = now, Held = amount, Receipt = initial });
                try { Store(d); }
                catch (Exception) { throw new InvalidOperationException("사용량을 예약하지 못해 요청을 보내지 않았어요."); }
                return policy;
            }
        }

        // Only the single dispatch owner, before invoking the adapter, can prove that a
        // reservation was never sent. Keep the ID spent; never release unknown network costs.
        internal static void AbortUnsentToon(string id)
        {
            lock (Gate)
            {
                var d = Ledger();
                if (!d.Toon4.TryGetValue(id, out var entry) || entry.Finished) return;
                entry.Finished = true;
                entry.Held = 0;
                entry.Receipt = null;
                Store(d);
            }
        }

        internal static bool SettleToon(Toon4Transport.Receipt receipt)
        {
            lock (Gate)
            {
                try
                {
                    var d = Ledger();
                    if (!d.Toon4.TryGetValue(receipt.id, out var entry) || entry.Finished) return false;
                    bool estimated = receipt.source != "reported";
                    long input = receipt.input ?? 0, output = receipt.output ?? 0;
                    // Missing or estimated counters are not evidence of unused budget. Keep the
                    // remainder as a hold until the applicable day/month expires, even after restart.
                    entry.Held = estimated ? Math.Max(0L, entry.Held - input - output) : 0;
                    entry.Receipt = receipt;
                    entry.Finished = true;
                    Record(d, entry.At, receipt.provider + " · " + receipt.model, input, output, estimated);
                    Store(d);
                    return true;
                }
                catch (Exception) { return false; } // Original reservation survives. Never retry the request.
            }
        }

        internal static Toon4Transport.Receipt ToonReceipt(string id)
        {
            lock (Gate) return id != null && Ledger().Toon4.TryGetValue(id, out var entry) ? entry.Receipt : null;
        }
    }
}
