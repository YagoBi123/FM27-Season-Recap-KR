using System;

namespace SeasonReview
{
    // One worker paint per event. The label and crest seats also describe the overlay when
    // a picture, shirt number, scorer, statistic or even the minute has not been supplied.
    internal sealed partial class GoalBar
    {
        private const int Paper = 0xfffdf9, Coal = 0x0e1119, Marine = 0x0e1b43, Brass = 0xffdc90;
        private readonly struct EventColours
        {
            internal readonly int Body, Text, Accent, Panel, Read;
            internal EventColours(int body, int text, int accent, int panel, int read)
            { Body = body; Text = text; Accent = accent; Panel = panel; Read = read; }
        }
        private EventColours Fabric => Id switch
        {
            "isle" => new(0x350038, White, Plate == "cancel" ? 0xff7f9b : Plate == "check" ? 0xffdc61 : 0x00ffc0, White, 0x350038),
            "nova" => new(0x031250, White, 0x8eefff, 0x061b73, White),
            "liga" => new(0xf8f7f4, Coal, 0xb01429, Plate == "cancel" ? Coal : 0xff5953, Plate == "cancel" ? White : Coal),
            "bund" => new(White, 0x161718, 0xb00012, Plate == "cancel" ? 0xc10010 : 0x18191a, White),
            "seri" => new(0x133db1, White, 0x9aeaff, 0xe1f6ff, 0x061a47),
            "facup" => new(White, Marine, 0xa30025, 0xa90023, White),
            "roar" => new(0x131214, White, 0xff974c, 0xff9544, 0x121214),
            "road" => new(0x131d18, White, 0x36f06e, 0x05100a, White),
            "lcup" => new(0x063d30, White, 0x9eff9a, 0x064434, 0xafffa8),
            "shield" => new(White, Marine, 0x964100, Marine, White),
            "copa" => new(0x221a43, White, Brass, 0x221a43, 0xfff1cf),
            "sce" => new(0xb40820, White, 0xffed9e, 0xffce0d, Coal),
            "coppa" => new(White, Marine, 0x006735, 0x102249, White),
            "sci" => new(0x09183b, White, Brass, 0x0a193f, White),
            "pokal" => new(0x00433e, White, Brass, 0x002928, Brass),
            _ => new(0x231f18, 0xfff7df, Brass, 0x14130f, Brass)
        };
        private bool Info(int i) => EventWords != null && (uint)i < (uint)EventWords.Length && !string.IsNullOrWhiteSpace(EventWords[i]);
        private bool EventBadge(int side) => EventBadges != null && (uint)side < (uint)EventBadges.Length && EventBadges[side];
        private bool HasTime => !string.IsNullOrWhiteSpace(Minute);
        private bool Stacked => Id is "bund" or "road" or "lcup" or "coppa" or "dsc";
        private bool InnerPhoto => Id is "seri" or "shield" or "sce";
        private bool LeadPhoto => Id is "nova" or "liga";
        private bool SwapPlate => Plate == "sub" || Several > 0;
        private int SwapPaper => Id switch { "isle" => White, "shield" => Marine, _ => Fabric.Body };
        private int SwapText => Id switch { "isle" => 0x350038, "shield" => White, _ => Fabric.Text };

        private void PaintEvent()
        {
            if (SwapPlate) PaintChanges();
            else PaintVerdict();
        }

