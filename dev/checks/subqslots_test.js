// node dev/checks/subqslots_test.js (requires .NET SDK 6+). Run the actual pure C# implementation.
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const dotnet = process.env.DOTNET || 'dotnet';
const major = parseInt(execFileSync(dotnet, ['--version'], {encoding: 'utf8'}), 10);
if (!(major >= 6)) throw new Error('Requires .NET SDK 6+');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'subqslots-'));
try {
  const files = ['ai/SeasonRecapAI', 'basic/SeasonRecap'].map(ed => {
    const dir = path.resolve(__dirname, '../..', ed, 'src/SeasonReview');
    return ['SubQ', 'SubQSlots'].map(name => fs.readFileSync(path.join(dir, 'ReportPanel.InFm' + name + '.cs'), 'utf8'));
  });
  if (files[0].some((f, i) => f !== files[1][i])) throw new Error('Edition mismatch');
  const [model, slots] = files[0];
  const row = model.substring(model.indexOf('internal sealed class SubQRow'), model.indexOf('internal sealed class SubQModel'));
  const put = (name, text) => fs.writeFileSync(path.join(tmp, name), text);
  put('test.csproj', '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net' + major +
    '.0</TargetFramework><OutputType>Exe</OutputType><NoWarn>0649</NoWarn><ImplicitUsings>enable</ImplicitUsings></PropertyGroup></Project>');
  put('Slots.cs', slots);
  put('Row.cs', 'namespace SeasonReview { ' + row + ' }');
  put('Program.cs', `using SeasonReview;
static void Assert(bool ok, string label) { if (!ok) throw new Exception(label); }
static List<SubQRow> Test(string scheme, string positions, string expected) {
    var rows = positions.Split(' ').Select(p => new SubQRow { Starter=true, Pos=p }).ToList();
    rows.Add(new SubQRow { Pos="M/AM RL" });
    SubQSlots.Apply(rows);
    var bench = rows[11];
    Assert(bench.X == -1 && bench.Y == -1, "bench");
    var shape = string.Join("-", rows.Take(11).GroupBy(r => r.Y).OrderByDescending(g => g.Key).Select(g => g.Count()));
    Assert(shape == expected, scheme + " " + shape);
    for (int i=0; i<11; ++i) {
        var r = rows[i];
        Assert(r.Dot.Length <= 3 && r.X >= 0 && r.X <= 1 && r.Y >= 0 && r.Y <= 1, scheme);
        for (int j=0; j<i; ++j)
            Assert(rows[j].Y != r.Y || Math.Abs(rows[j].X-r.X) >= .0799f, "collision " + scheme);
    }
    Console.WriteLine(scheme+" "+shape+" "+string.Join(" ",rows.Take(11).Select(r => r.Dot)));
    return rows;
}
var a = Test("4-4-2", "GK DR DCR DCL DL MR MC MC ML ST ST", "1-4-4-2");
Assert(a[2].X>a[3].X && a[4].X==.12f && a[1].X==.88f && a[0].Y==.93f && a[9].Y==.10f, "sides");
var b = Test("4-2-3-1","GK DL DC DC DR DM DM AML AMC AMR ST","1-4-2-3-1");
Assert(b[2].Y==.74f && b[5].Y==.60f && b[8].Y==.30f && b[8].X==.50f, "depth");
var c = Test("3-5-2","GK DCR DC DCL ML MCL MC MCR MR ST ST","1-3-5-2");
Assert(c[3].X<c[2].X && c[2].X<c[1].X && c[6].Y==.48f, "central three");
var d = Test("5-3-2","GK DCL DC DCR WBL WBR MCL MC MCR ST ST","1-3-2-3-2");
Assert(d[4].Y==.60f && d[5].X==.88f, "wing backs");
Test("fallback", "GK DL DL DC DR ? MC MC MR ST ST", "1-4-4-2");
Console.WriteLine("PASS: both editions identical");
`);
  const project = path.join(tmp, 'test.csproj');
  execFileSync(dotnet, ['build', project, '-c', 'Release', '--nologo', '-p:NuGetAudit=false', '-v:q'], {stdio: 'inherit'});
  execFileSync(dotnet, [path.join(tmp, 'bin', 'Release', 'net' + major + '.0', 'test.dll')], {stdio: 'inherit'});
} finally { fs.rmSync(tmp, {recursive: true, force: true}); }
