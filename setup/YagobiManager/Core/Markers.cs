using System;
using System.Globalization;
using System.Text.RegularExpressions;

namespace YagobiManager.Core
{
    /// <summary>One line the edition's install.ps1 wrote, read for the progress screen.</summary>
    public sealed class Marker
    {
        public string Kind;      // "step", "wait", "fail", "percent" or "text"
        public string Name;      // step/wait name; fail message
        public double Percent;   // for "percent"
        public string Text;      // the line as it was
    }

    /// <summary>
    /// install.ps1 started with -Quiet writes "@@step build", "@@wait game", "@@wait-end", "@@fail ..." lines
    /// beside its usual Korean text. curl's progress bar (when it downloads the loader or the build tools)
    /// is "###  45.2%" on the error stream.
    /// </summary>
    public static class Markers
    {
        private static readonly Regex Percent = new Regex(@"(\d{1,3}(?:[.,]\d)?)\s*%");

        public static Marker Read(string line)
        {
            var m = new Marker { Kind = "text", Text = line ?? "" };
            if (line == null) return m;
            string t = line.Trim();
            if (t.StartsWith("@@"))
            {
                string body = t.Substring(2).Trim();
                int sp = body.IndexOf(' ');
                string head = sp < 0 ? body : body.Substring(0, sp);
                string rest = sp < 0 ? "" : body.Substring(sp + 1).Trim();
                switch (head)
                {
                    case "step": m.Kind = "step"; m.Name = rest; return m;
                    case "wait": m.Kind = "wait"; m.Name = rest; return m;
                    case "wait-end": m.Kind = "wait"; m.Name = "end"; return m;
                    case "fail": m.Kind = "fail"; m.Name = rest; return m;
                }
                return m;
            }
            if (t.StartsWith("#") || t.Length > 0 && t.Length < 120 && t.EndsWith("%"))
            {
                var all = Percent.Matches(t);
                if (all.Count > 0)
                {
                    double p;
                    if (double.TryParse(all[all.Count - 1].Groups[1].Value.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out p) && p >= 0 && p <= 100)
                    {
                        m.Kind = "percent";
                        m.Percent = p;
                    }
                }
            }
            return m;
        }
    }
}
