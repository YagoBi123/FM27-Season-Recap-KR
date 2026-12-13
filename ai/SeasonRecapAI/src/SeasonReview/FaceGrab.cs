using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;

namespace SeasonReview
{
    /// <summary>
    /// fm-face-v1: faces FM made itself for players with no face-pack picture (its 3D newgen render, or the
    /// pre-generated photo it picked). FM keeps every finished face in FM.UI.NewGenPortraitManager's cache; this copies
    /// each one ONCE into %LOCALAPPDATA%\Yagobi\fmfaces\&lt;id&gt;.png so 야고비 can show it later (face packs still win).
    /// Read only: it never asks FM to draw a face and never sends FM anything. Main thread only (all FM/Unity calls),
    /// never during a match (the caller runs it only when the game is not busy), at most 2 faces per second.
    /// The file write runs on a background thread with plain bytes only.
    /// </summary>
    internal static class FaceGrab
    {
        internal const int Size = 128;            // saved picture size (FM's pre-generated faces are 128–256 px)
        private const int MaxFaces = 4000;        // ~25 KB each → ≤ ~100 MB worst case
        private const int PerTick = 2;
        private const int TickFrames = 60;        // about once a second
        private const int FindEveryTicks = 30;    // look for FM's portrait manager again at most every ~30 s

        internal static string Folder => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "fmfaces");

        private static int _frames, _ticks, _saved, _logged;
        private static bool _off, _started;
        private static FM.UI.NewGenPortraitManager _manager;
        private static readonly HashSet<string> Done = new(StringComparer.Ordinal);
        private static readonly List<string> Keys = new();

        public static void Tick()
        {
            if (_off || ++_frames % TickFrames != 0) return;
            if (Plugin.FmFaces?.Value == false) { _off = true; return; }
            try
            {
                if (!_started) Start();
                if (_off) return;
                if (_manager == null || _manager.WasCollected)
                {
                    _manager = null;
                    if (_ticks++ % FindEveryTicks != 0) return;
                    _manager = UnityEngine.Object.FindObjectOfType<FM.UI.NewGenPortraitManager>();
                    if (_manager == null) return;
                    Plugin.L.LogInfo("Yagobi fm faces: FM portrait cache found");
                }
                var entries = _manager.m_entries;
                if (entries == null || entries.Count == 0) return;

                Keys.Clear();
                foreach (var kv in entries)
                {
                    string key = kv.Key;
                    if (key != null && !Done.Contains(key)) Keys.Add(key);
                }
                int copied = 0;
                foreach (var key in Keys)
                {
                    if (copied >= PerTick || _saved >= MaxFaces) break;
                    if (!entries.TryGetValue(key, out var entry) || entry == null) continue;
                    if (entry.IsGenerating) continue;
                    var texture = entry.PortraitTexture;
                    if (texture == null) continue;
                    Done.Add(key);
                    if (_logged < 40)
                    {
                        _logged++;
                        string desc = "";
                        try { desc = entry.NewgenAppearanceDescription ?? ""; } catch (Exception) { }
                        Plugin.L.LogInfo("Yagobi fm faces: key '" + key + "' tex " + texture.width + "x" + texture.height + " " + texture.GetIl2CppType().Name
                            + " desc " + (desc.Length > 60 ? desc.Substring(0, 60) + "…" : desc));
                    }
                    string name = FileName(key);
                    if (name == null) continue;
                    string file = Path.Combine(Folder, name + ".png");
                    if (File.Exists(file)) continue;   // kept from an earlier session
                    byte[] rgba = Copy(texture, Size);
                    copied++;
                    if (rgba == null) continue;
                    _saved++;
                    Task.Run(() => Write(file, rgba, Size));
                }
            }
            catch (Exception e)
            {
                _off = true;   // a new FM build changed the cache: stop for this session, the rest of 야고비 goes on
                Plugin.L.LogWarning("Yagobi fm faces: off (" + e.GetType().Name + ": " + e.Message + ")");
            }
        }

        private static void Start()
        {
            _started = true;
            Directory.CreateDirectory(Folder);
            int n = 0;
            foreach (var _ in Directory.EnumerateFiles(Folder, "*.png")) n++;
            _saved = n;
            Plugin.L.LogInfo("Yagobi fm faces: on, " + n + " kept");
        }