        // The small bar glyph set has a limited alphabet. Never draw a broken Hangul label.
        private void Inscription(string text, float x, float y, float size, float room, int ink, string face = "p")
        {
            if (string.IsNullOrEmpty(text) || room <= 0 || Letters == null) return;
            if (face != "p")
                foreach (char ch in text) if (ch != ' ' && Of(face, ch) == null) { face = "p"; break; }
            Middle(text, x, y, new Type(face, size), ink, 1f, room);
        }
        private void TimeStamp(float x, float y, float room, float size, int ink)
        {
            if (HasTime) Inscription(Minute.Replace('′', '\''), x, y, size, room, ink, _s.Figures.Face);
        }
        private void EventPicture(GoalBarInk.Shape pic, float x, float y, float d)
        {
            if (pic != null) g.Draw(pic, x, y, d * Math.Min(1f, pic.H / Math.Max(1f, pic.W)));
        }
        private void EventStroke(float x0, float y0, float x1, float y1, float width, int ink, float alpha = 1f)
        {
            float x = x1 - x0, y = y1 - y0;
            float s = .5f * width / Math.Max(.01f, MathF.Sqrt(x*x + y*y));
            Quad(x0 + y*s, y0 - x*s, x0 - y*s, y0 + x*s, x1 - y*s, y1 + x*s, x1 + y*s, y1 - x*s, ink, alpha);
        }
        private void Corners(float x, float y, float w, float h, float d, int ink, float alpha = 1f) =>
            g.Poly(ink, alpha, stackalloc float[] { x+d,y, x+w-d,y, x+w,y+d, x+w,y+h-d, x+w-d,y+h, x+d,y+h, x,y+h-d, x,y+d });
        private void Slab(float x, float y, float w, float h, float cut, int ink, float alpha = 1f) =>
            Quad(x+cut,y, x+w,y, x+w-cut,y+h, x,y+h, ink, alpha);
        private void SplitTile(float x, float y, float w, float h, int ink)
        {
            g.Pill(x, y, w, h, 2f, ink);
            g.Rect(x, y, w, h*.5f, White, .055f);
            g.Rect(x, y+h*.5f-1, w, 2, 0x050402, .78f);
            g.Rect(x, y+h*.5f-2, w, 1, White, .17f);
        }
        private void Gilt(float x, float y, float w, float h)
        {
            g.Rect(x,y,w,h,0xd5a555);
            g.Rect(x+w*.12f,y,w*.76f,h,0xf3ca83);
            g.Rect(x+w*.25f,y,w*.5f,h,0xffeac3);
        }
        private void Braid(float x, float y, float w, float size)
        {
            for (int j = 0; j < 3; j++)
            {
                int ink = j == 0 ? 0x008149 : j == 1 ? White : 0xe31b3d;
                float px=x, py=y+j*size;
                for (int i=1;i<=24;i++)
                {
                    float q=i/24f, tx=x+w*q, ty=y+j*size-size*1.35f*Sin(q*TAU);
                    EventStroke(px,py,tx+.3f,ty,size+.65f,ink); px=tx; py=ty;
                }
            }
        }
        private void DialRim(float x, float y, float r)
        {
            g.Disc(x,y,r,0x04130c);
            g.Ring(x,y,r-1,2,0x32fb6a,1);
            g.Disc(x,y,r*.77f,0x122b20);
            for(int i=0;i<36;i++)
            {
                float a = i*TAU/36f;
                g.Ring(x,y,r*.875f,i%3==0?7:3,i%3==0?0x3bff79:0x96c1aa,1,a,a+.034f);
            }
        }
        private void Medallion(float x, float y, float d, int dark, int rim)
        {
            float r = d/2;
            g.Disc(x,y,r,dark);
            g.Ring(x,y,r-2,3,rim,1);
            g.Ring(x,y,r-6,1.4f,rim,.98f);
        }
        private void ZigJoin(float x, float top, float h, int ink)
        {
            g.Poly(ink,1,stackalloc float[] { x+16,top, W-16,top, W,top+19, W,top+h,
                x-22,top+h, x,top+.61f*h, x-12,top+.61f*h, x+8,top+.3f*h, x-5,top+.3f*h });
        }
        private void Prism(float top, float bottom)
        {
            float span=bottom-top;
            g.Rect(0,top,W,span,0x04135c);
            Tri(W*.51f,top+.34f*span,W,top,W*.87f,bottom,0x216ec6,.39f);
            Tri(W*.7f,bottom,W*.52f,top,W*.95f,bottom,0x0a228c,.85f);
            Tri(0,top,.24f*W,bottom,0,bottom,0x130ba8,.7f);
            EventStroke(0,top,W,top,3,0x72faff);
            EventStroke(0,bottom-1,W,bottom-1,2,0x55e8ff);
            EventStroke(W*.73f,bottom-1,W,bottom-1,2,0xff5cf8);
        }
        private void Cup(float top, float bottom, int ink)
        {
            float r=(bottom-top)*.60f;
            g.Pill(0,top,W,bottom-top,r,ink);
            g.Rect(0,top,W,(bottom-top)*.46f,ink);
            Gilt(.105f*W,bottom-4,.79f*W,4);
            Gilt(.425f*W,bottom+2,.15f*W,4);
        }
        private void Ribbon(float top, float bottom)
        {
            float h=bottom-top;
            ReadOnlySpan<float> tail=stackalloc float[]{0,top+4,66,top+4,66,bottom+7,0,bottom+7,13,top+h*.53f};
            for(int side=0;side<2;side++)
            {
                g.Save();
                if(side==1){g.Move(W,0);g.Size(-1,1);}
                g.Poly(0xbe0328,1,tail);
                Tri(30,bottom,66,bottom,66,bottom+7,0x7c0013,1);
                g.Rect(0,top+7,38,1.4f,White);g.Rect(0,bottom+4,38,1.4f,White);
                g.Restore();
            }
            g.Rect(32,top,W-64,h,0xaf0126);
            g.Rect(32,top+4,W-64,h-8,White);
            for(int i=-3;i<=3;i++)
            {
                float x=W*.5f+i*15;
                Tri(x-7,bottom-1,x+7,bottom-1,x,bottom+8,(i&1)==0?0xb90127:White,1);
            }
        }
        private void Gilded(float top, float bottom)
        {
            float h=bottom-top;
            for(int i=0;i<4;i++)for(int j=0;j<2;j++)
            {
                float x=j==0?i*5:W-4-i*5;
                g.Rect(x,top+12-i*2,4,h-24+4*i,i%2==0?Brass:0xf5ebd0);
            }
            g.Rect(18,top,W-36,h,0x09183b);
            Gilt(18,top,W-36,2);Gilt(18,bottom-2,W-36,2);
        }
        private void OctFrame(float top,float bottom)
        {
            float h=bottom-top;
            Corners(0,top,W,h,h*.25f,0xfe7c04);
            Corners(8,top,W-16,h,h*.24f,0x0d0d0e);
            Corners(13,top,W-26,h,h*.23f,0xff8e28);
            Corners(17,top,W-34,h,h*.23f,0x121214);
        }
        private void Facets(float top,float bottom)
        {
            float mid=(top+bottom)*.5f;
            g.Poly(0x0e34a3,1,stackalloc float[]{0,mid,20,top,W-20,top,W,mid,W-20,bottom,20,bottom});
            Tri(20,top,.42f*W,top,.27f*W,mid,0x235cff,.46f);
            Tri(.09f*W,bottom,.46f*W,mid,.35f*W,bottom,0x001947,.52f);
            Tri(.60f*W,top,.82f*W,top,.94f*W,bottom,0x1c60ea,.44f);
            Tri(.74f*W,bottom,W*.96f,mid,W-20,bottom,0x001b63,.58f);
            Quad(20,bottom-4,W-18,bottom-6,W-20,bottom,20,bottom,0x86f3ff,1);
        }

