export LD_LIBRARY_PATH=$PWD
for m in 1 2 3 4; do ./a 675 900 90 $m 0; python3 post.py 675 900 1080 $m 0; done
./a 540 960 36 0 $(seq 0 106); python3 post.py 540 960 720 0 $(seq 0 106); python3 som.py
ffmpeg -v error -y -framerate 24 -i out/%03d.png -i som.wav -vf "tpad=stop_mode=add:stop_duration=1,format=yuv420p" -t 4.9 -c:v libx264 -crf 23 -preset slow -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 128k -movflags +faststart abertura.mp4
echo pronto; ls -la abertura.mp4 out/*.jpg
