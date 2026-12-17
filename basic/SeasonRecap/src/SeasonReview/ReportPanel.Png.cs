using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using BepInEx.Unity.IL2CPP.Utils;
using Il2CppInterop.Runtime.InteropTypes.Arrays;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // rcu-5. Button handlers only enqueue. The coroutine, all UI/texture calls and
        // EncodeToPNG are main-thread only. The disk worker receives an ordinary byte[].
        private readonly List<Button> _pngButtons = new();
        private bool? _pngRequest;
        private bool _pngRebuilding;
        private PngJob _png;
        private VisualElement _pngToast;
        private Button _pngFolder;
        private Il2CppSystem.Action _pngFolderClick;
        private DateTime _pngToastUntil;

        private sealed class PngJob
        {
            internal RecapMode Mode;
            internal DateTime Month, LastFrame;
            internal int Original, Count, Next, HiddenButtons;
            internal bool All, Restored;
            internal int RcxPage = -1;
            internal Vector2 RcxOffset;
            internal string Folder;
            internal Strings Lang;
            internal VisualElement Header, Shield;
            internal Label Progress;
            internal readonly List<(VisualElement Element, StyleEnum<DisplayStyle> Display)> Bars = new();
            internal readonly List<(Button Button, StyleFloat Opacity)> Buttons = new();
            internal readonly List<(ScrollView View, Vector2 Offset)> Scroll = new();
            internal readonly List<Task<(string File, Exception Error)>> Writes = new();
        }

        private static bool s_pngBroken;
        private readonly List<Button> _pngOwnButtons = new();

        private void AddPngActions(VisualElement actions)
        {
            _pngOwnButtons.Clear();
            if (_model?.Document == null || _recapSettings || _model.Tabs.Count == 0) return;
            // rcu-png-v3 (PC 12-16 R3 still 'abstract classes'): buttons only with [Panel] PngSave=true, and gone for the
            // session after a capture the game can't do, so users never meet a broken button.
            if (Plugin.PanelPngSave?.Value != true || s_pngBroken) return;
            var s = _recapStrings;
            void Add(bool all)
            {
                var name = all ? s.Format("png.all", ("count", _model.Tabs.Count)) : s.Get("png.this");
                var button = MakeButton(name, all ? TabBg : PagingActionBg, () =>
                {
                    if (!s_pngBroken && _png == null && !_pngRequest.HasValue) _pngRequest = all;
                });
                SmallButton(button);
                if (!all) button.style.color = new StyleColor(OnAccent(PagingActionBg));
                if (_loading) Try(() => button.SetEnabled(false));
                actions.Add(button);
                _pngOwnButtons.Add(button);
            }
            Add(false);
            Add(true);
        }

        // Called only while open. Hold page navigation, pop-ups and refreshes for the capture frames.
        private bool PngTick()
        {
            try
            {
                if (_pngToast != null && DateTime.UtcNow >= _pngToastUntil) RemovePngToast();
                if (_png == null && !_pngRequest.HasValue) return false;
                if (_closeAsk || _resizeAsk || (IsDown(VkEscape) && !_escWasDown && GameHasFocus()))
                {
                    RestorePng(_png);
                    CancelPng();
                    return false;
                }
                if (_png != null)
                {
                    if (!_png.Restored)
                    {
                        if (!GameHasFocus() || _controller.GameBusy()) EndPng("png.busy");
                        else if ((DateTime.UtcNow - _png.LastFrame).TotalSeconds > 10) EndPng("png.unsupported");
                        return true;
                    }
                    if (_png.Writes.Any(t => !t.IsCompleted)) return false;
                    var last = _png.Writes.Last().GetAwaiter().GetResult();
                    var error = _png.Writes.Select(t => t.GetAwaiter().GetResult().Error).FirstOrDefault(e => e != null);
                    if (error != null) EndPng("png.failed", error);
                    else EndPng(null, file: last.File);
                    return false;
                }

                // Let the first layout finish before taking a screenshot of a chapter.
                if (_rxRoot != null && _rxStage == null) return false;
                bool all = _pngRequest.Value;
                _pngRequest = null;
                if (_loading || _model?.Document == null || _recapSettings)
                    return false;
                RemovePngToast();
                var job = _png = new PngJob
                {
                    Mode = _recapMode, Month = _recapMonth, Original = _pageIndex,
                    Count = all ? _model.Tabs.Count : 1, All = all, Lang = _recapStrings, LastFrame = DateTime.UtcNow
                };
                if (!GameHasFocus() || _controller.GameBusy()) { EndPng("png.busy"); return false; }
                var doc = _model.Document;
                var documents = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments, Environment.SpecialFolderOption.DoNotVerify);
                job.Folder = RecapPng.Folder(documents, job.Lang.Get("png.folder"), doc.Club, doc.Season);
                if (_toastObject != null) HideToast();
                HideTooltip();
                if (_rxRoot != null)
                {
                    job.RcxPage = _rxIndex;
                    job.RcxOffset = _tabViews[0]?.scrollOffset ?? Vector2.zero;
                }
                // All still exports the projected tabs in their original order, not five copies of tab 0.
                if (all && (_recapMode != RecapMode.Season || job.RcxPage >= 0))
                    PngRender(RecapMode.Season, 0);
                MountPng(job);
                StagePng(job);
                // BepInEx wraps the managed IEnumerator for the existing IL2CPP behaviour.
                _controller.CaptureHost.StartCoroutine(PngFrames(job, new WaitForEndOfFrame()));
                return true;
            }
            catch (Exception e) { EndPng("png.unsupported", e); return false; }
        }

        private void PngRender(RecapMode mode, int page)
        {
            _pngRebuilding = true;
            _recapMode = mode;
            try { using (DiskWrites.Forbid(PanelRead.Reason)) Render(_model, page); }
            finally { _pngRebuilding = false; }
        }

        private void MountPng(PngJob job)
        {
            if (_body == null || _body.parent?.Pointer != _box.Pointer) throw new InvalidOperationException("No recap body");
            // Hide all chrome (including scrollable tabs and footer). Leave the original
            // hierarchy intact. An empty transparent shield stops clicks changing the page.
            for (int i = 0; i < _box.childCount; ++i)
            {
                var child = _box.ElementAt(i);
                if (child.Pointer == _body.Pointer) continue;
                job.Bars.Add((child, child.style.display));
                child.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            }
            if (!job.All && job.RcxPage >= 0)
            {
                // These controls are inside the RCX body, unlike the legacy header.
                foreach (var control in new[] { _rxTabs, _rxFooter })
                {
                    if (control == null) continue;
                    job.Bars.Add((control, control.style.display));
                    control.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                }
            }
            var doc = _model.Document;
            job.Header = new VisualElement();
            job.Header.style.flexShrink = new StyleFloat(0f);
            if (_rows) job.Header.style.flexDirection = _rowDirection;
            var brand = Text(job.Lang.Format("png.brand", ("club", doc.Club), ("season", doc.Season)), 13f, TextColor, wrap: false);
            brand.style.flexGrow = new StyleFloat(1f);
            brand.style.flexShrink = new StyleFloat(1f);
            brand.style.minWidth = new StyleLength(0f);
            if (_clip) brand.style.overflow = _hidden;
            Pad(brand, 6f, 4f);
            job.Header.Add(brand);
            job.Progress = Text("", 13f, AccentColor, wrap: false);
            job.Progress.style.flexShrink = new StyleFloat(0f);
            Pad(job.Progress, 8f, 4f);
            job.Header.Add(job.Progress);
            _box.Insert(0, job.Header);
            if (_absolute)
            {
                job.Shield = new VisualElement { pickingMode = PickingMode.Position };
                Anchor(job.Shield, 0f);
                _box.Add(job.Shield);
            }
        }

        private void StagePng(PngJob job)
        {
            if (job.All)
            {
                using (DiskWrites.Forbid(PanelRead.Reason)) SelectTab(job.Next, fromRender: true);
                if (_subBar != null) _subBar.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var view = _tabViews[job.Next];
                job.Scroll.Add((view, view.scrollOffset));
                view.scrollOffset = new Vector2(0f, 0f);
            }
            // Also hide inline controls created lazily by SelectTab, preserving their layout.
            while (job.HiddenButtons < _pngButtons.Count)
            {
                var button = _pngButtons[job.HiddenButtons++];
                job.Buttons.Add((button, button.style.opacity));
                button.style.opacity = new StyleFloat(0f);
            }
            job.Progress.text = NoEmoji(job.Lang.Format("png.progress", ("page", job.Next + 1), ("count", job.Count)));
        }

        private IEnumerator PngFrames(PngJob job, WaitForEndOfFrame end)
        {
            while (_png == job && !job.Restored)
            {
                yield return end;
                if (_png != job || !_open || _box == null) yield break;
                try
                {
                    if (_controller.GameBusy() || !GameHasFocus()) { EndPng("png.busy"); continue; }
                    if (job.All && _pageIndex != job.Next) throw new InvalidOperationException("Page changed");
                    if (_body == null || _body.worldBound.width <= 0 || _body.worldBound.height <= 0)
                        throw new InvalidOperationException("Recap is not laid out");
                    var bytes = CapturePng(job.Progress.worldBound);
                    string stem = _recapMode switch
                    {
                        RecapMode.History => job.Lang.Get("png.history"),
                        RecapMode.Month when job.Month == default => job.Lang.Get("png.month.empty"),
                        RecapMode.Month => job.Lang.Format("png.month", ("month", job.Month.Month)),
                        RecapMode.Half => job.Lang.Get("png.half"),
                        RecapMode.Season when !job.All && job.RcxPage >= 0 =>
                            job.Lang.Format("png.season", ("page", (job.RcxPage + 1).ToString("00", CultureInfo.InvariantCulture)),
                                ("title", RxNames[job.RcxPage])),
                        _ => job.Lang.Format("png.season", ("page", (_pageIndex + 1).ToString("00", CultureInfo.InvariantCulture)),
                            ("title", NoEmoji(_model.Tabs[_pageIndex].Label)))
                    };
                    job.Writes.Add(RecapPng.WriteAsync(job.Folder, stem, bytes));
                    job.LastFrame = DateTime.UtcNow;
                    if (++job.Next == job.Count) RestorePng(job);
                    else StagePng(job);
                }
                catch (Exception e) { EndPng("png.unsupported", e); }
            }
        }

        // These two optional Unity modules are not required by the plugin project. Probe
        // them only on request, as with native artwork. No startup or match-time probing.
        private static Texture2D ScreenTexture()
        {
            var capture = Type.GetType("UnityEngine.ScreenCapture, UnityEngine.ScreenCaptureModule", false);
            const string name = "CaptureScreenshotAsTexture";
            var method = capture?.GetMethod(name, Type.EmptyTypes) ?? capture?.GetMethod(name, new[] { typeof(int) });
            if (method != null)
            {
                try
                {
                    // ScreenCapture.CaptureScreenshotAsTexture() or superSize = 1.
                    var result = (Texture2D)method.Invoke(null, method.GetParameters().Length == 0 ? null : new object[] { 1 });
                    if (result != null) return result;
                }
                catch (Exception e) { Plugin.L.LogDebug("ScreenCapture: " + e.GetBaseException().Message); }
            }
            // Some IL2CPP builds strip ScreenCapture. Read only the current Unity framebuffer,
            // never a desktop, and still crop through the exact same path below.
            // rcu-png-v2 (PC 12-16 R3: "Instances of abstract classes cannot be created"): no Activator on interop
            // types; construct and read with the direct calls the rest of the plugin already uses.
            int w = Screen.width, h = Screen.height;
            var shot = new Texture2D(w, h, TextureFormat.RGBA32, false);
            try
            {
                shot.ReadPixels(new Rect(0, 0, w, h), 0, 0, false);
                return shot;
            }
            catch { UnityEngine.Object.Destroy(shot); throw; }
        }

        private byte[] CapturePng(Rect progress)
        {
            static RecapPng.Bounds Bounds(Rect r) => new(r.x, r.y, r.width, r.height);
            static uint Channel(float channel) => (uint)Math.Clamp((int)(channel * 255f + 0.5f), 0, 255);
            var screen = Bounds(_box.parent.worldBound);
            var panel = Bounds(_box.worldBound);
            var texture = typeof(Texture2D);
            var encode = Type.GetType("UnityEngine.ImageConversion, UnityEngine.ImageConversionModule", false)
                ?.GetMethod("EncodeToPNG", new[] { texture }) ?? throw new NotSupportedException("EncodeToPNG");
            if (!BitConverter.IsLittleEndian) throw new NotSupportedException("RGBA32");
            Texture2D shot = null, output = null;
            try
            {
                shot = ScreenTexture();
                int w = shot.width, h = shot.height;
                var crop = RecapPng.Crop(screen, panel, w, h);
                var mask = RecapPng.Crop(screen, Bounds(progress), w, h, cover: true);
                Il2CppStructArray<Color32> source = shot.GetPixels32();
                if (source.Length != checked(w * h)) throw new InvalidDataException("Screen dimensions changed");
                var target = new Il2CppStructArray<Color32>(RecapPng.Width * RecapPng.Height);
                uint background = Channel(BoxBg.r) | (Channel(BoxBg.g) << 8) | (Channel(BoxBg.b) << 16);
                RecapPng.Compose(MemoryMarshal.Cast<Color32, uint>(source.AsSpan()), w, crop,
                    MemoryMarshal.Cast<Color32, uint>(target.AsSpan()), background, mask);
                GC.KeepAlive(source);
                output = new Texture2D(RecapPng.Width, RecapPng.Height, TextureFormat.RGBA32, false);
                output.SetPixels32(target);
                // Encode directly from readable CPU pixels. No GPU upload is needed.
                var encoded = (Il2CppStructArray<byte>)encode.Invoke(null, new object[] { output });
                if (encoded == null || encoded.Length < 8) throw new InvalidDataException("EncodeToPNG");
                var bytes = encoded.AsSpan().ToArray();
                GC.KeepAlive(encoded);
                return bytes;
            }
            finally
            {
                if (output != null) Try(() => UnityEngine.Object.Destroy(output));
                if (shot != null) Try(() => UnityEngine.Object.Destroy(shot));
            }
        }

        private void RestorePng(PngJob job)
        {
            if (job == null || job.Restored) return;
            job.Restored = true;
            Try(() => job.Shield?.RemoveFromHierarchy());
            Try(() => job.Header?.RemoveFromHierarchy());
            foreach (var (element, previous) in job.Bars) Try(() => element.style.display = previous);
            foreach (var (button, previous) in job.Buttons) Try(() => button.style.opacity = previous);
            if (!_open || _box == null) return;
            _recapMonth = job.Month;
            if (job.RcxPage >= 0)
            {
                if (job.All)
                {
                    _rxIndex = job.RcxPage;
                    PngRender(job.Mode, job.Original);
                }
                // Even a single capture can clamp the scroll when its controls are hidden.
                // RxMount can draw immediately or after the next geometry event.
                if (_rxRoot != null && _rxStage == null) _rxInitialOffset = job.RcxOffset;
                else if (_rxRoot != null) Try(() => _tabViews[0].scrollOffset = job.RcxOffset);
            }
            else if (_recapMode != job.Mode) PngRender(job.Mode, job.Original);
            else if (job.Mode == RecapMode.Season && _pageIndex != job.Original)
            {
                using (DiskWrites.Forbid(PanelRead.Reason)) SelectTab(job.Original, fromRender: true);
            }
            foreach (var (view, offset) in job.Scroll) Try(() => view.scrollOffset = offset);
        }

        // Mark the operation stale before tearing down the panel. An already-started file
        // write may finish. No more captures or callbacks into a replaced panel are made.
        private void CancelPng()
        {
            _pngRequest = null;
            var job = _png;
            _png = null;
            if (job != null && !job.Restored)
            {
                _recapMode = job.Mode;
                _recapMonth = job.Month;
            }
            RemovePngToast();
        }

        private void EndPng(string errorKey, Exception error = null, string file = null)
        {
            var job = _png;
            if (job == null) return;
            _png = null;
            if (error != null) Plugin.L.LogWarning("PNG export: " + error);   // full stack (rcu-png-v3) so the throwing frame shows
            if (errorKey == "png.unsupported")
            {
                s_pngBroken = true;
                foreach (var b in _pngOwnButtons) Try(() => b.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None));
                _pngOwnButtons.Clear();
            }
            try
            {
                RestorePng(job);
                if (!_open || _box == null) return;
                string message = errorKey == null ? job.Lang.Format("png.done", ("file", file)) : job.Lang.Get(errorKey);
                ShowPngToast(job, message, errorKey == null || job.Writes.Count > 0);
            }
            catch (Exception e) { Plugin.L.LogWarning("PNG cleanup: " + e.GetBaseException().Message); }
        }

        private void RemovePngToast()
        {
            if (_pngToast != null) Try(() => _pngToast.RemoveFromHierarchy());
            if (_pngFolder != null) _pngButtons.Remove(_pngFolder);
            if (_pngFolderClick != null) _handlers.Remove(_pngFolderClick);
            _pngToast = null;
            _pngFolder = null;
            _pngFolderClick = null;
        }

        private void ShowPngToast(PngJob job, string message, bool folder)
        {
            RemovePngToast();
            _pngToastUntil = DateTime.UtcNow.AddSeconds(ToastSeconds);
            var card = _pngToast = new VisualElement();
            if (_absolute)
            {
                card.style.position = new StyleEnum<Position>(Position.Absolute);
                card.style.right = new StyleLength(16f);
                card.style.bottom = new StyleLength(16f);
            }
            card.style.width = new StyleLength(420f);
            card.style.maxWidth = new StyleLength(Length.Percent(90f));
            card.style.backgroundColor = new StyleColor(TitleBg);
            card.style.borderLeftWidth = new StyleFloat(4f);
            card.style.borderLeftColor = new StyleColor(AccentColor);
            Round(card, 8f);
            Pad(card, 14f, 10f);
            card.Add(Text(message, 13f, TextColor));
            if (folder)
            {
                string path = job.Folder;
                var row = new VisualElement();
                if (_rows) row.style.flexDirection = _rowDirection;
                var name = Text(Path.GetFileName(path), 12f, DimColor);
                name.style.flexGrow = name.style.flexShrink = new StyleFloat(1f);
                name.style.minWidth = new StyleLength(0f);
                row.Add(name);
                _pngFolder = MakeButton(job.Lang.Get("png.open"), TabBg, () =>
                {
                    if (!TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "\"" + path + "\""), "explorer"))
                        TryOpen(() => Application.OpenURL(new Uri(path).AbsoluteUri), "Unity");
                });
                _pngFolderClick = _handlers[_handlers.Count - 1];
                SmallButton(_pngFolder);
                row.Add(_pngFolder);
                card.Add(row);
            }
            _box.Add(card);
        }
    }
}