        // A VAR decision and a conceded goal use the same club order and the same anchors.
        // The questioned score stays unknown until the call. No reason is inferred here.
        private bool IsCheck => Plate == "check";
        private bool IsAgainst => Plate == "against";
        private bool HasClubs => EventBadge(0) || EventBadge(1);
        private float ScoreCentre => W * (Id == "lcup" ? .795f : Id is "pokal" or "facup" or "roar" or "sci" ? .824f : .851f);
        private float SymbolX => W * (Id == "lcup" ? .173f : Id is "facup" or "roar" or "sci" ? .142f : .119f);
        private float EventCentre => (ScoreCentre+SymbolX)*.5f - W*.018f;
        private float EventRoom => ScoreCentre-SymbolX-W*.305f;
        private float ScoreStep => W * (Id == "lcup" ? .046f : .053f);
        private bool HasDetails => Info(0) || Info(1) || Info(2);
        internal (float X, float Y, float Size, int Ink) EventClock() =>
            (EventCentre,H*(HasDetails ? .635f:.70f),H*.155f,Fabric.Accent);

        internal (float X,float Y,float D,float O) EventCrest(int side)
        {
            if (!EventBadge(side)) return default;
            if (!SwapPlate) return (ScoreCentre+(side==0?-ScoreStep:ScoreStep), H*.309f, Math.Min(W*.065f,H*.298f),1);
            if (side!=0) return default;
            if (Several>0) return (58,76,54,1);
            if (Stacked) return (Id=="road"?57:47,37,42,1);
            return (W/2,76,Id is "shield" or "pokal"?49:39,1);
        }

        internal Line EventLine(int i)
        {
            if (Several>0) return BatchSeat(i);
            if (Plate=="sub") return ChangeSeat(i);
            if (i<0 || i>2 || !Info(i)) return default;
            var q=Fabric;
            if (IsAgainst)
            {
                bool name=Info(0),club=Info(1),extra=Info(2);
                if (i==1 && name)
                    return new Line(EventCentre+.109f*W,.282f*H,22,EventRoom-.21f*W,1,0,q.Text);
                int k=name?0:club?1:2;
                bool last=extra && k!=2;
                if (i==k) return new Line(EventCentre,(last ? .57f:.655f)*H,last?32:41,EventRoom-5,1,0,q.Text);
                return new Line(EventCentre,H*.805f,18,EventRoom-5,1,0,q.Text);
            }
            // Room by the length of each fact, so that name, club and season stand in one size.
            float all=0, before=0, own=Ems(i);
            for(int j=0;j<3;j++)if(Info(j)){float em=Ems(j);all+=em;if(j<i)before+=em;}
            float size=Math.Min(H*.13f,(EventRoom+W*.03f)/all), start=EventCentre-size*all/2;
            return new Line(start+size*(before+own/2),H*(IsCheck ? .812f:.77f),size,size*(own-.3f),1,0,q.Text);
        }
        private float Ems(int i)
        {
            float n=1f;   // the gap to the next fact
            foreach(char ch in EventWords[i])n+=ch>=0x1100?1f:ch==' '?.28f:.58f;
            return n;
        }

