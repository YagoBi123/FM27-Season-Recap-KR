#!/usr/bin/env bash
# hot-v1 loader tests: builds fake cores (1.0.0 … 5.0.0 + one with the wrong Api) and runs the switch with them.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$(mktemp -d)}"
for v in 1.0.0 2.0.0 3.0.0 4.0.0 5.0.0; do
  dotnet build "$here/FakeCore/FakeCore.csproj" -c Release --nologo -v quiet -p:Version=$v -o "$out/$v" "-p:BaseIntermediateOutputPath=$out/obj-$v/" >/dev/null
done
sed 's/public const int Api = 1;/public const int Api = 2;/' "$here/FakeCore/YagobiCore.cs" > "$out/api2.cs"
mkdir -p "$out/api2src" && cp "$here/FakeCore/FakeCore.csproj" "$out/api2src/" && cp "$out/api2.cs" "$out/api2src/YagobiCore.cs"
dotnet build "$out/api2src/FakeCore.csproj" -c Release --nologo -v quiet -p:Version=9.9.9 -o "$out/api2" >/dev/null
dotnet run --project "$here/LoaderTests/LoaderTests.csproj" -c Release -- "$out"
