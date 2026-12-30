// Synthetic frames only. The production GoalClip, ShotTrack.Attacks, Space and
// LiveMatch.ClockSeconds are compiled from the patched source, without game DLLs.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Text;
using System.Text.Json;

namespace UnityEngine
{
    public struct Color { public float r,g,b; }
    public static class Object { public static T FindObjectOfType<T>() => throw new InvalidOperationException("No game in this test"); }
}
namespace FM.Match.Simulation
{
    public class Match2DSimulation
    {
        public class Dot
        {
            public bool IsSubstitute;
            public int ShirtNumber;
            public UnityEngine.Color PrimaryColour,TextColour;
            public (float x,float y) Position;
        }
        public class MatchData { public List<Dot> Players; public Dot Ball; }
        public MatchData m_data;
        public bool WasCollected,isActiveAndEnabled;
        public bool IsReverse()=>false;
    }
}
namespace SeasonReview
{
    internal static partial class LiveMatch
    {
        public class Detail
        {
            public string gcRun="run", replay, period="FirstHalf", playing="True", overview, highlight="True", commentary, matchClock="12:20", HomeKit, AwayKit;
            public bool mineHome=true,done;
            public List<Man> hMen=new(),aMen=new();
        }
        public class Man { public int? no,off; public bool? gone; public bool red; public Dictionary<string,double> x; }
        public static (string Key,string Run,long Start,string Hs,string As,string Min)? ClipNow;
        public static Detail MatchNow;
        public static string HexColour(string s)=>s;
    }
    internal static class GoalShot
    {
        public static bool On;
        public static void Tick() {}
        public static void Look() {}
        public static string Take(string m,string r,char s,string h,string a,string t)=>null;
    }
    internal static class GoalFilm
    {
        public static bool On,Offered;
        public static void Goal(string s){}
        public static void Tick(){}
        public static void Near(bool end){}
    }
    internal static class GoalPhotos { public static void NewMatch(){} public static void CallOff(int n){} }
    internal static class MatchEye { public static void Tick(){} }
    internal static class CastPlay
    {
        public class Tries { public int No; public long Ms; public List<Try> All=new(); }
        public class Try { public double X,Y,EndX,EndY; public char Result; public int Min; }
    }
    internal static class Plugin
    {
        public static class L { public static void LogWarning(string s){} public static void LogInfo(string s){} }
    }

    internal static class CheckSpace
    {
        const string B36="0123456789abcdefghijklmnopqrstuvwxyz";
        static readonly Type Space=typeof(GoalClip).GetNestedType("ShotTrack", BindingFlags.NonPublic).GetNestedType("Space");
        static readonly Action<string,DateTime,bool,LiveMatch.Detail> Sample=Space.GetMethod("Sample").CreateDelegate<Action<string,DateTime,bool,LiveMatch.Detail>>();
        static readonly Action<string,DateTime,bool,LiveMatch.Detail> Track=Space.DeclaringType.GetMethod("Sample").CreateDelegate<Action<string,DateTime,bool,LiveMatch.Detail>>();
        static readonly Action Reset=Space.GetMethod("Reset").CreateDelegate<Action>();
        static readonly Action<DateTime> Score=typeof(GoalClip).GetMethod("Score",BindingFlags.NonPublic|BindingFlags.Static).CreateDelegate<Action<DateTime>>();
        static readonly DateTime Origin=new(2020,1,1,0,0,0,DateTimeKind.Utc);
        static DateTime at=Origin;
        static LiveMatch.Detail m;
        static int checks;
        static void Ok(bool yes,string what)
        {
            if(!yes) throw new Exception(what);
            ++checks;
        }

        static void New(string run="run")
        {
            m=LiveMatch.MatchNow=new LiveMatch.Detail{gcRun=run};
            for(int j=1;j<=11;++j)
            {
                var mask=new Dictionary<string,double>{{"Position",j==1?1:16}};
                m.hMen.Add(new(){no=j,x=mask});
                m.aMen.Add(new(){no=j+20,x=mask});
            }
            LiveMatch.ClipNow=("a|b|2027-10-01",run,123,"0","0",m.matchClock);
            Score(at);
            GoalClip.Json("on=1&sp=1&spsince=0");
            Reset();
        }

