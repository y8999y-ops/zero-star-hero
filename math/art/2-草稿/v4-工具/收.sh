# sh 收.sh 名稱…：每件各自列檢＋補線（同時跑）
for n in "$@"; do (r=$(python 列檢.py $n 2>&1; python 補線.py $n 2>&1 | tail -1); echo "$n $r") & done; wait