        private void VerdictPlate(EventColours q)
        {
            float w=W,h=H,mid=h/2, cut=ScoreCentre-.136f*w;
            switch(Id)
            {
                case "isle":
                    g.Pill(0,0,w,h,h*.18f,q.Body);
                    g.Pill(0,0,w*.23f,h,h*.49f,q.Accent);
                    g.Pill(0,0,w*.15f,h,h*.18f,q.Accent);
                    Slab(w*.065f,0,w*.11f,h,-.044f*w,q.Body,.095f);
                    Slab(w*.121f,0,w*.073f,h,-.044f*w,q.Body,.085f);
                    g.Pill(cut,.085f*h,w-cut-.018f*w,h*.83f,h*.12f,q.Panel);
                    break;
                case "nova":
                    Prism(0,h);
                    g.Rect(0,3,w*.221f,h-6,0x010932,.68f);
                    g.Rect(w*.221f,h*.14f,2,h*.72f,0x80cfff,.62f);
                    g.Rect(cut,h*.14f,2,h*.72f,0x80cfff,.62f);
                    break;
                case "liga":
                    g.Rect(0,0,w,h,q.Body);
                    Slab(-40,0,w*.23f+40,h,35,Coal);
                    Slab(w*.23f-32,0,46,h,35,0xff4944);
                    Slab(cut-16,0,w-cut+55,h,36,q.Panel);
                    break;
                case "bund":
                    g.Rect(0,h*.095f,w,h*.825f,q.Body);
                    g.Rect(0,0,w*.218f,h*.92f,0x1b1b1d);
                    g.Rect(0,0,w*.218f,10,0xd20012);
                    g.Rect(w*.215f,h*.095f,7,h*.825f,Plate=="stands"?0x00703f:0xd00017);
                    g.Rect(cut,h*.095f,w-cut,h*.825f,q.Panel);
                    g.Rect(0,h*.92f,w,4,White);g.Rect(0,h*.92f,w*.85f,4,0xd20012);g.Rect(w*.85f,h*.92f,w*.09f,4,Coal);
                    break;
                case "seri":
                    Facets(h*.07f,h*.93f);
                    Jewel(SymbolX,w*.096f); Jewel(ScoreCentre,w*.123f);
                    void Jewel(float x,float r)
                    {
                        g.Poly(0x74a8ff,1,stackalloc float[]{x-r,0,x+r,0,x+r*.79f,h*.77f,x,h*.92f,x-r*.79f,h*.77f});
                        Quad(x-r,0,x+r,0,x+r*.79f,h*.77f,x-r*.79f,h*.77f,q.Panel,1);
                    }
                    break;
                case "facup":
                    Ribbon(.078f*h,.92f*h);
                    g.Rect(32,.078f*h,.218f*w-32,.842f*h,q.Panel);
                    g.Rect(cut,.078f*h,w-cut-32,.842f*h,q.Panel);
                    break;
                case "roar":
                    OctFrame(.055f*h,.945f*h);
                    Corners(cut+.018f*w,.139f*h,.23f*w,h*.722f,h*.107f,q.Panel);
                    Corners(SymbolX-w*.079f,h*.143f,w*.158f,h*.714f,h*.1f,q.Accent);
                    Corners(SymbolX-w*.079f+4,h*.143f+4,w*.158f-8,h*.714f-8,h*.1f,q.Body);
                    break;
                case "road":
                    g.Pill(.1f*w,.06f*h,.9f*w,.88f*h,.12f*h,q.Body);
                    g.Rect(.1f*w,.06f*h,.854f*w,2,0x16eb57,.62f);
                    g.Rect(.1f*w,.94f*h-2,.854f*w,2,0x16eb57,.62f);
                    g.Pill(cut,.15f*h,w-cut-.03f*w,.70f*h,h*.095f,q.Panel);
                    DialRim(SymbolX,mid,Math.Min(.495f*h,.115f*w));
                    break;
                case "lcup":
                    ReadOnlySpan<float> horn=stackalloc float[]{0,h*.02f,10,h*.20f,27,h*.29f,50,h*.33f,w*.15f,h*.33f,
                            w*.14f,h*.68f,50,h*.63f,23,h*.54f,7,h*.41f,0,h*.26f};
                    for(int i=0;i<2;i++)
                    {
                        g.Save();if(i==1){g.Move(w,0);g.Size(-1,1);}
                        g.Poly(q.Accent,1,horn);
                        g.Restore();
                    }
                    Corners(w*.08f,h*.08f,w*.84f,h*.84f,h*.087f,q.Body);
                    g.Rect(w*.08f,h*.075f,w*.84f,7,q.Accent);
                    for(int i=1;i<7;i++)g.Rect(w*(.08f+i*.12f),h*.12f,3,h*.77f,White,.08f);
                    g.Rect(cut,h*.15f,2,h*.70f,q.Accent,.32f);
                    break;
                case "shield":
                    g.Rect(.1f*w,.085f*h,.75f*w,.83f*h,0xacb6c4);
                    g.Rect(.1f*w,.085f*h+4,.75f*w,.83f*h-8,q.Body);
                    Slab(.19f*w,.085f*h+3,.52f*w,9,9,Marine);
                    Medallion(SymbolX,mid,Math.Min(.993f*h,w*.235f),Marine,0xe0e8fa);
                    if(IsAgainst)g.Pill(ScoreCentre-w*.137f,h*.075f,.274f*w,h*.85f,h*.39f,Marine);
                    else Medallion(ScoreCentre,mid,Math.Min(.985f*h,w*.252f),Marine,0xe0e8fa);
                    break;
                case "copa":
                    Cup(h*.094f,h*.91f,q.Body);
                    Quad(.35f*w,0,.65f*w,0,.68f*w,h*.14f,.32f*w,h*.14f,0xc90126,1);
                    g.Poly(0xc90126,1,stackalloc float[]{w*.034f,h*.14f,w*.204f,h*.14f,w*.182f,h*.63f,SymbolX,h*.81f,w*.063f,h*.63f});
                    g.Rect(cut,h*.25f,2,h*.5f,Brass,.32f);
                    break;
                case "sce":
                    g.Poly(q.Body,1,stackalloc float[]{0,0,w*.87f,0,w*.87f,h,22,h,0,h-24});
                    ZigJoin(cut,0,h,White);ZigJoin(cut+12,0,h,q.Panel);
                    break;
                case "coppa":
                    g.Rect(0,h*.055f,w*.79f,h*.868f,q.Body);
                    Slab(-36,h*.055f,w*.27f,h*.868f,32,0x006434);
                    Slab(cut-28,h*.055f,w-cut+26,h*.868f,48,q.Panel);
                    Braid(w*.47f,h*.913f,w*.465f,3);
                    break;
                case "sci":
                    Gilded(h*.08f,h*.92f);
                    g.Rect(w*.239f,h*.22f,1,h*.56f,Brass,.52f);
                    g.Rect(cut,h*.22f,1,h*.56f,Brass,.52f);
                    Gilt(.33f*w,.032f*h,.34f*w,.096f*h);
                    break;
                case "pokal":
                    g.Rect(.11f*w,.08f*h,.72f*w,.84f*h,q.Body);
                    Slab(cut+.01f*w,.08f*h,w-cut-.012f*w,.84f*h,26,q.Panel);
                    Gilt(.11f*w,.08f*h,.87f*w,3);Gilt(.11f*w,.92f*h-3,.84f*w,4);
                    Medallion(SymbolX,mid,Math.Min(.992f*h,w*.232f),0x032121,Brass);
                    break;
                default:
                    g.Pill(0,0,w,h,6,0x060504);
                    SplitTile(6,6,w*.221f-8,h-12,q.Body);
                    SplitTile(w*.225f,6,cut-w*.225f-7,h-12,q.Body);
                    SplitTile(cut+4,6,ScoreCentre-cut-14,h-12,q.Body);
                    SplitTile(ScoreCentre+10,6,w-ScoreCentre-16,h-12,q.Body);
                    break;
            }
        }

