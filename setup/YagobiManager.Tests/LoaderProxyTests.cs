using System;
using System.IO;
using System.Linq;
using System.Text;
using Xunit;
using YagobiManager.Core;

namespace YagobiManager.Tests
{
    // ver-proxy-v1: BepInEx's start file is winhttp.dll, or version.dll when the person renamed it (BepInEx's own advice).
    public sealed class LoaderProxyTests : IDisposable
    {
        private readonly string _dir = Path.Combine(Path.GetTempPath(), "yproxy-" + Guid.NewGuid().ToString("N"));
        public LoaderProxyTests() { Directory.CreateDirectory(Path.Combine(_dir, "BepInEx", "core")); }
        public void Dispose() { try { Directory.Delete(_dir, true); } catch (Exception) { } }

        private string At(string name) => Path.Combine(_dir, name);
        private void Core() => File.WriteAllText(Path.Combine(_dir, "BepInEx", "core", "BepInEx.Unity.IL2CPP.dll"), "x");
        // odd = the text starts at an odd byte, as it can in a real DLL
        internal static byte[] Doorstop(bool odd = false) => Encoding.ASCII.GetBytes("MZ" + new string('.', odd ? 301 : 300)).Concat(Encoding.Unicode.GetBytes("\\doorstop_config.ini")).Concat(new byte[64]).ToArray();
        private static byte[] Foreign() => Encoding.ASCII.GetBytes("MZ GetFileVersionInfoW doorstop_config.ini MelonLoader").Concat(Encoding.Unicode.GetBytes("version.dll")).ToArray();
        private string[] Names() => Game.LoaderProxies(_dir).Select(Path.GetFileName).ToArray();

        [Fact] public void Winhttp() { Core(); File.WriteAllBytes(At("winhttp.dll"), Doorstop()); Assert.True(Game.HasLoader(_dir)); Assert.Equal(new[] { "winhttp.dll" }, Names()); }
        [Theory, InlineData(false), InlineData(true)]
        public void Version(bool odd) { Core(); File.WriteAllBytes(At("version.dll"), Doorstop(odd)); Assert.True(Game.HasLoader(_dir)); Assert.Equal(new[] { "version.dll" }, Names()); }
        [Fact] public void Both() { Core(); foreach (var n in new[] { "winhttp.dll", "version.dll" }) File.WriteAllBytes(At(n), Doorstop()); Assert.True(Game.HasLoader(_dir)); Assert.Equal(2, Names().Length); }
        [Fact] public void NoStartFile() { Core(); Assert.False(Game.HasLoader(_dir)); Assert.Empty(Names()); }
        [Fact] public void NoCore() { File.WriteAllBytes(At("version.dll"), Doorstop()); Assert.False(Game.HasLoader(_dir)); }
        [Fact] public void ForeignVersionIsNotBepInEx() { Core(); File.WriteAllBytes(At("version.dll"), Foreign()); Assert.False(Game.HasLoader(_dir)); Assert.Empty(Names()); }
        [Fact] public void ForeignWinhttpIsNeverListed() { Core(); File.WriteAllBytes(At("winhttp.dll"), Foreign()); File.WriteAllBytes(At("version.dll"), Doorstop()); Assert.True(Game.HasLoader(_dir)); Assert.Equal(new[] { "version.dll" }, Names()); }
        [Fact] public void EmptyHugeOrFolder()
        {
            File.WriteAllBytes(At("version.dll"), new byte[0]); Assert.False(Game.IsDoorstop(At("version.dll")));
            File.WriteAllBytes(At("version.dll"), Doorstop().Concat(new byte[5 * 1024 * 1024]).ToArray()); Assert.False(Game.IsDoorstop(At("version.dll")));
            Assert.False(Game.IsDoorstop(_dir)); Assert.False(Game.IsDoorstop(At("none.dll")));
        }
    }
}
