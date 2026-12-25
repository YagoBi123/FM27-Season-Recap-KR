using System;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // voice-bare-v1 (jacob 12-24 12:06 KST, 오버레이만: "사진을 넣을수있게하던 아예 저 비서 동그라미 저걸 없애든"). With the Yagobi window the picture of the 비서 is
        // the one of 비서 설정, sent by the page. The editions without that window take the newest picture lying in a folder of their own; until there is
        // one, nothing stands in for it: the pieces are drawn without the ring (NoFace). Since voice-bare-v2 (jacob 12-24 12:21 KST) the same goes for the edition
        // with the window when no picture is chosen there: the line says whether there is one, and a picture still being read keeps the ring.
        private const int FaceSide = 256;
        private static readonly string[] FaceTypes = { ".jpg", ".jpeg", ".png", ".bmp" };
        private sealed class OwnFace { internal string Id, Name, Trouble; internal ArtworkPixels Pix; }
        private OwnFace _ownFace; private Texture2D _ownFaceTex; private bool _ownFaceBroken;
        private Task<OwnFace> _ownFaceJob; private DateTime _ownFaceNext;

        private bool OwnPhoto => _ownFaceTex != null;
        private bool NoFace => Plugin.Overlays ? !OwnPhoto : !(_deskCapPhoto || !_capStood && _ipAsstId != null);
        private string FaceId => Plugin.Overlays ? _ownFace?.Id : _ipAsstId;
        private ArtworkPixels FacePix => Plugin.Overlays ? OwnPhoto ? _ownFace.Pix : null : _deskCapPhoto ? _ipAsstPix : null;
        private Texture2D FaceTex => Plugin.Overlays ? _ownFaceTex : _deskCapPhoto ? _ipAsstTex : null;
        private static string OwnFaceFolder => Path.Combine(BepInEx.Paths.ConfigPath, "야고비 비서 사진");

        partial void PumpFace(DateTime now)
        {
            if (!Plugin.Overlays || _ownFaceBroken) return;
            if (_ownFaceJob is { IsCompleted: true } done)
            {
                _ownFaceJob = null;
                if (done.IsCompletedSuccessfully && done.Result is { } got && got.Id != _ownFace?.Id)
                {
                    DropBandTexture(ref _ownFaceTex); _ownFace = got;
                    if (got.Pix != null) _ownFaceTex = BakeLabPixels(got.Pix.Width, got.Pix.Height, (byte[])got.Pix.Rgba.Clone());
                    if (_ovs != null) { _ovs.Dirty = true; if (OwnPhoto) _ovs.Status.text = "비서 사진을 읽었어요. 경기 화면에 바로 나와요."; }
                }
            }
            if (_ownFaceJob != null || now < _ownFaceNext) return;
            _ownFaceNext = now.AddSeconds(_ovs != null ? 1 : 15);
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { _ownFaceBroken = true; return; }
            string folder = OwnFaceFolder, have = _ownFace?.Id; int zoom = Math.Clamp(InFmCfg.GetInt("cap", "facezoom", 100), 100, 400); bool off = InFmCfg.GetStr("cap", "face", "on") == "off";
            _ownFaceJob = Task.Run(() => ReadOwnFace(folder, zoom, off, have));   // System and SeasonReview.Core only on this worker
        }

        private static OwnFace ReadOwnFace(string folder, int zoom, bool off, string have)
        {
            FileInfo best = null; DateTime when = default; bool other = false;
            if (Directory.Exists(folder))
                foreach (var f in new DirectoryInfo(folder).EnumerateFiles())
                {
                    if (Array.IndexOf(FaceTypes, f.Extension.ToLowerInvariant()) < 0) { other |= f.Extension.ToLowerInvariant() is ".webp" or ".gif" or ".avif" or ".heic"; continue; }
                    var at = f.CreationTimeUtc > f.LastWriteTimeUtc ? f.CreationTimeUtc : f.LastWriteTimeUtc;   // a copied file keeps its old write time
                    if (best == null || at > when) { best = f; when = at; }
                }
            if (best == null) return new OwnFace { Id = other ? "type" : "none", Trouble = other ? "jpg나 png로 저장한 사진만 쓸 수 있어요." : null };
            if (off) return new OwnFace { Id = "off|" + best.Name, Name = best.Name };
            string id = best.Name + "|" + when.Ticks + "|" + best.Length + "|" + zoom;
            if (id == have) return null;
            try
            {
                if (best.Length > 20_000_000) return new OwnFace { Id = id, Name = best.Name, Trouble = "사진 파일이 너무 커요. 20MB보다 작은 사진을 넣어 주세요." };
                byte[] bytes = File.ReadAllBytes(best.FullName);
                return new OwnFace { Id = id, Name = best.Name, Pix = CropFace(ArtworkPixels.Decode(new ArtworkImage("image/jpeg", new Lazy<byte[]>(bytes)), 1024), zoom) };
            }
            catch (InvalidDataException) { return new OwnFace { Id = id, Name = best.Name, Trouble = "사진이 너무 크거나 읽을 수 없어요. 800만 화소보다 작은 jpg나 png를 넣어 주세요." }; }
            catch (IOException) { return null; }   // still being copied: looked at again in a moment
            catch (Exception) { return new OwnFace { Id = id, Name = best.Name, Trouble = "이 사진은 읽을 수 없어요. 다른 jpg나 png를 넣어 주세요." }; }
        }

        // The square the ring shows: the middle of the picture, close to its top, where a face is. The rows lie bottom first, as they were read.
        private static ArtworkPixels CropFace(ArtworkPixels from, int zoom)
        {
            float side = Math.Min(from.Width, from.Height) * 100f / zoom, left = (from.Width - side) / 2f, top = (from.Height - side) * (zoom > 100 ? .08f : 0f), step = side / FaceSide;
            var to = new byte[FaceSide * FaceSide * 4]; int taps = Math.Clamp((int)Math.Ceiling(step), 1, 8);
            for (int y = 0; y < FaceSide; y++) for (int x = 0; x < FaceSide; x++)
            {
                float r = 0f, g = 0f, b = 0f, a = 0f;
                for (int j = 0; j < taps; j++) for (int i = 0; i < taps; i++)
                {
                    float u = left + (x + (i + .5f) / taps) * step - .5f, v = top + (y + (j + .5f) / taps) * step - .5f;
                    int x0 = (int)Math.Floor(u), y0 = (int)Math.Floor(v); float fx = u - x0, fy = v - y0;
                    for (int k = 0; k < 4; k++)
                    {
                        int px = Math.Clamp(x0 + (k & 1), 0, from.Width - 1), py = from.Height - 1 - Math.Clamp(y0 + (k >> 1), 0, from.Height - 1), at = (py * from.Width + px) * 4;
                        float w = ((k & 1) == 0 ? 1f - fx : fx) * (k < 2 ? 1f - fy : fy) * from.Rgba[at + 3];
                        r += from.Rgba[at] * w; g += from.Rgba[at + 1] * w; b += from.Rgba[at + 2] * w; a += w;
                    }
                }
                int o = ((FaceSide - 1 - y) * FaceSide + x) * 4; if (a <= 0f) continue;
                to[o] = (byte)(r / a + .5f); to[o + 1] = (byte)(g / a + .5f); to[o + 2] = (byte)(b / a + .5f); to[o + 3] = (byte)Math.Min(255f, a / (taps * taps) + .5f);
            }
            return new ArtworkPixels(FaceSide, FaceSide, to);
        }

        private void OpenOwnFaceFolder(OvsView v)
        {
            string folder = OwnFaceFolder; _ownFaceNext = default;
            v.Status.text = "열린 폴더에 jpg나 png 사진을 넣으면 잠시 뒤 바로 나와요.";
            _ = Task.Run(() =>
            {
                try { Directory.CreateDirectory(folder); System.Diagnostics.Process.Start("explorer.exe", "\"" + folder + "\""); }
                catch (Exception) { }
            });
        }
    }
}
