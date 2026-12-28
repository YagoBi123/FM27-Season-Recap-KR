using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    // cast-lawn-v1 (jacob 12-26 "A랑B랜덤으로나오게", B = 잔디에 그은 거리): capitals and figures painted on the grass. FM's own letters cannot be laid down, so these are lines.
    internal static class CastLawn
    {
        // A field of 4 by 6: every pair is a place, "," goes on, ";" starts another line. y = 0 is the foot.
        private const string Round = "10,01,05,16,36,45,41,30,10", Bow = "00,06,36,45,44,33,03";
        private static readonly Dictionary<char, string> Lines = new()
        {
            ['A'] = "00,26,40;12,32", ['B'] = Bow + ";33,42,41,30,00", ['C'] = "45,36,16,05,01,10,30,41", ['D'] = "00,06,26,44,42,20,00", ['E'] = "40,00,06,46;03,33", ['F'] = "00,06,46;03,33", ['G'] = "45,36,16,05,01,10,30,41,43,23",
            ['H'] = "00,06;40,46;03,43", ['I'] = "20,26", ['J'] = "01,10,20,31,36", ['K'] = "00,06;46,03,40", ['L'] = "06,00,40", ['M'] = "00,06,23,46,40", ['N'] = "00,06,40,46", ['O'] = Round, ['P'] = Bow, ['Q'] = Round + ";22,40",
            ['R'] = Bow + ";23,40", ['S'] = "45,36,16,05,04,13,33,42,41,30,10,01", ['T'] = "06,46;26,20", ['U'] = "06,01,10,30,41,46", ['V'] = "06,20,46", ['W'] = "06,10,23,30,46", ['X'] = "00,46;06,40", ['Y'] = "06,23,46;23,20", ['Z'] = "06,46,00,40",
            ['0'] = Round, ['1'] = "05,26,20", ['2'] = "05,16,36,45,44,00,40", ['3'] = "05,16,36,45,44,33,13;33,42,41,30,10,01", ['4'] = "30,36,02,42", ['5'] = "46,06,03,33,42,41,30,10,01", ['6'] = "45,36,16,05,01,10,30,41,42,33,03",
            ['7'] = "06,46,10", ['8'] = "13,04,05,16,36,45,44,33,13,02,01,10,30,41,42,33", ['9'] = "43,13,04,05,16,36,45,41,30,10,01", ['m'] = "00,04;03,14,23,20;23,34,43,40", ['-'] = "13,33", ['\''] = "26,24", ['.'] = "20,21", ['>'] = "03,43;25,43,21", [' '] = "",
        };

        /// <summary>The name in capitals without accents; null = it has letters that cannot be painted.</summary>
        internal static string Plain(string name)
        {
            var s = new StringBuilder();
            foreach (char c in (name ?? "").Trim().Normalize(NormalizationForm.FormD))
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
                string one = c switch { 'ø' or 'Ø' => "O", 'æ' or 'Æ' => "AE", 'œ' or 'Œ' => "OE", 'ß' => "SS", 'ł' or 'Ł' => "L", 'đ' or 'Đ' or 'ð' or 'Ð' => "D", 'ı' => "I", 'þ' or 'Þ' => "TH", '’' or '`' => "'", _ => char.ToUpperInvariant(c).ToString() };
                foreach (char d in one) if (Lines.ContainsKey(d) && d != '>') s.Append(d); else return null;
            }
            return s.Length > 0 ? s.ToString() : null;
        }

        private static float Step(char c) => c is 'I' or '\'' or '.' ? 3.2f : 5.6f;
        internal static double Long(string text, double size) { double w = 0; foreach (char c in text) w += Step(c); return Math.Max(0, w - 1.6) * size / 6; }

        /// <summary>Words lying on the grass round one place, along the side line of the pitch that runs across the picture, and upright for who looks at it. size: metres from foot to top. False = not in the picture.</summary>
        internal static bool Write(CastInk k, ICastEye eye, string text, double x, double y, double size, int rgb, float a)
        {
            if (!eye.Spot(x, y, 0, out float u, out float v) || !eye.Spot(x + 1, y, 0, out float ux, out float vx) || !eye.Spot(x, y + 1, 0, out float uy, out float vy)) return false;
            bool along = Math.Abs(ux - u) >= Math.Abs(uy - u); double right = (along ? ux - u : uy - u) >= 0 ? 1 : -1, up = (along ? vy - v : vx - v) <= 0 ? 1 : -1, scale = size / 6;
            float metre = Math.Max(4, (Math.Abs(along ? ux - u : uy - u) + Math.Abs(along ? vy - v : vx - v)) / 2), wide = Math.Max(1.6f, metre * (float)scale * 1.05f); double pen = -Long(text, size) / 2;
            foreach (char c in text)
            {
                float step = Step(c), shift = step < 4 ? 1.2f : 0;
                foreach (string line in Lines.TryGetValue(c, out string all) && all.Length > 0 ? all.Split(';') : Array.Empty<string>())
                {
                    k.Start();
                    for (int i = 0; i + 1 < line.Length; i += 3)
                    {
                        double across = (pen + (line[i] - '0' - shift) * scale) * right, high = (line[i + 1] - '0' - 3) * scale * up;
                        if (!eye.Spot(along ? x + across : x + high, along ? y + high : y + across, 0, out float pu, out float pv)) { k.Fill(0, 0f); return false; }
                        k.To(pu, pv);
                    }
                    k.Stroke(rgb, a, wide);
                }
                pen += step * scale;
            }
            return true;
        }

        /// <summary>From a place on the grass, one metre towards who looks at it: +1 or -1 along y (first) or along x.</summary>
        internal static (double X, double Y) Down(ICastEye eye, double x, double y)
        {
            if (!eye.Spot(x, y, 0, out float u, out float v) || !eye.Spot(x + 1, y, 0, out float ux, out float vx) || !eye.Spot(x, y + 1, 0, out float uy, out float vy)) return (0, 1);
            return Math.Abs(ux - u) >= Math.Abs(uy - u) ? (0, vy >= v ? 1 : -1) : (vx >= v ? 1 : -1, 0);
        }
    }
}
