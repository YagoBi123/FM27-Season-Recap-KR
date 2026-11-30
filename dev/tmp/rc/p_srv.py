import sys
for f in ['/home/claude/src_ai/SeasonRecapAI/src/SeasonReview/LiveServer.cs','/home/claude/src/SeasonRecap/src/SeasonReview/LiveServer.cs']:
    s=open(f,encoding='utf-8-sig').read(); raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf')
    a="""            stream.Write(bytes, 0, bytes.Length);
            stream.Write(body, 0, body.Length);
            stream.Flush();
        }"""
    b="""            stream.Write(bytes, 0, bytes.Length);
            // In pieces: a traffic filter on the PC (AdGuard and the like) reads the page files slowly,
            // and one large write could run into the send timeout half way.
            for (int at = 0; at < body.Length; at += 65536)
                stream.Write(body, at, Math.Min(65536, body.Length - at));
            stream.Flush();
            Finish(stream);
        }

        /// <summary>Ends the answer politely: says "nothing more to send", then waits a moment for the other
        /// side to close. Closing at once made Windows reset the connection when a filter program sat in
        /// between, and the large page files arrived cut off.</summary>
        private static void Finish(NetworkStream stream)
        {
            try
            {
                var socket = stream.Socket;
                socket.Shutdown(SocketShutdown.Send);
                socket.ReceiveTimeout = 1500;
                var spare = new byte[2048];
                var until = DateTime.UtcNow.AddSeconds(3);
                while (DateTime.UtcNow < until && socket.Receive(spare) > 0) { }
            }
            catch (Exception) { /* already closed by the other side: fine */ }
        }"""
    assert s.count(a)==1, f
    s=s.replace(a,b)
    assert s.count("client.SendTimeout = 8000;")==1
    s=s.replace("client.SendTimeout = 8000;","client.SendTimeout = 30000;")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s)
    print(f,'ok',bom)
