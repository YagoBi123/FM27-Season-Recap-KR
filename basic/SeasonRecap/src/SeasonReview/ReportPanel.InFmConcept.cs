using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // ovt-v1 (jacob 12-22 "모든 오버레이" · picked all five): the concept themes inside FM.
    // 잉글랜드 중계, 유럽 대항전 중계, 축구 게임 카드 (ovt-v4, jacob 12-24), 엠블럼, 먹과 한지, 깔끔 화이트, 데이터 분석실, 노선도 (ovt-v3, jacob 12-24) and
    // 만화 한 컷, 오락실 대전, 출발 안내판, 나전칠기, 유니폼, 네온 골목, 분식집 메뉴판, 영수증, 70년대 포스터. The player board is dressed with its own header picture,
    // frame, fitness meter and rating chip; the other in-FM pieces take the palette. Pixels come from ConceptArt.
    internal readonly partial struct InFmLook
    {
        // id, bg, head, cell, line, text, dim, muted, accent, assist, warning, radius, light
        private static readonly InFmLook Manga = new("manga", 0xffffff, 0xd81a28, 0xf1f2f4, 0x111111,
            0x111111, 0x3a3a3a, 0x565656, 0xd01525, 0x1257b8, 0xb80f1e, 0f, true);
        private static readonly InFmLook Arcade = new("arcade", 0x0e0d40, 0x1f1e86, 0x1b1962, 0x34329c,
            0xffffff, 0xcac8ff, 0xaaa7f2, 0xffe24a, 0x2ee6ff, 0xff7fb0, 0f, false);
        private static readonly InFmLook Depart = new("depart", 0x1a1d21, 0xffc61a, 0x25292e, 0x33383f,
            0xffffff, 0xccd1d8, 0xa9b0ba, 0xffc61a, 0x9ad4ff, 0xff9d8e, 5f, false);
        private static readonly InFmLook Najeon = new("najeon", 0x1b0e0d, 0x3a1613, 0x2a1a15, 0x5f4726,
            0xf8efdc, 0xdcc9a3, 0xc3ae83, 0x8fe8d4, 0xe9cf8c, 0xff9f8e, 3f, false);
        private static readonly InFmLook Alley = new("alley", 0x17111f, 0x1d1526, 0x241a30, 0x4b3d5c,
            0xf6f0ff, 0xcfc3df, 0xb3a5c6, 0xff7fbc, 0x8be8ff, 0xff9d9d, 8f, false);
        private static readonly InFmLook Snack = new("snack", 0xfbfaf4, 0xc3170f, 0xf1eee2, 0xc4c0b4,
            0x1b1b1b, 0x4c4a43, 0x5c594f, 0xb8140c, 0x1d4fa8, 0x9c1009, 4f, true);
        private static readonly InFmLook Bill = new("bill", 0xf4f1e8, 0xf4f1e8, 0xe6e1d5, 0xa8a294,
            0x161616, 0x4a473f, 0x5f5b52, 0x161616, 0x55514a, 0xb01218, 0f, true);
        private static readonly InFmLook Groovy = new("groovy", 0xfff1cf, 0x4a1d0c, 0xf7dc9f, 0xdfc48a,
            0x4a1d0c, 0x6e3d26, 0x7a4a30, 0xa3350c, 0x17605c, 0xa01c10, 10f, true);
        private static readonly InFmLook Hanji = new("hanji", 0xefe6d2, 0xefe6d2, 0xe4d9c0, 0xc3b594,
            0x17130f, 0x554b3e, 0x5f5546, 0xa3201a, 0x17130f, 0xa3201a, 2f, true);
        private static readonly InFmLook Pure = new("pure", 0xf5f5f7, 0xffffff, 0xffffff, 0xd9dde5,
            0x1d1d1f, 0x5c5c61, 0x5c5c61, 0x0060cc, 0x1d1d1f, 0xb3261e, 18f, true);
        private static readonly InFmLook Dlab = new("dlab", 0x1c0e2f, 0x1c0e2f, 0x2a163f, 0x4a2f6e,
            0xffffff, 0xd6c8ea, 0xbfaed8, 0xff6fa8, 0xd6c8ea, 0xffb07a, 0f, false);
        private static readonly InFmLook Metro = new("metro", 0xffffff, 0x1f4fd8, 0xeef1f6, 0xc4cad4,
            0x14161a, 0x4b515a, 0x4b515a, 0x1f4fd8, 0x00794a, 0xb5300f, 4f, true);
        private static readonly InFmLook Nova = new("nova", 0x07077c, 0x0b0aa8, 0x0d12a0, 0x2f45e0,
            0xffffff, 0xdfe4ff, 0xc3ccff, 0x4fe0e8, 0xc9b8ff, 0xffa8bc, 0f, false);
        private static readonly InFmLook Fcut = new("fcut", 0x12141c, 0x12141c, 0x1e2230, 0x31364a,
            0xffffff, 0xd6dbe6, 0xb4bccb, 0x1fe06c, 0x35d5ff, 0xff9aa6, 0f, false);
        private static InFmLook IsleOf(int club) => new("isle", 0xffffff, club, 0xf3eef4, 0xd8ccda,
            0x37003c, 0x5c3a62, 0x5c3a62, 0xb3135f, 0x37003c, 0xb3261e, 8f, true);
        private static int Tint(int a, int b, double t) => ConceptArt.Mix(a, b, t);
        // 엠블럼: Head keeps the club colour as it came, which is how a change of club is seen.
        private static InFmLook CrstOf(int club)
        {
            bool pale = ConceptArt.Pale(club); int bg = ConceptArt.Badge(club), ink = pale ? 0x15171c : 0xffffff, gold = pale ? 0x15171c : 0xffe08a;
            return new("crst", bg, club, pale ? Tint(bg, 0xffffff, .3) : Tint(bg, 0, .22), Tint(bg, ink, .28), ink, Tint(bg, ink, .86), Tint(bg, ink, .8), gold, Tint(bg, ink, .86), pale ? 0xa11b22 : 0xffc9b8, 4f, pale);
        }
        private static InFmLook JerseyOf(int club)
        {
            int cloth = ConceptArt.Cloth(club);
            return new("jersey", 0xfbf4e6, club, 0xf3e8cf, 0xd9c79f, 0x2a1a16, 0x59463a, 0x66523f, cloth, 0x3b4a5e, 0xa11b22, 6f, true);
        }

        internal static InFmLook ConceptById(string id, int club) => id switch
        {
            "manga" => Manga, "arcade" => Arcade, "depart" => Depart, "najeon" => Najeon,
            "alley" => Alley, "snack" => Snack, "bill" => Bill, "groovy" => Groovy,
            "crst" => CrstOf(club), "hanji" => Hanji, "pure" => Pure, "dlab" => Dlab, "metro" => Metro,
            "isle" => IsleOf(club), "nova" => Nova, "fcut" => Fcut, _ when CompArt.Of(id) is { } k => new(id, k.Bg, k.Head, k.Cell, k.Line, k.Ink, k.Soft, k.Dim, k.Hot, k.Mark, k.Bad, k.Round, k.Light), _ => JerseyOf(club)
        };

        internal bool Concept => ConceptArt.Known(Id);
        private static int Pack(Color c) => (int)(c.r * 255f + .5f) << 16 | (int)(c.g * 255f + .5f) << 8 | (int)(c.b * 255f + .5f);
        internal static int Rgb(Color c) => Pack(c);
        private Color ConceptHeadText => Id switch
        {
            "depart" => Hex(0x15171a), "arcade" => Accent,
            "jersey" => ConceptArt.Lum(Pack(Head)) > ConceptArt.PaleClub ? Text : Hex(0xfff6e4),
            "alley" => Hex(0xffe3f0), "bill" or "crst" or "hanji" or "pure" => Text, "groovy" => Hex(0xffe2a0), "dlab" or "metro" or "nova" or "fcut" => Color.white, "isle" => ConceptArt.Pale(Pack(Head)) ? Text : Color.white, _ when CompArt.Of(Id) is { } k => Hex(k.Tag), _ => Hex(0xfff8ee)
        };
        // A full and a tiring meter. Both stand on Track.
        internal Color Fit => Id switch
        {
            "manga" => Hex(0x1f9140), "arcade" => Hex(0x5dff8a), "depart" => Hex(0xf4f5f7), "najeon" => Hex(0x8fe8d4),
            "alley" => Hex(0x4fdcff), "snack" => Hex(0x1f8a4c), "bill" => Text, "groovy" => Hex(0x1f6f6b),
            "crst" => Text, "hanji" => Text, "pure" => Hex(0x0a6fe0), "dlab" => Hex(0xf7478f), "metro" => Hex(0x1f4fd8), "isle" => Text, "nova" => Hex(0x38d6ff), "fcut" => Hex(0x1fe06c), _ when CompArt.Of(Id) is { } k => Hex(k.Hot), _ => Hex(0x2f8a4e)
        };
        internal Color Tiring => Id switch
        {
            "manga" => Hex(0xe6202e), "arcade" => Hex(0xff5c9e), "depart" => Hex(0xff8a78), "najeon" => Hex(0xff8f7d),
            "alley" => Hex(0xff7a8e), "snack" => Hex(0xc3170f), "bill" => Hex(0xc4161c), "groovy" => Hex(0xc2330f),
            "crst" => Light ? Hex(0xa11b22) : Hex(0xffb09c), "hanji" => Hex(0xb3261e), "pure" => Hex(0xd1372b), "dlab" => Hex(0xffb07a), "metro" => Hex(0xe2542b), "isle" => Hex(0xe0003c), "nova" => Hex(0xff5f9a), "fcut" => Hex(0xff5a6e), _ when CompArt.Of(Id) is { } k => Hex(k.Bad), _ => Hex(0xc02a33)
        };
        internal Color TiredRow => Id switch
        {
            "manga" => Hex(0xffe3e1), "arcade" => Hex(0x4a1245), "depart" => Hex(0x3a2422), "najeon" => Hex(0x4c1613),
            "alley" => Hex(0x46172c), "snack" => Hex(0xffd9d0), "bill" => Hex(0xf7ded4), "groovy" => Hex(0xffcfb8),
            "crst" => Hex(Light ? Tint(Pack(Bg), 0xa11b22, .25) : Tint(Pack(Bg), 0, .4)), "hanji" => Hex(0xe8c9b4), "pure" => Hex(0xfbe0dc), "dlab" => Hex(0x4a2338), "metro" => Hex(0xfde0d6), "isle" => Hex(0xffdfe4), "nova" => Hex(0x3a1070), "fcut" => Hex(0x43202a), _ when CompArt.Of(Id) is { } k => Hex(Tint(k.Bg, k.Bad, k.Light ? .16 : .28)), _ => Hex(0xf6d3cd)
        };
    }

    internal sealed partial class ReportPanel
    {
        private InFmLook _jerseyLook;
        private int _jerseyClub = -1;
        private string _jerseyId = "";

        private InFmLook ConceptLook(string id)
        {
            if (!ConceptArt.OfClub(id)) return InFmLook.ConceptById(id, 0);
            int club = InFmLook.Rgb(Set51.Club(Pc(154, 20, 44)));
            if (club != _jerseyClub || id != _jerseyId) { _jerseyClub = club; _jerseyId = id; _jerseyLook = InFmLook.ConceptById(id, club); }
            return _jerseyLook;
        }

        private static bool P4Meter => true;   // pp-why-v1: a bar and the per cent in every look; the ring stays on the 포메이션 tab

        // FM hands over the club colour a little after the board is built.
        private void ConceptClub(Pp4View v)
        {
            if (!ConceptArt.OfClub(_ppLook.Id)) return;
            var look = ConceptLook(_ppLook.Id);
            if (look.Head == _ppLook.Head) return;
            _ppLook = look;
            foreach (var (box, stock, role) in v.Colours) P4Paint(box, stock, role, false);
            P4Border(_ppBoard, 2 * v.Unit, look.Rim);
            foreach (var r in v.Rows)
                if (r != null) { P4RowSkin(r); P4RowColour(r); P4Rate(r.Tile); }
            foreach (var tile in v.Top) if (tile != null) P4Rate(tile);
        }

        // Two pictures at most, made when the look or the shirt changes and dropped with the board.
        private void ConceptDress(Pp4View v)
        {
            var look = _ppLook;
            string key = look.Concept ? look.Id + (ConceptArt.OfClub(look.Id) ? InFmLook.Rgb(look.Head).ToString() : "") : null;
            if (v.ConceptKey != key)
            {
                v.ConceptKey = key;
                Texture2D head = null, body = null;
                if (key != null)
                {
                    try
                    {
                        head = RegisterPpUiTex(ConceptArt.HeadW, ConceptArt.HeadH, ConceptArt.Header(look.Id, InFmLook.Rgb(look.Head)));
                        var sheet = ConceptArt.Body(look.Id);
                        if (sheet != null) body = RegisterPpUiTex(ConceptArt.BodyW, ConceptArt.BodyH, sheet);
                    }
                    catch (Exception e) { Plugin.L.LogInfo("[pp-concept] flat colours: " + e.GetBaseException().Message); }
                }
                ConceptPicture(_ppHeaderBand, head);
                ConceptPicture(_ppBoard, body);
                ConceptDrop(v.ConceptHead); ConceptDrop(v.ConceptBody);
                v.ConceptHead = head; v.ConceptBody = body;
                v.ConceptFrame?.RemoveFromHierarchy();
                v.ConceptFrame = null;
                if (look.Id is "arcade" or "najeon" or "jersey" or "alley") v.ConceptFrame = ConceptFrame(look, v.Unit);
            }
            if (v.ConceptFrame != null && _ppBoard[_ppBoard.childCount - 1] != v.ConceptFrame) _ppBoard.Add(v.ConceptFrame);
        }

        private static void ConceptPicture(VisualElement box, Texture2D texture)
        {
            if (texture != null) SetPicture(box, texture);
            else Try(() => box.style.backgroundImage = new StyleBackground(StyleKeyword.None));
        }

        private void ConceptDrop(Texture2D texture)
        {
            if (texture == null) return;
            _ppUiTextures.Remove(texture);
            try { UnityEngine.Object.Destroy(texture); } catch (Exception) { }
        }

        // An inner line that never takes a click: a second cabinet edge, a gold line with corners, a sewn hem.
        private static VisualElement ConceptFrame(InFmLook look, float u)
        {
            var frame = new VisualElement { pickingMode = PickingMode.Ignore };
            var s = frame.style;
            s.position = Position.Absolute;
            float inset = (look.Id is "arcade" or "alley" ? 1f : 2f) * u;
            s.left = inset; s.right = inset; s.top = inset; s.bottom = inset;
            if (look.Id == "arcade") { P4Border(frame, 2 * u, P4Rgb(0x4b49d8)); return frame; }
            if (look.Id == "alley") { P4Border(frame, u, P4Rgb(0x8c2a5c)); Round(frame, 6 * u); return frame; }
            if (look.Id == "jersey")
            {
                for (int side = 0; side < 2; side++)
                    for (int i = 0; i < 40; i++)
                    {
                        var stitch = P4Box(frame, 6 * u);
                        stitch.style.position = Position.Absolute;
                        stitch.style.width = 1.5f * u;
                        stitch.style.top = (P4BandH + 6 + i * 11) * u;
                        if (side == 0) stitch.style.left = 0f; else stitch.style.right = 0f;
                        stitch.style.backgroundColor = new StyleColor(P4Rgb(0xb79a5e));
                    }
                s.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                return frame;
            }
            P4Border(frame, u, new Color(.91f, .81f, .55f, .55f));
            for (int c = 0; c < 4; c++)
            {
                var corner = P4Box(frame, 11 * u);
                var t = corner.style;
                t.position = Position.Absolute; t.width = 11 * u;
                bool right = (c & 1) != 0, low = c > 1;
                if (right) t.right = 2 * u; else t.left = 2 * u;
                if (low) t.bottom = 2 * u; else t.top = 2 * u;
                var gold = new StyleColor(P4Rgb(0xe9cf8c));
                if (right) { t.borderRightWidth = 1.5f * u; t.borderRightColor = gold; } else { t.borderLeftWidth = 1.5f * u; t.borderLeftColor = gold; }
                if (low) { t.borderBottomWidth = 1.5f * u; t.borderBottomColor = gold; } else { t.borderTopWidth = 1.5f * u; t.borderTopColor = gold; }
            }
            return frame;
        }

        // tier: 4 best, 3 good, 2 ordinary, 1 poor, 0 no rating yet.
        private void ConceptRating(byte tier, out Color bg, out Color fg)
        {
            var look = _ppLook;
            if (tier == 0) { bg = Color.clear; fg = look.Dim; return; }
            int back, ink;
            switch (look.Id)
            {
                case "manga": (back, ink) = tier switch { 4 => (0x1257b8, 0xffffff), 3 => (0x63cf79, 0x111111), 2 => (0xffffff, 0x111111), _ => (0xffb0aa, 0x111111) }; break;
                case "depart": (back, ink) = tier switch { 4 => (0xffc61a, 0x15171a), 3 => (0xf4f5f7, 0x15171a), 2 => (0x4a4f57, 0xffffff), _ => (0x4a4f57, 0xffc0b6) }; break;
                case "najeon": (back, ink) = tier switch { 4 => (0xbfeee6, 0x0a2420), 3 => (0x1f6b66, 0xffffff), 2 => (0x4a3a26, 0xf8efdc), _ => (0x8a221c, 0xffffff) }; break;
                case "alley": (back, ink) = tier switch { 4 => (0xffd95e, 0x1a1206), 3 => (0x4fdcff, 0x0b1a22), 2 => (0x3a2e48, 0xffffff), _ => (0x7a2340, 0xffffff) }; break;
                case "snack": (back, ink) = tier switch { 4 => (0x1d4fa8, 0xffffff), 3 => (0x1f7a43, 0xffffff), 2 => (0xe4e0d3, 0x1b1b1b), _ => (0xc3170f, 0xffffff) }; break;
                case "bill": (back, ink) = tier switch { 4 => (0x161616, 0xffffff), 3 => (0x55514a, 0xffffff), 2 => (0xd9d3c4, 0x161616), _ => (0xc4161c, 0xffffff) }; break;
                case "groovy": (back, ink) = tier switch { 4 => (0x4a1d0c, 0xffd98a), 3 => (0x1f6f6b, 0xffffff), 2 => (0xecd7a4, 0x4a1d0c), _ => (0xb83c10, 0xffffff) }; break;
                case "crst":
                    int plate = InFmLook.Rgb(look.Bg);
                    (back, ink) = look.Light ? tier switch { 4 => (0x15171c, 0xffffff), 3 => (0x3d434e, 0xffffff), 2 => (0xffffff, 0x15171c), _ => (0xa11b22, 0xffffff) }
                        : tier switch { 4 => (0xffe08a, 0x1a1f2c), 3 => (0xffffff, 0x1a1f2c), 2 => (ConceptArt.Mix(plate, 0, .45), 0xffffff), _ => (0xa5202b, 0xffffff) };
                    break;
                case "hanji": (back, ink) = tier switch { 4 => (0xb3261e, 0xfff4e2), 3 => (0x17130f, 0xffffff), 2 => (0xd8ccb2, 0x17130f), _ => (0x6a5f50, 0xffffff) }; break;
                case "pure": (back, ink) = tier switch { 4 => (0x0060cc, 0xffffff), 3 => (0xcfe2fa, 0x0b3a78), 2 => (0xe4e7ed, 0x1d1d1f), _ => (0xc4261c, 0xffffff) }; break;
                case "dlab": (back, ink) = tier switch { 4 => (0xf7478f, 0x1c0e2f), 3 => (0x9c2f74, 0xffffff), 2 => (0x3d2460, 0xffffff), _ => (0xffb07a, 0x2a1206) }; break;
                case "metro": (back, ink) = tier switch { 4 => (0x1f4fd8, 0xffffff), 3 => (0x00794a, 0xffffff), 2 => (0xdde1e8, 0x14161a), _ => (0xb5300f, 0xffffff) }; break;
                case "isle": (back, ink) = tier switch { 4 => (0xe4ff1a, 0x37003c), 3 => (0x37003c, 0xffffff), 2 => (0xe6dde8, 0x37003c), _ => (0xc2134f, 0xffffff) }; break;
                case "nova": (back, ink) = tier switch { 4 => (0xffffff, 0x0a0a7a), 3 => (0x4fe0e8, 0x05024a), 2 => (0x1a2fe0, 0xffffff), _ => (0xff5f9a, 0x2a0014) }; break;
                case "fcut": (back, ink) = tier switch { 4 => (0xffcf12, 0x17130a), 3 => (0x1fe06c, 0x07150c), 2 => (0x3a4056, 0xffffff), _ => (0xff5a6e, 0x2a0508) }; break;
                case "arcade":
                    bg = Color.clear;
                    fg = P4Rgb(tier switch { 4 => 0xffe24a, 3 => 0x5dff8a, 2 => 0xffffff, _ => 0xff7fb0 });
                    return;
                case var id when CompArt.Of(id) is { } k: (back, ink) = tier switch { 4 => (k.Fill, k.FillInk), 3 => k.Light ? (k.Low, 0xffffff) : (k.Hot, k.Low), 2 => (k.Track, k.Ink), _ => (k.Bad, k.Light ? 0xffffff : k.Low) }; break;
                default:
                    int cloth = InFmLook.Rgb(look.Accent);
                    (back, ink) = tier switch { 4 => (ConceptArt.Mix(cloth, 0x120608, .45), 0xffe08a), 3 => (cloth, 0xffffff), 2 => (0xe6d9b8, 0x2a1a16), _ => (0x5a5046, 0xffffff) };
                    break;
            }
            bg = P4Rgb(back); fg = P4Rgb(ink);
        }

        // The split of a flap across the rating, departure board only.
        private void ConceptChip(Pp4Tile tile)
        {
            bool flap = _ppLook.Id == "depart" && tile.TableRow;
            if (flap && tile.Seam == null)
            {
                var seam = tile.Seam = P4Box(tile.Rating, Mathf.Max(1f, _pp4.Unit));
                seam.style.position = Position.Absolute;
                seam.style.left = 0f; seam.style.right = 0f;
                seam.style.top = new StyleLength(Length.Percent(50));
                seam.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, .2f));
            }
            if (tile.Seam != null) P4Show(tile.Seam, flap);
        }

        private void ConceptMeter(Pp4Row r, int cond)
        {
            var look = _ppLook;
            float u = _pp4.Unit;
            if (r.GroundFitness == null || r.MeterStyle != look.Id)
            {
                r.GroundFitness?.RemoveFromHierarchy();
                r.MeterStyle = look.Id; r.MeterBead = null; r.MeterCells = null; r.GroundFill = null;
                var cell = r.GroundFitness = P4Box(r.FitnessSlot);
                cell.style.width = 40 * u;
                r.GroundNumber = P4Text(cell, "", 14, look.Text, true, true);
                if (look.Id is "arcade" or "depart" or "snack" or "bill")
                {
                    var bar = P4Box(cell, 7 * u, true);
                    r.MeterCells = new VisualElement[8];
                    for (int i = 0; i < 8; i++)
                    {
                        var c = r.MeterCells[i] = P4Box(bar, 7 * u);
                        c.style.width = 4 * u;
                        c.style.marginRight = (i < 7 ? 1 : 0) * u;
                        if (look.Id is "depart" or "snack") Round(c, (look.Id == "snack" ? 2 : 1) * u);
                    }
                }
                else
                {
                    float h = look.Id == "najeon" ? 2 : 8;
                    var lane = P4Box(cell, h * u);
                    lane.style.backgroundColor = new StyleColor(look.Track);
                    if (look.Id == "najeon") lane.style.marginTop = 3 * u;
                    if (look.Id == "manga") P4Border(lane, 2 * u, look.Text);
                    if (look.Id is "jersey" or "alley" or "groovy" or "pure" or "metro") { Round(lane, (look.Id == "jersey" ? 3 : 4) * u); lane.style.overflow = _hidden; }
                    r.GroundFill = P4Box(lane);
                    r.GroundFill.style.height = new StyleLength(Length.Percent(100));
                    if (look.Id == "najeon")
                    {
                        var bead = r.MeterBead = P4Box(lane, 7 * u);
                        bead.style.position = Position.Absolute;
                        bead.style.width = 7 * u;
                        bead.style.top = -2.5f * u;
                        bead.style.marginLeft = -3.5f * u;
                        bead.style.backgroundColor = new StyleColor(P4Rgb(0xf4fbff));
                        Round(bead, 3.5f * u);
                    }
                }
            }
            bool known = cond is > 0 and <= 100;
            var cue = r.Tile.Cue;
            var ink = cue != P4Cue.None ? P4CueInk(cue) : r.Tired ? look.CancelEdge : look.Text;
            var fill = new StyleColor(cue == P4Cue.Low || r.Tired ? look.Tiring : look.Fit);
            r.GroundNumber.text = known ? ScoreText(cond) : "–";
            r.GroundNumber.style.color = new StyleColor(ink);
            if (r.MeterCells != null)
            {
                int on = known ? Mathf.Clamp(Mathf.RoundToInt(cond * .08f), 1, 8) : 0;
                var off = new StyleColor(look.Track);
                for (int i = 0; i < 8; i++) r.MeterCells[i].style.backgroundColor = i < on ? fill : off;
                return;
            }
            var share = new StyleLength(Length.Percent(known ? cond : 0));
            r.GroundFill.style.width = share;
            r.GroundFill.style.backgroundColor = fill;
            if (r.MeterBead == null) return;
            P4Show(r.MeterBead, known);
            r.MeterBead.style.left = share;
        }
    }
}
