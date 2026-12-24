using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    // pair-face-v1 (jacob 12-23 19:22 KST "거기 계속 얼굴들이 안 나와", "상대팀인데"): the photos of the scorer and the assister under our GOAL
    // scene, of both sides. The opponents were known by name only, and the artwork load looks up our own men, so theirs were never found; with
    // the scorer card on the web ours were not read either. Now the match rows give the opponents' IDs, their photos are located once at the
    // start of the match on a worker, and only the two men of a goal are ever decoded.
    internal sealed partial class ReportPanel
    {
        private readonly Dictionary<string, uint> _theirIds = new(StringComparer.OrdinalIgnoreCase);   // 0 = two men of that name
        private readonly HashSet<string> _theirListed = new(StringComparer.OrdinalIgnoreCase);         // looked for in the scouting lists
        private readonly List<uint> _theirAsk = new();
        private object _theirMen;
        private string _theirMatch;
        private long _pairFaceNext;
        private int _pairFaceSerial = -1, _pairFaceTries;
        private bool _pairFaceTold;

        private void TickPairFaces(long now)
        {
            if (now < _pairFaceNext) return;
            _pairFaceNext = now + 200;
            if (!_igOn || _igBroken) return;
            try
            {
                if (LiveMatch.MatchNow is not { } m) return;
                string match = m.date + "|" + m.home + "|" + m.away;
                if (match != _theirMatch) { _theirMatch = match; _theirIds.Clear(); _theirListed.Clear(); _theirAsk.Clear(); _theirMen = null; }
                var men = m.mineHome ? m.aMen : m.hMen;
                if (men != null && !ReferenceEquals(men, _theirMen))
                {
                    _theirMen = men;
                    foreach (var p in men) if (p?.id is uint id) KnowTheirMan(p.name, id);
                }
                if (_theirAsk.Count > 0 && LabFaces.Find(_theirAsk)) _theirAsk.Clear();
                if (_goalPair is not { } g || _gtUp) return;
                if (_pairFaceSerial != _goalPairSerial) { _pairFaceSerial = _goalPairSerial; _pairFaceTries = 0; _pairFaceTold = false; }
                bool own = g.Kind == GoalPair.GoalKind.Own;
                if (!_pairFaceTold && _pair is { Up: true } r && (DateTime.UtcNow - r.In).TotalSeconds > 2) { _pairFaceTold = true; TellPairFaces(g, own); }
                WantPairFaces((g.Scorer?.Name, g.Theirs != own), (own ? null : g.Assist?.Name, g.Theirs));
            }
            catch (Exception e)
            {
                _pairFaceNext = now + 60000;
                try { Plugin.L.LogWarning("[goal-face] " + e.GetBaseException().Message); } catch (Exception) { }
            }
        }

        // Two seconds after the names came: whose photo stands there, and for a missing one how far it got.
        private void TellPairFaces(GoalPair g, bool own)
        {
            string One(string name, bool theirs)
            {
                if (string.IsNullOrWhiteSpace(name)) return "-";
                string side = theirs ? "theirs " : "ours ";
                if (TryLookupCachedScorerFace(name, name, out _, theirs)) return side + "shown";
                if (!theirs) return side + (ResolveLiveHubFace(name).Image == null ? "no picture" : "not read yet");
                if (!_theirIds.TryGetValue(name.Trim(), out uint id)) return side + "no id (" + _theirIds.Count + " known)";
                return side + id + (id == 0 ? " two of that name" : LabFaces.Has(id) ? " found, not read yet" : LabFaces.Looked(id) ? " not in the packs" : " still looking");
            }
            Plugin.L.LogInfo("[goal-face] scorer " + One(g.Scorer?.Name, g.Theirs != own) + " · assister " + One(own ? null : g.Assist?.Name, g.Theirs));
        }

        private void KnowTheirMan(string name, long id)
        {
            name = name?.Trim();
            if (string.IsNullOrEmpty(name) || id is <= 0 or > uint.MaxValue) return;
            if (_theirIds.TryGetValue(name, out uint had)) { if (had != id) _theirIds[name] = 0; return; }
            _theirIds[name] = (uint)id;
            _theirAsk.Add((uint)id);
        }

        private void WantPairFaces(params (string Name, bool Theirs)[] men)
        {
            if (_scorerPreloadTask != null || _scorerUploadQueue != null || _pairFaceTries >= 6 ||
                _scorerHomeRaw != _igHomeRaw || _scorerAwayRaw != _igAwayRaw) return;
            var requests = new List<(string Name, ArtworkImage Image)>(2);
            foreach (var (name, theirs) in men)
            {
                if (string.IsNullOrWhiteSpace(name) || TryLookupCachedScorerFace(name, name, out _, theirs)) continue;
                var (key, image) = theirs ? OpponentFace(name) : ResolveLiveHubFace(name);
                if (key != null && image?.Contents != null && !_scorerPortraitSources.ContainsKey(image.Contents)) requests.Add((key, image));
            }
            if (requests.Count == 0) return;
            _pairFaceTries++;
            ReadScorerFaces(_scorerHomeRaw, _scorerAwayRaw, requests);
        }

        // By ID only, never through our own men's names: from the match rows or FM's goal line, else a man of that exact name and club in the
        // scouting lists that are already loaded.
        private (string Key, ArtworkImage Image) OpponentFace(string raw)
        {
            raw = raw?.Trim();
            if (string.IsNullOrEmpty(raw)) return default;
            var data = LiveHub.LastSeasonData;
            if (!_theirIds.TryGetValue(raw, out uint id) && data != null && LiveMatch.MatchNow is { } m && _theirListed.Add(raw))
            {
                string club = m.mineHome ? m.away : m.home;
                uint one = 0; bool two = false;
                foreach (var list in new[] { data.Shortlist, data.SearchList, data.ScoutedList })
                    if (list != null)
                        foreach (var p in list)
                        {
                            if (p?.PersonId is not uint pid || !string.Equals(raw, p.Name, StringComparison.OrdinalIgnoreCase) ||
                                !string.Equals(club, p.ClubName, StringComparison.OrdinalIgnoreCase)) continue;
                            two |= one != 0 && one != pid; one = pid;
                        }
                if (one != 0 && !two) { KnowTheirMan(raw, one); id = one; }
            }
            if (id == 0) return default;
            var art = data?.Artwork;
            var image = art?.Face(id);
            if (image == null || ReferenceEquals(image, art.Kit)) image = LabFaces.Image(id);
            return image == null ? default : ("opp/" + id.ToString(CultureInfo.InvariantCulture), image);
        }
    }
}
