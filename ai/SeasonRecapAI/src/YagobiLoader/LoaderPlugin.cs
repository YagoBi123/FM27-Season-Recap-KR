using System;
using System.IO;
using BepInEx;
using BepInEx.Unity.IL2CPP;
using UnityEngine;

namespace YagobiLoader
{
    /// <summary>
    /// hot-v1: the only 야고비 BepInEx plugin (installed as YagobiRecapAI.dll; its own id since name-v1, because another
    /// mod uses the earlier one: install.ps1 Copy-OldRecords). It stays the same for a long time; the 야고비 itself (the core) is
    /// read from core/&lt;version&gt;/YagobiCore.bin and can be replaced while FM27 runs. Installing or changing this
    /// loader is the one time FM27 needs a restart.
    /// </summary>
    [BepInPlugin("yagobi.recap.ai", "Yagobi Recap AI", LoaderVersion)]
    public sealed class LoaderPlugin : BasePlugin
    {
        public const string LoaderVersion = "1.0.0";
        internal static CoreSwitch Switch;

        public override void Load()
        {
            string folder = Path.GetDirectoryName(typeof(LoaderPlugin).Assembly.Location);
            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            Log.LogInfo("Yagobi loader " + LoaderVersion + " (FM 켠 채 업데이트)");
            Switch = new CoreSwitch(folder, localApp, s => Log.LogInfo(s), Log, Config);
            try { Switch.Boot(); }
            catch (Exception e) { Log.LogError("[핫] 시작 오류: " + e); }
            AddComponent<YagobiHost>();
        }

        public override bool Unload()
        {
            Switch?.Dispose();
            return base.Unload();
        }
    }

    /// <summary>The one component in the game; every frame goes to the core through the switch.</summary>
    public sealed class YagobiHost : MonoBehaviour
    {
        public YagobiHost(IntPtr ptr) : base(ptr) { }

        private void Update() => LoaderPlugin.Switch?.Update();

        private void OnApplicationQuit() => LoaderPlugin.Switch?.Dispose();
    }
}
