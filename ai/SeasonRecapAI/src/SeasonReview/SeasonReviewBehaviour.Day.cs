using System;
using System.Threading.Tasks;

namespace SeasonReview
{
    internal sealed partial class SeasonController
    {
        private bool _dayAtWhistle, _dayEnrich;
        private IntPtr _dayGame;
        private long _dayStarted, _dayNext, _dayIdle, _longReadAt;
        private bool _dayEnrichSoon;
        private Task<LiveHub.DayPacket> _dayWork;
        private int _dayMisses, _dayAnswered, _dayRequested;
        private GameRecord _dayForRetry;
        private string _dayRun;

        // LastFixture may need one of A's bounded retries. Hold the finished
        // managed rows until the same run confirms, never issue another FM read.
        partial void RetryWhistleDay(ref bool handled)
        {
            if (_dayForRetry == null || _dayRun != _whistle.Run || !LiveMatch.SameWhistle(_whistle) ||
                _dayGame != _whistleGame || Environment.TickCount64 - _dayStarted > 12000 ||
                LiveHub.WhistleResult == null) return;
            _dayWork = LiveHub.PrepareDay(_dayForRetry, true);
            _dayForRetry = null;
            handled = true;
        }

        partial void StartWhistleDay(SI.Bindable.Bindings bindings, ref bool started) => started = TryDayRefresh(bindings, true);
        partial void IsWhistleDay(ref bool active) => active |= _job == Job.DayRefresh && _dayAtWhistle;

        // A date change wins over scouting, the 20 s fallback timer and weekly work.
        // Keep the game-busy and match guards. The full report still owns first load,
        // explicit user refresh, manager/season change, rewind and missing identities.
        private bool CheckNewDay()
        {
            long now = Environment.TickCount64;
            if (now < _dayNext || _dayWork != null || !LiveServer.Running || !LiveHub.ClientActive ||
                LiveMatch.LiveNow || MatchByRead || GameBusy() || LiveHub.GameDate is not DateTime last) return false;
            _dayNext = now + 450;
            var b = GameReader.TryGetBindings();
            if (b == null || BusyInGame(b)) return false;
            var value = GameReader.KeepDay(b, _owner) ?? GameReader.Peek(b, "CurrentGameDate");
            if (!GameText.TryParseGameDate(value, out var day) || day.Date <= last.Date) return false;
            LiveHub.WantsRefresh(day); // record the FM date for the app's held-day indicator
            return _dayMisses < 2 && TryDayRefresh(b, false);
        }

        private bool TryDayRefresh(SI.Bindable.Bindings b, bool whistle)
        {
            if (b == null || _dayWork != null || _reader.Busy || _job != Job.None ||
                GameReader.Peek(b, "GameProcessing") == "True") return false;
            var game = CurrentGamePointer(b);
            if (game == IntPtr.Zero || !_reader.Start(b, _owner, LiveHub.DayPlan, OnDayRefresh)) return false;
            _job = Job.DayRefresh;
            _dayAtWhistle = whistle;
            _dayRun = whistle ? _whistle.Run : null;
            _dayGame = game;
            _bindings = b;
            _dayStarted = Environment.TickCount64;
            if (!whistle) LiveHub.DayStarted();
            if (!whistle && !_inboxReader.Busy) InboxRead.AskDay();
            return true;
        }

        private void OnDayRefresh(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            _dayAnswered = _reader.Answered;
            _dayRequested = _reader.Requested;
            var current = GameReader.TryGetBindings();
            if (raw == null || current == null || CurrentGamePointer(current) != _dayGame)
            {
                DayMiss("game changed");
                return;
            }
            if (_dayAtWhistle && LiveHub.WhistleResult == null && _needResult)
            {
                _dayForRetry = raw;
                return;
            }
            _dayWork = LiveHub.PrepareDay(raw, _dayAtWhistle);
        }

        private void FinishDayRefresh()
        {
            if (_dayForRetry != null && (!_needResult || _dayRun != _whistle.Run ||
                Environment.TickCount64 - _dayStarted > 12000 || !LiveMatch.SameWhistle(_whistle)))
            {
                var raw = _dayForRetry;
                _dayForRetry = null;
                if (!_needResult && _dayRun == _whistle.Run && _dayGame == _whistleGame &&
                    LiveMatch.SameWhistle(_whistle) && Environment.TickCount64 - _dayStarted <= 12000 &&
                    LiveHub.WhistleResult == null && LiveSnapshot.SettledOnDay(raw, _whistle))
                {
                    _dayWork = LiveHub.PrepareDay(raw, true);
                    Plugin.L.LogInfo("[ft-read] settled calendar only, details pending");
                }
                else DayMiss("FT not confirmed");
            }
            var work = _dayWork;
            if (work == null || !work.IsCompleted) return;
            _dayWork = null;
            try
            {
                var packet = work.GetAwaiter().GetResult();
                var b = GameReader.TryGetBindings();
                if (packet == null || b == null || CurrentGamePointer(b) != _dayGame ||
                    (_dayAtWhistle && (_dayRun != _whistle.Run || !LiveMatch.SameWhistle(_whistle))) ||
                    GameReader.Peek(b, "GameProcessing") == "True" ||
                    (GameText.TryParseGameDate(GameReader.KeepDay(b, _owner), out var day) && day.Date != packet.Day) ||
                    (GameReader.DayFileName(b) is { Length: > 0 } file && file != packet.FileName) ||
                    !LiveHub.PublishDay(packet))
                {
                    DayMiss("incomplete or superseded");
                    return;
                }
                _dayMisses = 0;
                _dayIdle = Environment.TickCount64;
                bool stale = LiveHub.LastSeasonData?.Date is not DateTime full || (packet.Day - full.Date).TotalDays >= 7;
                _dayEnrich = packet.Enrich || stale;
                _dayEnrichSoon = stale || _dayAtWhistle;   // enrich-calm-v1: nothing full yet, a week behind, or a match just ended
                LiveHub.NoClub(null, null, false);
                Plugin.L.LogInfo($"Yagobi: full read day {packet.Day:yyyy-MM-dd} [day] {(_dayAtWhistle ? "FT" : "refresh")} " +
                    $"{_dayIdle - _dayStarted} ms, {_dayAnswered}/{_dayRequested} values, " +
                    $"max {_reader.DayWorstMs:0.00} ms, over8={_reader.DayOver8}");
                _nextLiveCheck = DateTime.UtcNow.AddSeconds(1);
            }
            catch (Exception error) { DayMiss(error.GetType().Name); }
        }

        private void DayMiss(string reason)
        {
            _dayNext = Environment.TickCount64 + 600;
            _dayMisses++;
            if (_dayMisses <= 2) Plugin.L.LogInfo("Yagobi [day] previous snapshot kept: " + reason);
            if (_dayAtWhistle || _dayMisses >= 2) LiveHub.RequestTableRefresh();
        }

        // enrich-calm-v1 (jacob 12-24 'FM 렉이 많아진거같은데 … 메세지 넘길떄'): since 7 the long read (about 50 s) started 10 s after
        // nearly every game day, right while the manager reads the day's messages. An ordinary day now waits for 30 s without a new
        // day and at least 2 minutes since the last long read began; the three cases above keep the old 10 s.
        private bool EnrichmentDue => _dayEnrich && (_dayEnrichSoon
            ? Environment.TickCount64 - _dayIdle >= 10000
            : Environment.TickCount64 - _dayIdle >= 30000 && Environment.TickCount64 - _longReadAt >= 120000);
    }
}
