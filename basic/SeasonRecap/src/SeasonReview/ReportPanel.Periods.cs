using System;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private RecapMode _recapMode;
        private DateTime _recapMonth;
        private bool _periodPicked;
        private Strings _recapStrings;

        // A cached review may be from yesterday. Refresh the automatic choice with
        // today's date, but do not undo a click made while the reader was running.
        private void StartPeriod(PanelModel model)
        {
            if (_periodPicked || !Plugin.RecapOnly || model?.Document?.Data is not { } data) return;
            _recapMode = RecapCalendar.Home(data, RecapCalendar.MidDays, _controller.MonthToastDate);
            _recapMonth = RecapCalendar.Previous(data.Date);
        }

        private void PickPeriod(RecapMode mode)
        {
            if (_model?.Document == null) return;
            _periodPicked = true;
            _recapMode = mode;
            if (mode == RecapMode.Season)
            {
                // An explicit season selection always starts at the cover.
                _rxOld = false;
                _rxIndex = 0;
            }
            _recapSettings = false;
            Render(_model, mode == RecapMode.Season ? 0 : _pageIndex);
        }

        private void PeriodBar(PanelModel model)
        {
            var s = _recapStrings;
            var bar = new VisualElement();
            bar.style.flexDirection = _rowDirection;
            bar.style.alignItems = new StyleEnum<Align>(Align.Center);
            bar.style.flexShrink = new StyleFloat(0f);
            bar.style.backgroundColor = new StyleColor(TitleBg);
            bar.style.borderBottomColor = new StyleColor(CardBorder);
            bar.style.borderBottomWidth = new StyleFloat(1f);
            Pad(bar, 8f, 5f);
            Round(bar, 6f);
            // The header and cover share a texture. Do not cache a 26px thumbnail for the 139px badge.
            bool deck = RxDeck;
            if (Picture(model.Artwork?.Crest, 26f, 26f, deck ? 139 * 2 : 0, false,
                deck ? PeriodCrestSlot : (int?)null) is { } crest)
            {
                bar.Add(crest);
                crest.style.marginRight = new StyleLength(6f);
            }
            var title = Text(PanelText.Bold(model.Club ?? model.Title), 16f, TextColor, rich: true, wrap: false);
            title.tooltip = NoEmoji(model.Title);
            title.style.minWidth = new StyleLength(0f);
            title.style.flexShrink = new StyleFloat(1f);
            title.style.maxWidth = new StyleLength(Length.Percent(24f));
            title.style.marginRight = new StyleLength(12f);
            if (_clip) title.style.overflow = _hidden;
            Try(() => title.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            bar.Add(title);

            var group = new VisualElement();
            group.style.flexDirection = _rowDirection;
            group.style.flexShrink = new StyleFloat(0f);
            group.style.backgroundColor = new StyleColor(BoxBg);
            Round(group, 6f);
            Pad(group, 2f, 1f);
            void Segment(RecapMode mode, string key)
            {
                bool active = _recapMode == mode && !_recapSettings;
                var button = MakeButton(s.Get(key), active ? TabActiveBg : BoxBg, () => PickPeriod(mode));
                button.style.fontSize = new StyleLength(13f);
                button.style.color = new StyleColor(active ? AccentColor : DimColor);
                button.style.borderTopWidth = button.style.borderBottomWidth =
                    button.style.borderLeftWidth = button.style.borderRightWidth = new StyleFloat(0f);
                if (active) button.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold);
                Pad(button, 12f, 4f);
                group.Add(button);
            }
            Segment(RecapMode.Month, "rcu.tab.month");
            Segment(RecapMode.Half, "rcu.tab.half");
            Segment(RecapMode.Season, "rcu.tab.season");
            Segment(RecapMode.History, "rcu.tab.history");
            bar.Add(group);
            var gap = new VisualElement();
            gap.style.flexGrow = new StyleFloat(1f);
            bar.Add(gap);
            AddPngActions(bar);
            string settings = _recapSettings ? "rcu.settings.close" :
                UpdateNotice.Available != null ? "rcu.settings.update" : "rcu.settings";
            var gear = MakeButton(s.Get(settings), TabBg, () =>
            {
                _recapSettings = !_recapSettings;
                Render(_model, _pageIndex);
            });
            SmallButton(gear);
            bar.Add(gear);
            var close = MakeButton(model.Close, CloseBg, () => _closeAsk = true);
            SmallButton(close);
            _closeHot = false;
            OnHover(close, () => _closeHot = true, () => _closeHot = false);
            bar.Add(close);
            RxHeader(bar, periodBar: true);
            _box.Add(bar);
        }

        private void PeriodContent(PanelModel model)
        {
            var s = _recapStrings;
            var d = model.Document.Data;
            _body = new VisualElement();
            _body.style.flexGrow = new StyleFloat(1f);
            _body.style.flexShrink = new StyleFloat(1f);
            _body.style.flexBasis = new StyleLength(0f);
            // rcu-r1e: the box hugs its content in the full window (FitRecapHeight), so the body takes its own height there.
            if (_panelSize == PanelSize.Full && _absolute) Try(() => _body.style.flexBasis = new StyleLength(StyleKeyword.Auto));
            _body.style.minHeight = _body.style.minWidth = new StyleLength(0f);
            _body.style.marginTop = new StyleLength(8f);
            _box.Add(_body);
            if (_recapMode == RecapMode.History)
            {
                var list = new ScrollView(ScrollViewMode.Vertical);
                list.style.flexGrow = new StyleFloat(1f);
                list.Add(Text(PanelText.Bold(s.Get("rcu.tab.history")), 23f, TextColor, rich: true));
                list.Add(Spaced(Text(s.Get("rcu.history.hint"), 13f, DimColor), 4f, 8f));
                AddPastSeasons(list, model.Document);
                _body.Add(list);
                return;
            }
            // rcu fix: a failure in the new pages shows one quiet line instead of turning the whole panel off.
            try { DrawPeriodBody(d, s); }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Recap period page failed: " + e);
                _body.Clear();
                _body.Add(Spaced(Text(s.Get("rcu.h.none"), 13f, DimColor), 4f, 8f));
            }
        }

        private void DrawPeriodBody(SeasonData d, Strings s)
        {
            if (_recapMode == RecapMode.Month)
            {
                var months = MonthBook.ForPanel(d);
                var choices = MonthlyRecap.Available(d, months);
                if (!choices.Contains(_recapMonth)) _recapMonth = choices.LastOrDefault();
                DrawMonthly(_body, d, s, _recapMonth, months, selected =>
                {
                    _recapMonth = selected;
                    PickPeriod(RecapMode.Month);
                });
                return;
            }
            DrawHalfRecap(_body, d, s, () => PickPeriod(RecapMode.Season));
        }
    }
}
