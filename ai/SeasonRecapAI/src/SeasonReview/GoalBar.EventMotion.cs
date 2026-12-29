using System;

namespace SeasonReview
{
    internal sealed partial class GoalBar
    {
        internal enum EventSource { Plate, Fill, Mark }

        // Plate: source crop in logical units. Fill and Mark: destination rectangle.
        // Scale and rotate clockwise about the centre, then translate. Clip the group to the bar.
        internal struct EventLayer
        {
            internal EventSource Source;
            internal float X, Y, W, H, Dx, Dy, Sx, Sy, Alpha, Angle;
            internal int Ink;
        }

        private static bool EventSwap(string plate, bool fresh) => !fresh && (plate == "stands" || plate == "cancel");

        private static float EventSmooth(float v)
        {
            v = Math.Clamp(v, 0f, 1f);
            return v * v * (3f - 2f * v);
        }

        // In a replacement the previous check is already visible under the incoming plate.
        // The timer changes independently. Even an hour-long check has a single resting frame.
        internal static bool EventRest(string plate, float t, float total, bool fresh, bool reduced)
        {
            float start = reduced ? .18f : EventSwap(plate, fresh) ? .27f : .585f;
            return t >= start && total - t >= (reduced ? .18f : plate is "tri4" or "tri5" or "check" ? .36f : .30f);
        }

        // Live names and crests are anchored in the final picture. Show them after the
        // last folds have opened and withdraw them first, before the plate moves away.
        internal static float EventLive(string plate, float t, float total, bool fresh, bool reduced)
        {
            if (!(t > 0f && t < total)) return 0f;
            if (reduced) return EventSmooth(Math.Min(t, total - t) / .18f);
            // The check has a clock with five cells. Four or five changes have up to eleven labels plus a crest.
            // Keep this larger set out of the moving slats' busiest frames.
            if (plate is "tri4" or "tri5" or "check")
                return EventSmooth(Math.Min((t - .49f) / .095f, (total - t - .28f) / .08f));
            float arrive = EventSwap(plate, fresh) ? (t - .19f) / .08f : (t - .42f) / .12f;
            return EventSmooth(Math.Min(arrive, (total - t - .22f) / .08f));
        }

        // The destination is a reusable buffer of sixteen commands, ordered back to front.
        internal static int EventFrame(EventLayer[] dst, string id, string plate, float t, float total,
            float w, float h, bool fresh, bool reduced)
        {
            if (dst == null || dst.Length == 0 || !(w > 0f && h > 0f && t > 0f && t < total)) return 0;
            var plan = new EventPlan(dst, w, h, plate);
            if (reduced) plan.Full(alpha: EventLive(plate, t, total, fresh, true));
            else
            {
                bool swap = EventSwap(plate, fresh);
                bool original = id is "isle" or "nova" or "liga";
                float enter = swap ? (original ? .25f : .27f) : id switch
                {
                    "isle" => .52f, "nova" => .585f, "liga" => .48f, _ => .49f
                };
                float incoming = t / enter, outgoing = (total - t) / (original ? .30f : .28f);
                float progress = Math.Min(incoming, outgoing);
                if (progress >= 1f) plan.Full();
                else plan.Move(id, progress, swap && incoming <= outgoing, outgoing < incoming);
            }
            return plan.Count;
        }

        private struct EventPlan
        {
            private readonly EventLayer[] _out;
            private readonly float _w, _h;
            private readonly bool _sub, _calm, _against;
            internal int Count;

            internal EventPlan(EventLayer[] output, float w, float h, string plate)
            {
                _out = output;
                _w = w;
                _h = h;
                _sub = plate is "sub" or "tri2" or "tri3" or "tri4" or "tri5";
                _against = plate == "against";
                _calm = _against || plate == "cancel";
                Count = 0;
            }

            private static float Unit(float p) => Math.Clamp(p, 0f, 1f);
            private static float Ease(float p)
            {
                float u = 1f - Unit(p);
                return 1f - u * u * u;
            }

