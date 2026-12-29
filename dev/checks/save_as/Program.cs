// Managed fixture only. Real day parser, publication gate and JSON wire, no game bindings.
using System;
using System.Collections.Generic;
using System.Text.Json.Nodes;
using SeasonReview;

static GameRecord Row(params (string k, string v)[] values)
{
    var r = new GameRecord();
    foreach (var (k, v) in values) r.Values[k] = v;
    return r;
}
const string Club = "한솔 시티", Date = "2032-04-25", Start = "2027-07-01";
static GameRecord Input(string name, string start = Start, string club = Club)
{
    var raw = Row(("CurrentGameDate", Date), ("GameName", name), ("GameStartDate", start),
        (SeasonSpec.Team + ".Name", club), (SeasonSpec.Division + ".Name", "별빛 리그"),
        (SeasonSpec.Division + ".SeasonName", "2031/32"));
    raw.Lists[SeasonSpec.Players] = new() { Row(("Name", "한 지호"), ("Age", "24")) };
    var box = new GameRecord();
    box.Lists[SeasonSpec.Fixtures] = new()
    {
        Row(("FixtureDate", "2032-04-27"), ("Competition.Name", "별빛 리그"), ("HomeTeam.Name", club),
            ("AwayTeam.Name", "두빛"), ("HasResult", "False"), ("IsLiveMatch", "False"))
    };
    raw.Lists[SeasonSpec.Fixtures] = new() { box };
    return raw;
}
int errors = 0;
void Check(bool ok, string name)
{
    Console.WriteLine((ok ? "PASS " : "FAIL ") + name);
    if (!ok) errors++;
}
var a = Input("다솔");
var seed = LiveSnapshot.DayUpdate(a, null, 0, null, false, 1, "t", 0);
var j = JsonNode.Parse(seed.Json).AsObject();
j["careerLink"] = new JsonObject { ["save"] = "다솔" };
j["memo"] = "before";
string old = j.ToJsonString();
Check(LiveHub.PublishDay(seed with { Json = old }), "publish previous day");
LiveHub.DayPacket Read(GameRecord row, bool ft = false, int played = 0) =>
    LiveSnapshot.DayUpdate(row, old, played, null, ft, 2, "t", 0);
Check((string)JsonNode.Parse(Read(a).Json)["memo"] == "before", "ordinary update retains context");
Check(!LiveHub.FileChanged(null) && !LiveHub.FileChanged("다솔") && LiveHub.FileChanged("두빛"), "idle change hint");
var b = Input("두빛");
Check(!LiveHub.FileChanged("다솔 (v02)") && !LiveHub.FileChanged("다솔 (v02) (v02)") && LiveHub.FileChanged("두빛 (v02)"), "rolling copies are the same file");
Check(Read(Input("다솔 (v02)")) == null, "a rolling copy waits for the full read");
Check(Read(b, true) == null, "no cross-file FT");
Check(Read(Input("")) == null, "name missing");
Check(Read(Input("두빛","2029-07-01")) == null, "different start");
Check(Read(Input("두빛",Start,"새봄")) == null, "different club");
Check(Read(b, false, 2) == null, "short calendar");
var partial = Input("두빛");
partial.Lists.Remove(SeasonSpec.Fixtures);
Check(Read(partial) == null, "calendar missing");
var archive = JsonNode.Parse(old).AsObject();
archive["archive"] = true;
Check(LiveSnapshot.DayUpdate(b, archive.ToJsonString(), 0, null, false, 2, "t", 0) == null, "archive awaits full read");
var partialSquad = JsonNode.Parse(old).AsObject();
partialSquad["squad"] = new JsonArray(new JsonObject(), new JsonObject());
Check(LiveSnapshot.DayUpdate(b, partialSquad.ToJsonString(), 0, null, false, 2, "t", 0) == null, "short squad");
var packet = Read(b);
Check(packet != null, "same-day Save As before kick-off");
if (packet != null)
{
    var full = LiveHub.FullVersion;
    Check(LiveHub.PublishDay(packet), "publish changed file");
    Check(!LiveHub.FileChanged("두빛") && LiveHub.FileChanged("다솔"), "new identity active");
    var next = JsonNode.Parse(LiveHub.Json);
    Check((string)next["career"] == "두빛|" + Start && (string)next["gameDate"] == Date, "name and date on wire");
    Check(next["memo"] == null && next["careerLink"] == null && packet.Enrich, "new snapshot, no inherited fields");
    Check(LiveHub.FullVersion > full, "full version advanced");
    Check(!LiveHub.PublishDay(Read(a)), "reject stale worker");
}
return errors;
