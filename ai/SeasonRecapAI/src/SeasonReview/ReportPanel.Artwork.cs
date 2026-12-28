using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Il2CppInterop.Runtime;
using Il2CppInterop.Runtime.InteropTypes.Arrays;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed record ArtworkTarget(int Page, VisualElement Element, int MaximumSize);
        private sealed record DecodeWork(ArtworkImage Image, Task<(ArtworkPixels Pixels, Exception Error)> Work);
        private readonly Dictionary<ArtworkImage, Texture2D> _textures = new();
        private readonly Dictionary<ArtworkImage, List<ArtworkTarget>> _pendingArtwork = new();
        private DecodeWork _decode;
        private bool _textureApisChecked, _loggedArtworkError;
        private MethodInfo _uploadPointer, _uploadBytes, _uploadColors, _applyPixels, _nativeDecode;

        private VisualElement TrophyDisplay(ArtworkImage artwork, float width, float height)
        {
            var picture = Picture(artwork, width, height);
            if (picture == null || !_absolute) return picture;

            var display = new VisualElement();
            display.style.width = new StyleLength(width);
            display.style.height = new StyleLength(height);
            display.style.flexShrink = new StyleFloat(0f);
            var shadow = new VisualElement { pickingMode = PickingMode.Ignore };
            shadow.style.position = new StyleEnum<Position>(Position.Absolute);
            shadow.style.left = new StyleLength(width * 0.22f);
            shadow.style.bottom = new StyleLength(3f);
            shadow.style.width = new StyleLength(width * 0.56f);
            shadow.style.height = new StyleLength(8f);
            shadow.style.borderTopLeftRadius = shadow.style.borderTopRightRadius =
                shadow.style.borderBottomLeftRadius = shadow.style.borderBottomRightRadius = new StyleLength(16f);
            shadow.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0.20f));
            display.Add(shadow);
            display.Add(picture);
            return display;
        }

        /// <summary>A player's picture: the face, else the club kit, else a drawn shirt.</summary>
        private VisualElement PlayerPicture(ArtworkImage portrait, float width, float height) =>
            Picture(portrait ?? _model?.Artwork?.Kit, width, height) ?? Shirt(width, height);

        private static readonly Color ShirtColor = new Color(0.91f, 0.77f, 0.42f, 1f);
        private static readonly Color ShirtTrim = new Color(0.11f, 0.14f, 0.19f, 1f);

        /// <summary>A simple shirt drawn from boxes: body, two sleeves and a collar.</summary>
        private VisualElement Shirt(float width, float height) => Shirt(width, height, ShirtColor, null);

        /// <summary>The shirt in the club's colour with the player's number, for the pitch.</summary>
        private VisualElement KitShirt(float size, string number)
        {
            (byte R, byte G, byte B) club = ((byte)178, (byte)34, (byte)52);
            try
            {
                Plugin.LoadArtworkDecoder();
                if (_model?.Artwork != null) club = _model.Artwork.ClubColor;
            }
            catch (Exception) { }
            return Shirt(size, size, new Color(club.R / 255f, club.G / 255f, club.B / 255f, 1f), number);
        }

        private VisualElement Shirt(float width, float height, Color color, string number)
        {
            var frame = new VisualElement();
            frame.style.width = new StyleLength(width);
            frame.style.height = new StyleLength(height);
            frame.style.flexShrink = new StyleFloat(0f);
            frame.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => frame.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            frame.pickingMode = PickingMode.Ignore;
            float body = width * 0.5f;
            var shirt = new VisualElement();
            shirt.style.width = new StyleLength(body);
            shirt.style.height = new StyleLength(height * 0.78f);
            shirt.style.backgroundColor = new StyleColor(color);
            shirt.style.borderTopLeftRadius = shirt.style.borderTopRightRadius = new StyleLength(body * 0.18f);
            shirt.style.borderBottomLeftRadius = shirt.style.borderBottomRightRadius = new StyleLength(2f);
            shirt.style.alignItems = new StyleEnum<Align>(Align.Center);
            shirt.pickingMode = PickingMode.Ignore;
            var collar = new VisualElement();
            collar.style.width = new StyleLength(body * 0.42f);
            collar.style.height = new StyleLength(height * 0.12f);
            collar.style.backgroundColor = new StyleColor(ShirtTrim);
            collar.style.borderBottomLeftRadius = collar.style.borderBottomRightRadius = new StyleLength(body * 0.2f);
            collar.pickingMode = PickingMode.Ignore;
            shirt.Add(collar);
            if (!string.IsNullOrEmpty(number))
            {
                bool light = 0.299f * color.r + 0.587f * color.g + 0.114f * color.b > 0.63f;
                var digits = Text(PanelText.Bold(number), height * (number.Length > 2 ? 0.26f : 0.34f),
                    light ? new Color(0.07f, 0.09f, 0.15f, 1f) : Color.white, rich: true, wrap: false);
                digits.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                digits.style.marginTop = new StyleLength(height * 0.02f);
                digits.pickingMode = PickingMode.Ignore;
                shirt.Add(digits);
            }
            if (_absolute)
            {
                foreach (bool left in new[] { true, false })
                {
                    var sleeve = new VisualElement();
                    sleeve.style.position = new StyleEnum<Position>(Position.Absolute);
                    sleeve.style.width = new StyleLength(width * 0.2f);
                    sleeve.style.height = new StyleLength(height * 0.3f);
                    sleeve.style.top = new StyleLength(height * 0.22f);
                    if (left) sleeve.style.left = new StyleLength(width * 0.08f);
                    else sleeve.style.right = new StyleLength(width * 0.08f);
                    sleeve.style.backgroundColor = new StyleColor(color);
                    sleeve.style.borderTopLeftRadius = sleeve.style.borderTopRightRadius =
                        sleeve.style.borderBottomLeftRadius = sleeve.style.borderBottomRightRadius = new StyleLength(3f);
                    sleeve.pickingMode = PickingMode.Ignore;
                    frame.Add(sleeve);
                }
            }
            frame.Add(shirt);
            return frame;
        }

        private VisualElement Picture(ArtworkImage artwork, float width, float height) => Picture(artwork, width, height, 0, false);

        private VisualElement Picture(ArtworkImage artwork, float width, float height, int maxSize, bool crop)
        {
            if (artwork == null) return null;
            VisualElement picture;
            try
            {
                var image = new Image();
                Try(() =>
                {
                    // This enum is in an optional interop assembly on some builds.
                    var scale = typeof(Image).GetProperty("scaleMode");
                    if (scale?.CanWrite == true && scale.PropertyType.IsEnum)
                        scale.SetValue(image, Enum.Parse(scale.PropertyType, crop ? "ScaleAndCrop" : "ScaleToFit"));
                });
                picture = image;
            }
            catch (Exception) { picture = new VisualElement(); }

            picture.pickingMode = PickingMode.Ignore;
            picture.style.width = new StyleLength(width);
            picture.style.height = new StyleLength(height);
            picture.style.flexShrink = new StyleFloat(0f);
            if (_textures.TryGetValue(artwork, out var texture))
            {
                if (texture != null) SetPicture(picture, texture);
            }
            else
            {
                int maximumSize = maxSize > 0 ? maxSize : Math.Clamp((int)Math.Ceiling(Math.Max(width, height) * 2f), 64, 384);
                if (ReferenceEquals(artwork, _model?.Artwork?.MvpPortrait))
                    maximumSize = Math.Max(maximumSize, (int)MvpPortraitSize * 2);
                if (!_pendingArtwork.TryGetValue(artwork, out var targets))
                    _pendingArtwork.Add(artwork, targets = new List<ArtworkTarget>());
                targets.Add(new ArtworkTarget(RxArtworkSlot, picture, maximumSize));
            }
            return picture;
        }

        // Dormant deck pages may still own undecoded faces. Wake the visibility
        // scan on layout, scrolling and page activation, not on each idle tick.
        private bool _a3ArtDirty, _a3ArtFallback;

        private void A3WatchArt(ScrollView view, RxBindings owner)
        {
            _a3ArtDirty = true;
            if (_a3ArtFallback) return;
            if (!Try(() =>
            {
                var target = view.contentContainer;
                var layout = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(
                    new Action<GeometryChangedEvent>(_ => { if (!owner.Retired) _a3ArtDirty = true; }));
                target.RegisterCallback(layout, TrickleDown.NoTrickleDown);
                owner.Detach.Add(() => target.UnregisterCallback(layout, TrickleDown.NoTrickleDown));
                var scroll = DelegateSupport.ConvertDelegate<EventCallback<ChangeEvent<float>>>(
                    new Action<ChangeEvent<float>>(_ => { if (!owner.Retired) _a3ArtDirty = true; }));
                view.RegisterCallback(scroll, TrickleDown.TrickleDown);
                owner.Detach.Add(() => view.UnregisterCallback(scroll, TrickleDown.TrickleDown));
            })) _a3ArtFallback = true; // stripped event type: retain the original visible-only loader
        }

        private void TickArtwork()
        {
            if (_decode is { } decoded)
            {
                if (!decoded.Work.IsCompleted) return;
                if (!_open || !_pendingArtwork.TryGetValue(decoded.Image, out var targets))
                {
                    _decode = null;
                    return;
                }
                if (!PageReady()) { _decode = null; return; }
                if (_controller.GameBusy() || !_tabViews[_pageIndex].contentViewport.worldBound.Overlaps(_box.worldBound)) return;

                _decode = null;
                var (pixels, error) = decoded.Work.GetAwaiter().GetResult();
                if (!targets.Exists(target => target.Page == RxArtworkSlot))
                    return; // the tab changed, so its result is no longer needed
                _pendingArtwork.Remove(decoded.Image);
                Trail.Mark("picture upload " + (pixels == null ? "failed" : "ok"));
                var texture = UploadPicture(decoded.Image, pixels, error);
                _textures[decoded.Image] = texture;
                if (texture != null)
                    foreach (var target in targets) SetPicture(target.Element, texture);
                return; // at most one upload per frame
            }

            if (_rxRoot != null && !_a3ArtDirty && !_a3ArtFallback) return;
            if (!_open || _pendingArtwork.Count == 0 || _controller.GameBusy() || !PageReady()) return;
            var viewport = _tabViews[_pageIndex].contentViewport.worldBound;
            foreach (var (image, targets) in _pendingArtwork)
            {
                var target = targets.Find(item => item.Page == RxArtworkSlot && viewport.Overlaps(item.Element.worldBound));
                if (target == null) continue;
                int maximumSize = target.MaximumSize;
                _decode = new DecodeWork(image, Task.Run<(ArtworkPixels, Exception)>(() =>
                {
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (image.Bytes == null) throw new InvalidDataException("The artwork is unavailable.");
                            // Render loads the decoder on the UI thread before the page is created.
                            return (ArtworkPixels.Decode(image, maximumSize), null);
                        }
                    }
                    catch (Exception e) { return (null, e.GetBaseException()); }
                }));
                return;
            }
            _a3ArtDirty = false;
        }

        private static void SetPicture(VisualElement element, Texture2D texture)
        {
            if (element is Image image && Try(() => image.image = texture)) return;
            Try(() => element.style.backgroundImage = new StyleBackground(texture));
        }

        // face-cover-v1 (jacob 12-18 '플레이어 사진이 너무 눌러서 나와'): a player photo
        // fills its box like CSS object-fit: cover, anchored to the top so the head
        // stays in view. Plain SetPicture stretches a 3:4 face into a square box.
        private static bool _faceCoverOk = true;
        private static System.Reflection.PropertyInfo _faceScale;
        // Fable c64 FIX-1: a shared slot (GOAL band photo) can show a crest after a
        // face; drop the inline cover fit so the crest is not zoomed and cut.
        private static void ClearFaceFit(VisualElement element)
        {
            if (element is Image || !_faceCoverOk) return;
            Try(() =>
            {
                element.style.backgroundSize = new StyleBackgroundSize(StyleKeyword.Null);
                element.style.backgroundPositionX = new StyleBackgroundPosition(StyleKeyword.Null);
                element.style.backgroundPositionY = new StyleBackgroundPosition(StyleKeyword.Null);
            });
        }
        private static void SetFacePicture(VisualElement element, Texture2D texture)
        {
            SetPicture(element, texture);
            if (texture == null) return;
            if (element is Image image)
            {
                // Image defaults to ScaleToFit (letterbox). Same reflection as Picture().
                Try(() =>
                {
                    _faceScale ??= typeof(Image).GetProperty("scaleMode");
                    if (_faceScale?.CanWrite == true && _faceScale.PropertyType.IsEnum)
                        _faceScale.SetValue(image, Enum.Parse(_faceScale.PropertyType, "ScaleAndCrop"));
                });
                return;
            }
            if (!_faceCoverOk) return;
            _faceCoverOk = Try(() =>
            {
                element.style.backgroundSize = new StyleBackgroundSize(new BackgroundSize(BackgroundSizeType.Cover));
                element.style.backgroundPositionX = new StyleBackgroundPosition(new BackgroundPosition(BackgroundPositionKeyword.Center));
                element.style.backgroundPositionY = new StyleBackgroundPosition(new BackgroundPosition(BackgroundPositionKeyword.Top));
            });
        }

        private Texture2D UploadPicture(ArtworkImage artwork, ArtworkPixels pixels, Exception error, bool allowNativeFallback = true, bool keep = false)
        {
            if (!_textureApisChecked)
            {
                _textureApisChecked = true;
                var texture = typeof(Texture2D);
                _uploadPointer = texture.GetMethod("LoadRawTextureData", new[] { typeof(IntPtr), typeof(int) });
                _uploadBytes = texture.GetMethod("LoadRawTextureData", new[] { typeof(Il2CppStructArray<byte>) });
                _uploadColors = texture.GetMethod("SetPixels32", new[] { typeof(Il2CppStructArray<Color32>) });
                _applyPixels = texture.GetMethod("Apply", new[] { typeof(bool), typeof(bool) })
                    ?? texture.GetMethod("Apply", Type.EmptyTypes);
                var imageConversion = Type.GetType("UnityEngine.ImageConversion, UnityEngine.ImageConversionModule", throwOnError: false);
                _nativeDecode = imageConversion?.GetMethod("LoadImage",
                    new[] { typeof(Texture2D), typeof(Il2CppStructArray<byte>), typeof(bool) });
            }

            string reason = error?.Message ?? "FM did not expose a texture upload API.";
            if (pixels != null && _applyPixels != null && (_uploadPointer != null || _uploadBytes != null || _uploadColors != null))
            {
                Texture2D texture = null;
                try
                {
                    texture = (Texture2D)Activator.CreateInstance(typeof(Texture2D),
                        pixels.Width, pixels.Height, TextureFormat.RGBA32, false);
                    UploadPixels(texture, pixels.Rgba);
                    _applyPixels.Invoke(texture, _applyPixels.GetParameters().Length == 0 ? null : new object[] { false, !keep });
                    return texture;
                }
                catch (Exception e)
                {
                    if (texture != null) UnityEngine.Object.Destroy(texture);
                    reason = e.GetBaseException().Message;
                }
            }

            // Small images have a native compatibility fallback on builds lacking the upload methods.
            if (allowNativeFallback && _nativeDecode != null && error is not InvalidDataException &&
                artwork.Contents.IsValueCreated && artwork.Bytes is { Length: <= 262144 } bytes)
            {
                Texture2D texture = null;
                try
                {
                    texture = (Texture2D)Activator.CreateInstance(typeof(Texture2D), 2, 2);
                    if (_nativeDecode.Invoke(null, new object[] { texture, Il2CppBytes(bytes), true }) is true)
                        return texture;
                }
                catch (Exception e) { reason = e.GetBaseException().Message; }
                if (texture != null) UnityEngine.Object.Destroy(texture);
            }

            LogArtworkError(reason);
            return null;
        }

        private void UploadPixels(Texture2D texture, byte[] rgba)
        {
            if (_uploadPointer != null)
            {
                var pinned = GCHandle.Alloc(rgba, GCHandleType.Pinned);
                try
                {
                    _uploadPointer.Invoke(texture, new object[] { pinned.AddrOfPinnedObject(), rgba.Length });
                    return;
                }
                catch (Exception) when (_uploadBytes != null || _uploadColors != null) { }
                finally { pinned.Free(); }
            }
            if (_uploadBytes != null)
            {
                try
                {
                    _uploadBytes.Invoke(texture, new object[] { Il2CppBytes(rgba) });
                    return;
                }
                catch (Exception) when (_uploadColors != null) { }
            }
            var colors = new Il2CppStructArray<Color32>(rgba.Length / 4);
            for (int i = 0; i < rgba.Length; i += 4)
                colors[i / 4] = new Color32 { r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], a = rgba[i + 3] };
            _uploadColors.Invoke(texture, new object[] { colors });
        }

        private static Il2CppStructArray<byte> Il2CppBytes(byte[] source)
        {
            var target = new Il2CppStructArray<byte>(source.Length);
            for (int i = 0; i < source.Length; i++) target[i] = source[i];
            return target;
        }

        private void LogArtworkError(string message)
        {
            if (_loggedArtworkError) return;
            _loggedArtworkError = true;
            Plugin.L.LogWarning("Season artwork could not be displayed: " + message);
        }

        /// <summary>True when a report page is on screen (not the loading message), so its pictures can load.</summary>
        private bool PageReady() =>
            _box != null && _tabViews != null && _pageIndex >= 0 && _pageIndex < _tabViews.Length && _tabViews[_pageIndex] != null;

        private void ClearArtwork()
        {
            foreach (var texture in _textures.Values)
            {
                try { if (texture != null) UnityEngine.Object.Destroy(texture); }
                catch (Exception e) { Plugin.L.LogDebug("Season artwork cleanup: " + e.Message); }
            }
            _textures.Clear();
            _pendingArtwork.Clear();
            if (_disabled) _decode = null;
        }
    }
}
