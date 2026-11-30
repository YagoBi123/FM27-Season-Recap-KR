import sys
p=sys.argv[1]; s=open(p).read()
if '_blockProblems' in s: print('skip',p); sys.exit()
a="""        private void Block(StringBuilder h, Block block)
        {
            switch (block)"""
b="""        // One block that fails to draw is left out; the page and the rest of the report still render.
        private readonly List<string> _blockProblems = new List<string>();

        private void Block(StringBuilder h, Block block)
        {
            var part = new StringBuilder();
            try
            {
                BlockCore(part, block);
                h.Append(part);
            }
            catch (Exception e)
            {
                _blockProblems.Add((block?.GetType().Name ?? "null") + ": " + e);
            }
        }

        private void BlockCore(StringBuilder h, Block block)
        {
            switch (block)"""
assert s.count(a)==1; s=s.replace(a,b)
a="""            LastProblems = problems.Count == 0 ? null"""
b="""            problems.AddRange(_blockProblems);
            LastProblems = problems.Count == 0 ? null"""
assert s.count(a)==1; s=s.replace(a,b)
open(p,'w').write(s); print('ok',p)
