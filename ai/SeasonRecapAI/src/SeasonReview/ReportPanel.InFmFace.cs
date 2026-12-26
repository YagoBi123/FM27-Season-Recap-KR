using UnityEngine;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The picture of the 비서 comes from the Yagobi window (비서 설정). NoFace = none is chosen there, and the pieces are drawn without the ring, as on
        // the web (voice-bare-v2, jacob 12-24 12:21 KST). The line says whether there is one; a picture still being read keeps the ring.
        private bool NoFace => !(_deskCapPhoto || !_capStood && _ipAsstId != null);
        private string FaceId => _ipAsstId;
        private ArtworkPixels FacePix => NoFace ? null : _ipAsstPix;   // also before the first line of a match, when the box stands with its resting words
        private Texture2D FaceTex => NoFace ? null : _ipAsstTex;
    }
}
