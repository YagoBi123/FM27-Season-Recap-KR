using System;
using System.Globalization;
using System.IO;
using System.Text;

namespace SeasonReview
{
    // One immutable answer. No pooled memory crosses requests: a slow client can finish
    // writing safely even after the next publish/release has replaced the cache.
    internal sealed class LivePacket
    {
        internal readonly byte[][] Blocks;
        internal readonly int Length;
        private string _text;

        internal LivePacket(params byte[][] blocks)
        {
            Blocks = blocks;
            foreach (var part in blocks) Length = checked(Length + part.Length);
        }

        internal void WriteTo(Stream stream)
        {
            foreach (var part in Blocks)
                for (int i = 0; i < part.Length; i += 65536)
                    stream.Write(part, i, Math.Min(65536, part.Length - i));
        }

        // Only non-HTTP consumers need a joined string. Every block is complete UTF-8.
        internal string Text()
        {
            lock (this)
            {
                if (_text != null) return _text;
                int length = 0;
                foreach (var b in Blocks) length += Encoding.UTF8.GetCharCount(b);
                return _text = string.Create(length, Blocks, static (dst, blocks) =>
                {
                    foreach (var b in blocks) dst = dst.Slice(Encoding.UTF8.GetChars(b.AsSpan(), dst));
                });
            }
        }
    }

    // All inputs are immutable detached data. Version alone misses viz, break,
    // match expiry and date changes. Full answers keep their original base version.
    internal readonly record struct LiveParts(bool Partial, long Version, long FullVersion,
        string Base, string Stats, string Past, string Match, string Viz, string BreakViz, DateTime? Day, byte[] MatchUtf8 = null);

    // Two single-entry caches per server (full and ?m=1), never one per client.
    // Caches take their own locks: neither encoding nor socket I/O holds the publication lock.
    internal sealed class LiveWire
    {
        private static readonly byte[] MatchPrefix = Encoding.UTF8.GetBytes(",\"liveMatch\":");
        private static readonly byte[] Close = { (byte)'}' };
        private static readonly byte[] Empty = Array.Empty<byte>();
        private static readonly byte[] NullDay = Encoding.UTF8.GetBytes(",\"fmDay\":null}");
        private LiveParts _key;
        private LivePacket _last;
        private int _end;
        private readonly object _gate = new();

        internal LivePacket Get(in LiveParts p)
        {
            lock (_gate)
            {
                bool same = _last != null && _key.Partial == p.Partial;
                var old = _last?.Blocks;
                bool sameBase = same && (p.Partial
                    ? _key.Version == p.Version && _key.FullVersion == p.FullVersion
                    : ReferenceEquals(_key.Base, p.Base));
                bool stats = same && ReferenceEquals(_key.Stats, p.Stats);
                bool past = same && ReferenceEquals(_key.Past, p.Past);
                bool match = same && ReferenceEquals(_key.Match, p.Match) && ReferenceEquals(_key.MatchUtf8, p.MatchUtf8);
                bool viz = same && ReferenceEquals(_key.Viz, p.Viz);
                bool ht = same && ReferenceEquals(_key.BreakViz, p.BreakViz);
                bool day = same && _key.Day == p.Day;
                if (sameBase && stats && past && match && viz && ht && day) return _last;

                // Bare / malformed bases pass through verbatim, as in the original string path.
                int end = p.Partial ? -1 : sameBase ? _end : p.Base.LastIndexOf('}');
                bool bare = !p.Partial && (end <= 0 || (p.Stats == null && p.Past == null &&
                    p.Match == null && p.MatchUtf8 == null && p.Viz == null && p.BreakViz == null && p.Day == null));
                LivePacket next;
                if (bare)
                    next = sameBase && old.Length == 1 ? _last : new LivePacket(Encoding.UTF8.GetBytes(p.Base));
                else
                {
                    bool reuse = same && old.Length == 8;
                    next = new LivePacket(
                        reuse && sameBase ? old[0] : p.Partial
                            ? Encoding.UTF8.GetBytes("{\"version\":" + p.Version.ToString(CultureInfo.InvariantCulture)
                                + ",\"fv\":" + p.FullVersion.ToString(CultureInfo.InvariantCulture))
                            : Encode("", p.Base.AsSpan(0, end)),
                        reuse && stats ? old[1] : Field(",\"stats\":", p.Stats, false),
                        reuse && past ? old[2] : Field(",\"past\":", p.Past, false),
                        p.MatchUtf8 != null ? MatchPrefix : reuse && match ? old[3] : Field(",\"liveMatch\":", p.Match, p.Partial),
                        p.MatchUtf8 ?? Empty,
                        reuse && viz ? old[5] : Field(",\"vizFm\":", p.Viz, p.Partial),
                        reuse && ht ? old[6] : Field(",\"vizHt\":", p.BreakViz, p.Partial),
                        reuse && day ? old[7] : p.Day is DateTime d
                            ? Encoding.UTF8.GetBytes(",\"fmDay\":\"" + d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "\"}")
                            : p.Partial ? NullDay : Close);
                }

                _end = end;
                _key = p;
                return _last = next;
            }
        }

        private static byte[] Field(string name, string value, bool required) =>
            !required && value == null ? Empty : Encode(name, (value ?? "null").AsSpan());

        private static byte[] Encode(string asciiPrefix, ReadOnlySpan<char> value)
        {
            var bytes = new byte[checked(asciiPrefix.Length + Encoding.UTF8.GetByteCount(value))];
            Encoding.ASCII.GetBytes(asciiPrefix.AsSpan(), bytes.AsSpan());
            Encoding.UTF8.GetBytes(value, bytes.AsSpan(asciiPrefix.Length));
            return bytes;
        }
    }
}