            private void Add(EventSource src, float x, float y, float w, float h,
                float dx = 0f, float dy = 0f, float sx = 1f, float sy = 1f, float alpha = 1f,
                float angle = 0f, int ink = 0xffffff)
            {
                if (Count >= _out.Length || w <= .001f || h <= .001f || sx <= .0001f || sy <= .0001f || alpha <= 0f) return;
                _out[Count++] = new EventLayer
                {
                    Source = src, X = x, Y = y, W = w, H = h, Dx = dx, Dy = dy,
                    Sx = sx, Sy = sy, Alpha = Unit(alpha), Angle = angle, Ink = ink
                };
            }

            internal void Full(float dx = 0f, float dy = 0f, float sx = 1f, float sy = 1f, float alpha = 1f)
                => Add(EventSource.Plate, 0f, 0f, _w, _h, dx, dy, sx, sy, alpha);

            private void Mark(float cx, float cy, float w, float h, float alpha, float angle = 0f)
                => Add(EventSource.Mark, cx - w * .5f, cy - h * .5f, w, h, alpha: alpha, angle: angle);

            private void Fill(float x, float y, float w, float h, int ink, float alpha, float angle = 0f)
            {
                if (angle == 0f)
                {
                    float x1 = Math.Min(x + w, _w), y1 = Math.Min(y + h, _h);
                    x = Math.Max(x, 0f);
                    y = Math.Max(y, 0f);
                    w = x1 - x;
                    h = y1 - y;
                }
                Add(EventSource.Fill, x, y, w, h, alpha: alpha, angle: angle, ink: ink);
            }

            internal void Move(string id, float p, bool swap, bool exit)
            {
                switch (id)
                {
                    case "isle": Mint(p, swap); break;
                    case "nova": Flare(p, swap); break;
                    case "liga": Slash(p, swap, exit); break;
                    case "roar": Tunnel(p); break;
                    case "road": Dial(p); break;
                    case "bund": Shot(p); break;
                    case "pokal": Rings(p); break;
                    case "dsc": Station(p); break;
                    case "seri": Stones(p); break;
                    case "facup": Ribbon(p); break;
                    case "lcup": Gates(p); break;
                    case "shield": Silver(p); break;
                    case "copa": Bowl(p); break;
                    case "sce": Teeth(p); break;
                    case "coppa": Current(p); break;
                    case "sci": Blinds(p); break;
                    default: Full(alpha: EventSmooth(p)); break;
                }
            }

            private void Mint(float p, bool swap)
            {
                if (swap)
                {
                    float top = (1f - EventSmooth(p)) * _h;
                    if (_calm) Add(EventSource.Plate, 0f, top, _w, _h - top);
                    else Full(dy: top);
                    Fill(0f, top - 2f, _w, 4f, 0x00ffa1, MathF.Sin(p * MathF.PI));
                    return;
                }
                float grow = Ease(p * 1.46f), w = _w * (.15f + .85f * grow), h = _h * grow;
                float x = (_w - w) * .5f, y = (_h - h) * .5f;
                float a = Math.Min(p * 4f, (1f - p) * 2.15f) * (_calm ? .28f : 1f);
                Fill(x, y, w * .5f, h, 0x00ffa0, a);
                Fill(x + w * .5f, y, w * .5f, h, 0x15ddff, a);
                Fill(x + w * .32f, y, w * .36f, h, 0x00f3d5, a, -16f * grow);
                float kick = _calm ? .8f + .2f * Ease(p) : p < .74f ? Ease(p / .74f) * 1.02f :
                    1f + .02f * (1f - EventSmooth((p - .74f) / .26f));
                Full((kick - 1f) * _w * .07f, 0f, .8f + .2f * kick, .77f + .23f * kick, EventSmooth((p - .15f) / .7f));
            }

            private void Flare(float p, bool swap)
            {
                float q = EventSmooth(p), z = Ease(p);
                if (!swap)
                {
                    float a = Math.Min(p * 5f, (1f - p) * 2.8f);
                    Fill(_w * (1f - z) * .5f, _h * (1f - q) * .5f, _w * z, _h * q, 0x050d46, a);
                    Fill(_w * (1f - z) * .5f, _h * .5f - 1f, _w * z, 2f, 0x65e9ff, a);
                    Full(dy: (1f - z) * _h * (_calm ? .12f : .54f), alpha: EventSmooth((p - .15f) / .7f));
                }
                else Full(alpha: q);
                float light = MathF.Sin(MathF.PI * p) * (_calm ? .4f : 1f);
                for (int i = 0; i < (swap ? 1 : 2); i++)
                {
                    float x = _w * (swap ? q * 1.12f - .06f : .5f + (i == 0 ? -.56f : .56f) * z);
                    Fill(x - _w * .04f, 0f, _w * .08f, _h, 0x21beff, light * .18f);
                    Fill(x - _w * .016f, 0f, _w * .032f, _h, 0x65ddff, light * .25f);
                    Fill(x - 1f, 0f, 2f, _h, 0xc8ffff, light);
                }
            }

