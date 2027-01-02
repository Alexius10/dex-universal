#!/bin/bash
# run.sh rom órdenes… : sin el registro del emulador
timeout 300 /home/claude/tools/gba/gbarun "$@" 2>/dev/null | grep -v "^GBA"
