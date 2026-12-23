// 戰鬥的光（2026-12-23 使用者：所有光效都用渲染做，不要畫出來）。全部在顯示卡上算（WebGL），手機才跑得動。
// 一格畫面的順序：
//   ① 背景：每個像素乘上「環境光＋照到的光」（天空很遠，只受一點點），衝擊波推動背景（折射）　② 法陣、後面的火　③ 法陣的光往上升
//   ④ 影子：往光的反方向倒　⑤ 人物：照每個像素朝的方向打光；光在背後時只有輪廓亮＝剪影　⑥ 前面的火、煙
//   ⑦ 收尾：發光的像素暈開、爆炸往外的光線、強光左右拉長
// 用法：const L = new Light(canvas, 384, 216, 4); L.scene(遠景, 近景); 每格 L.render({ … })。遊戲裡由 src/battle/glview.js 用
import { PAL, palUsed, clamp } from "./core.js";

/** 每個屬性亮線的七階（暗→亮）[顏色, 不透明] 和光的顏色。順序＝Layer.ramp / 8 */
export const ELEMENTS = ["fire", "water", "ice", "forest", "thunder"];
/** 亮線色階表的順序：五個屬性，再加怪物的墨水、淨化的金光（monster.js） */
export const RAMPS = [...ELEMENTS, "ink", "gold"];
export const RAMP = {
  fire: [["#ffd8b0", 0.2], ["#ff5a1c", 0.36], ["#ff6412", 0.78], ["#ff9424", 1], ["#ffc94a", 1], ["#fff0b0", 1], ["#ffffff", 1]],
  water: [["#5aa0ff", 0.14], ["#2a78ff", 0.36], ["#1f86ff", 0.74], ["#2fb4ff", 1], ["#6fe0ff", 1], ["#c4f8ff", 1], ["#ffffff", 1]],
  ice: [["#9ac8ff", 0.14], ["#62a4ff", 0.36], ["#62b4ff", 0.72], ["#8ad4ff", 1], ["#b8ecff", 1], ["#e2faff", 1], ["#ffffff", 1]],
  forest: [["#7ae06a", 0.13], ["#34b84a", 0.36], ["#38b83a", 0.74], ["#74d83c", 1], ["#b4f05a", 1], ["#ecffb0", 1], ["#ffffff", 1]],
  thunder: [["#a884ff", 0.15], ["#8a4cff", 0.38], ["#9a50ff", 0.74], ["#c084ff", 1], ["#ffd84a", 1], ["#fff2a8", 1], ["#ffffff", 1]],
  ink: [["#8a7ad8", 0.16], ["#5a49c0", 0.4], ["#6a59dd", 0.78], ["#8f7cff", 1], ["#b9a4ff", 1], ["#e2d8ff", 1], ["#ffffff", 1]],
  gold: [["#ffe2a0", 0.18], ["#ffa92e", 0.4], ["#ffb73c", 0.8], ["#ffd052", 1], ["#ffe487", 1], ["#fff5c8", 1], ["#ffffff", 1]],
};
export const TINT = { fire: [255, 160, 88], water: [96, 170, 255], ice: [150, 212, 255], forest: [132, 232, 108], thunder: [186, 128, 255], ink: [132, 112, 255], gold: [255, 206, 122] };
const LINE = [0, 0, 4, 18, 40, 70, 108, 150];          // 亮線每一階發多少光
const MAXL = 4, MAXW = 3;

