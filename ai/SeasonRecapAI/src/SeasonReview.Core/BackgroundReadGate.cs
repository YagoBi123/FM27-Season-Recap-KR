namespace SeasonReview
{
    // Main-thread only. Reuse the controller's existing busy sample. Nothing is queued per frame.
    internal sealed class BackgroundReadGate
    {
        internal const int SettleMs = 2200;
        private long _game, _idleAt;
        internal bool Hold { get; private set; } = true;

        // A new game or a processing burst starts a new quiet window. This gate never owns a
        // match probe, live tick, hotkey, in-flight read, or manual refresh request.
        internal void Sample(long nowMs, long game, bool processing)
        {
            if (game == 0 || processing || game != _game)
            {
                _game = game;
                _idleAt = nowMs + SettleMs;
            }
            Hold = game == 0 || processing || nowMs < _idleAt;
        }
    }
}
