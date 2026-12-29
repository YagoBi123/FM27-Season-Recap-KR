// dotnet run --project dev/checks/arrange_layout [-p:Ed=basic/SeasonRecap]
using System;
using static SeasonReview.ArrangeLayout;

int corners = 0, wide = 0;
var screens = new[] { (1280,720), (1600,900), (1920,1080), (2560,1440), (3440,1440), (3840,2160) };
var pieces = new[] {
    ("board",556,86), ("scorer",470,150), ("cap",470,72), ("goal",640,230), ("info",352,250),
    ("pp",340,450), ("subcard",330,92), ("pktrack",320,108), ("mosave",900,76), ("morank",440,248),
    ("push-tr",330,160), ("barlow",600,136), ("barmid",860,170), ("cast",372,162),
    ("mocup",1400,180), ("duel",600,320), ("race",480,200)
};
foreach (var (width,height) in screens)
{
    float u = Unit(width,height), sw = width/u, sh = height/u;
    foreach (var (id,pw,ph) in pieces)
    {
        float mh = Height(id), tray = sh - Tray - 12;
        void Verify(float x, float y, float w, float h)
        {
            var (a,b) = Beside(sw,sh,x,y,w,h,mh,tray);
            const float e = .001f;
            void Check(bool ok, string what)
            {
                if (!ok) throw new Exception($"{width}×{height} {id} {what}: ({x},{y},{w},{h}) → ({a},{b})");
            }
            Check(a >= -e && b >= -e && a+Width <= sw+e && b+mh <= sh+e, "screen");
            bool room = Math.Max(x,sw-x-w) >= Width+e || Math.Max(y,sh-y-h) >= mh+e;
            Check(!room || a+Width <= x+e || a >= x+w-e || b+mh <= y+e || b >= y+h-e, "overlap");
            if (x+w+Gap+Width < sw-e) Check(a >= x+w-e, "right");
            else if (x > Width+Gap+e) Check(a+Width <= x+e, "left");
            else if (y+h+Gap+mh < sh-e) Check(b >= y+h-e, "below");
            else if (y > mh+Gap+e) Check(b+mh <= y+e, "above");
        }
        float w = Math.Min(sw,pw), h = Math.Min(sh,ph);
        foreach (var x in new[]{0,sw-w}) foreach (var y in new[]{0,sh-h}) { Verify(x,y,w,h); corners++; }
        foreach (float x in new[]{0,.25f,.5f,.75f,1f}) foreach (float y in new[]{0,.5f,1f})
        {
            Verify((sw-w)*x,(sh-h)*y,w,h); Verify(0,(sh-h)*y,sw,h); wide+=2;
        }
        Verify(0,0,sw,sh);
    }
}
foreach (var (lo,hi,step) in new[]{(4,30,1),(5,30,1),(3,20,1),(40,100,5),(70,160,5),(55,200,5),(83,147,5)})
{
    if (OnTrack(0,lo,hi,step)!=lo || OnTrack(320,lo,hi,step)!=hi) throw new Exception("ends");
    int last=lo;
    for(int px=0;px<=320;px++)
    {
        int n=OnTrack(px,lo,hi,step);
        if (n<last || n>hi || n!=lo && n!=hi && n%step!=0) throw new Exception("step");
        last=n;
    }
}
// The fan chat lies over FM (PC 12-29, 2560×1440: the GOAL menu came up half under it). GOAL .242 to .758, chat from .826.
int clear = 0;
foreach (var (width,height) in screens)
{
    float u = Unit(width,height), sw = width/u, sh = height/u, mh = Height("goal"), tray = sh - Tray - 12;
    foreach (float cx in new[]{0,.2f,.5f,.8f,.826f}) foreach (float cy in new[]{0,.2f,.45f}) foreach (float ch in new[]{.3f,.42f})
    foreach (float gx in new[]{0,.242f,.484f}) foreach (float gy in new[]{0,.36f,.7f})
    {
        var keep = new[]{cx,cy,.174f,ch};
        float x = gx*sw, y = gy*sh, w = .516f*sw, h = .28f*sh;
        var usual = Beside(sw,sh,x,y,w,h,mh,tray);
        var (a,b) = Clear(usual,sw,sh,x,y,w,h,mh,tray,keep);
        bool Hit(float px, float py) => px+Width > cx*sw+.01f && px < (cx+.174f)*sw-.01f && py+mh > cy*sh+.01f && py < (cy+ch)*sh-.01f;
        if (Hit(a,b)) throw new Exception($"{width}×{height} under the chat: ({cx},{cy},{ch}) ({gx},{gy}) → ({a},{b})");
        if (a < 0 || b < 0 || a+Width > sw+.01f || b+mh > sh+.01f) throw new Exception("clear: screen");
        if (!Hit(usual.X,usual.Y) && (a,b) != usual) throw new Exception("clear: moved without need");
        if (Clear(usual,sw,sh,x,y,w,h,mh,tray,null) != usual) throw new Exception("clear: no chat");
        clear++;
    }
    { var usual = Beside(sw,sh,.242f*sw,.36f*sh,.516f*sw,.28f*sh,mh,tray);
      var (a,b) = Clear(usual,sw,sh,.242f*sw,.36f*sh,.516f*sw,.28f*sh,mh,tray,new[]{.826f,.42f,.17f,.4f});
      Console.WriteLine($"{width}x{height} usual {usual.X/sw:0.000},{usual.Y/sh:0.000} now {a/sw:0.000},{b/sh:0.000} (menu {Width/sw:0.000} x {mh/sh:0.000})"); }
}
Console.WriteLine($"PASS {clear} places beside the chat,  {corners} corners, {wide} other positions, 7 slider ranges");