// ── 人物的立體感：離邊緣越遠越鼓，算出每個像素朝哪邊；加一點原本的明暗當細節。每張圖只算一次 ──
export function relief(px, w, h) {
  const cap = Math.max(7, Math.round(w * 0.16)), n = w * h, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = px[i] >>> 24 ? 99 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], (x ? d[i - 1] : 0) + 1, (y ? d[i - w] : 0) + 1, (x && y ? d[i - w - 1] : 0) + 1.41, (y && x < w - 1 ? d[i - w + 1] : 0) + 1.41); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], (x < w - 1 ? d[i + 1] : 0) + 1, (y < h - 1 ? d[i + w] : 0) + 1, (x < w - 1 && y < h - 1 ? d[i + w + 1] : 0) + 1.41, (x && y < h - 1 ? d[i + w - 1] : 0) + 1.41); }
  const H = new Float32Array(n); for (let i = 0; i < n; i++) if (d[i]) { const k = Math.min(1, d[i] / cap), v = px[i]; H[i] = Math.sqrt(1 - (1 - k) ** 2) * cap * 0.8 + (0.9 * (0.3 * (v & 255) + 0.59 * ((v >>> 8) & 255) + 0.11 * ((v >>> 16) & 255))) / 255; }
  const B = H.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (d[i]) B[i] = (H[i] * 4 + (H[i - 1] + H[i + 1] + H[i - w] + H[i + w]) * 2 + H[i - w - 1] + H[i - w + 1] + H[i + w - 1] + H[i + w + 1]) / 16; }
  const N = new Uint8Array(n * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; const gx = (x < w - 1 ? B[i + 1] : 0) - (x ? B[i - 1] : 0), gy = (y < h - 1 ? B[i + w] : 0) - (y ? B[i - w] : 0), q = 1 / Math.hypot(gx, gy, 1.5); N[i * 4] = Math.round((-gx * q * 0.5 + 0.5) * 255); N[i * 4 + 1] = Math.round((-gy * q * 0.5 + 0.5) * 255); N[i * 4 + 2] = Math.round(1.5 * q * 255); N[i * 4 + 3] = 255; }
  return N;
}

