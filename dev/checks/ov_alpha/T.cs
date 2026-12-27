// see-v1: how much of each overlay is seen, in the place files and over /api/infm.   dotnet run --project dev/checks/ov_alpha [-p:Ed=basic/SeasonRecap]
using System;
using System.IO;
using System.Text.Json;
using SeasonReview;

int good = 0, bad = 0;
void Is(string what, object got, object want) { if (Equals(got, want)) good++; else { bad++; Console.WriteLine($"FAIL {what}: {got ?? "null"} instead of {want ?? "null"}"); } }
string[] W(string s) => s.Split(' ', StringSplitOptions.RemoveEmptyEntries);

// steps and limits
foreach (var (from, to) in new[] { (.1f, .4f), (.4f, .4f), (.62f, .6f), (.8f, .8f), (1f, 1f), (3f, 1f), (float.NaN, 1f) }) Is("step " + from, InFmSizeState.SeeStep(from), to);
Is("old file is whole", InFmSizeState.ReadSee(W("0.5 0.2 min s=1.20")), 1f);
Is("read", InFmSizeState.ReadSee(W("0.5 0.2 min s=1.20 a=0.80")), .8f);
Is("broken value", InFmSizeState.ReadSee(W("0.5 0.2 a=x")), 1f);
// one value changes, nothing else
Is("add", InFmSizeState.WithSee("0.5 0.2 min s=1.20", .8f), "0.5 0.2 min s=1.20 a=0.80");
Is("change", InFmSizeState.WithSee("0.5 0.2 a=0.80 s=1.20", .6f), "0.5 0.2 s=1.20 a=0.60");
Is("whole again", InFmSizeState.WithSee("0.5 0.2 s=1.20 a=0.60", 1f), "0.5 0.2 s=1.20");
Is("no file yet", InFmSizeState.WithSee(null, .6f), "-1 -1 a=0.60");
Is("no file needed", InFmSizeState.WithSee("-1 -1 a=0.60", 1f), null);
Is("only see", InFmSizeState.OnlySee(W("-1 -1 a=0.60")), true);
Is("sized is not only see", InFmSizeState.OnlySee(W("-1 -1 s=1.2 a=0.60")), false);
Is("after a place reset", InFmSizeState.AfterReset("board", "0.5 0.2 s=1.20 a=0.60"), "-1 -1 a=0.60");
Is("after a place reset, whole", InFmSizeState.AfterReset("board", "0.5 0.2 s=1.20"), null);
// the broadcast graphics: a file of groups of four
var g = new CastGrip(); g.Read("corner 0.1 0.2 1.1 see - - 0.8"); Is("cast", g.See, .8f);
string all = g.Write(); Is("cast written", all.Contains("see - - 0.8") && all.Contains("corner "), true);
g.Read(InFmSizeState.AfterReset("cast", all)); Is("cast after a reset", g.See, .8f); Is("cast place gone", g.Write(), "see - - 0.8");
g.Read("corner 0.1 0.2 1.1"); Is("cast old file", g.See, 1f);

// over HTTP
string dir = Directory.CreateTempSubdirectory("ovalpha").FullName; InFmCfg.ConfigFolder = dir;
string F(string id) => Path.Combine(dir, InFmSizeState.FileName(id));
JsonElement Get() => JsonDocument.Parse(InFmCfg.ReadHttpJson()).RootElement;
int Count() { int n = 0; foreach (var _ in Get().GetProperty("alphas").EnumerateObject()) n++; return n; }
Is("none at first", Count(), 0);
File.WriteAllText(F("board"), "0.5 0.2 s=1.20 a=0.60"); File.WriteAllText(F("cast"), "see - - 0.8"); File.WriteAllText(F("goal"), "0.5 0.2");
Is("two told", Count(), 2); Is("board told", Get().GetProperty("alphas").GetProperty("board").GetSingle(), .6f); Is("cast told", Get().GetProperty("alphas").GetProperty("cast").GetSingle(), .8f);
string said = InFmCfg.SaveHttpJson("{\"setAlpha\":{\"scorer\":40,\"goal\":85,\"push-tr\":5,\"nobody\":50,\"pp\":\"x\"}}");
Is("saved", JsonDocument.Parse(said).RootElement.TryGetProperty("ok", out _), false);
Is("pending told", Get().GetProperty("alphas").GetProperty("goal").GetSingle(), .85f);
Is("taken", InFmCfg.TakeSee("scorer"), .4f); Is("taken once", InFmCfg.TakeSee("scorer"), null);
Is("in the file at once", File.ReadAllText(F("scorer")), "-1 -1 a=0.40"); Is("the place stays", File.ReadAllText(F("goal")), "0.5 0.2 a=0.85");
InFmCfg.SaveHttpJson("{\"setAlpha\":{\"scorer\":100,\"cast\":60}}"); Is("whole = no file", File.Exists(F("scorer")), false); Is("cast in the file", File.ReadAllText(F("cast")), "see - - 0.6"); InFmCfg.SaveHttpJson("{\"setAlpha\":{\"cast\":80,\"goal\":100}}");
Is("too low", InFmCfg.TakeSee("push-tr"), .4f); Is("unknown", InFmCfg.TakeSee("nobody"), null); Is("not a number", InFmCfg.TakeSee("pp"), null); InFmCfg.TakeSee("goal");
foreach (string f in Directory.GetFiles(dir, "*.json")) Is("never in the settings file", File.ReadAllText(f).Contains("lpha\":{"), false);
InFmCfg.SaveHttpJson("{\"resetPlace\":[\"board\",\"goal\",\"cast\"]}");
Is("place reset keeps it", File.ReadAllText(F("board")), "-1 -1 a=0.60"); Is("nothing left of a whole one", File.Exists(F("goal")), false); Is("cast keeps it", File.ReadAllText(F("cast")), "see - - 0.8");
Directory.Delete(dir, true);
Console.WriteLine($"{good}/{good + bad}"); return bad;
