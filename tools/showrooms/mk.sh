#!/bin/bash
# $1 name  $2 fx $3 fy
n=$1; fx=$2; fy=$3; d=out/${n:0:1}
ffmpeg -loglevel error -y -loop 1 -i src-img/$n.png -filter_complex "scale=3168:1344,zoompan=z='1+0.32*on/168':x='(iw-iw/zoom)*$fx':y='(ih-ih/zoom)*$fy':d=168:s=1280x544:fps=24,format=yuv420p" -t 7 -c:v libx264 -preset veryfast -crf 26 -movflags +faststart -an $d/$n.mp4
ffmpeg -loglevel error -y -i $d/$n.mp4 -vf "select=eq(n\,100)" -vframes 1 /tmp/$n-f.png
echo $n $(du -k $d/$n.mp4|cut -f1)KB