        private void VerdictSymbol()
        {
            int ink = Id switch { "isle" => 0x350038, "seri" => Marine, "copa" or "shield" or "coppa" or "liga" or "bund" or "facup" => White, _ => Fabric.Text };
            int signal = Id is "isle" or "seri" or "copa" or "coppa" or "facup" ? ink :
                IsCheck ? 0xffd766 : Plate == "stands" ? 0x8fffd3 : 0xffa4ad;
            float x=SymbolX, y=H*.5f, d=Math.Min(W*.126f,H*.55f);
            if(IsAgainst)
            {
                // Actual competition artwork if present. A simple stitched panel ball otherwise.
                if(EventLogo != null || EventBall != null) { EventPicture(EventLogo ?? EventBall,x,y,d*1.13f); return; }
                float r=d*.426f;
                g.Ring(x,y,r,r*.10f,ink,1);
                Span<float> centre=stackalloc float[10];
                for(int i=0;i<5;i++)
                {
                    float a=TAU*(i+.14f)/5, c0=Cos(a), s0=Sin(a);
                    centre[2*i]=x+r*.4f*c0;centre[2*i+1]=y+r*.4f*s0;
                    EventStroke(centre[2*i],centre[2*i+1],x+r*.81f*c0,y+r*.81f*s0,r*.07f,ink);
                    Tri(x+r*.74f*c0,y+r*.74f*s0,x+r*Cos(a-.21f),y+r*Sin(a-.21f),x+r*Cos(a+.21f),y+r*Sin(a+.21f),ink,1);
                }
                g.Poly(ink,1,centre);return;
            }
            bool showVar=Word?.IndexOf("VAR",StringComparison.OrdinalIgnoreCase)<0;
            y=H*(showVar ? .374f:.472f);
            float box=d*.70f, stroke=box*.064f;
            EventStroke(x-box*.5f,y-box*.316f,x+box*.5f,y-box*.316f,stroke,signal);
            EventStroke(x-box*.5f,y+box*.316f,x+box*.5f,y+box*.316f,stroke,signal);
            for(int m=-1;m<=1;m+=2)g.Rect(x+m*box*.5f-stroke/2,y-box*.343f,stroke,box*.686f,signal);
            g.Rect(x-stroke/2,y+box*.31f,stroke,box*.165f,signal);
            g.Rect(x-box*.24f,y+box*.455f,box*.48f,stroke,signal);
            if(IsCheck)for(int i=-1;i<=1;i++)g.Disc(x+box*i*.179f,y,stroke*.72f,signal);
            else if(Plate=="stands")
            {
                EventStroke(x-box*.205f,y,x-box*.053f,y+box*.15f,stroke*1.38f,signal);
                EventStroke(x-box*.085f,y+box*.15f,x+box*.218f,y-box*.151f,stroke*1.38f,signal);
            }
            else for(int i=-1;i<=1;i+=2) EventStroke(x-box*.165f,y+i*box*.165f,x+box*.165f,y-i*box*.165f,stroke*1.35f,signal);
            if(showVar)Inscription("VAR",x,H*.675f,d*.334f,d,ink,_s.Font.Face);
        }

