using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The picture, minute, numbers and badges share one moving parent. The crest at
        // the end and the joined voice never move. No previous page of text is retained.
        private void PrepareBoardTurn(ArtBoard a, BoardArt.BoardLook b)
        {
            string id = a.TurnStyle = b.Id;
            int n = id switch
            {
                "bund" or "lcup" or "sce" => 4, "shield" => 5, "pokal" or "dsc" => 3, "sci" => 2,
                "seri" or "nova" or "roar" or "road" or "copa" or "coppa" => 2,
                _ => 0
            };
            for (int i = n; i < a.TurnCount; i++) a.Shutters[i].Hide();
            a.TurnCount = n;
            if (n == 0) return;
            a.Shutters ??= new LabPart[5];
            float width = a.Tall ? BoardArt.Width : BoardArt.Width - BoardArt.PanelW, h = BoardArt.Height, k = a.K;
            for (int i = 0; i < n; i++)
            {
                var item = a.Shutters[i] ??= LabBox(a.Root.Box);
                var box = item.Box;
                int ink;
                float x, y, w, high, round = 0f;
                switch (id)
                {
                    case "bund": case "lcup": case "shield": case "sci":
                        x = width * i / n; y = 0; w = width / n + .6f; high = h;
                        ink = id == "shield" ? b.Clock : i % 2 == 0 ? b.Lead : b.Body;
                        break;
                    case "pokal": case "dsc":
                        x = 0; y = h * i / n; w = width; high = h / n + .6f;
                        ink = id == "pokal" ? i == 0 ? b.Body : i == 1 ? b.Fill : b.Focus : i == 0 ? b.Ink : i == 1 ? b.Fill : b.Foot;
                        break;
                    case "sce":
                        w = i == 0 ? width : 200f - 53f * (i - 1); high = i == 0 ? h : w;
                        round = i == 0 ? 0f : w / 2f;
                        x = (width - w) / 2f; y = i == 0 ? 0f : h + 12f - round;
                        ink = i == 0 ? b.Label : i == 1 ? 0xe23a35 : i == 2 ? b.Fill : b.Focus;
                        break;
                    default:
                        x = i == 0 ? -BoardArt.TurnW : -1f; y = 0f; w = i == 0 ? BoardArt.TurnW : width + 2f; high = h;
                        ink = i == 0 ? -1 : id == "coppa" ? b.Lead : id is "seri" or "nova" ? b.Body : b.Foot;
                        break;
                }
                Round(box, round * k);
                box.style.backgroundColor = ink < 0 ? Color.clear : ArtInk(ink);
                if (ink < 0 && a.Set[(int)Shared.Plain] != null) SetPicture(box, a.Set[(int)Shared.Plain]);
                else box.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                BandRect(box, x * k, y * k, w * k, high * k);
                box.BringToFront();
            }
            a.Panel.Box.BringToFront();
        }

        // Poses only. LabPart caches the last transform and animation stops after the turn.
        private static void TurnBoardPage(ArtBoard a, float t)
        {
            static float Ease(float q) { q = Mathf.Clamp01(q); return q * q * (3f - 2f * q); }
            string id = a.TurnStyle;
            float duration = id switch
            {
                "isle" or "facup" => .42f, "liga" => .38f, "bund" => .53f, "lcup" => .55f, "sci" => .45f,
                "shield" or "sce" or "coppa" => .62f, "dsc" => .56f, "pokal" => .52f,
                "nova" => .75f, "seri" => .55f, "copa" or "roar" or "road" => .6f, _ => .25f
            };
            if (t >= duration || LabPart.Still)
            {
                a.StillPose.Pose(0f, 0f, 1f);
                for (int i = 0; i < a.TurnCount; i++) a.Shutters[i].Hide();
                a.TurnCount = 0; a.Turning = false;
                a.Under.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                DeskShow(a.Under, false);
                return;
            }
            float p = Ease(t / duration), k = a.K, w = (a.Tall ? BoardArt.Width : BoardArt.Width - BoardArt.PanelW) * k, h = BoardArt.Height * k;
            if (a.TurnCount == 0)
            {
                float x = id == "liga" ? w * (1f - p) : 0f;
                float y = id == "isle" ? h * (1f - p) : id == "facup" ? -h * (1f - p) : 0f;
                a.StillPose.Pose(x, y, id == null ? BoardArt.EnterFade(t) : 1f);
                return;
            }
            float arrive = id == "sce" ? Ease((t / duration - .4f) / .6f) : 1f;
            a.StillPose.Pose(0f, h * (1f - arrive), 1f);
            for (int i = 0; i < a.TurnCount; i++)
            {
                var piece = a.Shutters[i];
                float dir = (i & 1) == 0 ? 1f : -1f;
                switch (id)
                {
                    case "bund": case "lcup": case "sci":
                        float delay = id == "bund" ? .07f : id == "lcup" ? .05f : .03f;
                        float slide = Ease((t - i * delay) / (duration - delay * (a.TurnCount - 1)));
                        piece.Pose(0f, (h + k) * slide * (id == "bund" ? 1f : -dir), 1f);
                        break;
                    case "pokal": case "dsc":
                        float pause = id == "pokal" ? .06f : .07f;
                        piece.Pose(-dir * (w + k) * Ease((t - i * pause) / (duration - 2f * pause)), 0f, 1f);
                        break;
                    case "shield":
                        float flap = Mathf.Clamp01((t - .055f * i) / .4f);
                        piece.Pose(0f, 0f, 1f - flap, Mathf.Cos(flap * Mathf.PI / 2f), 0f, 1f);
                        break;
                    case "sce":
                        if (i == 0) piece.Pose(0f, 0f, 1f - arrive);
                        else piece.Pose(0f, h * (1f - Mathf.Sin(Mathf.PI * t / duration)), 1f - arrive);
                        break;
                    default:
                        piece.Pose((w + (BoardArt.TurnW + 2f) * k) * p, 0f, 1f);
                        break;
                }
            }
        }
    }
}