            private void Slash(float p, bool swap, bool exit)
            {
                if (swap)
                {
                    float x = _w * (1f - EventSmooth(p));
                    if (_calm) Add(EventSource.Plate, x, 0f, _w - x, _h);
                    else Full(dx: x);
                    Fill(x - _w * .02f, -_h * .1f, _w * .04f, _h * 1.2f, 0xff4b50, MathF.Sin(MathF.PI * p), 8f);
                    return;
                }
                float step = exit || _calm ? p : .38f * MathF.Floor(p * 8f) / 8f + .62f * p;
                float edge = 1.14f * _w * EventSmooth(step), a = Math.Min(6f * p, 2f * (1f - p)) * (_calm ? .45f : 1f);
                Fill(0f, 0f, edge - .09f * _w, _h, 0x10151c, a);
                Fill(edge - .09f * _w, -_h * .1f, .05f * _w, 1.2f * _h, 0xff4b50, a, 12f);
                Fill(edge - .03f * _w, -_h * .1f, .026f * _w, 1.2f * _h, 0xff4b50, a, 12f);
                Full(dx: (Ease(step) - 1f) * _w * (_calm ? .06f : .28f), alpha: EventSmooth((p - .15f) / .7f));
            }

            private void Tunnel(float p)
            {
                float z = 1f - (_calm ? .07f : .38f) * (1f - Ease((p - .12f) / .85f));
                Full(sx: z, sy: z, alpha: EventSmooth((p - .16f) / .49f));
                for (int i = 0; i < (_calm ? 1 : 3); i++)
                {
                    float t = Unit((p - i * .11f) / .75f);
                    float size = _calm ? .85f + t * .19f : .11f + 1.44f * t * t;
                    float a = Math.Min(1f, Math.Min(t * 7f, (1f - t) * 3.1f));
                    Mark(_w * .5f, _h * .5f, _w * size, _h * (_calm ? size : .23f + size * .98f),
                        a * (_calm ? .48f : .93f - i * .13f));
                }
            }

            private static float Ratchet(float p)
            {
                float z = Unit(p) * 3f, whole = MathF.Floor(z);
                return (whole + EventSmooth((z - whole) * 1.4f)) / 3f;
            }

            private void Dial(float p)
            {
                float d = Math.Min(_h, _w * (_sub ? .27f : .25f)), x = d;
                int n = _sub ? 3 : 2;
                for (int i = 1; i <= n; i++)
                {
                    float right = i == n ? _w : _w * (_sub ? (i == 1 ? .366f : .817f) : .76f);
                    float u = (p - i * .05f) / .84f, q = _calm ? Ease(u) : Ratchet(u);
                    Add(EventSource.Plate, x, 0f, right - x, _h, dy: (i % 2 == 1 ? 1f : -1f) *
                        (1f - q) * _h * (_calm ? .1f : .62f), alpha: EventSmooth(q * 1.35f));
                    x = right;
                }
                float a = EventSmooth(p / .18f) * (1f - EventSmooth((p - .51f) / .44f));
                Mark(d * .5f, _h * .5f, d, d, a, _calm ? 18f * Ease(p) : Ratchet(p / .9f) * 134.65f);
                Add(EventSource.Plate, 0f, 0f, d, _h, alpha: EventSmooth((p - .35f) / .5f));
            }