        private void PaintVerdict()
        {
            var q=Fabric;
            VerdictPlate(q); VerdictSymbol();
            float x=EventCentre, span=EventRoom;
            string word=Word??"";
            if(IsAgainst)
            {
                bool upper=Info(0)&&Info(1);
                float room=upper?W*.19f:span;
                float cx=upper?x-span/2+room/2:x, cy=H*(HasDetails ? .282f:.50f);
                if(!upper)room=HasDetails?Math.Min(room,191):Math.Min(room,262);
                float stamp=HasTime?Math.Min(room*.40f,HasDetails?69:96):0;
                Inscription(word,cx-stamp/2,cy,HasDetails?24:42,room-stamp-7,q.Text);
                if(HasTime) TimeStamp(cx+(room-stamp)/2,cy,stamp-5,HasDetails?23:38,q.Accent);
            }
            else
            {
                float y=IsCheck ? (HasDetails ? .428f:.473f):HasDetails ? .495f:HasTime ? .57f:.51f;
                if(HasTime) TimeStamp(x,H*(Id is "copa" or "sci" ? .247f:.227f),span*.64f,H*.156f,q.Accent);
                if(!HasTime && HasDetails)y-=.075f;
                Inscription(word,x,H*y,H*(IsCheck ? .218f:.253f),span,q.Text);
            }
            float cy0=H*(HasClubs ? .654f:.502f);
            float size=Math.Min(H*(HasClubs ? .36f:.47f),ScoreStep*1.82f);
            for(int side=0;side<=1;side++)
            {
                int number=side==0?Home:Away;
                bool doubt=IsCheck && Doubt==side;
                string score=doubt||number<0?"?":Num(number);
                Inscription(score,ScoreCentre+(side==0?-ScoreStep:ScoreStep),cy0,size,ScoreStep*1.46f,q.Read,doubt?"p":_s.Figures.Face);
            }
            for(int i=-1;i<=1;i+=2)g.Disc(ScoreCentre,cy0+i*size*.142f,size*.046f,q.Read);
        }

