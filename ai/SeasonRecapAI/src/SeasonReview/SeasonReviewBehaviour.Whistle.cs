using System;

namespace SeasonReview
{
    internal sealed partial class SeasonController
    {
        // speed1-ft. Only Update touches bindings. No forced writes, hotkey reports,
        // second owner or recursive reads in a completion callback.
        partial void StartWhistleDay(SI.Bindable.Bindings bindings, ref bool started);
        partial void IsWhistleDay(ref bool active);
        partial void RetryWhistleDay(ref bool handled);
        private LiveMatch.Whistle _whistle;
        private IntPtr _whistleGame;
        private bool _needResult, _needDay;
        private int _whistleTries;
        private long _retryResultAt;

        private bool WhistleReadAllowed()
        {
            bool active = _job == Job.WhistleResult;
            IsWhistleDay(ref active);
            return active && _bindings != null && LiveMatch.SameWhistle(_whistle) &&
                GameReader.Peek(_bindings, "GameProcessing") != "True" && CurrentGamePointer(_bindings) == _whistleGame;
        }

        private bool TryWhistle()
        {
            if (LiveMatch.PendingWhistle is { } pending)
            {
                LiveMatch.PendingWhistle = null;
                _whistle = pending;
                _whistleGame = IntPtr.Zero;
                _whistleTries = 0;
                _retryResultAt = 0;
                _needResult = _needDay = true;
                LiveHub.WhistleResult = null;
                Plugin.L.LogInfo("[ft-read] FullTime queued");
                // ft-page-v1 (jacob 12-26, Ipswich: the win scene was dropped, he had left): the result and day reads below hold the
                //   reader until FM files the result (7-14 s), so the page heard of the whistle too late. It is told first, once.
                if (LiveServer.Running && LiveHub.ClientActive && Plugin.LiveMatchTable?.Value != false && TryLiveMatch())
                {
                    _nextMatchRead = DateTime.UtcNow.AddSeconds(MatchPerf.FullSeconds);
                    return true;
                }
            }
            if (!_needResult && !_needDay) return false;
            long now = Environment.TickCount64;
            // ft-wait-v1 (PC 36bfab88: FM files the result only after the FT screen; 3 tries in 3.5 s gave up and the record waited
            //   148 s for the day read): keep asking for up to 4 min, every 0.75 s for the first 4 tries, then every 4 s.
            if (!LiveMatch.SameWhistle(_whistle) || now - _whistle.At > 240000)
            {
                _needResult = _needDay = false;
                LiveHub.RequestTableRefresh();
                return false;
            }
            if (!LiveServer.Running || !LiveHub.ClientActive || Plugin.LiveMatchTable?.Value == false) return false;
            if (!_needDay && now < _retryResultAt) return false;
            try
            {
                var b = GameReader.TryGetBindings();
                if (b == null || GameReader.Peek(b, "GameProcessing") == "True") return false;
                var game = CurrentGamePointer(b);
                if (game == IntPtr.Zero) return false;
                if (_whistleGame != IntPtr.Zero && game != _whistleGame)
                { _needDay = _needResult = false; return false; }
                _whistleGame = game;
                if (_needResult && now >= _retryResultAt)
                {
                    var spec = SeasonSpec.BuildLastFixture().Value(SeasonSpec.Team + ".Name", "GameProcessing");
                    spec.RequestFrames = 12;
                    if (!_reader.Start(b, _owner, spec, OnWhistleResult)) return false;
                    _bindings = b;
                    _job = Job.WhistleResult;
                    _whistleTries++;
                    _retryResultAt = now + 750;
                    return true;
                }
                if (_needDay)
                {
                    bool started = false;
                    StartWhistleDay(b, ref started);
                    if (started) _needDay = false;
                    else LiveHub.RequestTableRefresh();
                    return started;
                }
            }
            catch (Exception e) { Plugin.L.LogWarning("[ft-read] " + e.Message); _needResult = _needDay = false; LiveHub.RequestTableRefresh(); }
            return false;
        }

        private void OnWhistleResult(GameRecord raw)
        {
            var b = _bindings;
            _bindings = null;
            _job = Job.None;
            bool ok = false;
            try
            {
                if (raw == null || b == null || CurrentGamePointer(b) != _whistleGame ||
                    !LiveMatch.SameWhistle(_whistle) || raw.Get("GameProcessing") == "True") return;
                var club = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name"));
                if (club != (_whistle.MineHome ? _whistle.Home : _whistle.Away)) return;
                ok = LiveMatch.ConfirmWhistle(_whistle, LiveMatch.ReadWhistle(raw, club));
            }
            catch (Exception e) { Plugin.L.LogWarning("[ft-read] " + e.Message); }
            finally
            {
                _needResult = !ok && _whistleTries < 64;
                _retryResultAt = Environment.TickCount64 + (_whistleTries < 4 ? 750 : 4000);
                bool replaying = false;
                if (!_needDay && ok) RetryWhistleDay(ref replaying);
                if (!_needDay && !replaying && (ok || !_needResult)) LiveHub.RequestTableRefresh();
                if (ok || _whistleTries <= 4 || _whistleTries % 10 == 0 || !_needResult) Plugin.L.LogInfo($"[ft-read] result #{_whistleTries} {(ok ? "published" : "pending")} +{Environment.TickCount64 - _whistle.At} ms");
            }
        }
    }
}
