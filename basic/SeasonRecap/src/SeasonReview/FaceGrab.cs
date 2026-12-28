using System;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using SI.Bindable;
using SI.Core;
using UnityEngine;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// fm-face-v3: copies the face FM itself shows for a player no face pack has, once per player. FM has two ways to make one:
    /// 1. the usual: a ready-made picture from its own bundle, picked by the player's appearance description. Nothing of it passes through
    ///    the portrait manager (7.2.0 watched only that one and never saw a face: PC log 12-26). Here the same description is read from the
    ///    game (a read like any other of ours) and the same picture is asked for by the same name, "newgen_ID", so a man nobody has opened
    ///    in FM gets his face too;
    /// 2. a face drawn live in 3D: only copied after FM drew it for its own screen, because drawing one is heavy.
    /// fm-photo-v1 (12-27): before either, the photos of real players FM ships for the leagues it has a licence for ("person_ID", about 16,000), and the
    /// club crests of those leagues ("club_ID", 1,150) for the clubs no logo pack has. FM finds both by name alone; nothing is read from the save.
    /// Main thread, never in a match (the caller checks), one man at a time, nothing at all while no face is
    /// missing. face-more-v1: three a second instead of one in two (the steps of one man stay in frames of their own), and one a second as soon as
    /// one step was slow. PNG packing and the file run on a worker with plain bytes only.
    /// </summary>
    internal static class FaceGrab
    {
        private const int Size = 192, LogoSize = 256, Step = 50;
        private const string Root = "YagobiFace";
        private static long _next, _nextFind;
        private static bool _off, _saidMode;
        private static int _logged, _copied, _photos, _logos, _none, _failed, _sums;
        private static string _sum;
        private static double _worst;   // the longest step on the main thread, ms (for the log)
        private static FM.UI.NewGenPortraitManager _manager;

        // the man being asked about
        private static uint _id;
        private static bool _logo, _photo;   // _id is a club; the picture asked for is one FM ships
        private static ResourcesSubsystem _shelf;
        private static string _folder;
        private static long _until;
        private static Bindings _boxIn;
        private static string _boxPath;
        private static int _box;
        private static readonly Bindings.Key[] Keys = new Bindings.Key[3];
        private static readonly string[] Fields = { "UniqueId", "Regenerated", "NewgenAppearanceDescription" };
        private static Il2CppSystem.Object _owner;
        private static Bindings.ValueChangedCallback _callback;
        private static ResourceHandle<Texture2D> _load;

        internal static bool Due()
        {
            if (_off) return false;
            long now = Environment.TickCount64;
            if (now < _next) return false;
            _next = now + (_id == 0 ? 1000 : Step);
            return _id != 0 || FmFaces.Any || FmLogos.Any;
        }

        internal static void Tick()
        {
            long start = Stopwatch.GetTimestamp();
            try
            {
                if (_id != 0) { if (_load != null) Loaded(); else Described(); }
                else
                {
                    bool ready = FM.UI.NewGenPortraitResourceProvider.UsesPregeneratedPortraits;
                    if (!_saidMode) { _saidMode = true; Plugin.L.LogInfo("[fm-face] FM uses " + (ready ? "ready-made pictures" : "faces drawn live: only those FM has shown")); }
                    uint id = !FmFaces.Any ? 0 : ready ? FmFaces.Next(i => FmFaces.IsReal(i) || FmLink.Person(i) != null) : FmFaces.Next(FmFaces.IsReal, keep: true);
                    if (id == 0) { if (!Logo() && ready) Sum(); }
                    else if (FmFaces.IsReal(id) && Ships("person_", id)) { _photo = true; _folder = FmFaces.Folder; }
                    else if (!ready || FmLink.Person(id) == null) { _none++; FmFaces.None(id); }
                    else Ask(id);
                    if (!ready && _id == 0) Drawn();
                }
            }
            catch (Exception e)
            {
                _off = true;   // another FM build: the shirts stay, the rest goes on
                Plugin.L.LogWarning("[fm-face] off: " + e.GetType().Name + ": " + e.Message);
                try { Drop(); } catch (Exception) { }
            }
            double took = (Stopwatch.GetTimestamp() - start) * 1000.0 / Stopwatch.Frequency;
            _worst = Math.Max(_worst, took);
            if (took > 6) _next = Environment.TickCount64 + 1000;   // a slow PC, or FM is busy
        }

        // ---- the pictures FM ships ----

        /// <summary>Asks FM for one of its own pictures by name; false when it has none by that name.</summary>
        private static bool Ships(string kind, uint id)
        {
            if (_shelf == null && (!GameSubsystems.TryGet<ResourcesSubsystem>(out _shelf) || _shelf == null)) return false;
            var name = (Il2CppSystem.String)(kind + id.ToString(CultureInfo.InvariantCulture));
            if (!_shelf.ResourceExists(name, null)) return false;
            _id = id; _until = Environment.TickCount64 + 10000; _next = Environment.TickCount64 + Step;
            _load = ResourcesSubsystem.LoadAssetAsync<Texture2D>(name, (ResourcesSubsystem.LoadComplete<Texture2D>)null, null);
            return true;
        }

        /// <summary>The next club no logo pack has. True while there are any.</summary>
        private static bool Logo()
        {
            uint id = FmLogos.Next();
            if (id == 0) return false;
            if (Ships("club_", id)) _logo = true; else _next = Environment.TickCount64 + Step;   // no licence: FM paints a stand-in badge
            return true;
        }

        // ---- 1. ready-made pictures ----

        private static void Ask(uint id)
        {
            var b = GameReader.TryGetBindings();
            if (b == null) return;
            _next = Environment.TickCount64 + Step;
            _id = id; _folder = FmFaces.Folder; _until = Environment.TickCount64 + 3000;
            _owner ??= new Il2CppSystem.Object();
            _callback ??= (Action<Bindings.Key, TypedValue>)((_, _) => { });
            _boxIn = b; _boxPath = Root + ".n" + (_box++).ToString("X");
            var man = TypedValue.GetReferenceTypedValue(); man.SetValue(FmLink.Person(id));
            var at = Il2CppMemory.AsSpan(_boxPath + ".src");
            b.Set(ref at, man, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
            for (int i = 0; i < Fields.Length; i++)
            {
                var src = Il2CppMemory.AsSpan(_boxPath + ".src"); var root = Bindings.MakeKey(ref src); var field = Il2CppMemory.AsSpan(i == 0 ? GameBindings.PersonIdProperty() ?? Fields[0] : Fields[i]);
                Keys[i] = b.Bind(ref root, ref field, _owner, _callback);
            }
        }

        private static void Described()
        {
            var b = GameReader.TryGetBindings();
            if (b == null || b.Pointer != _boxIn?.Pointer || _folder != FmFaces.Folder) { Drop(); return; }   // another save
            bool late = Environment.TickCount64 > _until;
            uint? id = MatchLineups.ReadPersonId(Value(b, 0)?.AsString());
            if (id is uint other && other != _id) { FmFaces.Taken(_id); Drop(); return; }   // the kept object is somebody else by now
            string made = Value(b, 1)?.AsString();
            var look = Value(b, 2)?.Get()?.TryCast<Record>();
            if (id == null || string.IsNullOrEmpty(made) || (SeasonDataBuilder.Bool(made) && !(look?.Count > 0)))
            {
                if (!late) return;
                Say("no answer for " + _id + " (id " + (id == null ? "-" : "ok") + ", newgen " + (made ?? "-") + ", description " + (look == null ? "-" : look.Count.ToString(CultureInfo.InvariantCulture)) + ")");
                if (id == null) FmFaces.Taken(_id); else FmFaces.None(_id);
                Drop(); return;
            }
            if (!SeasonDataBuilder.Bool(made)) { _none++; FmFaces.None(_id); Drop(); return; }   // a real player: FM shows a silhouette
            string text = FM.UI.DatabaseObjectImageHelpers.EncodeNewgenAppearanceDescription(look);
            Let();
            if (string.IsNullOrEmpty(text)) { FmFaces.None(_id); Drop(); return; }
            // The date only matters to a face drawn live; a ready-made one is picked by the description alone.
            var data = new FM.UI.NewgenResourceGenerationData(text, new FM.GamePlugin.GameDate(new Il2CppSystem.DateTime(2030, 1, 1)));
            _until = Environment.TickCount64 + 10000;
            _load = ResourcesSubsystem.LoadAssetAsync<Texture2D>((Il2CppSystem.String)("newgen_" + _id.ToString(CultureInfo.InvariantCulture)), (ResourcesSubsystem.LoadComplete<Texture2D>)null, data);
        }

        private static void Loaded()
        {
            if (!_load.IsCompleted) { if (Environment.TickCount64 > _until) Fail("too slow"); return; }
            if (_load.OperationException != null) { Fail(_load.OperationException.Message); return; }   // asked for anyway, FM would hand out a stand-in picture
            var texture = _load.Result;
            if (texture == null || texture.Pointer == ResourcesSubsystem.s_fallbackTexture?.Pointer) { Fail("no picture"); return; }
            uint id = _id; string folder = _folder;
            var rows = Copy(texture, _logo ? LogoSize : Size);
            if (rows == null) { Fail("empty picture"); return; }
            if (_logo)
            {
                _logos++;
                Task.Run(() => { var png = ArtworkPixels.Png(rows, LogoSize, LogoSize); if (png != null) FmLogos.Save(id, png); });
            }
            else { if (_photo) _photos++; Keep(folder, id, rows, texture); }
            Drop();
        }

        private static void Fail(string why) { _failed++; Say((_logo ? "club " : "") + _id + ": " + why); if (!_logo) FmFaces.None(_id); Drop(); }

        private static TypedValue Value(Bindings b, int i) => Keys[i].IsValid() ? b.Get(ref Keys[i]) : null;

        /// <summary>Our node in FM's tree goes away again.</summary>
        private static void Let()
        {
            if (_boxPath == null) return;
            var b = GameReader.TryGetBindings();
            if (b != null && b.Pointer == _boxIn?.Pointer)
            {
                for (int i = 0; i < Keys.Length; i++) try { if (Keys[i].IsValid()) b.Unbind(ref Keys[i], _callback); } catch (Exception) { }
                try { var at = Il2CppMemory.AsSpan(_boxPath); var key = Bindings.MakeKey(ref at); b.Remove(ref key); } catch (Exception) { }
            }
            _boxPath = null; _boxIn = null;
        }

        private static void Drop()
        {
            _id = 0; _folder = null; _logo = _photo = false;
            var load = _load; _load = null;
            Let();
            load?.Release();
            _next = Environment.TickCount64 + 200;
        }

        /// <summary>One line whenever everybody who can be asked about has been, so a log with no face in it still says why.</summary>
        private static void Sum()
        {
            string line = "kept " + _copied + " (" + _photos + " photos FM ships), club crests " + _logos + ", no face in FM either " + _none + ", failed " + _failed + ", not read yet " + FmFaces.Waiting;
            if (line == _sum || _sums >= 20) return;
            _sum = line; _sums++;
            Plugin.L.LogInfo("[fm-face] " + line + ", longest step " + _worst.ToString("0.0", CultureInfo.InvariantCulture) + " ms");
        }

        private static void Say(string line) { if (_logged < 12) { _logged++; Plugin.L.LogInfo("[fm-face] " + line); } }

        private static void Keep(string folder, uint id, byte[] rows, Texture texture)
        {
            FmFaces.Taken(id);
            if (++_copied <= 3 || _copied % 25 == 0)
                Plugin.L.LogInfo("[fm-face] " + _copied + " kept, last " + id + " (" + texture.name + " " + texture.width + "x" + texture.height + "), no face in FM either " + _none +
                    ", failed " + _failed + ", longest step " + _worst.ToString("0.0", CultureInfo.InvariantCulture) + " ms");
            Task.Run(() => { var png = ArtworkPixels.Png(rows, Size, Size); if (png != null) FmFaces.Save(folder, id, png); });
        }

        // ---- 2. faces drawn live ----

        private static void Drawn()
        {
            if (_manager == null)   // also true when FM destroyed it
            {
                long now = Environment.TickCount64;
                if (now < _nextFind) return;
                _nextFind = now + 30000;
                _manager = UnityEngine.Object.FindObjectOfType<FM.UI.NewGenPortraitManager>();
                if (_manager == null) return;
            }
            var entries = _manager.m_entries;
            if (entries == null || entries.Count == 0) return;
            foreach (var pair in entries)
            {
                string key = pair.Key;
                bool person = PersonId(key, out uint id);
                Say("key '" + key + "'" + (person ? FmFaces.Wants(id) ? " (wanted)" : "" : ": not a person"));
                if (!person || !FmFaces.Wants(id)) continue;
                var entry = pair.Value;
                if (entry == null || entry.IsGenerating) continue;
                var texture = entry.PortraitTexture;
                string folder = FmFaces.Folder;
                if (texture == null) continue;
                if (folder == null) return;
                var rows = Copy(texture, Size);
                if (rows == null) FmFaces.None(id); else Keep(folder, id, rows, texture);
                return;   // one a second
            }
        }

        /// <summary>'2002134493' or 'newgen_2002134493'.</summary>
        internal static bool PersonId(string key, out uint id)
        {
            id = 0;
            if (string.IsNullOrEmpty(key)) return false;
            var parts = key.Split('/');
            for (int i = parts.Length - 1; i >= 0; i--)
            {
                var part = parts[i].StartsWith("newgen_", StringComparison.Ordinal) ? parts[i].Substring(7) : parts[i];
                if (uint.TryParse(part, NumberStyles.None, CultureInfo.InvariantCulture, out id) && id > 0) return true;
            }
            return false;
        }

        /// <summary>FM's texture as size×size RGBA, top row first (through the GPU: it need not be readable).</summary>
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
                if (pixels == null || pixels.Length < size * size) return null;
                var raw = new byte[size * size * 4];
                Marshal.Copy(IntPtr.Add(pixels.Pointer, 4 * IntPtr.Size), raw, 0, raw.Length);   // Il2Cpp array: 4 header words, then the bytes
                var rows = new byte[raw.Length];
                int stride = size * 4, solid = 0;
                for (int y = 0; y < size; y++) Buffer.BlockCopy(raw, (size - 1 - y) * stride, rows, y * stride, stride);
                for (int i = 3; i < rows.Length; i += 4) if (rows[i] > 40) solid++;
                return solid > size * size / 10 ? rows : null;   // an empty picture is no face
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