        // Substitutions: one change can share the bar horizontally or stack two lanes.
        // Long or translated names are UI text. These seats describe the full available width.
        private (float Left,float Right,float X,float Size) Lane(bool entering)
        {
            bool picture=(entering?OnFace:OffFace)!=null;
            if(Stacked)
            {
                float shift=Id=="road"?19:0;
                return ((picture?154:105)+shift,W-(Id is "coppa" or "lcup"?73:26),124+shift,picture?50:0);
            }
            float edge=Id is "roar" or "facup" or "sci"?39:Id is "copa" or "seri" or "liga" or "isle" or "pokal"?32:13;
            float centre=EventBadge(0)||EventLogo!=null?34:Id=="sce"?30:10;
            float l=entering?edge:300+centre, r=entering?300-centre:600-edge;
            if(!picture)return(l,r,0,0);
            bool left=LeadPhoto || (InnerPhoto?!entering:entering);
            float d=Id is "roar" or "facup" or "liga" or "sci"?71:80;
            float x=left?l+d/2:r-d/2;
            return (l+(left?d+7:0),r-(left?0:d+7),x,d);
        }
        private Line ChangeSeat(int i)
        {
            if (i<0 || i>5 || !Info(i)) return default;
            bool entering=i is 2 or 3 or 4, name=i==0 || i==2;
            var p=Lane(entering);
            bool number=(entering?OnNumber:OffNumber)>0, detail=Info(entering?4:5), reason=Info(entering?3:1);
            float room=p.Right-p.Left;
            int ink=Id=="sce" && !entering?Coal:SwapText;
            if(Stacked)
            {
                float y=entering?42:99, left=p.Left+(number?67:25);
                float split=reason||detail?p.Right-Math.Min(172,room*.42f):p.Right;
                if(name)return new Line(left,y,25,split-left-10,1,-1,ink);
                return new Line(p.Right,y+(reason&&detail?(i>=4?11:-11):0),17,p.Right-split-6,1,1,ink);
            }
            // Both names on one line and every row from one left edge, also when only one of the two has a figure.
            if(name) return new Line(p.Left+2,Info(4)||Info(5)?79:87,Id=="liga"?28:26,room-6,1,-1,ink);
            if(i>=4)return new Line(p.Left+2,106,16.5f,room-6,1,-1,ink);
            float inset=number?57:23;
            return new Line(p.Left+inset,50,16.5f,room-inset-4,1,-1,ink);
        }
        private float BatchLeft => Id=="road" ? EventBadge(0)?127:111 : EventBadge(0)?104:60;
        private float BatchStep => (W-BatchLeft-(Id is "coppa" or "lcup"?72:45))/Several;
        private Line BatchSeat(int i)
        {
            int n=Several;
            if(i<0 || i>n*2 || !Info(i))return default;
            if(i==0)return new Line(W/2,19,19,W-248,1,0,White);
            bool on=i<=n;
            float left=BatchLeft,step=BatchStep;
            return new Line(left+((i-1)%n+.5f)*step,on?62:104,on?25:21,step-17,1,0,SwapText);
        }
        private int ArrowInk(bool on)
        {
            int background=Id=="sce" && !on && Several==0?Fabric.Panel:SwapPaper;
            int chosen=Light(background)>.45f?(on?0x006236:0xa50b27):(on?0x78ffd0:0xffbdc7);
            return Apart(chosen,background)>4.5f?chosen:Id=="sce"&&!on?Coal:SwapText;
        }
        private void ChangePortrait(GoalBarInk.Shape pic,float x,float y,float d,bool on)
        {
            if(pic==null || d<=0)return;
            int rim=Id switch { "shield"=>0xcfdff4, "pokal" or "sci"=>Brass, "facup" or "seri"=>White, _=>ArrowInk(on) };
            float r=d/2;
            bool round=Id is "isle" or "road" or "pokal" or "shield";
            bool tilted=Id is "nova" or "liga" or "sce" or "lcup" or "coppa";
            if(round){g.Disc(x,y,r,rim);g.Disc(x,y,r-2,0x161822);}
            else
            {
                float cut=tilted?14:Id is "roar" or "seri"?12:3;
                if(tilted){Slab(x-r,y-r,d,d,cut,rim);Slab(x-r+2,y-r+2,d-4,d-4,cut,0x151821);}
                else{Corners(x-r,y-r,d,d,cut,rim);Corners(x-r+2,y-r+2,d-4,d-4,cut,0x151821);}
            }
            g.Save();
            if(round)g.ClipPie(x,y,r-1,0,TAU);
            else if(tilted)g.ClipPoly(stackalloc float[]{x-r+16,y-r+1,x+r-2,y-r+1,x+r-16,y+r-1,x-r+2,y+r-1});
            else g.ClipBox(x-r+2,y-r+2,d-4,d-4);
            float h=d*1.1f, w=h*pic.W/Math.Max(1f,pic.H);
            g.Lay(pic,x-w*.47f,y-r+1,w,h,1,-1);
            g.Restore();
            if(Id=="pokal")g.Ring(x,y,r+2,1.2f,Brass,1);
        }

        private void ChangePlate(bool many)
        {
            int body=SwapPaper;
            float top=many?31:28, low=128;
            switch(Id)
            {
                case "isle":
                    g.Pill(0,top,W,low-top,50,0x00ffc0);
                    g.Pill(W-120,top,120,low-top,50,0xff587b);
                    g.Pill(9,top+1,W-18,low-top-2,49,White);
                    break;
                case "nova": Prism(top,low);break;
                case "liga":
                    Slab(-34,top,W+34,low-top,26,0xff4c47);
                    Slab(-34,top,W+21,low-top,26,body);
                    break;
                case "bund":
                    g.Rect(0,many?top:12,W,many?low-top:116,body);
                    if(!many)g.Rect(0,12,94,116,0x18191c);
                    g.Rect(many?0:94,many?83:70,W-(many?0:94),many?45:58,Coal,.074f);
                    g.Rect(0,low,W,5,White);g.Rect(0,low,W*.88f,5,0xd20112);g.Rect(W*.88f,low,W*.08f,5,Coal);
                    break;
                case "seri": Facets(top,low);break;
                case "facup":
                    Ribbon(top,low-2);
                    g.Rect(33,top+5,W-66,5,0xb50123);
                    break;
                case "roar": OctFrame(top,low);break;
                case "road":
                    g.Pill(59,many?top:10,W-59,many?low-top:118,11,body);
                    g.Rect(65,low-1,W-82,1,0x2dfb66);
                    DialRim(57,many?76:70,many?46:56);
                    break;
                case "lcup":
                    Corners(0,many?top:10,W,many?low-top:118,19,0x07281d);
                    g.Rect(90,many?top:10,W-90,many?low-top:118,body);
                    for(int j=1;j<9;j++)g.Rect(W*j/9,top,2,low-top,0xabffbc,.069f);
                    Slab(W-35,many?top:10,26,many?low-top:118,-17,0x7bf295);
                    break;
                case "shield":
                    Quad(0,top+5,W,top+5,W-2,low-4,2,low-4,0xdce9f3,1);
                    Quad(0,top+9,W,top+9,W-2,low-8,2,low-8,body,1);
                    g.Rect(0,low-9,W,2,0xffb138);
                    break;
                case "copa": Cup(top,low,body);break;
                case "sce":
                    Corners(0,top,W,low-top,16,body);
                    if(!many){ZigJoin(W*.5f,top,low-top,White);ZigJoin(W*.5f+8,top,low-top,0xffcb08);}
                    else g.Rect(0,low-4,W,4,0xffcb08);
                    break;
                case "coppa":
                    Slab(-25,many?top:11,W+22,many?low-top:117,26,Marine);
                    Slab(many?0:76,many?top:11,W-(many?5:85),many?low-top:115,26,White);
                    for(int j=0;j<2;j++)Slab(W-59+j*13,many?top:11,33,many?low-top:115,26,j==0?0x008644:0xe31936);
                    Braid(0,124,many?W*.26f:90,2.2f);
                    break;
                case "sci": Gilded(top,low);break;
                case "pokal":
                    g.Pill(0,top,W,low-top,48,Brass);g.Pill(3,top+3,W-6,low-top-6,45,body);
                    g.Rect(45,top+5,W-90,1,Brass,.6f);
                    break;
                default:
                    g.Pill(0,many?top:6,W,many?low-top:124,5,0x050403);
                    if(!many)SplitTile(5,10,80,115,body);
                    for(int j=0;j<2;j++)SplitTile(many?5:91,many?35+j*45:10+j*59,W-(many?10:96),many?43:56,body);
                    break;
            }
            if(many)
            {
                g.Pill(0,0,W,36,5,0x131b36);
                g.Rect(0,34,W,2,Id is "bund" or "facup" or "liga" ? 0xff5757 : Fabric.Accent);
                return;
            }
            if(Stacked)return;
            int header=Id switch
            {
                "isle"=>0x350038, "nova"=>0x03104c, "liga"=>Coal, "seri"=>0xbbebff, "roar"=>0xff9133,
                "copa"=>0xc60027, "sci" or "pokal"=>Brass, _=>Marine
            };
            bool black=Light(header)>.40f;
            if(Id=="isle")g.Pill(178,0,244,34,17,header);
            else if(Id is "nova" or "liga")Slab(-10,0,W+10,31,9,header);
            else
            {
                float cut=Id is "seri"?-16:16;
                Quad(184+cut,1,416-cut,1,416,31,184,31,header,1);
            }
            WriteSwapHeader(300,16,black?Coal:White);
        }