// ── 顯示卡程式 ──
const VS = "attribute vec2 a;uniform vec4 uR;uniform vec2 uV;uniform float uK;varying vec2 v;varying vec2 p;void main(){v=a;p=uR.xy+vec2(a.x*uR.z+(1.-a.y)*uK,a.y*uR.w);vec2 c=p/uV*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}";
const LIGHT = `uniform vec4 uL[${MAXL}];uniform vec4 uC[${MAXL}];uniform vec3 uA;float fall(float q){return q>=1.?0.:pow(1.-q,2.6);}`;
const FS = {
  // ① 背景：照背景自己的像素格算光，亮度一格一格的
  //   遠景有圖＝不透明；沒有圖（花園的天空是另一張會動的畫布，疊在下面）＝只輸出「壓暗多少」和「加多少光」
  //   web：水屬性的光會晃，照在牆上、地上變成一張網（分幾階，不漸層）；天空太遠，不照
  //   ink：被墨水弄灰（跟 stage.js 原本的 CSS 濾鏡算法一樣）；t2：花瓣、光點這些會動的小東西
  bg: `precision highp float;varying vec2 p;uniform sampler2D t0,t1,t2;uniform vec2 uW;uniform vec2 uF;uniform float uG;uniform vec4 uK2;uniform vec2 uWb;${LIGHT}
    float web(vec2 p,float t){p*=.1;float a=sin(p.x+1.5*sin(p.y*.9+t*1.5))+sin(p.y*1.25+1.5*sin(p.x*.8-t*1.2)),b=sin(p.x*1.9-p.y*.7+1.3*sin(p.y*1.6-t*1.4))+sin(p.y*1.7+p.x*.6+1.3*sin(p.x*1.5+t));return pow(1.-min(1.,abs(a)*.62),3.)+.55*pow(1.-min(1.,abs(b)*.7),3.);}
    vec3 ink(vec3 c){c*=1.-.28*uG*vec3(.7255,.8039,.4902);return mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.85*uG)*(1.-.22*uG);}
    void main(){vec2 w=floor(p)+.5;vec3 l=vec3(0.);for(int i=0;i<${MAXL};i++){vec2 d=w-uL[i].xy;d.y*=uC[i].w;l+=uC[i].rgb*fall(length(d)/uL[i].w);}
      vec3 fl=l;if(uWb.x>0.){l*=1.+uWb.x*(floor(web(w,uWb.y)*4.+.5)*.4-.38);if(uF.x>.2)fl=l;}
      vec4 b=texture2D(t1,w/uW),e=texture2D(t2,w/uW);float h=max(b.a,e.a);vec3 n=mix(ink(b.rgb),e.rgb,e.a)*(uA+l*uF.y);
      if(uK2.a>.5){gl_FragColor=vec4(mix(ink(texture2D(t0,w/uW).rgb)*(uA+fl*uF.x),n,h),1.);return;}
      float m=min(uA.r,min(uA.g,uA.b));gl_FragColor=vec4(mix(ink(uK2.rgb)*(uA-m+fl*uF.x),n,h),mix(1.-m,1.,h));}`,
  // 背景照完光是一張小圖（一格一點），這裡放大到螢幕；晃動時邊緣照鏡子補滿。
  // 衝擊波在這裡推：只推背景、一次推整格（像素不會被拉糊），經過的地方被照亮一下。火、法陣、人物不推
  big: `precision highp float;varying vec2 p;uniform sampler2D t0;uniform vec2 uW,uS;uniform vec4 uQ[${MAXW}];uniform vec4 uU[${MAXW}];uniform vec3 uN;
    void main(){vec2 m=abs(p-uS);m=uW-abs(uW-m);vec2 w=floor(min(m,uW-.01))+.5,o=vec2(0.);float g=0.;for(int i=0;i<${MAXW};i++){if(uQ[i].z<1.)continue;vec2 d=(w-uQ[i].xy)/uQ[i].zw;float q=length(d),t=(1.-q)/uU[i].x;if(t>0.&&t<1.){float s=sin(3.14159*t);o+=d/max(q,.01)*vec2(1.,min(1.,uQ[i].w/uQ[i].z*1.6))*s*uU[i].y;g+=uU[i].z*s*s;}}
      w=clamp(w-floor(o+.5),vec2(.5),uW-.5);vec4 c=texture2D(t0,vec2(w.x/uW.x,1.-w.y/uW.y));gl_FragColor=vec4(c.rgb*(1.+mix(vec3(1.),uN,.4)*g*.42),c.a);}`,
  // ②⑥ 特效層：編號 → 顏色；亮線疊在上面；uE＝1 時改輸出「發多少光」
  fx: `precision highp float;varying vec2 v;uniform sampler2D t0,t1,t2;uniform float uE;uniform vec4 uD1,uD2,uD3,uD4;
    void main(){vec4 q=floor(texture2D(t0,v)*255.+.5);float lv=mod(q.g,8.),el=floor(q.g/8.);bool has=q.r>0.;vec3 c=texture2D(t1,vec2((q.r+.5)/256.,.5)).rgb;vec4 r=texture2D(t2,vec2((lv+.5)/8.,(el+.5)/8.)),g=texture2D(t2,vec2((lv+.5)/8.,.9375));
      if(uE>.5){if(lv>0.)gl_FragColor=vec4(r.rgb*g.r,1.);else if(has)gl_FragColor=vec4(c*q.b/255.,1.);else discard;return;}
      vec4 b=has?vec4(c,1.):q.a>3.5?uD4:q.a>2.5?uD3:q.a>1.5?uD2:q.a>.5?uD1:vec4(0.);if(lv>0.){float a=r.a*(has&&r.a<1.?.8:1.),o=a+b.a*(1.-a);b=vec4((r.rgb*a+b.rgb*b.a*(1.-a))/max(o,.001),o);}if(b.a<.004)discard;gl_FragColor=b;}`,
  // ④⑤ 人物和影子：uM 0 人物、1 影子、2 擋光（發光圖裡塗黑）
  act: `precision highp float;varying vec2 v;uniform sampler2D t0,t1;uniform vec2 uZ;uniform vec4 uP;uniform float uM,uO,uWh;uniform vec4 uT;${LIGHT}
    void main(){vec2 f=(floor(v*uZ)+.5)/uZ;vec4 c=texture2D(t0,f);if(c.a<.5)discard;if(uM>1.5){gl_FragColor=vec4(0.,0.,0.,uO);return;}if(uM>.5){gl_FragColor=vec4(.1,.06,.14,uO);return;}
      vec3 n=texture2D(t1,f).rgb;n=vec3(n.xy*2.-1.,n.z);vec2 w=uP.xy+f*uP.zw;vec3 l=uA;float h=0.;for(int i=0;i<${MAXL};i++){if(uL[i].w<1.)continue;vec3 d=vec3(uL[i].xy-w,uL[i].z);float m=length(d),q=fall(m/(uL[i].w*1.05)),k=dot(n,d)/m,e=max(uC[i].r,max(uC[i].g,uC[i].b));float s=floor(max(0.,k*1.15+.06)*q*e*1.5*5.+.5)/5.;l+=uC[i].rgb/max(e,.001)*s;if(k>.62&&s>.7)h+=(s-.6)*.16;}
      vec3 o=c.rgb*l+h*vec3(1.,.7,.35);o=mix(o,uT.rgb,uT.a);o=mix(o,vec3(1.),uWh);gl_FragColor=vec4(o,uO);}`,
  copy: "precision mediump float;varying vec2 v;uniform sampler2D t0;uniform vec4 uK4;void main(){gl_FragColor=texture2D(t0,v)*uK4;}",
  glow: "precision mediump float;varying vec2 v;uniform sampler2D t0;uniform vec4 uK4;void main(){vec3 c=texture2D(t0,v).rgb*uK4.rgb;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}",
  flat: "precision mediump float;uniform vec4 uK4;void main(){gl_FragColor=uK4;}",
  down: "precision mediump float;varying vec2 v;uniform sampler2D t0;uniform vec2 uX;void main(){gl_FragColor=.25*(texture2D(t0,v+uX*vec2(-1.,-1.))+texture2D(t0,v+uX*vec2(1.,-1.))+texture2D(t0,v+uX*vec2(-1.,1.))+texture2D(t0,v+uX));}",
  // ③ 法陣的光往上升：往下找法陣那幾列的光，越遠越淡
  rise: "precision highp float;varying vec2 v;uniform sampler2D t0;uniform vec2 uY;uniform vec2 uX;void main(){vec3 s=vec3(0.);float a=1.;for(int i=0;i<34;i++){float y=v.y-float(i)*uX.y*2.;if(y>uY.x&&y<uY.y)s+=texture2D(t0,vec2(v.x,y)).rgb*a;a*=.925;}gl_FragColor=vec4(s*.34,1.);}",
  // 爆炸往外的光線（放射模糊，會被怪物擋住）
  ray: "precision highp float;varying vec2 v;uniform sampler2D t0;uniform vec2 uX;void main(){vec3 s=vec3(0.);vec2 d=v-uX;for(int i=0;i<22;i++)s+=texture2D(t0,uX+d*(1.-float(i)*.025)).rgb;gl_FragColor=vec4(s/22.,1.);}",
  wide: "precision highp float;varying vec2 v;uniform sampler2D t0;uniform vec2 uX;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float k=1.-abs(float(i))/15.;s+=texture2D(t0,v+vec2(float(i)*uX.x*7.,0.)).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}",
  // ⑦ 收尾：用濾色疊上所有的光
  end: `precision highp float;varying vec2 v;uniform sampler2D t0,t1,t2,t3;uniform vec4 uG;uniform vec3 uN;
    void main(){vec4 s=texture2D(t0,v);vec3 k=(1.-min(texture2D(t1,v).rgb*uG.x*uN,1.))*(1.-min(texture2D(t2,v).rgb*uG.y*uN,1.))*(1.-min(texture2D(t3,v).rgb*uG.z*uN,1.));gl_FragColor=vec4(1.-(1.-s.rgb)*k,1.-(1.-s.a)*min(k.r,min(k.g,k.b)));}`,
};

