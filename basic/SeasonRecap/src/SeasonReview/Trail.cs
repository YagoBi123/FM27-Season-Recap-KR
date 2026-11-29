using System;
using System.IO;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// A few lines about what the panel was doing, written to disk at once (not buffered like the
    /// BepInEx log). If the game ever closes suddenly, the last lines show the step it was on;
    /// the file of the previous session is kept as "-prev" when the game starts again.
    /// </summary>
    internal static class Trail
    {
        private static readonly object Gate = new object();
        private static string _file;
        private static int _lines;

        public static void Start()
        {
            try
            {
                _file = Path.Combine(BepInEx.Paths.BepInExRootPath, Plugin.Guid + ".trail.log");
                if (File.Exists(_file))
                    File.Copy(_file, Path.Combine(BepInEx.Paths.BepInExRootPath, Plugin.Guid + ".trail-prev.log"), true);
                File.WriteAllText(_file, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} start {Plugin.Name} {Plugin.Version}\n", new UTF8Encoding(false));
            }
            catch (Exception) { _file = null; }
        }

        public static void Mark(string step)
        {
            if (_file == null) return;
            try
            {
                lock (Gate)
                {
                    if (++_lines > 3000) return; // a long session: the start is enough
                    using var stream = new FileStream(_file, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
                    var bytes = Encoding.UTF8.GetBytes($"{DateTime.Now:HH:mm:ss.fff} {step}\n");
                    stream.Write(bytes, 0, bytes.Length);
                    stream.Flush(true);
                }
            }
            catch (Exception) { /* a diagnostic only */ }
        }
    }
}