        static string Frame(double bx=73,double by=6,double openY=64,double openX=78,
            bool flip=false,bool share=false,bool back=false,double far=95,double second=85,
            double keeper=101, bool shifted=false)
        {
            var b=new StringBuilder();
            void N(int n){b.Append(B36[n/36]).Append(B36[n%36]);}
            void Point(double x,double y)
            {
                N(100+(int)Math.Round(1000*(flip?1-x/105:x/105)));
                N(100+(int)Math.Round(1000*(flip?1-y/68:y/68)));
            }
            void Add(int k,int n,double x,double y){b.Append(B36[k]);N(n);Point(x,y);}
            Point(bx,by);
            Add(share?0:2,1,6,34);
            for(int j=2;j<=8;++j) Add(0,j,(back?42:52)+j*2,12+j*3);
            Add(0,9,far,67); // offside unless the ball or two defenders are level or deeper
            Add(0,10,73,6);
            Add(0,11,openX,openY);
            Add(share?1:3,21,keeper,34);
            for(int j=2;j<=10;++j) Add(1,j+20,(back?56:63)+2*(j-2)+(shifted?.4:0),12+3*j);
            Add(1,31,second,12);
            return b.ToString();
        }

        // Moves n outfield men of the first side to the far corner by their own goal line.
        static string Pile(string f,int n)
        {
            var c=f.ToCharArray();
            for(int j=0;j<n;j++) { int i=4+7*(j+1); int x=100+(int)(1000*(2+j*.5)/105), y=100+(int)(1000*(64-j)/68);
                c[i+3]=B36[x/36]; c[i+4]=B36[x%36]; c[i+5]=B36[y/36]; c[i+6]=B36[y%36]; }
            return new string(c);
        }
        static void Send(string f,bool rev=false,int ms=250)=>Sample(f,at=at.AddMilliseconds(ms),rev,m);
        static JsonElement Read(string query="on=1&sp=1&spsince=0")
        {
            using var doc=JsonDocument.Parse(GoalClip.Json(query));
            return doc.RootElement.Clone();
        }
        static JsonElement Rows(int since=0)=>Read("since=9999&on=1&sp=1&spsince="+since).GetProperty("sp");
        static int I(JsonElement s,string k)=>s.GetProperty(k).GetInt32();
        static void Cases()
        {
            New();
            string f0=Frame(openY:46),f1=Frame(74,6),f2=Frame(73.5,6,53);
            Track(f0,at=at.AddMilliseconds(250),false,m);
            Track(f1,at=at.AddMilliseconds(250),false,m);
            Track(f2,at=at.AddMilliseconds(250),false,m);
            Track(Frame(50),at=at.AddMilliseconds(250),false,m);
            var rows=Rows();
            Ok(rows.GetArrayLength()==1,"one attack");
            var s=rows[0];
            Ok(I(s,"id")==1 && I(s,"min")==13 && I(s,"right")==1 && s.GetProperty("side").GetString()=="h","side, minute, identity");
            Ok(I(s,"no")==11,"exclude keeper and offside attacker");
            Ok(s.GetProperty("dist").GetDouble()>20,"distance in metres");
            Ok(s.GetProperty("f").GetString()==f1 && s.GetProperty("prev").GetString()==f0 && I(s,"dt")==250,"largest gap and velocity input");
            Ok(s.GetProperty("lanes")[0].GetInt32()==3,"whole attack ball counts");
            Ok(Rows(1).GetArrayLength()==0 && I(Read(),"spMax")==1,"independent cursor");
            Send(Frame(74.3,6,63.7,shifted:true));
            Ok(Rows().GetArrayLength()==1,"near-duplicate with changed coordinates");
            Send(Frame(74,6,flip:true),true);
            Ok(Rows().GetArrayLength()==1,"mirrored replay");
            m.matchClock="13:40";
            Send(Frame(74,6,flip:true),true);
            var last=Rows(1);
            Ok(last.GetArrayLength()==1 && I(last[0],"id")==2 && I(last[0],"no")==11 && I(last[0],"right")==0 && last[0].GetProperty("lanes")[0].GetInt32()==1,"rotation and delta");
            m.replay="True"; m.matchClock="20:40"; Send(f1);
            m.replay=null; m.period="PenaltyShootout"; Send(f1);
            m.period="SecondHalf"; m.highlight="False"; Send(f1);
            m.highlight="True"; m.gcRun="other"; Send(f1);
            Ok(Rows().GetArrayLength()==2,"replay, shoot-out, hidden, other run");
            New();
            Send(Frame(share:true));
            s=Rows()[0];
            Ok(I(s,"no")==11 && I(s,"gk")!=I(s,"kit") && I(s,"dg")!=I(s,"def"),"shared kits with position masks");
            Ok(s.GetProperty("f").GetString()[4]==B36[I(s,"gk")],"wire keeper label");
            Reset(); m.hMen[0].x=null; Send(Frame(share:true));
            Ok(Rows().GetArrayLength()==0,"unresolved keeper");
            Reset(); m.aMen=m.hMen; Send(f1);
            Ok(Rows().GetArrayLength()==0,"unknown attacking side");
            New();
            (m.hMen,m.aMen)=(m.aMen,m.hMen); Send(f1);
            Ok(Rows()[0].GetProperty("side").GetString()=="a","away attack");
            New();
            Send(Frame(openY:30,far:85,second:85));
            Ok(I(Rows()[0],"no")==9,"level with second-last defender");
            Reset();
            Send(Frame(openY:30,far:84,second:85,keeper:70));
            Ok(I(Rows()[0],"no")!=9,"rushing keeper is not necessarily last");
            Reset();
            Send(Frame(openY:30,far:73,second:69,keeper:68,back:true));
            Ok(I(Rows()[0],"no")==9,"level with ball");
            Reset(); m.overview="True"; Send(f1); m.overview=null; m.period="HalfTime"; Send(f1); m.period="FirstHalf";
            Ok(Rows().GetArrayLength()==0,"overview and half time");
            Reset();
            for(int j=0;j<5;j++) Send(Frame(j==0?73:80,6+13*j,openY:60));
            var lanes=Rows()[0].GetProperty("lanes");
            Ok(lanes[0].GetInt32()==1&&lanes[1].GetInt32()==1&&lanes[2].GetInt32()==1&&lanes[3].GetInt32()==1&&lanes[4].GetInt32()==1,"five lanes");
            Reset(); Send(Frame(81,66));
            Ok(Rows().GetArrayLength()==0,"no controlled touch");
            Reset(); Send(Frame()); Send(Frame(74.2,6)); Send(Frame(76,27)); m.matchClock="14:02"; Send(Frame(75,6,openY:53));
            Ok(Rows().GetArrayLength()==2,"jump separates successive highlights");
            Reset(); Send(f1); Send(f1); Send(f1); Send(f1); Send(f1);
            Ok(Rows().GetArrayLength()==1,"stopped ball");
            Reset(); Send(f0); m.matchClock="14:22"; Send(f1,false,1000);
            Ok(Rows().GetArrayLength()==2,"long pause");
            Reset();
            Read("since=500&on=1"); Send(f1);
            Ok(Rows().GetArrayLength()==1,"legacy read does not disable space");
            Reset(); Send(f1); Send(Frame(55)); LiveMatch.ClipNow=("a|b|2027-10-01","run",123,"2","0",m.matchClock); Score(at); Send(f1);
            Ok(Rows().GetArrayLength()==2,"score distinguishes similar play");
            LiveMatch.ClipNow=("a|b|2027-10-01","new",150,"0","0","00:10"); Score(at);
            Ok(Rows().GetArrayLength()==0 && I(Read(),"spMax")==0,"new play reset");
            // Goal, then the scorers in a corner: nothing until a cut or the centre spot.
            New(); Send(Frame(104,34)); Send(Frame(105.6,34)); for(int i=0;i<6;i++) Send(Frame(100-i*4,20));
            for(int i=0;i<4;i++) Send(Frame(80-i*3,8)); Send(Frame(66,6));
            Ok(Rows().GetArrayLength()==0,"dead after the ball crosses the goal line");
            Send(f1,false,900); Send(Frame(50)); Ok(Rows().GetArrayLength()==1,"alive after a cut");
            New(); Send(Pile(f1,3)); Send(Pile(f1,3)); Send(Frame(50)); Ok(Rows().GetArrayLength()==1,"three men in a corner are play");
            New(); Send(Pile(f1,5)); Send(f1); Send(f1); Ok(Rows().GetArrayLength()==0,"five men in a far corner are a celebration");
            Send(Frame(60,20)); Send(Frame(52.5,34)); Send(Frame(60,20)); Send(Frame(73,6)); Send(Frame(50)); Ok(Rows().GetArrayLength()==1,"alive after the kick-off");
            New(); Send(Frame(105.6,60)); Send(f1); Send(Frame(50)); Ok(Rows().GetArrayLength()==1,"ball out beside the goal is not a goal");
            New();
            Ok(!Read("on=1&sp=0").TryGetProperty("sp", out _),"off payload");
            Send(f1); Ok(Rows().GetArrayLength()==0,"space disabled");
            Read("on=0&sp=1"); Send(f1); Ok(Rows().GetArrayLength()==0,"goal clip disabled");
            Send(f1.Substring(0,4)+new string('~',154)); Send(f1);
            Ok(Rows().GetArrayLength()==0,"exception silences current play");
            Reset();
            for(int i=0;i<100;++i){m.matchClock=(i+1)+":10";Send(f1);Send(Frame(50));}
            var full=Read();
            Ok(I(full,"spMax")==96 && full.GetProperty("sp").GetArrayLength()==96 && Rows(95).GetArrayLength()==1,"96 cap");
            Console.WriteLine($"{checks} checks passed, response for 96 scenes {Encoding.UTF8.GetByteCount(full.GetRawText())} B");
        }
        static void Measure()
        {
            New();
            string[] frames={Frame(73,6,50),Frame(74,6,51),Frame(73.2,6,60),Frame(73.9,6,55),Frame(73.1,6,52),Frame(73.6,6,54),Frame(74.7,6,53),Frame(50)};
            var times=new string[40];
            for(int j=0;j<times.Length;++j) times[j]=(j+1)+":24";
            for(int i=0;i<6400;++i)
            {
                if(i%320==0) Reset();
                m.matchClock=times[i/8%40];
                Send(frames[i%8]);
            }
            const int n=12800;
            long[] costs=new long[n];
            long sum=0,max=0; int saved=0;
            long bytes=GC.GetAllocatedBytesForCurrentThread();
            for(int i=0;i<n;++i)
            {
                if(i%320==0) Reset();
                m.matchClock=times[i/8%40];
                at=at.AddMilliseconds(250);
                var f=frames[i%8];
                long t=Stopwatch.GetTimestamp();
                Sample(f,at,false,m);
                t=Stopwatch.GetTimestamp()-t;
                sum+=t;max=Math.Max(max,t);costs[i]=t;
                if(i%8==7) ++saved;
            }
            bytes=GC.GetAllocatedBytesForCurrentThread()-bytes;
            Array.Sort(costs);
            double ms=1000d/Stopwatch.Frequency;
            Ok(I(Read(),"spMax")==40, "benchmark actually collected scenes");
            Console.WriteLine($"Space.Sample {n} calls / {saved} attacks. mean {sum*ms/n:F6} ms, p99 {costs[n*99/100]*ms:F6} ms, max {max*ms:F6} ms, {bytes} B allocated");
            Ok(bytes==0,"no allocations");
            Ok(sum*ms/n<.05 && max*ms<.3,"sample time budget");
        }

        public static int Main()
        {
            CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
            try { Cases();Measure(); return 0; }
            catch(Exception e){Console.Error.WriteLine(e);return 1;}
        }
    }
}

