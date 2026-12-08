#!/bin/bash
# usage: run.sh <dir> <model> <prompt-file> <outjson>
cd "$1" && claude -p "$(cat $3)" --model $2 --output-format json --allowedTools "Read,Write,Edit,Bash,Glob,Grep" --permission-mode acceptEdits > "$4" 2> "$4.err"
