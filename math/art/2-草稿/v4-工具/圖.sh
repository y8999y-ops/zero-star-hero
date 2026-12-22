# 圖.sh 棟 輸出.png 倍率 [x0 y0 x1 y1]：左原圖縮圖、右手寫稿（照棟.json 的圖層）
export PYTHONUTF8=1
n=$1; o=$2; k=$3; shift 3; python 看.py $n "$(python -c "from 色盤 import FILES; print(','.join(f+'.txt' for f in FILES['$n']))")" $o $k $*
