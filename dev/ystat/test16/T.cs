using System; using System.IO; using System.Security.Cryptography;
namespace Yagobi {
  internal static class Updater { public static string Dir; public static string GameDir() => Dir; }
  internal static class YLog { public static void Write(string s) => Console.WriteLine("   log: " + s); }
  static class T {
    static string Sha(string p) => Convert.ToHexString(SHA256.HashData(File.ReadAllBytes(p))).Substring(0,8);
    static int fails=0;
    static void Check(string what, bool ok){ Console.WriteLine((ok?"PASS ":"FAIL ")+what); if(!ok) fails++; }
    static void Go(string want){ YStat.SetWant(want); typeof(YStat).GetField("_nextTry",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Static).SetValue(null,DateTime.MinValue); YStat.Tick(); }
    static void Main(string[] a){
      string home=Path.Combine(Path.GetTempPath(),"t16home"); if(Directory.Exists(home)) Directory.Delete(home,true);
      Environment.SetEnvironmentVariable("LOCALAPPDATA",home); Environment.SetEnvironmentVariable("XDG_DATA_HOME",home);
      foreach (var (name,stock,exp) in new[]{("271",a[0],new[]{"E45407B3","B41C0E2F","20EE6A86"}),("272",a[1],new[]{"B3DF8DA8","5C4736A8","343F0E6C"})}) {
        string g=Path.Combine(Path.GetTempPath(),"game"+name), sim=Path.Combine(g,"shared","data","simatch.fmf");
        if(Directory.Exists(g)) Directory.Delete(g,true); Directory.CreateDirectory(Path.GetDirectoryName(sim)); Directory.CreateDirectory(Path.Combine(g,"BepInEx","plugins","SeasonRecapAI","live"));
        File.Copy(stock,sim); Updater.Dir=g; string st=Sha(sim);
        string[] ps={"salty","base","generous"};
        for(int i=0;i<3;i++){ Go(ps[i]); Check(name+" "+ps[i]+" -> "+Sha(sim), Sha(sim)==exp[i]); }
        string cfg=File.ReadAllText(Path.Combine(g,"BepInEx","plugins","SeasonRecapAI","live","mod-ystatcfg.js")); Check(name+" cfg "+cfg.Split('\'')[1], cfg.Contains(name=="272"?"generous16":"generous15"));
        Console.WriteLine("   json: "+YStat.Json());
        Go("stock"); Check(name+" back to stock", Sha(sim)==st);
        Check(name+" json stock tab", YStat.Json().Contains(name=="272"?"\"tab\":\"stock272\"":"\"tab\":\"stock\""));
        // Steam update simulation: 27.1 generous in game, then file replaced by the 27.2 original
        if(name=="272"){ Go("generous"); File.Copy(a[0],sim,true); /* pretend 27.1 stock came back? no: use unknown */ }
      }
      // unknown file
      string g2=Path.Combine(Path.GetTempPath(),"gameX"), s2=Path.Combine(g2,"shared","data","simatch.fmf"); Directory.CreateDirectory(Path.GetDirectoryName(s2)); File.WriteAllBytes(s2,new byte[]{1,2,3}); Updater.Dir=g2;
      Go("generous"); Check("unknown file untouched", File.ReadAllBytes(s2).Length==3 && YStat.Json().Contains("\"cur\":\"other\""));
      // Steam update: game had 27.1 generous (with 27.1 backup), Steam drops in the 27.2 original -> rebuilt as 27.2 generous
      string g3=Path.Combine(Path.GetTempPath(),"gameU"), s3=Path.Combine(g3,"shared","data","simatch.fmf"); Directory.CreateDirectory(Path.GetDirectoryName(s3)); File.Copy(a[0],s3,true); Updater.Dir=g3;
      Go("generous"); Check("U 27.1 generous", Sha(s3)=="20EE6A86"); File.Copy(a[1],s3,true); Go("generous"); Check("U after Steam 27.2 -> "+Sha(s3), Sha(s3)=="343F0E6C");
      Go("stock"); Check("U stock is the 27.2 original", Sha(s3)=="0AB88D25");
      // old 1.5 file on 27.1 -> generous 1.5.2 using the backup
      Console.WriteLine(fails==0?"ALL PASS":"FAILS "+fails);
    }
  }
}
