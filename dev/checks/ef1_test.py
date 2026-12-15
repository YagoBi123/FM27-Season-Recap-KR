"""EF-1 offline check. Uses installed .NET SDK, no restore or plugin references."""
import json, os, re, subprocess, tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory(prefix="ef1-", dir=root) as scratch:
    tmp = Path(scratch)
    os.environ.update(TEMP=scratch, TMP=scratch, TMPDIR=scratch, DOTNET_CLI_HOME=scratch,
                      DOTNET_CLI_TELEMETRY_OPTOUT="1", DOTNET_NOLOGO="1")
    sdk, sdkdir = re.findall(r"([\d.]+) \[([^\]]+)\]", subprocess.check_output(["dotnet", "--list-sdks"], text=True))[-1]
    csc = Path(sdkdir) / sdk / "Roslyn/bincore/csc.dll"
    major = sdk.split(".")[0]
    tfm = "net" + major + ".0"
    packs = (Path(sdkdir).parent / "packs/Microsoft.NETCore.App.Ref").glob(major + ".*")
    ref = max(packs, key=lambda f: tuple(map(int, f.name.split(".")))) / "ref" / tfm
    runtime = major + ".0.0"
    (tmp/"test.runtimeconfig.json").write_text(json.dumps({"runtimeOptions": {
        "tfm": tfm, "framework": {"name":"Microsoft.NETCore.App", "version":runtime}}}))
    # No image decoding in this test. Make any accidental call fail.
    (tmp/"stub.cs").write_text("""namespace StbImageSharp {
        enum ColorComponents { RedGreenBlueAlpha }
        static class ImageInfo { public static ImageResult FromStream(System.IO.Stream s) => throw new System.NotSupportedException(); }
        class ImageResult { public int Width, Height; public byte[] Data;
          public static ImageResult FromStream(System.IO.Stream s, ColorComponents c) => throw new System.NotSupportedException(); }
    }""")
    for edition in ("ai/SeasonRecapAI", "basic/SeasonRecap"):
        print(edition, "SDK", sdk, "target", tfm, flush=True)
        files = [Path(__file__).with_name("EF1Test.cs"), *sorted((root / edition / "src/SeasonReview.Core").glob("*.cs"))]
        args = ['-r:"' + str(f) + '"' for f in ref.glob("*.dll")] + ['"' + str(f) + '"' for f in files]
        (tmp/"files.rsp").write_text("\n".join(args), encoding="utf-8-sig")
        subprocess.run(["dotnet", csc, "-noconfig", "-nostdlib", "-nologo", "-warn:0", "-out:test.dll", "stub.cs", "@files.rsp"], cwd=tmp, check=True)
        subprocess.run(["dotnet", "test.dll"], cwd=tmp, check=True)
