using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>
    /// review-aside-v1: the report document of a full read, made on a worker. It was made on the game's thread and held FM for 50 to 77 ms after every long read
    /// (PC 12-26: about once a minute while days pass). Only FM's money formatter belongs to the game's thread, so the worker writes with the amounts that are
    /// already known and lists the others; the game's thread formats those few and the worker makes the document again.
    /// </summary>
    internal sealed class ReviewDraft
    {
        internal SeasonData Data { get; private set; }
        internal Strings Strings { get; private set; }
        internal ReportDocument Document { get; private set; }
        /// <summary>The amounts FM has to format before this document may be shown. Empty = it is finished.</summary>
        internal IReadOnlyCollection<double> Missing => _missing;
        private readonly HashSet<double> _missing = new();
        private readonly Func<double, string> _known;
        private readonly string _version;

        /// <param name="known">The amount as FM wrote it before, or null. Called on the worker.</param>
        internal ReviewDraft(SeasonData data, Strings strings, Func<double, string> known, string version)
        {
            Data = data; Strings = strings; _known = known; _version = version;
            Write();
        }

        /// <summary>Worker thread.</summary>
        internal ReviewDraft Write()
        {
            _missing.Clear();
            Document = ReportBuilder.Build(Data, Strings, Amount, _version);
            return this;
        }

        private string Amount(double pounds)
        {
            if (_known(pounds) is { } text) return text;
            _missing.Add(pounds);
            return "£" + pounds.ToString("N0", System.Globalization.CultureInfo.InvariantCulture);
        }

        /// <summary>Game thread: has FM write what is missing. False = nothing was missing, or it did not help.</summary>
        internal bool Ask(Func<double, string> money)
        {
            if (_missing.Count == 0) return false;
            foreach (double pounds in _missing) money(pounds);
            foreach (double pounds in _missing) if (_known(pounds) == null) return false;
            return true;
        }

        /// <summary>Game thread, when FM keeps an amount to itself: as it was before.</summary>
        internal void Finish(Func<double, string> money)
        {
            if (_missing.Count == 0) return;
            _missing.Clear();
            Document = ReportBuilder.Build(Data, Strings, money, _version);
        }
    }
}
