using System;
using System.Security.Cryptography;
using System.Text;
using IO = System.IO.File;

namespace SeasonReview
{
    /// <summary>
    /// save-shelf-v1 (PC 12-28): the form and month files hold one save's notes, so opening another save wiped the first one's. The file
    /// stays as it is; when another save is about to write it, the notes in it move to a file of their own beside it and come back
    /// when that save is opened again. One file for each save and club; the next season writes over it.
    /// </summary>
    internal static class SaveShelf
    {
        /// <summary>Save and club of a book's key ("career|club|season…").</summary>
        internal static string Owner(string key)
        {
            var part = (key ?? "").Split('|');
            return part.Length > 1 ? part[0] + "|" + part[1] : key ?? "";
        }

        internal static string Side(string file, string key) =>
            file + "." + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Owner(key)))).Substring(0, 12) + ".json";

        /// <summary>Called before a book with this key is written. held: the key of the book the file holds now, or null.</summary>
        internal static void MakeRoom(string file, string held, string key)
        {
            if (held == null || Owner(held) == Owner(key)) return;
            try { if (IO.Exists(file)) IO.Copy(file, Side(file, held), true); } catch (Exception) { }
        }
    }
}