            private void Shot(float p)
            {
                // The reverse call and conceded bar keep the rails, without a shot at goal.
                if (_calm)
                {
                    float q = Ease(p);
                    Full(dx: (q - 1f) * .085f * _w, alpha: EventSmooth(p / .8f));
                    Fill(0f, .16f * _h, _w * q, .023f * _h, 0xffffff, 1f - p);
                    Fill(0f, .91f * _h, _w * q, .036f * _h, 0xbd0010, 1f - p);
                    return;
                }
                float fly = Unit(p / .62f), impact = Unit((p - .59f) / .41f), jump = MathF.Sin(impact * MathF.PI);
                float bx = _w * (-.035f + .98f * fly + .024f * jump);
                float by = _h * (.59f - .34f * MathF.Sin(fly * MathF.PI) + impact * .09f);
                if (fly < 1f)
                {
                    for (int i = 0; i < 6; i++)
                    {
                        float length = _w * (i switch { 0 => .7f, 1 => .95f, 2 => .62f, 3 => 1f, 4 => .78f, _ => .52f });
                        int ink = (i % 3) switch { 0 => 0xffffff, 1 => 0xbd0010, _ => 0x2b2c2e };
                        Fill(bx - length, _h * (.12f + i * .14f), length, _h * (i == 3 ? .075f : .028f), ink, 1f - fly * .5f);
                    }
                }
                float q0 = Ease((p - .16f) / .71f);
                Full(dx: (q0 - 1f) * _w + .03f * _h * jump, alpha: EventSmooth((p - .2f) / .47f));
                float net = EventSmooth((p - .27f) / .26f) * (1f - EventSmooth((p - .72f) / .27f));
                float left = .875f * _w, width = _w * (.089f + .034f * jump);
                for (int i = 0; i < 4; i++)
                {
                    Fill(left + i * width / 3f, 0f, 1.4f, _h, 0xffffff, net * .83f);
                    Fill(left, (.14f + i * .24f) * _h, width, 1.4f, 0xffffff, net * .83f);
                }
                float ball = Math.Min(.265f * _h, _w * .068f);
                Mark(bx, by, ball, ball, 1f - EventSmooth((p - .71f) / .27f), p * 401f);
            }

            private void Rings(float p)
            {
                float grow = Ease((p - .24f) / .69f), impact = Unit((p - .59f) / .41f);
                float jump = _calm ? 0f : .048f * MathF.Sin(impact * 2f * MathF.PI) * (1f - impact);
                Full(dy: _h * ((grow - 1f) * (_calm ? .07f : .38f) + jump), sx: 1f - (1f - grow) *
                    (_calm ? .07f : .65f), alpha: EventSmooth((p - .26f) / .59f));
                for (int i = 0; i < 3; i++)
                {
                    float q = (p - .135f * i) / .34f;
                    if (q <= 0f) continue;
                    float size = 1f - i * .115f;
                    float kick = _calm ? 0f : MathF.Sin(Unit((q - 1f) * 2.5f) * MathF.PI) * .055f;
                    float y = _calm ? .82f - .17f * i - .1f * (1f - Ease(q)) :
                        -.42f + Unit(q) * Unit(q) * (1.06f - i * .18f) - kick + size * .18f;
                    float a = 1f - EventSmooth((p - .58f) / .33f);
                    Mark(_w * .5f, _h * y, _w * .34f * size, _h * .36f * size, _calm ? .5f * a * EventSmooth(q) : a);
                }
            }

            private void Station(float p)
            {
                // Eight double flaps. One command per half, with the bottom pinned to its hinge.
                float y = .5f * _h, a = EventSmooth(p / .17f);
                float dy = (1f - Ease(p / .37f)) * _h * (_calm ? .04f : .18f);
                for (int i = 0; i < 8; i++)
                {
                    float x = _w * i / 8f, w = _w * (i + 1) / 8f - x;
                    float q = Unit((p - .19f - .047f * i) / .43f);
                    if (q >= 1f) Add(EventSource.Plate, x, 0f, w, _h);
                    else if (_calm) Add(EventSource.Plate, x, 0f, w, _h, dy: dy, alpha: EventSmooth(q));
                    else if (q < .5f)
                    {
                        float z = 1f - q * 2f;
                        Fill(x + 1f, dy + y * (1f - z * z), w - 2f, y * z * z - 1f, i % 3 == 0 ? 0xd1a857 : 0x292622, a);
                        Fill(x + 1f, dy + y + 1f, w - 2f, y - 1f, i % 3 == 0 ? 0xb88c39 : 0x161513, a);
                    }
                    else
                    {
                        float z = Ease(q * 2f - 1f);
                        Add(EventSource.Plate, x, 0f, w, y);
                        Add(EventSource.Plate, x, y, w, y, dy: -.5f * y * (1f - z), sy: z);
                    }
                }
            }

