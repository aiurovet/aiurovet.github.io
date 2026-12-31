#!/bin/bash
# Makes ux/wasm/mp3.wasm. Needs rustc 1.97 or newer with wasm32-unknown-unknown, and wasm-opt (binaryen).
set -e
cd "$(dirname "$0")"
B=${RUST_BIN:-/usr/lib/rust-1.97/bin}
[ -x "$B/cargo" ] && export PATH="$B:$PATH" RUSTC="$B/rustc"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-${TMPDIR:-/tmp}/dropnet-rust}"
RUSTFLAGS="-C target-feature=+simd128 --remap-path-prefix=$HOME=. $EXTRA" cargo build --release --locked --target wasm32-unknown-unknown
wasm-opt -O3 --enable-bulk-memory --enable-sign-ext --enable-mutable-globals --enable-nontrapping-float-to-int --enable-reference-types --enable-multivalue --enable-simd $OPT "$CARGO_TARGET_DIR"/wasm32-unknown-unknown/release/dropnet_mp3.wasm -o "${1:-../../ux/wasm/mp3.wasm}"
ls -l "${1:-../../ux/wasm/mp3.wasm}"