        private void WriteSwapHeader(float x,float y,int col)
        {
            string title=EventEnglish?"SUBSTITUTION":"교체";
            Inscription(title,x-(HasTime?32:0),y,19,127,col);
            if(HasTime)
            {
                g.Rect(x+37,y-9,1,18,col,.46f);
                TimeStamp(x+68,y,53,19,col);
            }
        }
        private void PaintChanges()
        {
            int n=Several;
            ChangePlate(n>0);
            if(n>0)
            {
                TimeStamp(W-61,18,84,22,White);
                float left=BatchLeft,step=BatchStep;
                for(int j=1;j<n;j++)g.Rect(left+j*step,45,1,70,SwapText,.26f);
                if(Id=="road" && !EventBadge(0))
                {
                    Arrow(57,true,0x7affaa,1,61);
                    Arrow(57,false,0xffbdc7,1,94);
                }
                else
                {
                    Arrow(left-13,true,ArrowInk(true),1,62);
                    Arrow(left-13,false,ArrowInk(false),1,104);
                }
                return;
            }
            if(Stacked)
            {
                bool club=EventBadge(0) || EventLogo!=null;
                float x=Id=="road"?57:47;
                int col=Id=="dsc"?Brass:White;
                if(!EventBadge(0))EventPicture(EventLogo,x,37,42);
                Inscription(EventEnglish?"SUB":"교체",x,club?79:54,17,54,col);
                TimeStamp(x,club?102:82,55,21,col);
                g.Rect(96,70,W-140,1,SwapText,.22f);
            }
            else if(EventBadge(0) || EventLogo!=null)
            {
                if(Id=="shield" || Id=="pokal")Medallion(300,76,63,SwapPaper,Id=="pokal"?Brass:0xd6e6fa);
                else if(Id is "facup" or "sce" or "copa")
                    g.Poly(Id=="sce"?Marine:0xad0023,1,stackalloc float[]{274,47,326,47,326,91,300,108,274,91});
                else g.Disc(300,76,24,Id=="isle"?0xfff1f6:SwapPaper);
                if(!EventBadge(0))EventPicture(EventLogo,300,76,39);
            }
            else if(Id!="sce")g.Rect(299.5f,45,1,66,SwapText,.22f);

            for(int i=0;i<=1;i++)
            {
                bool on=i==0;
                int num=on?OnNumber:OffNumber;
                var p=Lane(on);
                float y=Stacked?(on?42:99):50;
                ChangePortrait(on?OnFace:OffFace,p.X,Stacked?y:78,p.Size,on);
                int ink=ArrowInk(on);
                Arrow(p.Left+9,on,ink,1,y);
                if(num>0)Inscription(Num(num),p.Left+(Stacked?43:37),y,Stacked?21:18,Stacked?40:31,ink,_s.Figures.Face);
            }
        }
    }
}