            private void Stones(float p)
            {
                // Four columns on each of three courses plus a pair of half stones in the middle.
                float cw = _w / 4f;
                for (int row = 0; row < 3; row++)
                {
                    float y = _h * row / 3f, h = _h * (row + 1) / 3f - y;
                    for (int i = 0; i < (row == 1 ? 5 : 4); i++)
                    {
                        float start = cw * (row == 1 ? i - .5f : i);
                        float x = Math.Max(0f, start), w = Math.Min(_w, start + cw) - x;
                        float q = Unit((p - .04f - .29f * x / _w - .065f * row) / .52f);
                        float z = MathF.Abs(MathF.Cos(MathF.PI * EventSmooth(q)));
                        if (_calm) Add(EventSource.Plate, x, y, w, h, alpha: EventSmooth(q));
                        else if (q < .5f) Fill(x + .5f * w * (1f - z) + 1f, y + 1f, w * z - 2f, h - 2f,
                            ((i + row) % 3) switch { 0 => 0x2175ed, 1 => 0x053eae, _ => 0x34a4ee }, EventSmooth(q / .18f));
                        else Add(EventSource.Plate, x, y, w, h, sx: z, alpha: .4f + .6f * z);
                    }
                }
            }

            private void Ribbon(float p)
            {
                float q = EventSmooth(p * 1.19f), lead = _w * q, fade = 1f - EventSmooth(p);
                for (int i = 0; i < 8; i++)
                {
                    float x = _w * i / 8f, width = _w * (i + 1) / 8f - x;
                    if (x >= lead) break;
                    float z = Unit((lead - x) / width);
                    float wave = _calm ? 0f : .042f * _h * MathF.Sin(i * 2.13f - 10f * p) * fade *
                        (1f - Unit((lead - x) / (_w * .83f)));
                    Add(EventSource.Plate, x, 0f, width, _h, dx: -.5f * width * (1f - z), dy: wave, sx: z);
                }
                float a = Math.Min(p * 12f, (.9f - p) * 9f);
                Fill(lead - _w * .022f, .03f * _h, _w * .04f, .94f * _h, 0x920b26, a);
                Fill(lead - _w * .006f, .03f * _h, _w * .009f, .94f * _h, 0xff8791, a);
                if (_calm || q <= .1f) return;
                float fringe = MathF.Sin(MathF.PI * p);
                Fill(0f, .84f * _h, lead, 2f, 0xffffff, fringe);
                for (int i = 0; i < 5; i++)
                    Mark(lead * (i + .5f) / 5f, _h * .915f, Math.Min(_h * .22f, lead * .16f), _h * .17f, fringe);
            }

            private void Gates(float p)
            {
                float push = Ease((p - .32f) / .63f), q = EventSmooth(p / .36f), fly = EventSmooth((p - .3f) / .57f);
                Full(dy: .05f * _h * (1f - push), alpha: EventSmooth((p - .24f) / .5f));
                float a = EventSmooth(p * 6f) * (1f - push) * (_calm ? .58f : 1f);
                for (int i = 0; i < 2; i++)
                {
                    float edge = _w * .5f + (i == 0 ? -1f : 1f) * push * _w * .54f;
                    float x = i == 0 ? edge - _w * .5f : edge;
                    Fill(x, 0f, .5f * _w, _h, 0x00572f, a);
                    for (int j = 1; j <= 3; j++)
                        Fill(x, _h * .25f * j - 2f, _w * .5f, 4f, 0x18a959, a);
                    Fill(edge - .008f * _w, 0f, .016f * _w, _h, 0x7cff86, a);
                }
                float size = Math.Min(.97f * _h, .33f * _w) * (_calm ? .82f : .37f + .46f * q + .44f * fly);
                Mark(_w * .5f, _h * (.5f + .08f * (1f - q)), size, size, q * (1f - fly));
            }

