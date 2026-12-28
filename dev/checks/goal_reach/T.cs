// GOAL reaches every edge of the screen with what is seen of it. Run: python3 gen.py ai/SeasonRecapAI . && dotnet run (Gen.cs is taken from the mover; same for basic/SeasonRecap)
using System;
struct Vector4{public float x,y,z,w;public Vector4(float a,float b,float c,float d){x=a;y=b;z=c;w=d;}}
struct Rect{public float x,y,width,height;public Rect(float a,float b,float c,float d){x=a;y=b;width=c;height=d;}}
static class Mathf{public static float Max(float a,float b)=>MathF.Max(a,b);public static float Clamp(float v,float a,float b)=>v<a?a:v>b?b:v;}
static class Screen{public static int width,height;}
static class CompArt{public static object Of(string s)=>s=="seri"?s:null;}
partial class M{
 string Id="goal"; bool UseRight=false; float EventTop=>0f; float _x,_y,_defX,_defY; static float PpPanelScale()=>MathF.Sqrt(Screen.width/1920f*Screen.height/1080f)*.8f;
 static void Main(){int bad=0,n=0;
  foreach(var (sw,sh) in new[]{(1920,1080),(2560,1440),(3440,1440),(3840,2160),(1920,1200)})
  foreach(var sc in new[]{"glass","manga","pulse","block","variety","marquee","dancheong","wave","stained","origami","scratch","thunder","blossom","cake","crst","seri",null})
  foreach(var zoom in new[]{.6f,1f,1.25f,1.6f}){
   Screen.width=sw;Screen.height=sh; float k=PpPanelScale(),u=.7237f,w=1240*u*zoom,h=300*u*zoom;
   float side=sc==null?26:GoalSideEdge(sc)-20,top=sc==null?112:sc=="manga"?0:MathF.Max(0,GoalUpperEdge(sc)-143),bot=sc==null?54:0;
   var m=new M{_blank=new Vector4(side/1240,top/300,side/1240,bot/300)};
   Rect Go(float x,float y){m._x=m.LimitX(x,w);m._y=m.LimitY(y,h);return m.SeenPart(new Rect(m.SeatX(w),m.SeatY(h),w,h));}
   var a=Go(-9999,-9999);var b=Go(9999,9999);
   void Ok(bool c,string s){n++;if(!c){bad++;Console.WriteLine($"{sw} {sc} {zoom} {s}");}}
   Ok(MathF.Abs(a.x)<.1&&MathF.Abs(a.y)<.1,"top left "+a.x+" "+a.y);
   Ok(MathF.Abs(b.x+b.width-sw/k)<.1,"right "+(b.x+b.width)+" "+sw/k); Ok(MathF.Abs(b.y+b.height-sh/k)<.1,"bottom");
   // jacob's spot: right under FM's buttons (60 px), 10 px from the right edge
   var c=Go((sw-10)/k-w+side*u*zoom,64/k-top*u*zoom); Ok(MathF.Abs(c.y*k-64)<.2&&MathF.Abs((c.x+c.width)*k-(sw-10))<.2,"spot");
   float kx=MathF.Round(m._x*.8f)/.8f; Ok(MathF.Abs(kx-m._x)<.7,"kept"); Ok(MathF.Abs(m.SeenLeft(c.width)-c.x)<.1&&MathF.Abs(m.SeenTop(c.height)-c.y)<.1,"frame"); }
  Console.WriteLine($"{n-bad}/{n}");}}
