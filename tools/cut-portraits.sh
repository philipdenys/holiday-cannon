#!/bin/bash
# Cuts the drawn sheets in images/ into the portraits of the game. Needs macOS with Xcode's tools, and cwebp.
# Each figure starts equally far from the nose, so a head stays put when the expression changes.
set -e
cd "$(dirname "$0")/.."
work=$(mktemp -d)
swiftc -O tools/cut-portraits.swift -o "$work/cut"
cut() { # who mood x y width height [pockets]
  "$work/cut" "images/$1-portraits.jpeg" "$work/$1-$2.png" "$3" "$4" "$5" "$6" 0 "${@:7}"
  cwebp -quiet -q 86 "$work/$1-$2.png" -o "src/assets/portraits/$1-$2.webp"
}
cut button neutral 75 115 365 430 9
cut button happy 465 115 420 430 7
cut button puzzled 880 115 384 430 6
cut tove neutral 98 60 350 430
cut tove happy 498 60 360 430
cut tove puzzled 860 60 395 430
cut odile neutral 58 64 398 418
cut odile happy 472 64 436 418 8 9
cut odile puzzled 908 64 372 418
cut hobb neutral 60 60 360 430
cut hobb happy 458 60 330 430
cut hobb puzzled 902 60 370 430 7
cut thimble neutral 66 46 364 454
cut thimble happy 476 46 372 454
cut thimble puzzled 876 46 382 454
cut brindle neutral 39 86 390 420
cut brindle happy 464 86 482 420
cut brindle puzzled 892 86 412 420
cut inspector neutral 46 74 444 456 43
cut inspector happy 466 74 412 456
cut inspector puzzled 894 74 378 456 3 5
rm -r "$work"