        /// <summary>The person ID inside FM's cache key: the longest run of 4+ digits; else a safe file name of the key.</summary>
        internal static string FileName(string key)
        {
            string best = null;
            for (int i = 0; i < key.Length;)
            {
                if (!char.IsDigit(key[i])) { i++; continue; }
                int j = i; while (j < key.Length && char.IsDigit(key[j])) j++;
                if (j - i >= 4 && j - i <= 10 && (best == null || j - i > best.Length)) best = key.Substring(i, j - i);
                i = j;
            }
            if (best != null && uint.TryParse(best, out _)) return best;
            var b = new StringBuilder("k-");
            foreach (char c in key) b.Append(char.IsLetterOrDigit(c) ? c : '_');
            return b.Length > 80 ? b.ToString(0, 80) : b.ToString();
        }

        /// <summary>FM's texture → size×size RGBA rows, top row first. Works on textures that are not CPU-readable (GPU copy).</summary>
        private static byte[] Copy(Texture source, int size)
        {
            RenderTexture rt = null, previous = RenderTexture.active;
            Texture2D cpu = null;
            try
            {
                rt = RenderTexture.GetTemporary(size, size, 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB);
                Graphics.Blit(source, rt);
                RenderTexture.active = rt;
                cpu = new Texture2D(size, size, TextureFormat.RGBA32, false);
                cpu.ReadPixels(new Rect(0, 0, size, size), 0, 0, false);
                var pixels = cpu.GetPixels32();
                int n = size * size;
                if (pixels == null || pixels.Length < n) return null;
                var raw = new byte[n * 4];
                // Il2Cpp array: 4 pointer-sized header words, then the Color32 data (r, g, b, a bytes).
                Marshal.Copy(IntPtr.Add(pixels.Pointer, 4 * IntPtr.Size), raw, 0, raw.Length);
                // Unity rows are bottom first; PNG rows are top first.
                var rows = new byte[raw.Length];
                int stride = size * 4;
                for (int y = 0; y < size; y++) Buffer.BlockCopy(raw, (size - 1 - y) * stride, rows, y * stride, stride);
                return rows;
            }
            catch (Exception) { return null; }
            finally
            {
                RenderTexture.active = previous;
                if (rt != null) RenderTexture.ReleaseTemporary(rt);
                if (cpu != null) UnityEngine.Object.Destroy(cpu);
            }
        }

        private static void Write(string file, byte[] rgba, int size)
        {
            try
            {
                string temp = file + ".tmp";
                File.WriteAllBytes(temp, Png(rgba, size, size));
                File.Move(temp, file, true);
            }
            catch (Exception) { }
        }

        /// <summary>A plain RGBA PNG (no filters). Background thread, managed code only.</summary>
        internal static byte[] Png(byte[] rgba, int width, int height)
        {
            using var output = new MemoryStream();
            output.Write(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A });
            var header = new byte[13];
            BigEndian(header, 0, width); BigEndian(header, 4, height);
            header[8] = 8; header[9] = 6;   // 8-bit RGBA
            Chunk(output, "IHDR", header);
            using (var data = new MemoryStream())
            {
                using (var z = new ZLibStream(data, System.IO.Compression.CompressionLevel.Optimal, true))
                {
                    int stride = width * 4;
                    for (int y = 0; y < height; y++) { z.WriteByte(0); z.Write(rgba, y * stride, stride); }
                }
                Chunk(output, "IDAT", data.ToArray());
            }
            Chunk(output, "IEND", Array.Empty<byte>());
            return output.ToArray();
        }

        private static void Chunk(Stream s, string type, byte[] data)
        {
            var length = new byte[4]; BigEndian(length, 0, data.Length); s.Write(length);
            var body = new byte[4 + data.Length];
            Encoding.ASCII.GetBytes(type, 0, 4, body, 0);
            Buffer.BlockCopy(data, 0, body, 4, data.Length);
            s.Write(body);
            var crc = new byte[4]; BigEndian(crc, 0, (int)Crc(body)); s.Write(crc);
        }

        private static void BigEndian(byte[] b, int at, int v) { b[at] = (byte)(v >> 24); b[at + 1] = (byte)(v >> 16); b[at + 2] = (byte)(v >> 8); b[at + 3] = (byte)v; }

        private static uint[] _crcTable;
        private static uint Crc(byte[] data)
        {
            if (_crcTable == null)
            {
                var t = new uint[256];
                for (uint n = 0; n < 256; n++) { uint c = n; for (int k = 0; k < 8; k++) c = (c & 1) != 0 ? 0xEDB88320u ^ (c >> 1) : c >> 1; t[n] = c; }
                _crcTable = t;
            }
            uint crc = 0xFFFFFFFFu;
            foreach (byte x in data) crc = _crcTable[(crc ^ x) & 0xFF] ^ (crc >> 8);
            return crc ^ 0xFFFFFFFFu;
        }
    }
}
