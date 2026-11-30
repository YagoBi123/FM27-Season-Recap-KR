for root in ['/home/claude/src_ai/SeasonRecapAI/src','/home/claude/src/SeasonRecap/src']:
    f=root+'/SeasonReview.Core/ArtworkPixels.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    a="""                var resized = new byte[width * height * 4];
                for (int y = 0; y < height; y++)
                    for (int x = 0; x < width; x++)
                    {
                        int from = ((height - 1 - y) * result.Height / height * result.Width + x * result.Width / width) * 4;
                        int to = (y * width + x) * 4;
                        Buffer.BlockCopy(result.Data, from, resized, to, 4);
                    }
"""
    b="""                // Each small pixel is the average of the block of pixels it replaces (colours weighted by
                // how solid they are). Taking a single pixel from the block left club logos jagged.
                var resized = new byte[width * height * 4];
                for (int y = 0; y < height; y++)
                {
                    int top = (height - 1 - y) * result.Height / height;
                    int bottom = Math.Max(top + 1, (height - y) * result.Height / height);
                    for (int x = 0; x < width; x++)
                    {
                        int left = x * result.Width / width;
                        int right = Math.Max(left + 1, (x + 1) * result.Width / width);
                        long red = 0, green = 0, blue = 0, solid = 0;
                        int count = 0;
                        for (int sy = top; sy < bottom && sy < result.Height; sy++)
                            for (int sx = left; sx < right && sx < result.Width; sx++)
                            {
                                int from = (sy * result.Width + sx) * 4;
                                int alpha = result.Data[from + 3];
                                red += result.Data[from] * alpha;
                                green += result.Data[from + 1] * alpha;
                                blue += result.Data[from + 2] * alpha;
                                solid += alpha;
                                count++;
                            }
                        int to = (y * width + x) * 4;
                        if (solid > 0)
                        {
                            resized[to] = (byte)(red / solid);
                            resized[to + 1] = (byte)(green / solid);
                            resized[to + 2] = (byte)(blue / solid);
                        }
                        resized[to + 3] = (byte)(count > 0 ? solid / count : 0);
                    }
                }
"""
    assert s.count(a)==1; s=s.replace(a,b)
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s)
    f=root+'/SeasonReview.Core/LiveHub.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    a='png = ArtworkPixels.SmallPng(bytes, kind == "face" ? 160 : kind == "comp" ? 240 : 96);'
    assert s.count(a)==1
    s=s.replace(a,'png = ArtworkPixels.SmallPng(bytes, kind == "face" ? 200 : kind == "comp" ? 240 : kind == "crest" ? 256 : 128);')
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s); print('ok',root)
