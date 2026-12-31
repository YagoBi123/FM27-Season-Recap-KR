// dotnet run --project dev/checks/arrange_rows [-p:Ed=basic/SeasonRecap]
using System;
using System.IO;
using System.Linq;
using System.Text.Json.Nodes;
using System.Threading;
using SeasonReview;
using Rows = SeasonReview.ArrangeRows;

var count = 0;
void Check(bool ok, string name)
{
    if (!ok) throw new Exception(name);
    count++;
}
var folder = Directory.CreateTempSubdirectory("arrange-rows-");
InFmCfg.ConfigFolder = folder.FullName;
string file = Path.Combine(folder.FullName, "yagobi-infm.json");
JsonNode Config() => JsonNode.Parse(File.ReadAllText(file));
void Wait()
{
    if (!SpinWait.SpinUntil(() => !Rows.Busy, 5000)) throw new Exception("edit stalled");
    if (!string.IsNullOrEmpty(Rows.Error)) throw new Exception(Rows.Error);
}
void Press(string name, Func<Action> act, Action<JsonNode> expected)
{
    var old = Config();
    var want = old.DeepClone();
    expected(want);
    Action undo = act();
    Wait();
    var got = Config();
    Check(undo != null && JsonNode.DeepEquals(got, want), name + ": got " + got + " wanted " + want);
    undo();
    Wait();
    Check(JsonNode.DeepEquals(Config(), old), "undo " + name + ": " + Config());
}
JsonNode Poll(string args)
{
    InFmPushStore.MarkWebHost("/api/infm?web=1&cpp=0&easy=" + args);
    return JsonNode.Parse(InFmPushStore.MarkPolled());
}
try
{
    const string legacy = """{"on":true,"pieces":{"goal":{"on":true}},"future":"keep me"}""";
    File.WriteAllText(file, legacy);
    InFmCfg.SaveHttpJson("""{"arrange":true}""");
    Check(InFmCfg.TakeArrange() == true && File.ReadAllText(file) == legacy, "enter leaves old settings untouched");
    InFmCfg.SaveHttpJson("""{"arrange":false}""");
    Check(InFmCfg.TakeArrange() == false && File.ReadAllText(file) == legacy, "exit leaves old settings untouched");
    string initial = """
        {"lookv":2,"infov":1,"on":true,"future":[1,2,3],
          "pieces":{"board":{"on":true,"extra":9},"cap":{"on":true,"where":"solo"},
                    "scorer":{"on":true},"goal":{"on":false},"subcard":{"on":true,"theirs":true},
                    "notice":{"on":false,"place":"tr"},"pp":{"on":false},"info":{"on":true}},
          "ui":{"quick":false,"cast":"dir,wall,v2,v3,v4","castless":"wall","castmax":"shot:6,flow:4","mooff":"rank"}}
        """;
    InFmCfg.SaveHttpJson(initial);
    var before = File.ReadAllText(file);
    Rows.Match = true;
    InFmCfg.ArrangeUp = true;
    Check(Poll("0,chatty,0,0,0")["arrangeMatch"].GetValue<bool>(), "match");
    Check(Rows.ChatOff && Rows.WebReady && Rows.Frequency == 3, "web snapshot");
    Check(Rows.Web == null && !Rows.InChat("info") && !Rows.InChat("pp"), "an older page says nothing of places");
    Rows.TellPieces("242-360-516-280");
    Check(Poll("0,chatty,1,0,0,3,826-400-174-420.0-0-100-100")["arrangeAt"].GetValue<string>() == "242-360-516-280", "our places");
    Check(Rows.InChat("info") && Rows.InChat("pp") && !Rows.InChat("board") && Rows.Web.Length == 8 && Rows.Web[0] == .826f, "chat place and records");
    Poll("0,chatty,1,0,0,2,1-2-3"); Check(!Rows.InChat("info") && Rows.InChat("pp") && Rows.Web == null, "a broken place is none");
    Poll("0,chatty,0,0,0,0,"); Check(!Rows.InChat("pp") && Rows.Web == null && Rows.ChatOff, "chat away");
    Check(!Rows.Joined && !Rows.English && Rows.Amount == 1, "settings");
    Check(Rows.How("wall") == 1 && Rows.How("dir") == 0 && Rows.How("film") == 2, "per kind");
    Check(Rows.Kinds.Distinct().Count() == 46 && Rows.Kinds.All(k => Rows.CastName(k) != k), "all kinds");
    Check(Rows.SetTime("unknown", 10) == null && Rows.SetAmount(10) == null && Rows.SetHow("?", 0) == null && Rows.Toggle("?", true) == null, "invalid rows");
    Check(Rows.SetTime("goal", 5) == null && Rows.SetJoined(false) == null && Rows.SetEnglish(false) == null && Rows.SetFrequency(3) == null, "no default writes");
    InFmCfg.ArrangeUp = false;
    Check(Poll("0")["easy"] == null && File.ReadAllText(file) == before, "opening + closing never writes");
    Rows.Match = true; // fresh session, page still disconnected
    foreach (var (id, low, first, high) in new[] { ("board", 4, 8, 30), ("cap", 5, 15, 30), ("scorer", 5, 15, 30), ("goal", 3, 5, 20) })
    {
        string field = id == "board" ? "rot" : "hold";
        Check(Rows.Time(id) == first, id + " default");
        Press(id + " low", () => Rows.SetTime(id, -1), x => x["pieces"][id][field] = low);
        Press(id + " high", () => Rows.SetTime(id, 99), x => x["pieces"][id][field] = high);
    }
    Press("where", () => Rows.SetJoined(true), x => x["pieces"]["cap"]["where"] = "one");
    Press("lang", () => Rows.SetEnglish(true), x => x["pieces"]["goal"]["lang"] = "en");
    Press("low", () => Rows.SetAmount(0), x => x["ui"]["castmax"] = "shot:3,flow:1");
    Press("high", () => Rows.SetAmount(2), x => x["ui"]["castmax"] = "shot:12,flow:8");
    Press("less", () => Rows.SetHow("dir", 1), x => x["ui"]["castless"] = "wall,dir");
    Press("normal", () => Rows.SetHow("wall", 0), x => x["ui"]["castless"] = "");
    Press("off", () => Rows.SetHow("wall", 2), x => { x["ui"]["cast"] = "dir,v2,v3,v4"; x["ui"]["castless"] = ""; });
    Press("on", () => Rows.SetHow("film", 0), x => x["ui"]["cast"] = "dir,wall,film,v2,v3,v4");
    Press("all off", () => Rows.SetCastAll(false), x => { x["ui"]["cast"] = "none"; x["ui"]["castwas"] = "dir,wall,v2,v3,v4"; });
    Press("mixed", () => Rows.Toggle("subcard", false), x => { x["pieces"]["subcard"]["on"] = false; x["ui"]["mooff"] = "live"; });
    Press("rank", () => Rows.Toggle("morank", true), x => x["ui"]["mooff"] = "");
    foreach (var (id, kind) in new[] { ("mosave","save"), ("mocup","cup"), ("barlow","change"), ("barmid","bell") })
        Press(id, () => Rows.Toggle(id, false), x => x["ui"]["mooff"] = "rank," + kind);
    foreach (string id in new[] { "goal", "board", "cap", "scorer", "info", "pp", "pktrack", "push-tc" })
    {
        string key = id == "push-tc" ? "mcard" : id;
        bool next = Config()["pieces"][key]?["on"]?.GetValue<bool>() != true;
        Press(id, () => Rows.Toggle(id, next), x => { x["pieces"][key] ??= new JsonObject(); x["pieces"][key]["on"] = next; });
    }
    var firstEdit = Rows.SetTime("cap", 14);
    var secondEdit = Rows.SetTime("cap", 17);
    secondEdit();
    Wait();
    Check(Rows.Time("cap") == 14, "rapid press + undo");
    firstEdit();
    Wait();
    Check(JsonNode.DeepEquals(Config(), JsonNode.Parse(initial)), "all untouched keys preserved");
    InFmCfg.SaveHttpJson("""{"on":true,"pieces":{"cap":{"where":"one"}},"ui":{"cast":"none","castmax":"shot:0,flow:1"}}""");
    Press("detach", () => Rows.SetJoined(false), x => x["pieces"]["cap"]["where"] = "board");
    Press("first from none", () => Rows.SetHow("wall", 0), x => { x["ui"]["cast"] = "wall,v2,v3,v4"; x["ui"]["castmax"] = "shot:3,flow:1"; });
    InFmCfg.SaveHttpJson("""{"on":true,"ui":{"cast":"dir,race,future,v2,v3,v4"}}""");
    Press("keep results and future graphics", () => Rows.SetCastAll(false), x =>
    {
        x["ui"]["cast"] = "race,future,v2,v3,v4";
        x["ui"]["castwas"] = "dir,race,future,v2,v3,v4";
    });
    InFmCfg.SaveHttpJson("""{"on":true,"ui":{"cast":"duel,future,v2,v3,v4","castwas":"dir,race,future,v2,v3,v4"}}""");
    Press("restore only match kinds", () => Rows.SetCastAll(true), x => x["ui"]["cast"] = "duel,future,dir,v2,v3,v4");
    InFmCfg.SaveHttpJson("""{"on":true}""");
    Press("absent containers", () => Rows.Toggle("subcard", false), x =>
    {
        x["ui"] = new JsonObject { ["mooff"] = "kick" };
        x["pieces"] = JsonNode.Parse("""{"subcard":{"on":false},"notice":{"on":false}}""");
    });

    // Reread a web edit without restarting arrangement. A later edit on a different
    // field survives undo; an unset frequency must return to unset, including chatty.
    Rows.Match = false;
    InFmCfg.ArrangeUp = true;
    int revision = Rows.Revision;
    InFmCfg.SaveHttpJson("""{"on":true,"pieces":{"goal":{"lang":"en","hold":13}}}""");
    Check(Rows.English && Rows.Time("goal") == 13 && Rows.Revision > revision, "web -> FM");
    var undoLang = Rows.SetEnglish(false);
    Wait();
    var json = Config();
    json["pieces"]["goal"]["hold"] = 10;
    InFmCfg.SaveHttpJson(json.ToJsonString());
    undoLang();
    Wait();
    Check(Rows.English && Rows.Time("goal") == 10, "undo coexists with other web rows");

    long ack = 0;
    Check(!Poll("0,unset,0,0,0")["arrangeMatch"].GetValue<bool>(), "own screen");
    void Command(string key, string value, string after)
    {
        var got = Poll(ack + ",unset,0,0,0")["easy"].AsArray();
        Check(got.Count == 1 && got[0]["key"].GetValue<string>() == key && got[0]["value"].GetValue<string>() == value, "request " + key + "." + value + " received " + got);
        var n = got[0]["n"].GetValue<long>();
        Check(n > ack && Poll(ack.ToString())["easy"][0]["n"].GetValue<long>() == n, "repeat pending");
        ack = n;
        Check(Poll(n + "," + after)["easy"] == null, "acknowledged");
    }
    foreach (var (index, freq) in new[] { (0,"goal"), (1,"normal"), (2,"often") })
    {
        Poll(ack + ",chatty,0,0,0");
        var undo = Rows.SetFrequency(index);
        Command("freq", freq, freq + ",0,0,0");
        Check(Rows.Frequency == index, "frequency " + freq);
        undo();
        Command("freq", "chatty", "chatty,0,0,0");
    }
    Poll(ack + ",unset,0,0,0");
    var undoUnset = Rows.SetFrequency(2);
    Command("freq", "often", "often,0,0,0");
    undoUnset();
    Command("freq", "unset", "unset,0,0,0");
    var undoChat = Rows.ShowChat();
    Command("chat", "on", "normal,1,0,5");
    Check(!Rows.ChatOff && Rows.ChatFocus == 5, "chat selected");
    undoChat();
    Command("chat", "undo", "normal,0,0,5");
    Poll(ack + ",normal,1,10,20");
    Check(Rows.ChatChange == 10 && Rows.ChatFocus == 20, "chat actions");
    Rows.BlurChat();
    Command("chat", "blur", "normal,1,0,0");
    int startRevision = Rows.Revision;
    Rows.Refresh();
    Rows.Refresh();
    Rows.Refresh();
    Check(startRevision == Rows.Revision, "refresh does not trigger another redraw");
    Command("refresh", "", "normal,1,0,0");
    Rows.FocusWeb("cap");
    Command("chat", "cap", "normal,1,0,0");
    Rows.Details();
    InFmCfg.ArrangeUp = false;
    Command("details", "", "normal,1,0,0");
    Check(!Rows.Sending, "outbox empty");
    Console.WriteLine($"{count}/{count}");
}
catch (Exception ex) { Console.WriteLine(ex); Environment.ExitCode = 1; }
finally
{
    if (File.Exists(file)) File.Delete(file);
    folder.Delete();
}
