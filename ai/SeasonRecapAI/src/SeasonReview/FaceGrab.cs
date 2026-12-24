using System;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UnityEngine;

namespace SeasonReview
{
    /// <summary>
    /// fm-face-v2: copies the face FM itself shows for a player no face pack has (its newgen portrait) out of FM's own portrait cache,
    /// once per player. Read only: it never asks FM to draw anything. Main thread, never in a match (the caller checks), one face a second
    /// at most, and nothing at all while no face is missing. PNG packing and the file run on a worker with plain bytes only.
    /// </summary>
    internal static class FaceGrab
    {
        private const int Size = 192;
        private static long _next, _nextFind;
        private static bool _off;
        private static int _logged, _copied;
        private static FM.UI.NewGenPortraitManager _manager;

        internal static bool Due()
        {
            if (_off || !FmFaces.Any) return false;
            long now = Environment.TickCount64;
            if (now < _next) return false;
            _next = now + 1000;
            return true;
        }

        internal static void Tick()
        {
            try
            {
                if (_manager == null)   // also true when FM destroyed it
                {
                    long now = Environment.TickCount64;
                    if (now < _nextFind) return;
                    _nextFind = now + 30000;
                    _manager = UnityEngine.Object.FindObjectOfType<FM.UI.NewGenPortraitManager>();
                    if (_manager == null) return;
                    Plugin.L.LogInfo("[fm-face] FM's portrait cache found");
                }
                var entries = _manager.m_entries;
                if (entries == null || entries.Count == 0) return;
                foreach (var pair in entries)
                {
                    string key = pair.Key;
                    bool person = PersonId(key, out uint id);
                    if (_logged < 12) { _logged++; Plugin.L.LogInfo("[fm-face] key '" + key + "' → " + (person ? id.ToString(CultureInfo.InvariantCulture) + (FmFaces.Wants(id) ? " (wanted)" : "") : "not a person")); }
                    if (!person || !FmFaces.Wants(id)) continue;
                    var entry = pair.Value;
                    if (entry == null || entry.IsGenerating) continue;
                    var texture = entry.PortraitTexture;
                    if (texture == null) continue;
                    string folder = FmFaces.Folder;
                    if (folder == null) return;
                    FmFaces.Taken(id);
                    var rows = Copy(texture);
                    if (rows == null) return;
                    if (++_copied <= 3 || _copied % 50 == 0) Plugin.L.LogInfo("[fm-face] " + _copied + " kept, last " + id + " (" + texture.width + "x" + texture.height + ")");
                    Task.Run(() => { var png = ArtworkPixels.Png(rows, Size, Size); if (png != null) FmFaces.Save(folder, id, png); });
                    return;   // one a second
                }
            }
            catch (Exception e)
            {
                _off = true;   // another FM build: the shirts stay, the rest goes on
                Plugin.L.LogWarning("[fm-face] off: " + e.GetType().Name + ": " + e.Message);
            }
        }

        /// <summary>'2002134493', 'r-2002134493' or a path that ends in one of them ('…/person/r-2002134493/portrait').</summary>
        internal static bool PersonId(string key, out uint id)
        {
            id = 0;
            if (string.IsNullOrEmpty(key)) return false;
            var parts = key.Split('/');
            for (int i = parts.Length - 1; i >= 0; i--)
            {
                var part = parts[i].StartsWith("r-", StringComparison.OrdinalIgnoreCase) ? parts[i].Substring(2) : parts[i];
                if (uint.TryParse(part, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0) return true;
            }
            return false;
        }

        /// <summary>FM's texture as Size×Size RGBA, top row first (through the GPU: it need not be readable).</summary>
        private static byte[] Copy(Texture source)
        {
            RenderTexture rt = null, previous = RenderTexture.active;
            Texture2D cpu = null;
            try
            {
                rt = RenderTexture.GetTemporary(Size, Size, 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB);
                Graphics.Blit(source, rt);
                RenderTexture.active = rt;
                cpu = new Texture2D(Size, Size, TextureFormat.RGBA32, false);
                cpu.ReadPixels(new Rect(0, 0, Size, Size), 0, 0, false);
                var pixels = cpu.GetPixels32();
                if (pixels == null || pixels.Length < Size * Size) return null;
                var raw = new byte[Size * Size * 4];
                Marshal.Copy(IntPtr.Add(pixels.Pointer, 4 * IntPtr.Size), raw, 0, raw.Length);   // Il2Cpp array: 4 header words, then the bytes
                var rows = new byte[raw.Length];
                int stride = Size * 4, solid = 0;
                for (int y = 0; y < Size; y++) Buffer.BlockCopy(raw, (Size - 1 - y) * stride, rows, y * stride, stride);
                for (int i = 3; i < rows.Length; i += 4) if (rows[i] > 40) solid++;
                return solid > Size * Size / 10 ? rows : null;   // an empty picture is no face
            }
            finally
            {
                RenderTexture.active = previous;
                if (rt != null) RenderTexture.ReleaseTemporary(rt);
                if (cpu != null) UnityEngine.Object.Destroy(cpu);
            }
        }
    }
}