export class Light {
  /** cv 畫布、W×H 舞台大小、R 一格舞台幾個螢幕點、over＝疊在別的東西上面（沒有遠景圖的地方透明） */
  constructor(cv, W, H, R = 4, { over = false } = {}) {
    // failIfMajorPerformanceCaveat：顯示卡不能用、只能用處理器假裝的時候寧可不要（會慢到不能玩），由外面退回舊畫法
    const gl = cv.getContext("webgl", { alpha: over, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: over }); if (!gl) throw new Error("沒有 WebGL");
    Object.assign(this, { gl, cv, R, gray: 0 });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, vs = sh(gl.VERTEX_SHADER, VS);
    this.P = {}; for (const k in FS) { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); } gl.useProgram(p); for (let i = 0; i < 4; i++) if (u[`t${i}`]) gl.uniform1i(u[`t${i}`], i); this.P[k] = { p, u }; }
    for (const k of ["far", "near", "liv", "pal", "rmp"]) this[k] = this.tex(gl.NEAREST); this.lay = [this.tex(gl.NEAREST), this.tex(gl.NEAREST)]; for (const t of [this.far, this.liv]) this.put(t, 1, 1, new Uint8Array(4)); this.D = this.target(64, 36, gl.NEAREST);
    // 亮線色階表：一列一個屬性，最後一列是「每一階發多少光」
    const r = new Uint8Array(8 * 8 * 4); RAMPS.forEach((e, j) => RAMP[e].forEach(([c, a], i) => { const n = parseInt(c.slice(1), 16); r.set([(n >> 16) & 255, (n >> 8) & 255, n & 255, Math.round(a * 255)], (j * 8 + i + 1) * 4); })); LINE.forEach((v, i) => r.set([v, v, v, 255], (56 + i) * 4)); this.put(this.rmp, 8, 8, r);
    this.spr = new Map(); this.dyn = {}; this.palN = -1; this.resize(W, H);
  }
  /** 舞台大小變了（每場戰鬥照螢幕比例）：跟大小有關的貼圖重開 */
  resize(W, H = this.H) {
    if (this.W === W && this.H === H) return; const { gl, R } = this; for (const o of [this.B, this.S, this.E, this.up, this.ray, this.wd, ...(this.b ?? [])]) if (o) { gl.deleteFramebuffer(o.fb); gl.deleteTexture(o.t); }
    Object.assign(this, { W, H, w: Math.ceil((W * 4) / 3), h: Math.ceil((H * 4) / 3) }); this.cv.width = W * R; this.cv.height = H * R; this.full = [0, 0, this.w * 0.75, this.h * 0.75];
    for (const t of this.lay) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(this.w * this.h * 4)); } this.was = [[0, this.h - 1], [0, this.h - 1]];
    this.B = this.target(W, H, gl.NEAREST); this.S = this.target(W * R, H * R, gl.NEAREST); this.E = this.target(this.w, this.h); this.b = [2, 4, 8, 16, 32].map((k) => this.target(this.w / k, this.h / k)); this.up = this.target(this.w / 2, this.h); this.ray = this.target(this.w / 2, this.h / 2); this.wd = this.target(this.w / 8, this.h / 2);
  }
  tex(f) { const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  put(t, w, h, d) { const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
  target(w, h, f = this.gl.LINEAR) { const { gl } = this, t = this.tex(f); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h }; }
  /** 背景兩張（舞台大小的畫布）：遠景不透明、近景有透明。kf、kn＝各受光多少。far 給 null＝遠景是疊在下面的別的畫布，sky＝它大概的顏色（0～1） */
  scene(far, near, kf = 0.14, kn = 1, sky = [0.66, 0.77, 0.88]) { this.pic(this.near, near); if (far) this.pic(this.far, far); this.kf = kf; this.kn = kn; this.sky = [...sky, far ? 1 : 0]; }
  /** 花瓣、光點這些會動的小東西（舞台大小的透明畫布），跟近景一起受光 */
  live(c) { const { gl } = this; if (this.livW !== c.width) { this.livW = c.width; this.pic(this.liv, c); return; } gl.bindTexture(gl.TEXTURE_2D, this.liv); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); }
  pic(t, c) { const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
  /** 角色的圖（{px,w,h,ox,oy}）傳上去；同一張只傳一次，太多就丟掉最久沒用的。dyn＝每一格都是新圖的角色（寵物）：固定用同一個位子，不去擠掉別人 */
  sprite(s) { if (s.dyn) { const q = (this.dyn[s.dyn] ??= { c: this.tex(this.gl.NEAREST), n: this.tex(this.gl.NEAREST) }); if (q.px !== s.px) { q.px = s.px; this.put(q.c, s.w, s.h, new Uint8Array(s.px.buffer, s.px.byteOffset, s.w * s.h * 4)); this.put(q.n, s.w, s.h, relief(s.px, s.w, s.h)); } return q; } let q = this.spr.get(s.px); if (q) { this.spr.delete(s.px); this.spr.set(s.px, q); return q; } const { gl } = this; q = { c: this.tex(gl.NEAREST), n: this.tex(gl.NEAREST) }; this.put(q.c, s.w, s.h, new Uint8Array(s.px.buffer, s.px.byteOffset, s.w * s.h * 4)); this.put(q.n, s.w, s.h, relief(s.px, s.w, s.h)); this.spr.set(s.px, q); if (this.spr.size > 90) { const [k, o] = this.spr.entries().next().value; gl.deleteTexture(o.c); gl.deleteTexture(o.n); this.spr.delete(k); } return q; }

  use(k, to, tex = []) { const { gl } = this, { p, u } = this.P[k]; if (this.cur !== k) { gl.useProgram(p); this.cur = k; } if (to !== undefined && this.to !== to) { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : this.cv.width, to ? to.h : this.cv.height); this.to = to; } tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); return u; }
  /** 畫一塊：r＝[x, y, 寬, 高]（舞台座標），flipY 給「畫到貼圖」用（貼圖的上下是反的，全程保持一致所以不用翻） */
  quad(u, r = [0, 0, this.W, this.H], lean = 0) { const { gl } = this; gl.uniform4fv(u.uR, r); gl.uniform2f(u.uV, this.W, this.H); gl.uniform1f(u.uK, lean); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  blend(m) { const { gl } = this; if (m === "none") gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); m === "add" ? gl.blendFunc(gl.ONE, gl.ONE) : m === "screen" ? gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR) : gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } }
  lights(u, Q, amb = this.amb) { const { gl } = this, a = new Float32Array(MAXL * 4), b = new Float32Array(MAXL * 4); Q.slice(0, MAXL).forEach((q, i) => { a.set([q.x, q.y, q.z ?? 20, q.r], i * 4); b.set([(q.c[0] / 255) * q.i, (q.c[1] / 255) * q.i, (q.c[2] / 255) * q.i, q.r / (q.ry ?? q.r)], i * 4); }); gl.uniform4fv(u.uL, a); gl.uniform4fv(u.uC, b); gl.uniform3fv(u.uA, amb); }
  upload(i, L) { const { gl } = this, w = this.was[i], a = Math.min(w[0], L.y0), b = Math.max(w[1], L.y1); if (b >= a) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.lay[i]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, this.w, b - a + 1, gl.RGBA, gl.UNSIGNED_BYTE, L.b.subarray(a * this.w * 4, (b + 1) * this.w * 4)); } this.was[i] = [L.y0, L.y1]; }

  /**
   * 畫一格。amb 環境光 [r,g,b]、who 人物的環境光（不給＝跟背景一樣）、lights 光源 [{ x, y, z, r, ry, i, c, cast }]（最多 4 個）、back／front 特效層（Layer）
   * actors 由後到前 [{ s 圖, x, y, k 一格多大, kx, ky, alpha, white 閃白, tint [r,g,b,a], shadow }]、shades 腳下的影子 [{ x, y, r }]
   * rects 平塗的小方塊（血條，見 bars）：在人物上面、前面那層特效下面；lift＝提到最上面（正在扣血）
   * waves 衝擊波 [{ x, y, rx, ry, th, push, i }]、look { bloom, shafts, wide, cx, cy, rise, riseY, web 水光晃動 0～1, t 秒 }、tint 光的顏色、shake [x, y]、hidden 畫到看不見的地方（暖機）
   * 沒有特效層時不算暈開和收尾，直接畫到螢幕（平常站著的時候很省）
   */
  render({ amb = [1, 1, 1], who = null, lights = [], back, front, actors = [], shades = [], waves = [], look = {}, tint = TINT.fire, shake = [0, 0], rects = [], lift = false, hidden = false }) {
    const { gl, W, H, E, full } = this, fx = !!(back || front), out = hidden ? this.D : null, S = fx ? this.S : out, Q = lights.filter((q) => q.i > 0.01), [sx, sy] = shake, moved = [full[0] + sx, full[1] + sy, full[2], full[3]]; this.amb = amb; this.cur = null; this.to = undefined;
    if (this.palN !== palUsed()) { this.put(this.pal, 256, 1, PAL); this.palN = palUsed(); } if (back) this.upload(0, back); if (front) this.upload(1, front);
    this.blend("none"); let u = this.use("bg", this.B, [this.far, this.near, this.liv]); gl.uniform2f(u.uW, W, H); gl.uniform2f(u.uF, this.kf, this.kn); gl.uniform1f(u.uG, this.gray); gl.uniform4fv(u.uK2, this.sky); gl.uniform2f(u.uWb, look.web ?? 0, look.t ?? 0); this.lights(u, Q); this.quad(u);
    u = this.use("big", S, [this.B.t]); gl.uniform2f(u.uW, W, H); gl.uniform2f(u.uS, sx, sy); const wa = new Float32Array(MAXW * 4), wb = new Float32Array(MAXW * 4); waves.slice(0, MAXW).forEach((q, i) => { wa.set([q.x, q.y, q.rx, q.ry], i * 4); wb.set([q.th, q.push, q.i ?? 0, 0], i * 4); }); gl.uniform4fv(u.uQ, wa); gl.uniform4fv(u.uU, wb); gl.uniform3f(u.uN, tint[0] / 255, tint[1] / 255, tint[2] / 255); this.quad(u);
    if (fx) { this.use("fx", E); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const layer = (i) => { this.blend("over"); const a = this.use("fx", S, [this.lay[i], this.pal, this.rmp]); gl.uniform1f(a.uE, 0); gl.uniform4f(a.uD1, 0.11, 0.03, 0.15, 0.6); gl.uniform4f(a.uD2, 0.14, 0.06, 0.09, 0.6); gl.uniform4f(a.uD3, 0.13, 0.4, 0.86, 0.5); gl.uniform4f(a.uD4, 0.78, 0.92, 1, 0.52); this.quad(a, moved); this.blend("none"); const b = this.use("fx", E, [this.lay[i], this.pal, this.rmp]); gl.uniform1f(b.uE, 1); this.quad(b, moved); };
    if (back) layer(0);
    if (fx && look.rise > 0.01) { this.blend("none"); u = this.use("rise", this.up, [E.t]); const y = (v) => 1 - v / H; gl.uniform2f(u.uY, y(look.riseY[1] + sy), y(look.riseY[0] + sy)); gl.uniform2f(u.uX, 1 / E.w, 1 / E.h); this.screenQuad(u); this.blend("screen"); u = this.use("glow", S, [this.up.t]); gl.uniform4f(u.uK4, (tint[0] / 255) * look.rise, (tint[1] / 255) * look.rise, (tint[2] / 255) * look.rise, 1); this.screenQuad(u); }
    // 影子：腳下的一小塊、照光的方向倒的；然後人物
    this.blend("over"); if (shades.length) { u = this.use("flat", S); gl.uniform4f(u.uK4, 0.078, 0.055, 0.157, 0.32); for (const q of shades) { const x = Math.round(q.x - q.r) + sx; this.quad(u, [x, q.y - 1 + sy, q.r * 2, 2]); this.quad(u, [x + 2, q.y + 1 + sy, q.r * 2 - 4, 1]); } }
    for (const a of actors) { if (a.shadow === false) continue; for (const q of Q) { if (!q.cast || q.i < 0.08) continue; const t = this.sprite(a.s), dx = a.x - q.x, h = Math.max(10, a.y - q.y), n = Math.min(0.99, Math.hypot(dx, h) / q.r), o = clamp(q.i * (1 - n) ** 2.6 * 1.5, 0, 0.62); if (o < 0.03) continue; const lean = clamp(dx / h, -2.6, 2.6) * 0.62, ww = a.s.w * a.k, hh = a.s.h * a.k; u = this.use("act", S, [t.c, t.n]); gl.uniform1f(u.uM, 1); gl.uniform1f(u.uO, o * (a.alpha ?? 1)); gl.uniform2f(u.uZ, a.s.w, a.s.h); const up = a.s.oy * a.k; this.quad(u, [a.x - a.s.ox * a.k + sx - lean * (hh - up), a.y + 0.5 - up * 0.17 + sy, ww, hh * 0.17], lean * hh); } }
    for (const a of actors) {
      const t = this.sprite(a.s), kx = a.k * (a.kx ?? 1), ky = a.k * (a.ky ?? 1), r = [a.x - a.s.ox * kx, a.y - a.s.oy * ky, a.s.w * kx, a.s.h * ky], rr = [r[0] + sx, r[1] + sy, r[2], r[3]]; this.blend("over"); u = this.use("act", S, [t.c, t.n]); gl.uniform1f(u.uM, 0); gl.uniform1f(u.uO, a.alpha ?? 1); gl.uniform1f(u.uWh, a.white ?? 0); gl.uniform4fv(u.uT, a.tint ?? [0, 0, 0, 0]); gl.uniform2f(u.uZ, a.s.w, a.s.h); gl.uniform4fv(u.uP, r); this.lights(u, Q, who ?? amb); this.quad(u, rr);
      if (fx) { u = this.use("act", E, [t.c, t.n]); gl.uniform1f(u.uM, 2); gl.uniform1f(u.uO, a.alpha ?? 1); this.quad(u, rr); }
    }
    if (!fx) { this.bars(out, rects); return; }
    if (!lift) this.bars(S, rects);
    if (front) layer(1);
    // 暈開：一路縮小再一路放大疊回來
    this.blend("none"); let from = E; for (const b of this.b) { u = this.use("down", b, [from.t]); gl.uniform2f(u.uX, 0.5 / from.w, 0.5 / from.h); this.screenQuad(u); from = b; }
    const rays = (look.shafts ?? 0) > 0.01, wide = (look.wide ?? 0) > 0.01; if (rays) { u = this.use("ray", this.ray, [this.b[0].t]); gl.uniform2f(u.uX, (look.cx + sx) / W, 1 - (look.cy + sy) / H); this.screenQuad(u); } if (wide) { u = this.use("wide", this.wd, [this.b[1].t]); gl.uniform2f(u.uX, 1 / this.w, 0); this.screenQuad(u); }
    this.blend("add"); for (let i = this.b.length - 1; i > 0; i--) { u = this.use("copy", this.b[i - 1], [this.b[i].t]); gl.uniform4f(u.uK4, 0.8, 0.8, 0.8, 1); this.screenQuad(u); }
    // 收尾，畫到螢幕
    this.blend("none"); u = this.use("end", out, [this.S.t, this.b[0].t, this.ray.t, this.wd.t]); gl.uniform4f(u.uG, look.bloom ?? 0.6, rays ? look.shafts : 0, wide ? look.wide : 0, 0); gl.uniform3f(u.uN, tint[0] / 255, tint[1] / 255, tint[2] / 255); this.screenQuad(u);
    if (lift) this.bars(out, rects);
  }
  /** 平塗的小方塊（血條），畫在最上面，不受光影響：[x, y, 寬, 高, [r,g,b] 0～1, 不透明] */
  bars(out, rects) { if (!rects.length) return; const { gl } = this; this.blend("over"); const u = this.use("flat", out); for (const [x, y, w, h, c, a] of rects) { if (w <= 0 || h <= 0) continue; gl.uniform4f(u.uK4, c[0], c[1], c[2], a); this.quad(u, [x, y, w, h]); } }
  /** 貼圖對貼圖：整張、不翻 */
  screenQuad(u) { const { gl } = this; gl.uniform4f(u.uR, 0, this.H, this.W, -this.H); gl.uniform2f(u.uV, this.W, this.H); gl.uniform1f(u.uK, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
