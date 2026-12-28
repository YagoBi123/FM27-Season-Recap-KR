import re,sys,os
R=os.path.dirname(os.path.abspath(__file__))+'/../../../'
s=open(R+sys.argv[1]+'/src/SeasonReview/ReportPanel.InFmGoalBoard.cs',encoding='utf-8').read()
s=s[s.index('partial class ReportPanel'):].rstrip()[:-1]
open(sys.argv[2]+'/Gen.cs','w').write('using System;\n'+s)
