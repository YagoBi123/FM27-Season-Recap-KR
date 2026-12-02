using System.Collections.Generic;
using System.Text;

namespace YagobiManager.Core
{
    /// <summary>Cuts a character stream into lines at \n, \r\n and a lone \r (progress bars redraw with \r).</summary>
    public sealed class LineSplitter
    {
        private readonly StringBuilder _line = new StringBuilder();
        private bool _afterCr;

        public IEnumerable<string> Feed(char[] buffer, int count)
        {
            var result = new List<string>();
            for (int i = 0; i < count; i++)
            {
                char c = buffer[i];
                if (c == '\n')
                {
                    if (!_afterCr) result.Add(Take());
                    _afterCr = false;
                    continue;
                }
                _afterCr = false;
                if (c == '\r') { result.Add(Take()); _afterCr = true; continue; }
                if (_line.Length < 4000) _line.Append(c);
            }
            return result;
        }

        /// <summary>What is left after the stream ended, or null.</summary>
        public string Flush()
        {
            return _line.Length > 0 ? Take() : null;
        }

        private string Take()
        {
            string s = _line.ToString();
            _line.Clear();
            return s;
        }
    }
}
