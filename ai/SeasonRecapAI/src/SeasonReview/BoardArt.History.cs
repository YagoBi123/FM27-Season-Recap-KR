using System;
using System.Collections.Generic;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        // Only committed pages enter this bounded history. It never owns a texture.
        internal sealed class History
        {
            private readonly Dictionary<string, Card> _shown = new(StringComparer.Ordinal);
            private string _match, _style;
            private int _us = -1, _them = -1;
            internal bool Scored, Corrected;
            internal int Revision;
            internal bool Observe(string match, string style, int us, int them)
            {
                bool reset = _match != match || _style != style;
                if (reset)
                {
                    _match = match; _style = style; _us = _them = -1;
                    _shown.Clear(); Scored = Corrected = false; ++Revision;
                }
                if (us < 0 || them < 0) return reset;
                bool back = _us > us || _them > them;
                if (back)
                {
                    _shown.Clear(); Scored = false; Corrected = true; ++Revision;
                }
                else if (_us >= 0 && us > _us && them == _them)
                {
                    Scored = us == _us + 1;
                    Corrected = false;
                }
                else if (them > _them) Scored = false;
                _us = us; _them = them;
                return reset || back;
            }
            internal Card Last(string key) => _shown.TryGetValue(key, out var page) ? page : null;
            internal void Accept(string key, Card card)
            {
                if (_shown.Count >= 40 && !_shown.ContainsKey(key)) _shown.Clear();
                _shown[key] = card;
                Scored = Corrected = false;
            }
        }
    }
}