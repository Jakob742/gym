#!/bin/bash
# look.sh name ids... -> shots/name1.png, 12 exercises on each
cd "$(dirname "$0")"; n=$1; shift; k=1; rm -f shots/$n[0-9]*.png
while [ $# -gt 0 ]; do node sheet.mjs shots/$n$k.png "${@:1:${PER:-12}}" & shift $(( $# < ${PER:-12} ? $# : ${PER:-12} )); k=$((k+1)); done; wait; ls shots/$n*
