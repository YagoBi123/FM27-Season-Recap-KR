import re,sys
R=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../'
s=open(R+sys.argv[1]+'/src/SeasonReview/ReportPanel.InFmMove.cs',encoding='utf-8').read()
g=open(R+sys.argv[1]+'/src/SeasonReview/ReportPanel.InFmGoalPlace.cs',encoding='utf-8').read()
a=s.index('            private const float NoPlace'); b=s.index('            /// <summary>Tells how much',a)
t=g.index('        private static float GoalUpperEdge'); t2=g.index('        // edge-free-v1',t)
pos=re.findall(r'            public float Pos[XY] =>[^\n]*',s)
open(sys.argv[2]+'/Gen.cs','w').write('using System;partial class M{\n'+s[a:b]+'\n'.join(pos)+g[t:t2].replace('private static','public static')+'}')
