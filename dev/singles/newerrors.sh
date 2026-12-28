#!/bin/bash
# Without the game's own libraries the plugin cannot be built. This compiles it anyway, before and after, and prints only the errors that are new.
# dev/singles/newerrors.sh <edition folder> [git ref]
set -e; ed=$1; ref=${2:-HEAD}; w=$(mktemp -d); mkdir -p $w/old; git archive $ref $ed | tar x -C $w/old
run() { mkdir -p $w/$2; cat > $w/$2/p.csproj <<P
<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net6.0</TargetFramework><EnableDefaultCompileItems>false</EnableDefaultCompileItems><Nullable>disable</Nullable><LangVersion>latest</LangVersion><DefineConstants>\$(DefineConstants);INFM_SCORER2</DefineConstants><CheckEolTargetFramework>false</CheckEolTargetFramework></PropertyGroup>
<ItemGroup><Compile Include="$1/src/SeasonReview/**/*.cs;$1/src/SeasonReview.Core/**/*.cs" Exclude="$1/src/**/obj/**;$1/src/**/bin/**"/><PackageReference Include="StbImageSharp" Version="2.30.16"/><PackageReference Include="Jint" Version="4.18.2"/></ItemGroup></Project>
P
(cd $w/$2; dotnet build -clp:NoSummary 2>&1 | grep "error CS" | sed -E 's/\[.*//; s/\([0-9,]+\)//; s#^.*/##' | sort > ../$2.txt) || true; }
run $w/old/$ed a & run $PWD/$ed b & wait
wc -l $w/a.txt $w/b.txt; diff $w/a.txt $w/b.txt | grep '^>' || echo "no new errors"
