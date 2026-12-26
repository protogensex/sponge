#!/bin/sh
# Builds Sponge for Linux in a container and puts the packages into desktop/release. Needs Docker or Podman, and "npm ci" before.
set -e
cd "$(dirname "$0")/.."
tool=$(command -v docker || command -v podman)
"$tool" build -t sponge-linux -f desktop/linux.Dockerfile desktop
# the downloads of Rust stay in desktop/target, for the next build
mkdir -p desktop/target
"$tool" run --rm -u "$(id -u):$(id -g)" --cpus="${CPUS:-0}" -v "$PWD:/work" -e CARGO_HOME=/work/desktop/target/cargo sponge-linux \
  sh -c "${CHECK:+npm run desktop:web && cargo clippy --manifest-path desktop/Cargo.toml -- -D warnings && cargo test --manifest-path desktop/Cargo.toml &&} npx tauri build --bundles deb,rpm,appimage"
version=$(node -p "require('./package.json').version")
rm -rf desktop/release && mkdir -p desktop/release
cp desktop/target/release/bundle/*/Sponge*"$version"*.deb desktop/target/release/bundle/*/Sponge*"$version"*.rpm desktop/target/release/bundle/*/Sponge*"$version"*.AppImage desktop/release/
(cd desktop/release && sha256sum -- * > SHA256SUMS.txt)
ls -lh desktop/release