            private void Silver(float p)
            {
                float roll = EventSmooth(p / .54f), turn = EventSmooth((p - .22f) / .74f);
                float z = Math.Max(.02f, MathF.Abs(MathF.Cos(MathF.PI * turn)));
                float d = Math.Min(.91f * _h, .24f * _w);
                float width = d + (_w - d) * Ease((p - .19f) / .55f);
                if (turn < .5f)
                {
                    float x = _calm ? .5f * _w : .5f * (d + roll * (_w - d));
                    float a = EventSmooth(p * 6f);
                    Fill(x - width * .5f, .5f * _h * (1f - z), width, _h * z, 0xc8d2de, a);
                    Fill(x - width * .5f, .5f * _h, width, .5f * _h * z, 0x95a4b5, a);
                    Mark(x, _h * .5f, d, d * z, a, _calm ? 0f : -275f * (1f - roll));
                }
                else
                {
                    Full(sy: z);
                    Fill(0f, _h * .5f - 1f, _w, 2f, 0xf3d27a, (.82f - turn) * 2.5f);
                }
            }

            private void Bowl(float p)
            {
                float level = EventSmooth(p / .91f);
                for (int i = 0; i < 12; i++)
                {
                    float y = i * _h / 12f, bottom = (i + 1) * _h / 12f;
                    float z = Unit((level - 1f + bottom / _h + .065f) * 8f);
                    Add(EventSource.Plate, 0f, y, _w, bottom - y, dy: (1f - z) * 4f, alpha: z);
                }
                float q = EventSmooth(p / .86f);
                Mark(_w * (1f - q), _h * (1f - q), 2f * _w, _h * (_calm ? .14f : .28f),
                    Math.Min(7f * p, (.9f - p) * 7f));
            }

            private void Teeth(float p)
            {
                float x = _w * (_sub ? .51f : _against ? .316f : .674f);
                float close = 1f - EventSmooth(p / .62f), u = Unit((p - .62f) / .29f);
                float bounce = _calm ? 0f : MathF.Sin(u * 2f * MathF.PI) * .055f * _h * (1f - u);
                float left = (x + .065f * _w) * close - bounce, right = (_w - x + .072f * _w) * close - bounce;
                for (int i = 0; i < 5; i++)
                {
                    float edge = x + (i % 2 == 0 ? 1f : -1f) * .056f * _h;
                    float y = _h * i / 5f, h = _h * (i + 1) / 5f - y;
                    Add(EventSource.Plate, 0f, y, edge, h, dx: -left);
                    Add(EventSource.Plate, edge, y, _w - edge, h, dx: right);
                    if (!_calm && close == 0f)
                        Fill(edge - 3f, y, 6f, h, 0xffffff, 1f - u);
                }
            }

            private void Current(float p)
            {
                float remaining = 1f - Ease((p - .12f) / .83f);
                Full(dx: -_w * remaining * (_calm ? .1f : .7f), dy: _h * remaining * .075f,
                    alpha: EventSmooth((p - .14f) / .54f));
                // A single tricolour crest crosses the middle as the plate comes in.
                float q = EventSmooth(p);
                Mark(_w * (-.58f + 2.16f * q), _h * (.5f - .14f * MathF.Sin(2f * MathF.PI * p)),
                    1.08f * _w, (_calm ? .27f : .63f) * _h, MathF.Sin(MathF.PI * p) * 1.35f);
            }

            private void Blinds(float p)
            {
                // Fewer slats than the canvas mockup. Each turns from gold to the actual still.
                for (int i = 0; i < 15; i++)
                {
                    float x = _w * i / 15f, width = _w * (i + 1) / 15f - x;
                    float t = Unit((p - Math.Abs(i - 7) * .05f) / .635f);
                    float angle = MathF.PI * EventSmooth(t);
                    if (t < .5f)
                    {
                        float d = width * .8f * MathF.Sin(angle * 2f);
                        Fill(x + .5f * (width - d), 0f, d, _h, i % 2 == 0 ? 0xf7d892 : 0xc9a160, _calm ? .45f : 1f);
                    }
                    else
                    {
                        float z = -MathF.Cos(angle);
                        Add(EventSource.Plate, x, 0f, width, _h, sx: z, alpha: .3f + z * .7f);
                    }
                }
            }
        }
    }
}
