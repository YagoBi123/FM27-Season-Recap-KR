using UnityEngine;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The picture of the 비서 comes from the Yagobi window (비서 설정). Without one her name stands in the ring, as on the web.
        // voice-bare-v1: NoFace = there is none, and the pieces are drawn without the ring; so far only in the editions without that window.
        private bool NoFace => false;
        private string FaceId => _ipAsstId;
        private ArtworkPixels FacePix => _deskCapPhoto ? _ipAsstPix : null;
        private Texture2D FaceTex => _deskCapPhoto ? _ipAsstTex : null;
    }
}
