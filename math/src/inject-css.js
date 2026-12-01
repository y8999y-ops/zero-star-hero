// 各功能自己的樣式（寵物動態、家園、換裝室、引導…）：模組載入時塞進一個 <style>，不用改 style.css、離線版也一起打包。
// 用法：css("home", `.home { ... }`)；同一個 id 只會塞一次。測試（Node）裡沒有 document 就跳過。
export function css(id, text) {
  if (typeof document === "undefined") return;
  const key = `css-${id}`;
  let s = document.getElementById(key);
  if (!s) { s = document.createElement("style"); s.id = key; document.head.append(s); }
  if (s.textContent !== text) s.textContent = text;
}
