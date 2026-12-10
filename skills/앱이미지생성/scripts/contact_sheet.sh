#!/bin/bash
# 눈 검수용 밀착 인화: 폴더의 01.png~09.png(또는 image1~9) 를 3x3 한 장으로.
# 사용: contact_sheet.sh <패턴 예: dir/%02d.png> <출력.jpg> [타일 크기=260] [열x행=3x3]
ffmpeg -loglevel error -y -i "$1" -vf "scale=${3:-260}:${3:-260},tile=${4:-3x3}:padding=4:color=white" -frames:v 1 "$2" && echo "$2"
