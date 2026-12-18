"""No .NET or live process. Verify C# integration points and model physical geometry.

Usage: python -B tests/native_contract.py [repo-or-src-root]
Native application, mouse behavior and WebView2 DPI rendering require a Windows pass.
"""
import re
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
project = next((d / "ai/SeasonRecapAI" for d in (root, root / "src")
                if (d / "ai/SeasonRecapAI/src/Yagobi/Overlay.cs").is_file()), None)
assert project, "Pass repo or src root"
read = lambda name: (project / "src/Yagobi" / name).read_text(encoding="utf-8-sig")
program, overlay, bridge = map(read, ("Program.cs", "Overlay.cs", "AddonLayout.cs"))
app = (project / "live/app.js").read_text(encoding="utf-8-sig")

# The dormant report renderer isn't allocated. Cover every form that is allocated.
def kind(query):
    return next((k for k in ("goal", "fj", "note", "pp", "ck", "cap", "rep")
                 if "&" + k + "=1" in query), "chat")


forms = re.findall(r'OvNew\(_home \+ "(\?overlay=1[^"]*)"', program)
keys = {kind(q) for q in forms}
allow = set(re.findall(r'case "(\w+)":', bridge))
assert len(forms) == 7 and keys == {"chat", "cap", "goal", "fj", "pp", "note", "ck"}
assert allow == keys | {"rep"}
assert "new OverlayForm" not in bridge and "new Timer" not in bridge
assert "internal sealed partial class OverlayForm" in overlay
assert "if (!AddonSource(e.Source) || message.Length > 1024)" in program
assert "if (!AddonDashboard()) return;" in bridge
assert "AddonSource(_web.CoreWebView2.Source)" in bridge
assert "source, MainAddress, StringComparison.Ordinal" in bridge
assert "TryGetWebMessageAsString" in program and "AddonMessage(message)" in program
assert "AddonMessage(" not in overlay
assert "MainAddress +" in program and "?mini=1" in program
assert "window.__addonHost = 1" in program
for callback in ("__addonEdit", "__addonScreen"):
    assert "window." + callback in bridge and "window." + callback in app
for cmd in ("probe", "edit", "idle", "clear"):
    assert "addon:" + cmd in bridge and "addon:" + cmd in app
for cmd in ("cache", "layout"):
    assert "addon:" + cmd + ":" in bridge
    assert "layoutSend('" + cmd + "'" in app
assert "if (parts.Length > 9" in bridge and "slot == null || next.ContainsKey" in bridge
assert "_addonKey != parts[0]" in bridge and "if (next.Count == 0) _addonScreens.Remove(parts[0])" in bridge
assert "_addonScreens = null;" in bridge and "if (!cache) RefreshAddon();" in bridge
assert "_addonScreens.Count >= 64" in bridge and "GetDpiForMonitor" in bridge
assert "if (!AddonActive) return;" in bridge and "if (!opening && !_addonEditing && !OverlaysOpen()) return;" in bridge
assert "_addonReopenUntil" in bridge and "if (reopen)" in bridge
assert "if (Main is MainForm owner && owner.AddonActive) owner.AddonWatch(true)" in overlay
assert "LegacyBounds(area, _size, Sc) : AddonBounds(area)" in overlay
assert "_addon == null && alt" in overlay and 'message == "ov:grab") { if (_addon == null' in overlay
assert "int hm = _addon == null" in overlay and "if (_addon != null) return;" in overlay
assert "if (_addon == null) ApplyZoom" in overlay and "_web.ZoomFactor = z" in bridge
assert "window.__ovZ=" in bridge and "window.__ovMax=" in bridge and "window.__ovZoomed(" not in bridge
assert "if (OpenLockedLayout(null)) return;" in program
assert ".X * (area.Width - w)" in bridge and ".Y * (area.Height - h)" in bridge
assert "Read(v[3], 0.6, 2.0" in bridge and "double.TryParse" in bridge
assert not any(x in bridge for x in ("http://", "/api/", "File.Write", "Process.Start", "localStorage"))
print("PASS: host + main WebView static contract, seven hosted windows, strict IPC guards")

# Independent fixture for the intended placement math, no execution of C#.
def key(width, height, dpi):
    return f"{width}x{height}@{round(dpi * 100 / 96)}"


def place(area, pos, css, dpi):
    l, t, aw, ah = area
    x, y, z = pos
    assert 0 <= x <= 1 and 0 <= y <= 1 and .6 <= z <= 2
    s = dpi / 96
    cap = max(300, min(760, int(ah * .75 / s)))
    w = min(aw, int(max(120, min(900, css[0])) * s * z))
    h = min(ah, int(max(24, min(int(cap / z), css[1])) * s * z))
    left, top = l + round(x * (aw - w)), t + round(y * (ah - h))
    assert l <= left <= l + aw - w and t <= top <= t + ah - h
    return left, top, w, h


a, b, c = key(1920,1080,96), key(2560,1440,120), key(1920,1080,144)
assert (a, b, c) == ("1920x1080@100", "2560x1440@125", "1920x1080@150")
cache = {a:(1,0,1), b:(.25,.75,1.2), c:(.5,1,.85)}
original = place((0,0,1920,1080), cache[a], (330,410), 96)
assert original == (1590,0,330,410)
assert place((-2560,0,2560,1440), cache[b], (330,410), 120) == (-2044,619,495,615)
for k, dpi in ((a,96),(b,120),(c,144),(a,96)):
    for area in ((0,0,1920,1080),(-2560,0,2560,1440),(40,-1080,900,600),(20,100,320,240)):
        for size in ((330,410),(820,530),(1920,1080)):
            place(area,cache[k],size,dpi)
del cache[b]
assert place((0,0,1920,1080), cache[a], (330,410), 96) == original and c in cache
cache.clear()
assert not cache
print("PASS: geometry model, DPI, negative origin, clipping, reset and return")
