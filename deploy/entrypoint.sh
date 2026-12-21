#!/bin/sh
set -e
mkdir -p storage/app storage/logs
asgl-lucky-draw migrate --force
exec asgl-lucky-draw "$@"
