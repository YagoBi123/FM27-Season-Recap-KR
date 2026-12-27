// usage: OfficeHost <port> <date yyyy-MM-dd> <first test caps, comma separated or -> <lineup.json>
//   /control  = what the plugin answers at /api/office/control (the same FmControl class)
//   /sim POST = the test plays FM: {"state","task","processing","live","front","date","next","down","ms","news":{"offer":true},"swapFail":true,"roll":1500}
//   /sim GET  = {"presses","swaps","date"}
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Threading;
using SeasonReview;

internal static class Program
{
    private sealed class Game : FmControl.IGame
    {
        public readonly FmControl.Seen S = new() { Scope = "mock", State = "CanContinue", Front = true, Window = "w", Unread = 0 };
        public readonly Dictionary<string, bool> Kinds = FmControl.StopKinds.ToDictionary(k => k, _ => false);
        public FmControl.Lineup L; public int Presses, Swaps, Ms = 700; public bool Down, SwapFail; private long _done, _roll; public int Roll, Mail;
        public FmControl.Seen Look()
        {
            if (Down) return null;
            if (_done > 0 && Environment.TickCount64 >= _done)
            {
                _done = 0; S.Processing = false; S.Date = DateTime.Parse(S.Date).AddDays(1).ToString("yyyy-MM-dd");
                _roll = Roll > 0 ? Environment.TickCount64 + Roll : 0;
                if (S.Date == S.NextMatch) { S.State = "SubmitTeam"; S.TeamSelection = true; }
            }
            if (_roll > 0 && Environment.TickCount64 >= _roll) { _roll = 0; S.Date = DateTime.Parse(S.Date).AddDays(1).ToString("yyyy-MM-dd"); }     // FM goes on by itself
            return new() { Scope = S.Scope, Date = S.Date, State = S.State, Task = S.Task, Window = S.Window, Processing = S.Processing, TeamSelection = S.TeamSelection, Live = S.Live, Front = S.Front, Unread = S.Unread, Auto = S.Auto, NextMatch = S.NextMatch, Match = S.Match };
        }
        public bool Press(out string why) { why = null; Presses++;
            if (Mail > 0) { if (--Mail == 0) S.State = "CanContinue"; return true; }     // the button says 메시지: a message opens, the date stays
            S.Processing = true; _done = Environment.TickCount64 + Ms; return true; }
        public void MarkNews() { }
        public Dictionary<string, bool> News(out string text) { text = "새 소식"; return new(Kinds); }
        public void ReadLineup() { }
        public bool LineupReady(out FmControl.Lineup l) { l = L == null ? null : new() { Tactic = L.Tactic, Match = L.Match, Men = L.Men.Select(m => new FmControl.Man { Slot = m.Slot, Id = m.Id, Name = m.Name, Roles = m.Roles }).ToList() }; return true; }
        public bool Swap(FmControl.Lineup now, int slot, long inId, out string why)
        {
            why = null; Swaps++; if (SwapFail) return true;
            var o = L.Men.First(m => m.Slot == slot); var i = L.Men.First(m => m.Id == inId); (o.Id, i.Id) = (i.Id, o.Id); (o.Name, i.Name) = (i.Name, o.Name); return true;
        }
    }

    private static void Main(string[] a)
    {
        var g = new Game { L = JsonSerializer.Deserialize<FmControl.Lineup>(File.ReadAllText(a[3]), new JsonSerializerOptions { IncludeFields = true, PropertyNameCaseInsensitive = true }) };
        g.S.Date = a[1]; g.S.Match = g.L.Match; g.S.NextMatch = g.L.Match.Substring(0, 10);
        var c = new FmControl(() => Environment.TickCount64, "27.2", a[2] == "-" ? null : a[2].Split(','));
        new Thread(() => { while (true) { lock (g) c.Tick(g); Thread.Sleep(50); } }) { IsBackground = true }.Start();
        var h = new HttpListener(); h.Prefixes.Add($"http://127.0.0.1:{a[0]}/"); h.Start();
        while (true)
        {
            var x = h.GetContext(); var body = new StreamReader(x.Request.InputStream).ReadToEnd(); string r = "{}"; var post = x.Request.HttpMethod == "POST";
            if (x.Request.Url.AbsolutePath == "/control") r = post ? c.Post(body) : c.Status();
            else lock (g) { if (post) Sim(g, JsonDocument.Parse(body).RootElement); r = JsonSerializer.Serialize(new { presses = g.Presses, swaps = g.Swaps, date = g.S.Date }); }
            var b = Encoding.UTF8.GetBytes(r); x.Response.ContentType = "application/json; charset=utf-8"; x.Response.OutputStream.Write(b); x.Response.Close();
        }
    }

    private static void Sim(Game g, JsonElement e)
    {
        foreach (var p in e.EnumerateObject())
            switch (p.Name)
            {
                case "state": g.S.State = p.Value.GetString(); g.S.TeamSelection = g.S.State == "SubmitTeam"; break;
                case "task": g.S.Task = p.Value.GetString(); break;
                case "processing": g.S.Processing = p.Value.GetBoolean(); break;
                case "live": g.S.Live = p.Value.GetBoolean(); break;
                case "front": g.S.Front = p.Value.GetBoolean(); break;
                case "date": g.S.Date = p.Value.GetString(); break;
                case "next": g.S.NextMatch = p.Value.GetString(); break;
                case "down": g.Down = p.Value.GetBoolean(); break;
                case "auto": g.S.Auto = p.Value.GetBoolean(); break;
                case "mail": g.Mail = p.Value.GetInt32(); g.S.State = g.Mail > 0 ? "Messages" : "CanContinue"; break;
                case "roll": g.Roll = p.Value.GetInt32(); break;
                case "ms": g.Ms = p.Value.GetInt32(); break;
                case "swapFail": g.SwapFail = p.Value.GetBoolean(); break;
                case "news": foreach (var n in p.Value.EnumerateObject()) g.Kinds[n.Name] = n.Value.GetBoolean(); break;
            }
    }
}
