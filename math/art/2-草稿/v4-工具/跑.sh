# 跑.sh 棟：列檢、檢查、匯出、嚴格 QA、二分核對（在 v4-工具/ 裡跑）
export PYTHONUTF8=1
R="C:/Users/USER/Desktop/像素小遊戲"; n=$1; H=$(ls -d ../$n-v4-look ../*/$n-v4-look 2>/dev/null | head -1); python 列檢.py $n || exit 1; python 檢查.py $n | cut -c1-260 | grep -v '(0, \[\])' | grep -v '^孤立格\|^色塊單格'; echo "多餘角 $(python 角.py $n | wc -l)"; python 匯出.py $n; rm -f $H/檢查/qa.json $H/檢查/values.json
A=$(python -c "from 色盤 import SIZE; w,h=SIZE['$n']; print(f'{w//2},{h-1}')")
python "$R/.claude/skills/codeart2d/scripts/pixel_qa.py" --input $H/$n.png --palette $H/$n.gpl --outline '#11102e' --anchor $A --strict --report $H/檢查/qa.json 2>&1 | cut -c1-200
python "$R/.claude/skills/pixel-redraw-v4/scripts/check_values.py" --study $H/對照/$n-二分.png --art $H/$n.png --report $H/檢查/values.json | grep -E 'mask_delta|format_ok'
