#!/bin/bash
# bash dev/checks/space_test.sh   (synthetic frames through the real GoalClip.cs of both editions, no FM files)
R=$(git rev-parse --show-toplevel); D=$(mktemp -d); bad=0
for e in ai/SeasonRecapAI basic/SeasonRecap; do W=$D/$(basename $e); mkdir -p $W
python3 - "$R/$e/src" "$W" "$R/dev/checks/space_test.cs" <<'P'
import re,sys
s,w,t=sys.argv[1:]
c=re.search(r'(?ms)^\s*internal static int ClockSeconds\(string text\).*?^        \}',open(s+'/SeasonReview.Core/LiveMatch.cs',encoding='utf-8-sig').read()).group(0)
open(w+'/clock.cs','w').write('using System;using System.Globalization;namespace SeasonReview{internal static partial class LiveMatch{'+c+'}}')
open(w+'/t.csproj','w').write(f'<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net10.0</TargetFramework><OutputType>Exe</OutputType><EnableDefaultCompileItems>false</EnableDefaultCompileItems><NoWarn>0649</NoWarn></PropertyGroup><ItemGroup><Compile Include="{s}/SeasonReview/GoalClip.cs"/><Compile Include="{t}"/><Compile Include="clock.cs"/></ItemGroup></Project>')
P
(cd $W && dotnet build -c Release -o out >build.log 2>&1 && dotnet out/t.dll) || { bad=1; tail -5 $W/build.log; }; done
exit $bad
