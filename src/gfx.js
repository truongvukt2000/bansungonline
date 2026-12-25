// Đồ họa 3D của game. Mọi mô hình và chất liệu đều dựng bằng code, không tải file ảnh nào.
// Đóng gói: xem README. Trục thế giới: x phải, y trước, z lên (giống index.html).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Sprite, LineSegments, Shape, Path, Vector2, Vector3, Matrix4, Euler, Color,
  BufferGeometry, BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry,
  CircleGeometry, PlaneGeometry, TubeGeometry, CatmullRomCurve3, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial,
  SpriteMaterial, LineBasicMaterial, CanvasTexture, PMREMGenerator, DirectionalLight, HemisphereLight, PointLight, FogExp2,
  RepeatWrapping, SRGBColorSpace, ACESFilmicToneMapping, CustomBlending, OneFactor, SrcAlphaFactor, AddEquation,
  BackSide, DoubleSide, PCFShadowMap
} from 'three';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;
let seed = 7; const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // ngẫu nhiên cố định cho chất liệu

/* ================= Chất liệu vẽ bằng canvas ================= */
function canvasTex(w, h, draw, srgb, wrap = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, c);
  const t = new CanvasTexture(c); if (wrap) t.wrapS = t.wrapT = RepeatWrapping; if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
function blots(g, w, h, n, r0, r1, v0, v1, a) { // vết loang, vẽ lặp qua mép để nối liền
  for (let i = 0; i < n; i++) {
    const x = sr() * w, y = sr() * h, r = lerp(r0, r1, sr()), v = Math.round(lerp(v0, v1, sr()));
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); k.addColorStop(0, gray(v, a)); k.addColorStop(1, gray(v, 0));
      g.fillStyle = k; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}
function grain(g, w, h, amt) {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (sr() - .5) * amt; p[i] += n; p[i+1] += n; p[i+2] += n; }
  g.putImageData(d, 0, 0);
}
function scratches(g, w, h, n, v, a, len) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = gray(v, a * sr()); g.lineWidth = .4 + sr() * 1.1; const x = sr() * w, y = sr() * h, t = sr() * TAU, l = sr() * len;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke();
  }
}
const PANELS = [[0,.31,1,.31],[0,.77,.62,.77],[.62,.31,.62,1],[.24,0,.24,.31],[.24,.77,.24,1],[.82,.31,.82,.6],[.62,.6,1,.6]];
function panelLines(g, w, h, col, lw) { g.strokeStyle = col; g.lineWidth = lw; for (const [a,b,c,d] of PANELS) { g.beginPath(); g.moveTo(a*w,b*h); g.lineTo(c*w,d*h); g.stroke(); } }
function rivets(g, w, h, col, r) { g.fillStyle = col; for (const [a,b,c,d] of PANELS) for (const k of [.12,.5,.88]) { g.beginPath(); g.arc(lerp(a,c,k)*w + (a===c ? 9 : 0), lerp(b,d,k)*h + (b===d ? 9 : 0), r, 0, TAU); g.fill(); } }

function makeTextures() {
  const S = 512, X = {};
  X.armorMap = canvasTex(S, S, (g, w, h) => {
    g.fillStyle = gray(205); g.fillRect(0, 0, w, h);
    blots(g, w, h, 60, 20, 120, 120, 235, .22); blots(g, w, h, 26, 8, 40, 40, 80, .3);
    panelLines(g, w, h, gray(30, .9), 3.5); rivets(g, w, h, gray(60), 3.2);
    scratches(g, w, h, 170, 255, .8, 34); scratches(g, w, h, 60, 40, .5, 60);
    for (const [a,b,c,d] of PANELS) for (let i = 0; i < 16; i++) { const k = sr(); g.fillStyle = gray(245, .8); g.fillRect(lerp(a,c,k)*w + 2, lerp(b,d,k)*h + 2, 1 + sr()*5, 1 + sr()*3); }
    grain(g, w, h, 16);
  }, true);
  X.armorRough = canvasTex(S, S, (g, w, h) => {
    g.fillStyle = gray(150); g.fillRect(0, 0, w, h); blots(g, w, h, 80, 15, 100, 90, 230, .3);
    panelLines(g, w, h, gray(240), 4); scratches(g, w, h, 170, 60, .7, 34); grain(g, w, h, 30);
  });
  X.armorBump = canvasTex(S, S, (g, w, h) => { g.fillStyle = gray(150); g.fillRect(0, 0, w, h); panelLines(g, w, h, gray(30), 4); rivets(g, w, h, gray(230), 3.4); scratches(g, w, h, 120, 100, .5, 30); grain(g, w, h, 14); });
  X.metalRough = canvasTex(256, 256, (g, w, h) => { // kim loại xước dọc
    g.fillStyle = gray(130); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = gray(80 + sr() * 130 | 0, .25); g.fillRect(sr() * w, sr() * h, 20 + sr() * 120, 1); }
    blots(g, w, h, 24, 10, 60, 70, 220, .3); scratches(g, w, h, 40, 230, .6, 60); grain(g, w, h, 20);
  });
  X.polyBump = canvasTex(256, 256, (g, w, h) => { g.fillStyle = gray(128); g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = gray(sr() < .5 ? 85 : 175, .5); g.beginPath(); g.arc(sr()*w, sr()*h, .8 + sr()*1.4, 0, TAU); g.fill(); } });
  X.fabric = canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { g.fillStyle = gray((x + y) & 1 ? 165 + sr()*30 : 80 + sr()*30); g.fillRect(x*4, y*4, 4, 4); } });
  X.carbon = canvasTex(64, 64, (g) => { // vân sợi carbon
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = ((x + y) >> 1) & 1, k = v ? g.createLinearGradient(x*8, 0, x*8+8, 0) : g.createLinearGradient(0, y*8, 0, y*8+8);
      k.addColorStop(0, gray(v ? 30 : 22)); k.addColorStop(.5, gray(v ? 74 : 50)); k.addColorStop(1, gray(v ? 30 : 22)); g.fillStyle = k; g.fillRect(x*8, y*8, 8, 8);
    }
  }, true);
  X.prop = canvasTex(256, 256, (g, w) => { // cánh quạt nhòe khi quay nhanh
    const c = w / 2, k = g.createRadialGradient(c, c, 10, c, c, c); k.addColorStop(0, 'rgba(200,205,210,.05)'); k.addColorStop(.8, 'rgba(190,196,202,.2)'); k.addColorStop(.95, 'rgba(215,220,225,.42)'); k.addColorStop(1, 'rgba(220,225,230,0)');
    g.fillStyle = k; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(20,22,25,${.12 * (1 - j/14)})`; g.beginPath(); g.moveTo(c, c); const a = i*TAU/3 + j*.05; g.arc(c, c, c*.95, a, a + .1); g.fill(); }
  }, true, false);
  X.glow = canvasTex(128, 128, (g, w) => { const c = w/2, k = g.createRadialGradient(c, c, 0, c, c, c); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.18, 'rgba(255,255,255,.62)'); k.addColorStop(.45, 'rgba(255,255,255,.16)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); }, true, false);
  const cloud = () => canvasTex(128, 128, (g, w) => {
    const c = w/2;
    for (let i = 0; i < 46; i++) {
      const a = sr()*TAU, d = Math.sqrt(sr())*c*.6, r = lerp(8, 24, sr()), x = c + Math.cos(a)*d, y = c + Math.sin(a)*d, k = g.createRadialGradient(x, y, 0, x, y, r), v = 130 + sr()*125 | 0;
      k.addColorStop(0, gray(v, .2)); k.addColorStop(1, gray(v, 0)); g.fillStyle = k; g.fillRect(x-r, y-r, r*2, r*2);
    }
  }, true, false);
  X.smoke = [cloud(), cloud()]; X.fire = [0,1,2].map(() => canvasTex(128, 128, (g, w) => { // cụm lửa: mảng sáng tối xen kẽ, mép rách
    const c = w/2, blob = (d0, r0, r1, n, f) => { for (let i = 0; i < n; i++) { const a = sr()*TAU, d = Math.sqrt(sr())*c*d0, r = lerp(r0, r1, sr()), x = c + Math.cos(a)*d, y = c + Math.sin(a)*d, k = g.createRadialGradient(x, y, 0, x, y, r); f(k, d/c); g.fillStyle = k; g.fillRect(x-r, y-r, r*2, r*2); } };
    blob(.66, 5, 17, 90, (k, d) => { const v = 255 - d*90 | 0; k.addColorStop(0, gray(v, .55)); k.addColorStop(.6, gray(v, .3)); k.addColorStop(1, gray(v, 0)); });
    g.globalCompositeOperation = 'source-atop'; blob(.8, 4, 13, 60, k => { k.addColorStop(0, gray(80, .45)); k.addColorStop(1, gray(70, 0)); }); blob(.45, 4, 12, 34, k => { k.addColorStop(0, gray(255, .75)); k.addColorStop(1, gray(255, 0)); });
    g.globalCompositeOperation = 'destination-out'; blob(1.0, 3, 9, 46, (k, d) => { const q = Math.max(0, d - .35) * 1.5; k.addColorStop(0, gray(0, Math.min(1, q))); k.addColorStop(1, gray(0, 0)); });
  }, true, false));
  X.flash = canvasTex(256, 256, (g, w) => { // chớp nòng súng hình sao
    const c = w/2; g.translate(c, c); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { g.save(); g.rotate(i*TAU/9 + sr()*.5); const l = c*(.5 + sr()*.48), k = g.createLinearGradient(0, 0, l, 0); k.addColorStop(0, 'rgba(255,235,190,.9)'); k.addColorStop(.5, 'rgba(255,150,50,.5)'); k.addColorStop(1, 'rgba(255,80,10,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(l*.4, -13, l, 0); g.quadraticCurveTo(l*.4, 13, 0, 9); g.fill(); g.restore(); }
    const k = g.createRadialGradient(0,0,0,0,0,c*.5); k.addColorStop(0,'rgba(255,255,240,1)'); k.addColorStop(.4,'rgba(255,200,110,.6)'); k.addColorStop(1,'rgba(255,120,30,0)'); g.fillStyle = k; g.fillRect(-c,-c,w,w);
  }, true, false);
  X.iris = canvasTex(128, 128, (g, w) => { // con ngươi cơ khí: lá thép quanh lõi sáng
    const c = w/2; g.fillStyle = '#000'; g.fillRect(0,0,w,w); g.translate(c,c);
    for (let i = 0; i < 9; i++) { g.rotate(TAU/9); const k = g.createLinearGradient(0,0,c,0); k.addColorStop(0,gray(235)); k.addColorStop(.55,gray(120)); k.addColorStop(1,gray(35)); g.fillStyle = k; g.beginPath(); g.moveTo(6,-4); g.lineTo(c*.95,-c*.12); g.lineTo(c*.86,c*.46); g.closePath(); g.fill(); g.strokeStyle = gray(0,.85); g.lineWidth = 3; g.stroke(); }
    const k = g.createRadialGradient(0,0,0,0,0,c*.42); k.addColorStop(0,'#fff'); k.addColorStop(.45,gray(255,.95)); k.addColorStop(1,gray(255,0)); g.fillStyle = k; g.fillRect(-c,-c,w,w); g.strokeStyle = gray(200); g.lineWidth = 3; g.beginPath(); g.arc(0,0,c*.93,0,TAU); g.stroke();
  }, true, false);
  X.wallMap = canvasTex(S, S, (g, w, h) => { g.fillStyle = gray(178); g.fillRect(0, 0, w, h); blots(g, w, h, 90, 30, 170, 110, 220, .16); g.fillStyle = 'rgba(58,78,80,.5)'; g.fillRect(0, h*.7, w, h*.3); g.fillStyle = 'rgba(214,112,38,.5)'; g.fillRect(0, h*.665, w, h*.022); g.strokeStyle = gray(45, .9); g.lineWidth = 4; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(0, h*.7); g.lineTo(w, h*.7); g.stroke(); for (const x of [.07,.93]) for (const y of [.06,.64,.76,.94]) { g.fillStyle = gray(70); g.beginPath(); g.arc(x*w, y*h, 5, 0, TAU); g.fill(); } for (let i = 0; i < 16; i++) { const x = sr()*w, l = 40 + sr()*160, k = g.createLinearGradient(0, h*.7, 0, h*.7+l); k.addColorStop(0, gray(50, .28)); k.addColorStop(1, gray(50, 0)); g.fillStyle = k; g.fillRect(x, h*.7, 2 + sr()*8, l); } grain(g, w, h, 18); }, true);
  X.wallBump = canvasTex(S, S, (g, w, h) => { g.fillStyle = gray(150); g.fillRect(0, 0, w, h); g.strokeStyle = gray(10); g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(0, h*.7); g.lineTo(w, h*.7); g.stroke(); grain(g, w, h, 26); });
  X.floorMap = canvasTex(S, S, (g, w, h) => { g.fillStyle = gray(120); g.fillRect(0, 0, w, h); blots(g, w, h, 120, 20, 130, 60, 170, .2); scratches(g, w, h, 70, 190, .25, 90); g.strokeStyle = gray(28); g.lineWidth = 4; g.strokeRect(0, 0, w, h); grain(g, w, h, 26); }, true);
  X.floorRough = canvasTex(S, S, (g, w, h) => { g.fillStyle = gray(165); g.fillRect(0, 0, w, h); blots(g, w, h, 40, 40, 150, 50, 110, .5); blots(g, w, h, 60, 20, 80, 170, 240, .3); grain(g, w, h, 20); });
  return X;
}

/* ================= Bộ dựng hình ================= */
const M4 = (p = [0,0,0], r = [0,0,0], s = 1) => new Matrix4().compose(new Vector3(...p), quat(r), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s));
function quat(r) { const g = new Group(); g.rotation.copy(new Euler(...r)); return g.quaternion; }
class Build { // gom mọi khối cùng chất liệu thành một lưới để ít lệnh vẽ
  constructor(uv = 1, edge = .045) { this.parts = {}; this.uv = uv; this.edge = edge; }
  add(mat, geo, p, r, s, flip) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = M4(p, r, s); if (flip) m.premultiply(new Matrix4().makeScale(-1, 1, 1));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(m);
    const pos = g.attributes.position.array, nor = g.attributes.normal.array, n = pos.length / 3;
    if (m.determinant() < 0) for (let i = 0; i < n; i += 3) for (const a of [pos, nor]) for (let k = 0; k < 3; k++) { const t = a[(i+1)*3+k]; a[(i+1)*3+k] = a[(i+2)*3+k]; a[(i+2)*3+k] = t; }
    const uv = new Float32Array(n * 2), off = sr(), u = this.uv; // chiếu vân theo mặt chính của từng tam giác
    for (let i = 0; i < n; i += 3) {
      let ax = 0, ay = 0, az = 0; for (let j = i; j < i + 3; j++) { ax += Math.abs(nor[j*3]); ay += Math.abs(nor[j*3+1]); az += Math.abs(nor[j*3+2]); }
      for (let j = i; j < i + 3; j++) { const x = pos[j*3], y = pos[j*3+1], z = pos[j*3+2]; uv[j*2] = (ax > ay && ax > az ? z : x) * u + off; uv[j*2+1] = (ay > ax && ay > az ? z : y) * u + off; }
    }
    const c = new Float32Array(n * 3).fill(.86), A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(); // cạnh vát = tam giác mảnh -> sáng lên như sơn mòn
    for (let i = 0; i < n; i += 3) {
      A.fromArray(pos, i*3); B.fromArray(pos, i*3+3); C.fromArray(pos, i*3+6);
      const L = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), h = D.copy(B).sub(A).cross(C.clone().sub(A)).length() / (L || 1);
      if (h < this.edge && L > this.edge * 2) for (let j = 0; j < 9; j++) c[i*3+j] = 1.75;
    }
    (this.parts[mat] ??= []).push([pos, nor, uv, c]); return this;
  }
  both(mat, geo, p, r, s) { return this.add(mat, geo, p, r, s).add(mat, geo, p, r, s, true); }
  merged() {
    const out = {};
    for (const [k, list] of Object.entries(this.parts)) {
      const g = new BufferGeometry(); let n = 0; for (const l of list) n += l[0].length;
      for (const [name, i, size] of [['position',0,3],['normal',1,3],['uv',2,2],['color',3,3]]) { const a = new Float32Array(n / 3 * size); let o = 0; for (const l of list) { a.set(l[i], o); o += l[i].length; } g.setAttribute(name, new BufferAttribute(a, size)); }
      out[k] = g;
    }
    return out;
  }
}
const cache = new Map(), memo = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));
const poly = (pts, d, b = .03, holes = []) => { // khối đùn có vát cạnh để bắt sáng
  const s = new Shape(pts.map(p => new Vector2(...p))); for (const h of holes) s.holes.push(new Path(h.map(p => new Vector2(...p))));
  const g = new ExtrudeGeometry(s, { depth: Math.max(.001, d - 2*b), bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -(d - 2*b)/2); return g;
};
const box = (w, h, d, b = .03) => memo(`b${w},${h},${d},${b}`, () => { b = Math.min(b, w/2.2, h/2.2, d/2.2); return poly([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]], d, b); });
const cyl = (a, b, h, n = 20) => memo(`c${a},${b},${h},${n}`, () => new CylinderGeometry(a, b, h, n));
const sph = (r = 1, a = 28, b = 18, ...x) => memo(`s${r},${a},${b},${x}`, () => new SphereGeometry(r, a, b, ...x));
const tor = (r, t, a = TAU, n = 32) => memo(`t${r},${t},${a},${n}`, () => new TorusGeometry(r, t, 10, n, a));
const duct = (r, h, t) => memo(`d${r},${h},${t}`, () => new LatheGeometry([[r,-h],[r+t*.6,-h],[r+t,-h*.5],[r+t,h*.4],[r+t*.5,h],[r-t*.1,h],[r-t*.35,h*.4],[r-t*.1,-h*.6],[r,-h]].map(p => new Vector2(...p)), 36));
function horn(pts, r, tip = .08, seg = 18, rad = 9) { // ống cong thon dần: càng, sừng, chân
  const c = new CatmullRomCurve3(pts.map(p => new Vector3(...p))), g = new TubeGeometry(c, seg, r, rad), a = g.attributes.position, v = new Vector3(), q = new Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i/seg, q); const k = lerp(1, tip, (i/seg) ** 1.3); for (let j = 0; j <= rad; j++) { const n = i*(rad+1)+j; v.fromBufferAttribute(a, n).sub(q).multiplyScalar(k).add(q); a.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
function fan(b, p, r, h, t, rx, rz, n) { // quạt gió bọc giáp, nghiêng về phía người chơi
  const at = (mat, geo, lp, lr = [0,0,0]) => b.both(mat, geo.clone().applyMatrix4(M4(lp, lr)), p, [rx,0,rz]);
  at('armor', duct(r,h,t), [0,0,0]); at('dark', tor(r+.015,.018,TAU,36), [0,h,0], [PI/2,0,0]); at('metal', cyl(r*.22,r*.3,h*1.5,16), [0,-h*.15,0]); at('led', tor(r+t*.72,.011,PI*.55,18), [0,h*.62,0], [PI/2,0,.75]);
  for (let i = 0; i < n; i++) { const a = i*TAU/n; at('dark', box(r,.035,.05,.01), [Math.cos(a)*r*.52,-h*.6,Math.sin(a)*r*.52], [0,-a,0]); }
}

/* ================= Mô hình quái (mặt trước hướng +z, đơn vị: bán kính trúng đạn) ================= */
const TINT = { dart: { armor: '#b3261c', body: '#2a2c30', eye: '#ffd23a' }, scout: { armor: '#c9961f', body: '#34383c', eye: '#ff5a1f' }, tank: { armor: '#2f6f68', body: '#2b3033', eye: '#35ffd8' }, boss: { armor: '#7d1420', body: '#22252a', eye: '#ff2a1a' } };

function scoutParts() { // "ong bắp cày": thân thon, bốn cánh quạt, một mắt kính lớn
  const b = new Build(.8);
  b.add('body', sph(1, 32, 20), [0,-.02,-.05], [0,0,0], [.5,.34,.72]);
  b.add('armor', poly([[-.36,-.5],[.36,-.5],[.46,-.1],[.3,.62],[-.3,.62],[-.46,-.1]], .13, .05), [0,.29,-.12], [-PI/2+.06,0,0]);
  b.add('armor', poly([[-.17,-.42],[.17,-.42],[.1,.34],[-.1,.34]], .1, .03), [0,.4,-.2], [-PI/2+.06,0,0]);
  b.both('armor', poly([[-.42,-.1],[.36,-.16],[.5,.05],[.2,.17],[-.36,.13]], .08, .03), [.47,.03,.05], [0,PI/2-.1,.08]);
  b.both('dark', box(.05,.05,.34,.01), [.5,.1,-.24], [0,.12,0]).both('dark', box(.05,.05,.34,.01), [.5,.02,-.25], [0,.12,0]);
  // đốt đuôi và kim
  b.add('dark', sph(1,20,14), [0,-.02,-.72], [0,0,0], [.3,.24,.26]).add('body', sph(1,20,14), [0,-.06,-.95], [0,0,0], [.2,.17,.2]);
  b.add('metal', horn([[0,-.08,-1.05],[0,-.16,-1.28],[0,-.34,-1.42]], .06), [0,0,0]);
  // cụm mắt
  b.add('dark', cyl(.3,.34,.24,28), [0,-.03,.62], [PI/2,0,0]).add('metal', tor(.29,.04), [0,-.03,.74]).add('metal', tor(.2,.02), [0,-.03,.77]);
  b.add('glass', sph(.27,28,14,0,TAU,0,PI/2), [0,-.03,.68], [PI/2,0,0], [1,.55,1]);
  b.both('dark', sph(.075,14,10), [.33,.14,.52]).both('glass', sph(.055,12,8), [.34,.145,.58]);
  // tay đỡ, động cơ, vành bảo vệ
  for (const [x, z, y] of [[.98,.56,.2],[.92,-.62,.24]]) {
    const a = Math.atan2(x-.3, z*.6), L = Math.hypot(x-.3, z*.7);
    b.both('carbon', box(.13,.06,L,.02), [(x+.3)/2, .13 + (y-.13)/2, z*.65], [-.06,a,0]);
    b.both('metal', cyl(.1,.12,.17,18), [x,y+.02,z]).both('dark', cyl(.125,.125,.05,18), [x,y-.07,z]).both('metal', cyl(.03,.045,.09,10), [x,y+.14,z]);
    b.both('dark', tor(.45,.022,TAU,36), [x,y+.12,z], [PI/2,0,0]);
    for (let i = 0; i < 3; i++) b.both('dark', box(.44,.025,.03,.008), [x + Math.cos(i*TAU/3+.4)*.23, y+.08, z + Math.sin(i*TAU/3+.4)*.23], [0,-(i*TAU/3+.4),0]);
  }
  // hai nòng súng, chân đáp, ăng-ten lệch một bên
  b.both('metal', cyl(.045,.05,.62,14), [.2,-.33,.42], [PI/2,0,0]).both('dark', box(.13,.13,.36,.03), [.2,-.33,.2]).both('dark', cyl(.062,.062,.1,14), [.2,-.33,.7], [PI/2,0,0]);
  b.both('dark', horn([[.24,-.24,.1],[.44,-.5,.16],[.4,-.68,.34]], .04, .4), [0,0,0]).both('dark', horn([[.22,-.22,-.3],[.42,-.46,-.42],[.36,-.66,-.56]], .04, .4), [0,0,0]);
  b.add('dark', cyl(.008,.014,.5,6), [.22,.62,-.45], [-.25,0,-.15]);
  b.add('led', sph(.03,8,6), [.258,.87,-.51]).both('led', box(.02,.03,.16,.005), [.485,-.08,.3], [0,-.35,0]);
  return { b, rotors: [[.98,.35,.56],[-.98,.35,.56],[.92,.39,-.62],[-.92,.39,-.62]].map(p => [p, .43, 0]), eye: [0,-.03,.835,.12], jaws: [], muzzles: [[.2,-.33,.8],[-.2,-.33,.8]] };
}
function tankParts() { // "bọ hung": mai dày, càng cong, hai quạt gió bọc giáp
  const b = new Build(.8);
  b.add('body', sph(1,30,18), [0,-.08,-.12], [0,0,0], [.66,.42,.82]);
  b.both('armor', sph(1,30,18,0,TAU,0,PI*.56), [.27,.02,-.25], [-.1,0,-.22], [.43,.5,.84]);
  b.add('dark', box(.05,.12,1.3,.02), [0,.5,-.3], [-.12,0,0]);
  b.both('metal', horn([[.12,.5,.36],[.32,.52,-.2],[.3,.3,-.92]], .03, .5), [0,0,0]);
  b.add('armor', poly([[-.56,-.06],[-.36,-.3],[.36,-.3],[.56,-.06],[.34,.3],[-.34,.3]], .3, .07), [0,.1,.52], [-.34,0,0]);
  b.add('armor', poly([[-.2,-.12],[.2,-.12],[.12,.2],[0,.3],[-.12,.2]], .12, .04), [0,.36,.62], [-.55,0,0]);
  b.add('armor', horn([[0,.36,.62],[0,.58,.86],[0,.64,1.12]], .1, .55), [0,0,0]).both('metal', horn([[0,.62,1.04],[.07,.68,1.2],[.17,.8,1.28]], .055, .06), [0,0,0]);
  // đầu và mắt
  b.add('dark', box(.62,.36,.34,.09), [0,-.08,.72]).add('metal', tor(.17,.035), [0,-.06,.9]).add('glass', sph(.16,24,12,0,TAU,0,PI/2), [0,-.06,.88], [PI/2,0,0], [1,.6,1]);
  b.both('metal', tor(.07,.018,TAU,18), [.23,.02,.9]).both('glass', sph(.065,14,8), [.23,.02,.88]);
  b.both('dark', box(.2,.07,.1,.02), [.2,.13,.92], [0,0,-.35]);
  // quạt gió
  fan(b, [1.06,.08,-.08], .4, .13, .1, .55, -.14, 3);
  b.both('metal', box(.34,.1,.16,.03), [.66,.04,-.08]).both('dark', box(.26,.16,.3,.04), [.62,-.06,-.08]);
  // súng đôi, ống xả, chân gập
  b.both('dark', box(.2,.2,.5,.05), [.46,-.38,.24]).both('metal', cyl(.06,.07,.6,16), [.46,-.38,.66], [PI/2,0,0]).both('dark', cyl(.09,.09,.16,16), [.46,-.38,.94], [PI/2,0,0]).both('metal', tor(.075,.014,TAU,20), [.46,-.38,1.02]);
  for (const z of [.2,-.2,-.55]) b.both('dark', horn([[.42,-.32,z],[.78,-.42,z-.04],[.74,-.78,z+.1],[.6,-.92,z+.22]], .055, .25), [0,0,0]);
  b.both('metal', cyl(.08,.1,.18,16), [.24,-.05,-.95], [PI/2+.15,0,0]).both('led', cyl(.055,.055,.02,14), [.24,-.036,-1.045], [PI/2+.15,0,0]);
  b.both('led', box(.02,.03,.34,.005), [.615,.13,.44], [0,.25,0]);
  const jaw = new Build(.8).add('metal', horn([[0,0,0],[.2,-.03,.24],[.16,-.05,.5],[-.06,-.04,.62]], .085, .06), [0,0,0]).add('dark', sph(.1,14,10), [0,0,0]).add('metal', horn([[.18,-.03,.3],[.08,-.03,.36],[.03,-.03,.35]], .035, .1), [0,0,0]);
  return { b, rotors: [[[1.06,.12,-.06], .39, -.14, .55], [[-1.06,.12,-.06], .39, .14, .55]], eye: [0,-.06,.98,.09], jaws: [[jaw, [.24,-.22,.8], 1], [jaw, [-.24,-.22,.8], -1]], muzzles: [[.46,-.38,1.05],[-.46,-.38,1.05]] };
}
function bossParts() { // trùm: sọ giáp một mắt, bốn càng, bốn quạt gió, xúc tu cáp
  const b = new Build(.7);
  b.add('body', sph(.66,36,24), [0,0,0]);
  for (let i = 0; i < 6; i++) b.add('armor', sph(.74,14,12,i*TAU/6+.07,TAU/6-.14,.18,.86), [0,.02,0]); // múi giáp trên
  for (let i = 0; i < 5; i++) b.add('armor', sph(.73,12,10,PI*.62+i*PI*1.0/5,PI/5-.1,PI*.56,.5), [0,0,-.02], [0,PI*1.12,0]);
  b.add('metal', tor(.67,.03,TAU,48), [0,-.08,0], [PI/2,0,0]);
  // hốc mắt
  b.add('dark', cyl(.38,.46,.26,32), [0,.0,.6], [PI/2,0,0]).add('metal', tor(.38,.05,TAU,40), [0,0,.73]).add('dark', tor(.29,.035,TAU,36), [0,0,.76]);
  b.add('glass', sph(.33,32,16,0,TAU,0,PI/2), [0,0,.68], [PI/2,0,0], [1,.55,1]);
  for (let i = 0; i < 8; i++) b.add('metal', cyl(.028,.028,.05,8), [Math.cos(i*TAU/8+.2)*.385, Math.sin(i*TAU/8+.2)*.385, .775], [PI/2,0,0]);
  // chân mày, má, sừng
  b.both('armor', poly([[-.06,-.05],[.5,.16],[.56,.36],[.12,.26],[-.04,.12]], .2, .05), [.05,.24,.72], [-.25,.3,-.12]);
  b.both('armor', poly([[0,-.3],[.24,-.2],[.3,.1],[.12,.22],[0,.05]], .16, .045), [.38,-.18,.55], [.1,.62,0]);
  b.both('metal', horn([[.42,.5,.3],[.66,.86,.34],[.62,1.2,.62]], .11, .04), [0,0,0]).both('metal', horn([[.28,.66,-.05],[.38,1.0,-.2],[.32,1.22,-.42]], .08, .04), [0,0,0]).both('dark', cyl(.13,.16,.12,16), [.43,.52,.3], [.05,0,-.6]);
  // quạt gió lớn trước, nhỏ sau
  fan(b, [1.28,.14,.02], .44, .16, .12, .6, -.2, 4); b.both('dark', box(.62,.18,.26,.06), [.84,.06,.0], [0,0,.08]).both('metal', cyl(.05,.05,.6,12), [.82,.18,.12], [0,0,PI/2+.08]);
  fan(b, [.78,.52,-.8], .27, .11, .08, .5, -.15, 3); b.both('dark', box(.12,.12,.5,.03), [.55,.3,-.5], [.3,-.5,0]);
  // pháo vai
  b.both('dark', box(.24,.26,.62,.06), [.92,-.28,.26]).both('metal', cyl(.075,.09,.66,18), [.92,-.28,.78], [PI/2,0,0]).both('dark', cyl(.11,.11,.2,18), [.92,-.28,1.06], [PI/2,0,0]).both('metal', tor(.095,.018,TAU,22), [.92,-.28,1.17]).both('metal', box(.3,.1,.14,.03), [.7,-.22,.2]);
  // khe nhiệt và đèn
  for (let i = 0; i < 4; i++) b.both('led', box(.02,.028,.2,.005), [.735,-.1 - i*.06 + .02,-.12 + i*.01], [0,.12,-.1 - i*.08]);
  b.both('led', box(.02,.03,.4,.005), [1.055,-.22,.26]);
  const claw = new Build(.8).add('metal', horn([[0,0,0],[.16,-.16,.2],[.1,-.36,.38],[-.1,-.46,.5]], .1, .05), [0,0,0]).add('dark', sph(.13,16,12), [0,0,0]).add('armor', box(.17,.12,.2,.04), [.12,-.09,.13], [.6,.5,0]);
  const cable = new Build(1);
  for (let i = 0; i < 6; i++) { const a = i*TAU/6 + .3, x = Math.cos(a)*.3, z = Math.sin(a)*.3 - .1; cable.add('dark', horn([[x,-.5,z],[x*1.6,-.86,z*1.4-.05],[x*1.1,-1.2,z-.2],[x*1.7,-1.5 - (i%3)*.14,z*1.5-.22]], .052, .45, 22, 8), [0,0,0]).add(i%2 ? 'metal' : 'led', sph(.035,10,8), [x*1.7,-1.51 - (i%3)*.14,z*1.5-.22]); }
  return { b, rotors: [[[1.28,.19,.05], .43, -.2, .6], [[-1.28,.19,.05], .43, .2, .6], [[.78,.55,-.78], .26, -.15, .5], [[-.78,.55,-.78], .26, .15, .5]], eye: [0,0,.85,.17], jaws: [[claw, [.3,-.5,.42], 1], [claw, [-.3,-.5,.42], -1]], cable, muzzles: [[.92,-.28,1.2],[-.92,-.28,1.2]] };
}

/* ================= Súng (đơn vị cm, nòng hướng -z) ================= */
function gunParts(id = 'pistol') {
  const pistol = id === 'pistol'; let muzzle = -23.5, travel = 2.6, cellY = .72;
  const b = new Build(.12, .13), oct = (w, h, c, d, bv = .12) => poly([[-w/2,-h/2+c*.4],[-w/2+c*.4,-h/2],[w/2-c*.4,-h/2],[w/2,-h/2+c*.4],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c]], d, bv);
  // khóa nòng trượt (nhóm riêng để giật lùi)
  const s = new Build(.12, .13);
  if (pistol) {
  s.add('steel', oct(3.3,3.1,.75,6.2), [0,0,-3.1]).add('steel', oct(3.3,3.1,.75,5), [0,0,-16.1]);
  s.both('steel', box(.62,2.5,7.6,.1), [1.33,-.3,-9.9]).add('dark', box(2.1,2.2,7.6,.1), [0,-.35,-9.9]);
  for (let i = 0; i < 7; i++) s.both('dark', box(.16,2.1,.3,.04), [1.63,-.1,-.9 - i*.62], [.22,0,0]);
  for (let i = 0; i < 4; i++) s.both('dark', box(.16,1.7,.3,.04), [1.63,-.1,-15.6 - i*.62], [.22,0,0]);
  s.add('steel', oct(2.9,2.5,.5,.5,.1), [0,-.1,.12]).add('dark', box(1.0,.5,.4,.08), [0,-1.05,.35]);
  for (let i = 0; i < 6; i++) s.add('metal', tor(.86,.17,PI,18), [0,-.05,-6.9 - i*1.2]); // cuộn dây quanh nòng
  } else if (id === 'smg') {
    muzzle = -33; travel = .5; cellY = 1.62;
    s.add('steel', oct(3.3,3.1,.75,12.4), [0,0,-6.2]); for (let i = 0; i < 6; i++) s.both('dark', box(.16,1.7,.3,.04), [1.63,-.1,-1 - i*.62], [.22,0,0]);
    b.add('gun', oct(3.2,3.3,.8,13.5,.2), [0,0,-19]).add('steel', cyl(.72,.72,8,18), [0,0,-28.5], [PI/2,0,0]).add('gun', cyl(1.2,1.2,3.4,18), [0,0,-31], [PI/2,0,0]).add('metal', tor(.8,.2), [0,0,-32.8]);
    for (let i = 0; i < 5; i++) b.both('dark', box(.3,1.3,1.5,.12), [1.55,.1,-14.4 - i*2.3], [.3,0,0]);
    b.add('poly', box(2,9.5,3.2,.35), [0,-8,-10.6], [.14,0,0]).add('steel', box(2.2,.8,3.5,.15), [0,-12.8,-11.3], [.14,0,0]); for (let i = 0; i < 4; i++) b.both('dark', box(.12,.4,2.2,.05), [1.02,-6.4 - i*1.5,-10.4 - i*.2], [.14,0,0]);
    b.add('poly', oct(2.2,6.4,.5,2.6,.3), [0,-5.4,-20.5], [-.12,0,0]);
  } else if (id === 'shotgun') {
    muzzle = -33.5; travel = .9; cellY = 1.7;
    s.add('steel', oct(3.6,3.3,.8,9.4), [0,0,-4.7]);
    b.add('steel', cyl(1.12,1.12,24,24), [0,.52,-21], [PI/2,0,0]).add('steel', cyl(.95,.95,21,22), [0,-1.6,-19.6], [PI/2,0,0]).add('metal', tor(1.0,.2), [0,.52,-33]).add('dark', cyl(.86,.86,.4,20), [0,.52,-32.9], [PI/2,0,0]).add('gun', box(2.6,3.9,1.1,.2), [0,-.5,-30]);
    b.add('poly', oct(3.9,3.1,.7,8.4,.25), [0,-1.8,-19]); for (let i = 0; i < 7; i++) b.add('dark', box(4.0,2.2,.35,.08), [0,-1.9,-15.9 - i*1.03]);
    for (let i = 0; i < 5; i++) b.add('shell', cyl(.55,.55,2.3,14), [2.05,.35,-2 - i*1.35]).add('metal', cyl(.6,.6,.5,14), [2.05,-.95,-2 - i*1.35]).add('shell', cyl(.55,.55,2.3,14), [-2.05,.35,-2 - i*1.35]).add('metal', cyl(.6,.6,.5,14), [-2.05,-.95,-2 - i*1.35]);
  } else { // súng ray
    muzzle = -38; travel = .4; cellY = 1.62;
    s.add('steel', oct(3.3,3.1,.75,10.4), [0,0,-5.2]);
    b.both('gun', oct(1.15,3.5,.35,27,.15), [1.35,0,-23.8]).add('dark', box(1.7,1.2,26,.1), [0,-1.1,-23.5]).add('gun', oct(4.2,4,.8,2.4,.2), [0,0,-36.6]).add('gun', oct(4.0,3.8,.8,1.6,.2), [0,0,-24]);
    for (let i = 0; i < 12; i++) if (i !== 6) b.add('metal', tor(.78,.2,TAU,18), [0,.35,-12.4 - i*1.95]);
    b.add('glow', cyl(.3,.3,25,10), [0,.35,-23.5], [PI/2,0,0]); for (let i = 0; i < 6; i++) b.both('glow', box(.08,.22,1.5,.02), [1.95,.5,-13 - i*3.6]);
    b.add('poly', oct(2.6,2.4,.4,9,.2), [0,-2.9,-19]).add('gun', oct(2.4,4.6,.5,3.4,.2), [0,-5.6,-14.6]).both('glow', box(.08,2.2,.3,.02), [1.23,-5.6,-14.6]);
  }
  // thân dưới
  b.add('poly', oct(2.9,2.1,.3,pistol ? 17.6 : 11), [0,-2.55,pistol ? -8.6 : -5.6]); if (pistol) b.add('poly', oct(3.1,1.3,.25,6), [0,-3.1,-14.3]);
  if (pistol) for (let i = 0; i < 5; i++) b.add('poly', box(2.5,.45,.62,.08), [0,-3.95,-12.1 - i*1.05]);
  b.add('poly', oct(2.8,10.5,.5,4.7,.3), [0,-8.1,-1.3], [-.3,0,0]); // báng cầm
  for (let i = 0; i < 9; i++) b.both('dark', box(.14,.32,3.4,.05), [1.4,-5 - i*.72,-2.2 + i*.22], [-.3,0,0]);
  b.add('poly', tor(2.1,.28,PI*1.25,24), [0,-4.5,-6.2], [0,PI/2,0], [1,.82,1]).add('steel', horn([[0,-3.4,-5.4],[0,-4.4,-5.9],[0,-5.2,-5.5]], .28, .7), [0,0,0]);
  b.both('steel', cyl(.36,.36,.2,14), [1.5,-2.5,-3], [0,0,PI/2]).both('steel', cyl(.3,.3,.2,14), [1.5,-2.5,-10.5], [0,0,PI/2]).add('steel', box(.3,.5,1.9,.1), [-1.6,-1.95,-5.2]).add('steel', box(.3,.36,2.2,.08), [-1.6,-2.2,-8.6]);
  if (pistol) { // bù giật, miệng nòng, đèn gắn dưới
  // bù giật và miệng nòng
  b.add('gun', oct(3.7,3.6,.9,3.6,.2), [0,-.2,-20.6]);
  for (let i = 0; i < 3; i++) b.add('dark', box(2.2,.3,.55,.06), [0,1.56,-19.6 - i*.95]).both('dark', box(.3,1.5,.55,.06), [1.75,-.1,-19.6 - i*.95]);
  b.add('metal', tor(.95,.22), [0,0,-22.5]).add('dark', cyl(.82,.82,.4,20), [0,0,-22.35], [PI/2,0,0]);
  // đèn/laser gắn dưới nòng
  b.add('gun', oct(2.3,1.9,.4,4.6,.2), [0,-5.1,-15]).add('metal', tor(.68,.14,TAU,20), [0,-5.1,-17.4]);
  }
  // Thước ngắm cơ thấp trên súng ngắn.
  if (pistol) {
    s.add('dark',box(2.76,.33,1.38,.1),[0,1.64,-1.25]);
    s.both('gun',oct(.89,.72,.17,1.08),[.91,1.97,-1.22]);
    s.both('glow',cyl(.085,.085,.06,12),[.79,2.08,-.65],[PI/2,0,0]);
    s.add('glow',cyl(.095,.095,.06,12),[0,2.11,-17.11],[PI/2,0,0]);
    b.add('gun',oct(3.24,.98,.22,2.44),[0,-1.97,.17]);
    b.add('metal',box(1.42,.56,.25,.08),[0,-1.94,1.4]);
  } else {
    // kính ngắm phản xạ
    b.add('gun', oct(2.9,.9,.2,4.6,.1), [0,2.0,-3.7]).both('steel', cyl(.3,.3,.3,12), [1.5,2.0,-2.6], [0,0,PI/2]).both('steel', cyl(.3,.3,.3,12), [1.5,2.0,-4.8], [0,0,PI/2]);
    const fr = (w, h, c) => [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c]];
    b.add('gun', poly(fr(3.5,3.1,.8), 1.5, .12, [fr(2.8,2.3,.55)]), [0,3.85,-4.9], [-.06,0,0]);
    b.add('dark', box(1.4,.7,1.6,.15), [0,2.6,-2.4]);
  }
  // ngắm trước
  if (pistol) s.add('dark', box(.42,.8,.9,.1), [0,1.9,-17.6]);
  // Găng tay trong hệ trục súng. Mỗi tiết diện gồm [y,x,z,bán ngang,bán sâu].
  // Nội suy đường cong xuyên qua cổ tay, gò ngón cái và kẽ ngón trỏ.
  function glove(rows, side) {
    const path = new CatmullRomCurve3(rows.map(([y,x,z]) => new Vector3(x,y,z)),false,'catmullrom',.4);
    const widths = new CatmullRomCurve3(rows.map(([, , ,w,d]) => new Vector3(w,d,0)),false,'catmullrom',.4);
    const mesh = new BufferGeometry(), v = [], faces = [], n = 36, count = 52;
    function point(t,a,extra=0) {
      const p = path.getPoint(t), r = widths.getPoint(t), u = Math.cos(a), w = Math.sin(a);
      // Nếp gấp xiên trên da, siết chặt hơn ở cổ tay.
      const h = p.y + .68*u*side + .14*Math.sin(a*3+t*9);
      const crease = .060*Math.sin(h*5+a*2)+.026*Math.sin(h*9-a)+.025*Math.sin(a*7+t*17)
        - .095*Math.exp(-(((h+6.3)*5)**2)) - .085*Math.exp(-(((h+8.4)*4)**2));
      const k = extra + crease*Math.sin(PI*t);
      return [p.x+(r.x+k)*u,p.y,p.z+(r.y+k)*w-side*.38*u];
    }
    for (let i=0;i<=count;i++) for (let j=0;j<n;j++) {
      v.push(...point(i/count,TAU*j/n));
      const k=i*n+j, next=i*n+(j+1)%n;
      if (i) faces.push(k-n,k,next,k-n,next,next-n);
    }
    mesh.setAttribute('position',new BufferAttribute(new Float32Array(v),3));
    mesh.setIndex(faces); mesh.computeVertexNormals();
    b.add('glove',mesh);
    // Đai cổ tay ôm theo bề mặt da, có hai đường viền nổi.
    const strap = [], triangles = [];
    const bands = [[.158,-.05],[.162,.16],[.17,.21],[.176,.15],[.244,.15],[.25,.21],[.258,.16],[.262,-.05]];
    bands.forEach(([t,r],i) => {
      for (let j=0;j<n;j++) {
        strap.push(...point(t,TAU*j/n,r));
        const k=i*n+j, next=i*n+(j+1)%n;
        if(i) triangles.push(k-n,k,next,k-n,next,next-n);
      }
    });
    const cuff = new BufferGeometry();
    cuff.setAttribute('position',new BufferAttribute(new Float32Array(strap),3));
    cuff.setIndex(triangles); cuff.computeVertexNormals(); b.add('pad',cuff);
    // Viền ráp da chạy dọc mu bàn tay, chỉ may chìm.
    for (const angle of (side>0 ? [.53,2.54] : [.65,1.98])) {
      const seam = (t,shift) => point(t,PI/2+side*(angle-1.57+.24*Math.sin(6*t)+shift),.026);
      const line = Array.from({length:30},(_,i)=>seam(.19+i*.025,0));
      b.add('pad',horn(line,.052,.77,42,6));
      for(let i=0;i<24;i++) {
        const t=.23+i*.027;
        b.add('welt',horn([seam(t,.055),seam(t+.008,.055),seam(t+.016,.055)],.017,1,2,4));
      }
    }
  }
  glove([[-18,6.4,14,3.7,4],[-12,3.6,8.6,3.24,3.5],[-9,2.54,5.65,3,3.3],
    [-7,1.98,3.37,3.1,3.52],[-5.3,1.36,1.94,3.12,3.45],[-4.3,.94,1.08,3.14,3.28],
    [-3.45,.58,.45,2.99,2.94],[-2.88,.33,.12,2.65,2.56],[-2.4,.12,-.21,1.7,1.86],[-2.28,0,-.45,.06,.08]],1);
  if (pistol) glove([[-18,-7.5,11,3.8,4],[-12,-4,6,3.1,3.6],[-9,-3.26,2.6,2.89,3.4],
    [-7,-3.21,.17,2.57,3.86],[-5.45,-3.21,-1.37,2.26,3.66],[-4.38,-3.26,-2.09,1.83,3.1],
    [-3.67,-3.12,-2.46,1.39,2.45],[-3.24,-2.97,-2.4,.96,1.6],[-3.06,-2.7,-2.2,.06,.06]],-1);
  function finger(pts,r,taper,mat='glove') {
    b.add(mat,horn(pts,r,taper,18,12)).add(mat,sph(r*taper,14,10),pts[pts.length-1]);
  }
  // Ngón trỏ ôm cò, ba ngón dưới ôm báng và bốn ngón tay đỡ ôm bên ngoài.
  finger([[2,-4.7,0],[2.16,-4.1,-2.8],[1.72,-4.3,-5.15],[.1,-4.47,-6.22]],.91,.77);
  for (let i=0;i<3;i++) {
    const y=-6.55-i*1.65,z=i*.48;
    finger([[2,y,.3+z],[2.15,y,-3+z],[.42,y,-4.48+z],[-1.72,y,-3.79+z],[-2,y,-1.44+z]],.96-i*.04,.81);
  }
  if (pistol) {
    for(let i=0;i<4;i++){
      const y=-6.4-i*1.54,z=i*.4;
      finger([[-4,y,-2+z],[-3.45,y,-4.35+z],[-1.15,y,-5.85+z],[1.47,y,-5.47+z],[2.93,y,-3.27+z]],.9-i*.04,.86);
    }
    // Hai ngón cái xếp chồng dọc thân súng.
    finger([[-3.26,-4.81,-1.2],[-3.8,-4.14,-3.9],[-3.08,-3.48,-6.19],[-2.31,-3.25,-8.26]],1.18,.69);
  } else {
    // Tay đỡ ôm ốp trước, cẳng tay chạy chéo về vai đối diện.
    const z = id==='smg' ? -20.5 : id==='rail' ? -17 : -19;
    const offset = id==='smg' ? 0 : .65;
    glove([[-17,-12,z+19,3.4,4],[-13,-9,z+12,3.05,3.65],[-9,-6.4,z+6,2.65,3.55],
      [-7,-4.52,z+3.1,2.4,3.55],[-5.65,-3.23,z+1,2.22,3.79],[-4.4,-2.6,z,1.9,3.55],
      [-3.26,-2.31,z-.56,1.42,3.27],[-2.35,-2.12,z-1,.95,2.44],[-2.09,-2.18,z-1,.1,.1]],-1);
    finger([[-2.75,-5.4,z+1.6],[-3.1,-3.65,z+.37],[-2.7,-2.1,z-1.2],[-2.05,-1.51,z-3.25]],1.21,.68);
    for (let i=0;i<4;i++) {
      const depth=z-2.7+i*1.65, y=-5.28-offset+.22*i;
      finger([[-3.12,y,depth],[-1.52,y-.9,depth],[1.14,y-.74,depth],[2.33,y+.5,depth],[2.26,y+2.34,depth]],.91-i*.042,.84);
    }
    // Phần thân sau và ray kéo dài đến vai, chừa trống đường ngắm.
    b.add('gun',oct(3.4,2.88,.62,10.6,.16),[0,-.79,5.4]);
    b.add('poly',oct(3.55,3.26,.67,10.6,.18),[0,-.92,15.2]);
    b.add('dark',oct(3.38,2.89,.52,1.1),[0,-.98,20.62]);
    // Tựa má nối tới vai khi nhìn dọc, ẩn phần nối ngoài mô hình trong kho.
    b.add('shoulder',oct(3.14,2.95,.56,20,.18),[0,-1.68,30.35],[.075,0,0]);
    b.both('dark',box(.16,.74,7.5,.06),[1.76,-1.18,15.6]);
    b.both('gun',box(.18,.15,6,.06),[1.85,-1.18,15.5]);
    b.add('dark',box(2.32,.28,16,.1),[0,.74,9.43]);
    for(let i=0;i<12;i++) b.add('gun',box(2.4,.19,.67,.045),[0,.91,1.94+i*1.18]);
    b.both('dark',box(.13,.32,8,.05),[1.72,-.83,5.33]);
    b.both('metal',cyl(.22,.22,.11,10),[1.78,-1.48,3],[0,0,PI/2]);
  }
  // Củ ngón cái chuyển dần xuống gò bàn tay, đầu ngón áp sát thân.
  const thumb = [[2.43,-8.61,4.69],[1.79,-6.98,4.32],[.87,-5.55,3.81],
    [-.24,-4.41,2.86],[-1.56,-3.81,1.98],[-2.48,-3.27,.45],[-2.69,-2.94,-1.88],[-2.32,-2.97,-4.45]];
  finger(thumb,1.96,.47,'pad');
  b.add('welt',horn([[-1.17,-2.98,2.98],[-2.37,-2.78,2.09],[-3.29,-2.69,.82],[-3.71,-2.63,-1],[-3.34,-2.67,-3.42]],.038,.64,24,6));
  return { b, s, pistol, muzzle, travel, cellY };
}

/* ================= Lõi ================= */
function create() {
  const canvas = document.getElementById('gl');
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.autoClear = false; R.outputColorSpace = SRGBColorSpace; R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0, 0);
  R.shadowMap.enabled = true; R.shadowMap.type = PCFShadowMap;
  const X = makeTextures(), scene = new Scene(), gunScene = new Scene(), camera = new PerspectiveCamera(60, 1, .05, 40), gunCam = new PerspectiveCamera(46, 1, 1, 200);
  camera.matrixAutoUpdate = false;

  // ánh sáng môi trường: phòng tối với vài tấm đèn, để kim loại có thứ phản chiếu
  const pm = new PMREMGenerator(R), envOf = up => {
    const e = new Scene(), g = new Group(), lamp = (c, k, w, h, p) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); g.add(m); };
    g.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#23272c', side: BackSide })));
    const fl = new Mesh(new CircleGeometry(16, 24), new MeshBasicMaterial({ color: '#17130f' })); fl.rotation.x = -PI/2; fl.position.y = -6; g.add(fl);
    lamp('#fff4e2', 15, 9, 4, [0, 11, 2]); lamp('#cfe2ff', 7, 3, 9, [-11, 3, 5]); lamp('#ffd9b0', 6, 3, 8, [11, 2, -5]); lamp('#e6eeff', 5, 10, 2, [3, 4, -12]); lamp('#fff', 4, 7, 1.4, [0, 5, 12]);
    if (up === 'z') g.rotation.x = PI/2; e.add(g); return pm.fromScene(e, .025).texture;
  };
  scene.environment = envOf('z'); gunScene.environment = envOf('y');

  const std = o => new MeshStandardMaterial(o), add = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, depthWrite: false, transparent: true, toneMapped: false };
  const shared = {
    dark: std({ color: '#1b1d20', metalness: .25, roughness: .72, bumpMap: X.polyBump, bumpScale: .6 }),
    metal: std({ color: '#83878b', metalness: .95, roughness: .82, roughnessMap: X.metalRough, bumpMap: X.metalRough, bumpScale: .5 }),
    pipe: std({ color: '#5b4a3c', metalness: .6, roughness: .95, roughnessMap: X.armorRough }),
    carbon: std({ map: X.carbon.clone(), metalness: .35, roughness: .38 }),
    glass: new MeshPhysicalMaterial({ color: '#08090b', metalness: .1, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .62, envMapIntensity: 1.6 }),
    prop: new MeshBasicMaterial({ map: X.prop, transparent: true, depthWrite: false, side: DoubleSide })
  };
  shared.carbon.map.repeat.set(5, 5);
  const glowMat = (c, o = 1) => new SpriteMaterial({ map: X.glow, color: c, opacity: o, ...add });

  /* ----- Quái ----- */
  const defs = {}, partsOf = { scout: scoutParts, dart: scoutParts, tank: tankParts, boss: bossParts };
  const irisGeo = new CircleGeometry(1.75, 32), discGeo = new CircleGeometry(1, 36); discGeo.rotateX(-PI/2);
  const bladeGeo = new Build(1).add('dark', box(.92,.02,.09,.008), [.48,0,0], [.18,0,0]).add('dark', box(.92,.02,.09,.008), [-.48,0,0], [-.18,0,0]).merged().dark;
  function define(kind) { const p = partsOf[kind](); return defs[kind] ??= { ...p, geo: p.b.merged(), jawGeo: p.jaws.map(j => j[0].merged()), cableGeo: p.cable && p.cable.merged() }; }
  function makeEnemy(kind) {
    const D = define(kind), T = TINT[kind], g = new Group(), own = []; g.up.set(0, 0, 1);
    const tinted = (c, metal, rough) => { const m = std({ color: c, metalness: metal, roughness: rough, map: X.armorMap, roughnessMap: X.armorRough, bumpMap: X.armorBump, bumpScale: 1.6, vertexColors: true }); own.push(m); return m; };
    const mats = { ...shared, armor: tinted(T.armor, .5, .78), body: tinted(T.body, .7, .8), led: new MeshBasicMaterial({ color: new Color(T.eye).multiplyScalar(1.6), toneMapped: false }) };
    const put = (geos, to) => { for (const [k, geo] of Object.entries(geos)) { const m = new Mesh(geo, mats[k]); if (k === 'glass') m.renderOrder = 3; to.add(m); } return to; };
    const body = put(D.geo, new Group()); g.add(body);
    const rotors = D.rotors.map(([p, r, tilt, fwd = 0], i) => { const h = new Group(), sp = new Group(); h.position.set(...p); h.rotation.set(fwd, 0, tilt); h.scale.setScalar(r); sp.add(new Mesh(bladeGeo, shared.dark)); const d = new Mesh(discGeo, shared.prop); d.position.y = .03; d.renderOrder = 2; sp.add(d); h.add(sp); body.add(h); sp.userData.dir = i % 2 ? 1 : -1; return sp; });
    const jaws = D.jaws.map(([, p, side], i) => { const h = put(D.jawGeo[i], new Group()); h.position.set(...p); h.scale.x = side; h.userData.side = side; body.add(h); return h; });
    let cable = null; if (D.cableGeo) { cable = put(D.cableGeo, new Group()); body.add(cable); }
    const [ex, ey, ez, er] = D.eye, iris = new Mesh(irisGeo, new MeshBasicMaterial({ color: T.eye, map: X.iris, toneMapped: false })); iris.position.set(ex, ey, ez - er*.55); iris.scale.setScalar(er); body.add(iris);
    const halo = new Sprite(glowMat(T.eye, .7)); halo.position.set(ex, ey, ez + .06); halo.renderOrder = 4; body.add(halo);
    const charge = D.muzzles.map(p => { const s = new Sprite(glowMat('#ff7a2a', 0)); s.position.set(...p); s.renderOrder = 4; body.add(s); return s; });
    return { kind, g, body, rotors, jaws, cable, iris, halo, charge, own, er, smokeT: 0, hot: new Color('#ffb050'), base: new Color(T.eye) };
  }
  const pool = { dart: [], scout: [], tank: [], boss: [] }, live = new Map(), wrecks = [];
  const take = kind => { const m = pool[kind].pop() || makeEnemy(kind); m.body.rotation.set(0,0,0); for (const o of m.own) o.emissive.setRGB(0,0,0); scene.add(m.g); return m; };
  const give = m => { scene.remove(m.g); pool[m.kind].push(m); };

  // bóng mờ dưới sàn giúp quái như đang ở trong phòng thật
  const shGeo = new CircleGeometry(1, 28), shMat = new MeshBasicMaterial({ map: X.glow, color: '#000', transparent: true, depthWrite: false, opacity: .5, toneMapped: false }), shadows = Array.from({ length: 12 }, () => { const m = new Mesh(shGeo, shMat); m.visible = false; m.renderOrder = 1; scene.add(m); return m; });

  const v1 = new Vector3(), v2 = new Vector3(), col = new Color(), ORIGIN = new Vector3();
  function animate(m, d, s) {
    const warn = clamp(1 - d.shot / .7, 0, 1), t = s.t + (d.ph || 0);
    const bR = d.parts && d.parts.R <= 0, bL = d.parts && d.parts.L <= 0; // cánh quạt đã gãy
    m.rotors.forEach((r, i) => { const off = (i === 0 && bR) || (i === 1 && bL); r.visible = !off; r.rotation.y += r.userData.dir * s.adt * 47; });
    m.lean = lerp(m.lean || 0, (bL ? .42 : 0) - (bR ? .42 : 0), Math.min(1, s.adt*5));
    m.body.rotation.z = m.lean + (bR || bL ? Math.sin(t*9)*.07 : 0) + clamp(-(d.vy || 0) * 1.1, -.4, .4) + Math.sin(t*1.7) * .05;
    m.body.rotation.x = .1 + Math.sin(t*1.3) * .045 - (d.kick || 0) * 1.1 + (d.dive ? .35 : 0);
    m.body.rotation.y = Math.sin(t*.8) * (m.kind === 'boss' ? .1 : .2);
    const open = .16 + Math.sin(t*2.4) * .1 + warn * .5; for (const j of m.jaws) j.rotation.y = j.userData.side * open;
    if (m.cable) { m.cable.rotation.x = Math.sin(t*1.5) * .1; m.cable.rotation.z = Math.sin(t*1.1) * .12; }
    const f = d.flash ? .32 : 0; for (const o of m.own) o.emissive.setRGB(f, f*.75, f*.5);
    m.iris.material.color.copy(m.base).lerp(m.hot, warn).multiplyScalar(1.5 + warn * .9); m.iris.scale.setScalar(m.er * (.92 + warn*.12)); m.iris.rotation.z = t*.5 + warn*2;
    m.halo.material.opacity = .55 + warn * .45; m.halo.scale.setScalar(m.er * (4.5 + warn * 6));
    for (const c of m.charge) { c.material.opacity = warn; c.scale.setScalar(.1 + warn * .75); }
  }

  /* ----- Hạt: khói, lửa, tia ----- */
  const RAMP = [[0,'#fffbe0',1.5],[.16,'#ffd873',1.45],[.38,'#ff8f2e',1.3],[.62,'#cf3f12',1.05],[.82,'#4a1d10',1],[1,'#1c1512',1]].map(([t,c,k]) => [t, new Color(c).multiplyScalar(k)]);
  const burn = (c, t) => { let i = 1; while (RAMP[i][0] < t && i < RAMP.length - 1) i++; const [a, A] = RAMP[i-1], [b, B] = RAMP[i]; c.copy(A).lerp(B, clamp((t-a)/(b-a), 0, 1)); };
  const parts = [], free = [], MAXP = 80;
  for (let i = 0; i < MAXP; i++) { const o = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false })); o.visible = false; scene.add(o); free.push(o); }
    const matSmoke = i => new SpriteMaterial({ map: X.smoke[i], transparent: true, depthWrite: false }), matFire = i => new SpriteMaterial({ map: X.fire[i], transparent: true, depthWrite: false, toneMapped: false });
  for (const o of free) { o.userData = { smoke: matSmoke(Math.random()*2|0), fire: matFire(Math.random()*3|0), glow: glowMat('#fff') }; }
  function puff(type, p, v, life, s0, s1, color, op, delay = 0) {
    const o = free.pop(); if (!o) return; o.material = o.userData[type]; o.material.color.set(color); o.material.rotation = rnd(0, TAU); o.material.opacity = 0; o.position.set(...p); o.visible = true; o.renderOrder = type === 'smoke' ? 5 : 6;
    parts.push({ o, type, v, life, s0, s1, op, t: -delay, spin: rnd(-1, 1) });
  }
  const NS = 160, sPos = new Float32Array(NS*6), sCol = new Float32Array(NS*6), sGeo = new BufferGeometry(); sGeo.setAttribute('position', new BufferAttribute(sPos, 3)); sGeo.setAttribute('color', new BufferAttribute(sCol, 3));
  const sparkMesh = new LineSegments(sGeo, new LineBasicMaterial({ vertexColors: true, ...add, blendSrc: OneFactor }));
  // độ đục theo độ sáng: tia sắp tắt phải trong suốt, không thành vạch đen trên hình camera
  sparkMesh.material.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.a = min(1., max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));'); }; sparkMesh.frustumCulled = false; sparkMesh.renderOrder = 7; scene.add(sparkMesh);
  const sparks = Array.from({ length: NS }, () => ({ t: 1, life: 0, p: new Vector3(), v: new Vector3() })); let si = 0;
  function spray(p, n, speed, life) { for (let i = 0; i < n; i++) { const k = sparks[si = (si+1) % NS]; k.t = 0; k.life = life * rnd(.5, 1.2); k.p.set(...p); k.v.set(rnd(-1,1), rnd(-1,1), rnd(-.7,1.1)).normalize().multiplyScalar(speed * rnd(.4, 1.2)); } }
  const debGeo = box(.09,.05,.07,.012), shards = [debGeo, new Build(1).add('a', new CylinderGeometry(.05,.03,.02,3)).merged().a, new Build(1).add('a', horn([[0,0,0],[.05,.03,0],[.07,.1,.02]], .014, .3, 6, 6)).merged().a], shMats = [shared.dark, shared.metal, shared.pipe], debris = Array.from({ length: 36 }, (_, i) => { const m = new Mesh(shards[i%3], shMats[(i/3|0)%3]); m.visible = false; scene.add(m); return { m, t: 9, v: new Vector3(), w: new Vector3() }; }); let di = 0;
  const boomLight = new PointLight('#ff9a4a', 0, 9, 1.6); scene.add(boomLight);

  function boom(p, size, calm) { // chớp -> cầu lửa -> tia lửa, mảnh vỡ -> khói
    const n = calm ? .4 : 1, L = Math.hypot(...p), P = p, near = 1 - Math.min(.25, size*.42/L); p = p.map(c => c*near); // đẩy lửa ra trước xác quái
    puff('glow', p, [0,0,0], .1, size*2.6, size*3.6, '#fff1d6', calm ? .4 : 1);
    for (let i = 0; i < 11*n; i++) puff('fire', p.map(c => c + rnd(-.2,.2)*size), [rnd(-.5,.5)*size, rnd(-.5,.5)*size, rnd(-.1,.6)*size], rnd(.34,.75), size*rnd(.2,.35), size*rnd(.6,1.25), '#fff', 1, i*.016);
    puff('glow', p, [0,0,0], .4, size*2.2, size*2.8, '#ff7a2a', calm ? .2 : .5);
    for (let i = 0; i < 4*n; i++) puff('smoke', p.map(c => c + rnd(-.18,.18)*size), [rnd(-.3,.3)*size, rnd(-.3,.3)*size, rnd(.2,.6)], rnd(.9,1.5), size*.5, size*2.1, ['#3a3733','#55504a','#262422'][i%3], .5, .08 + i*.04);
    spray(p, Math.round(34*n*Math.min(1.8, size)), 3.4*size**.5, .7);
    for (let i = 0; i < 13*n*Math.min(2, size); i++) { const q = debris[di = (di+1) % debris.length]; q.t = 0; q.m.visible = true; q.m.position.set(...p); q.m.scale.setScalar(rnd(.35,1.2)*size**.5); q.v.set(rnd(-2,2), rnd(-2,2), rnd(.4,3)); q.w.set(rnd(-9,9), rnd(-9,9), rnd(-9,9)); }
    boomLight.position.set(...P).multiplyScalar(.85); boomLight.intensity = calm ? 4 : 16 * size;
  }
  function hit(p, crit) { // tia lửa bật ra phía người chơi
    const L = Math.hypot(...p), q = p.map(c => c * (1 - .28 / L)); spray(q, crit ? 14 : 7, 2.3, .35); puff('glow', q, [0,0,0], .08, .14, crit ? .6 : .34, crit ? '#ffd68a' : '#ffb060', 1);
  }
  const smokeAt = (p, s) => puff('smoke', p, [rnd(-.1,.1), rnd(-.1,.1), .5], 1.1, .16*s, .8*s, '#34312e', .42);

  /* ----- Đạn plasma ----- */
  const coreGeo = sph(1, 14, 10), coreMat = new MeshBasicMaterial({ color: '#fff0cf', toneMapped: false }), bolts = Array.from({ length: 24 }, () => { const g = new Group(), c = new Mesh(coreGeo, coreMat), a = new Sprite(glowMat('#ff6a1c')), t1 = new Sprite(glowMat('#ff5a10', .5)), t2 = new Sprite(glowMat('#ff4a08', .28)); g.add(c, a, t1, t2); g.visible = false; for (const x of [a,t1,t2]) x.renderOrder = 6; scene.add(g); return { g, c, a, t: [t1, t2] }; });

  /* ----- Phòng ảo khi không có camera ----- */
  const room = new Group(), roomL = []; scene.add(room);
  (() => {
    const tx = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); return c; }, A = 7, Z0 = -1.4, Hh = 4.4;
    const wall = std({ color: '#737a80', map: tx(X.wallMap,5,1), bumpMap: tx(X.wallBump,5,1), bumpScale: 3, metalness: .25, roughness: .75 });
    for (let i = 0; i < 4; i++) { const m = new Mesh(new PlaneGeometry(A*2, Hh), wall), h = new Group(); m.rotation.x = PI/2; m.position.set(0, A, Z0 + Hh/2); h.add(m); h.rotation.z = i*PI/2; room.add(h); }
    const floor = new Mesh(new PlaneGeometry(A*2, A*2), std({ color: '#6c6a67', map: tx(X.floorMap,6,6), roughnessMap: tx(X.floorRough,3,3), roughness: .85, metalness: .15 })); floor.position.z = Z0; room.add(floor);
    const ceil = new Mesh(new PlaneGeometry(A*2, A*2), std({ color: '#5a5f64', map: tx(X.wallMap,5,5), roughness: .95 })); ceil.rotation.x = PI; ceil.position.z = Z0 + Hh; room.add(ceil);
    const b = new Build(.5);
    for (let i = 0; i < 4; i++) for (const o of [-3.5, 3.5]) { const c = Math.cos(i*PI/2), s = Math.sin(i*PI/2), P = (x, y, z) => [x*c - y*s, x*s + y*c, z]; b.add('dark', box(.5,.36,Hh,.08), P(o, A-.18, Z0+Hh/2), [0,0,i*PI/2]).add('lamp', box(.07,.05,Hh*.62,.01), P(o, A-.39, Z0+Hh*.52), [0,0,i*PI/2]); }
    for (const x of [-3, 3]) b.add('lamp', box(.22,8,.06,.02), [x,0,Z0+Hh-.05]).add('dark', box(.5,8.4,.08,.02), [x,0,Z0+Hh-.02]);
    for (let i = 0; i < 4; i++) { const a = i*PI/2, c = Math.cos(a), s = Math.sin(a); for (const [z, r, w] of [[2.62,.12,0],[2.36,.07,.2]]) b.add('pipe', cyl(r,r,A*2,12), [-(A-.25-w)*s,(A-.25-w)*c,z], [0,0,a+PI/2]); }
    for (const [x,y,z,s,r] of [[-5.2,5.5,0,1,.2],[-5.9,4.2,0,.8,-.3],[-5.3,5.4,1,.7,.5],[5.5,5.2,0,1.1,-.15],[5.6,-5.4,0,1,.4],[-5.5,-5.2,0,1.2,.1]]) b.add('crate', box(1,1,1,.06), [x,y,Z0+(z ? 1.0 + s/2 : s/2)], [0,0,r], s);
    const mats = { dark: shared.dark, pipe: shared.pipe, lamp: new MeshBasicMaterial({ color: new Color('#ffe9c8').multiplyScalar(1.5), toneMapped: false }), crate: std({ color: '#5c6356', map: X.armorMap, roughnessMap: X.armorRough, bumpMap: X.armorBump, bumpScale: 2, metalness: .3, roughness: .85 }) };
    for (const [k, g] of Object.entries(b.merged())) room.add(new Mesh(g, mats[k]));
    for (const x of [-3, 3]) { const l = new PointLight('#ffe2bd', 26, 13, 1.7); l.position.set(x, 1, 2.4); scene.add(l); roomL.push(l); }
  })();
  const fog = scene.fog = new FogExp2('#14171a', .035);

  const hemi = new HemisphereLight('#dfe8f2', '#4a4038', .7); hemi.position.set(0, 0, 1); scene.add(hemi);
  const sun = new DirectionalLight('#fff1de', 2.1); sun.position.set(2.5, -3, 6); scene.add(sun);

  /* ----- Súng ----- */
  const gun = new Group(), slide = new Group(), gunHold = new Group(); gunHold.add(gun); gunScene.add(gunHold); gun.add(slide);
  const gm = {
    steel: std({ vertexColors: true, color: '#6d737a', metalness: .9, roughness: .66, roughnessMap: X.metalRough, bumpMap: X.metalRough, bumpScale: .25 }), gun: std({ vertexColors: true, color: '#4d5359', metalness: .8, roughness: .7, map: X.armorMap, roughnessMap: X.armorRough }),
    dark: std({ color: '#0e0f11', metalness: .4, roughness: .7 }), metal: std({ color: '#a4672f', metalness: 1, roughness: .42, roughnessMap: X.metalRough }), poly: std({ vertexColors: true, color: '#4a4338', metalness: .05, roughness: .8, bumpMap: X.polyBump, bumpScale: 1.4 })
  };
  gm.glove = std({ color: '#1d2025', roughness: .55, bumpMap: X.polyBump, bumpScale: .82 });
  gm.pad = std({ color: '#1c1e23', roughness: .51, bumpMap: X.polyBump, bumpScale: .62 });
  gm.shoulder = gm.poly;
  gm.welt = std({ color: '#6b6d70', roughness: .82 });
  gm.shell = std({ color: '#a8231a', roughness: .5 }); gm.glow = new MeshBasicMaterial({ color: '#ff8a2e', toneMapped: false });
  const cells = [];
  for (let i = 0; i < 6; i++) { const m = new Mesh(box(1.05,.5,.62,.1), new MeshBasicMaterial({ toneMapped: false })); m.position.set(0, .72, -7.5 - i*1.2 + .0); slide.add(m); cells.push(m); }
  const lens = new Mesh(new CircleGeometry(1.3, 24), new MeshPhysicalMaterial({ color: '#ff7a3a', transparent: true, opacity: .13, roughness: .03, metalness: 0, clearcoat: 1 })); lens.scale.set(1.05, .86, 1); lens.position.set(0, 3.85, -4.9); gun.add(lens);
  const dot = new Sprite(glowMat('#ff2a1a')); dot.position.set(0, 3.85, -5); dot.scale.setScalar(.55); gun.add(dot);
  // bốn khẩu súng dùng chung tay cầm; dựng khi cần rồi giữ lại
  const models = {}; let cur = null; const accent = new Color('#ff8a2e');
  const SKINS = { base: ['#41464c','#333941','#212327','#ff8a2e'], blue: ['#4f6f8f','#2f4a66','#2b2f35','#5fd0ff'], red: ['#8c3a30','#4a2320','#26231f','#ffb03a'], jungle: ['#66705a','#454d38','#3a3a28','#b8ff5a'], ice: ['#c3ccd4','#8d99a3','#3a4148','#7fe8ff'], gold: ['#d9a53a','#a87820','#1d1a16','#fff0a8'] };
  function model(id) {
    if (models[id]) return models[id]; const { b, s, ...info } = gunParts(id), all = [], hand = [];
    for (const [src, to] of [[b.merged(), gun], [s.merged(), slide]]) for (const [k, g] of Object.entries(src)) { const m = new Mesh(g, gm[k]); m.castShadow = m.receiveShadow = k !== 'glow'; m.visible = false; to.add(m); (['glove','pad','welt','shoulder'].includes(k) ? hand : all).push(m); }
    return models[id] = { ...info, all, hand };
  }
  function setGun(id, skin) {
    const m = model(id), c = SKINS[skin] || SKINS.base; if (cur && cur !== m) for (const x of [...cur.all, ...cur.hand]) x.visible = false; cur = m; for (const x of [...m.all, ...m.hand]) x.visible = true;
    screen3.visible = m.pistol; lens.visible = !m.pistol; dot.visible = !m.pistol;
    gm.steel.color.set(c[0]); gm.gun.color.set(c[1]); gm.poly.color.set(c[2]); accent.set(c[3]); gm.glow.color.copy(accent).multiplyScalar(1.3); cells.forEach(x => x.position.y = m.cellY);
    gunFlash.position.set(0, id==='shotgun' ? .52 : 0, m.muzzle); muzzleL.position.z = m.muzzle - 2;
  }
  const scr = document.createElement('canvas'); scr.width = 128; scr.height = 72; const sg = scr.getContext('2d'), scrTex = new CanvasTexture(scr); scrTex.colorSpace = SRGBColorSpace;
  const screen3 = new Mesh(new PlaneGeometry(2.0, 1.12), new MeshBasicMaterial({ map: scrTex, toneMapped: false })); screen3.position.set(0, .12, .44); slide.add(screen3); let shown = '';
  const gunFlash = new Sprite(new SpriteMaterial({ map: X.flash, ...add })); gunFlash.position.set(0, 0, -25); gunFlash.scale.setScalar(15); gun.add(gunFlash);
  const gunSun = new DirectionalLight('#fff3e2', 2.6); gunSun.position.set(-16, 34, 10); gunSun.castShadow = true; gunSun.shadow.mapSize.set(1024, 1024); Object.assign(gunSun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); gunSun.shadow.bias = -.0012; gunSun.shadow.normalBias = .06; gunSun.target.position.set(0, -10, -40); gunScene.add(gunSun, gunSun.target);
  const gunFill = new HemisphereLight('#cfdcec', '#463b30', .6), muzzleL = new PointLight('#ff9440', 0, 60, 1.2); muzzleL.position.set(0, 3, -26); gunScene.add(gunFill); gun.add(muzzleL); setGun('pistol', 'base');

  /* ----- Đo sáng từ camera để vật thể ăn theo phòng thật ----- */
  const probe = document.createElement('canvas'); probe.width = probe.height = 12; const pg = probe.getContext('2d', { willReadFrequently: true }); let probeT = 0; const amb = { k: 1, c: new Color('#fff') }, want = { k: 1, c: new Color('#fff') };
  function sense(video, dt) {
    if ((probeT -= dt) <= 0 && video && video.videoWidth) {
      probeT = .4; pg.drawImage(video, 0, 0, 12, 12); const p = pg.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0; for (let i = 0; i < p.length; i += 4) { r += p[i]; g += p[i+1]; b += p[i+2]; }
      const n = p.length/4*255; r /= n; g /= n; b /= n; const L = Math.max(.02, r*.3 + g*.59 + b*.11); want.k = clamp(.45 + L*1.25, .5, 1.5); want.c.setRGB(...[r,g,b].map(c => clamp(lerp(1, c/L, .55), .6, 1.4)));
    }
    if (!video) { want.k = 1; want.c.set('#fff'); }
    const e = Math.min(1, dt*3); amb.k = lerp(amb.k, want.k, e); amb.c.lerp(want.c, e);
    scene.environmentIntensity = .85*amb.k; hemi.intensity = .75*amb.k; hemi.color.set('#dfe8f2').multiply(amb.c); sun.intensity = 2.1*amb.k; sun.color.set('#fff1de').multiply(amb.c);
    gunScene.environmentIntensity = .8*amb.k; gunSun.intensity = 2.4*amb.k; gunSun.color.set('#fff3e2').multiply(amb.c); gunFill.intensity = .6*amb.k;
  }

  /* ----- Độ phân giải tự hạ khi máy chậm ----- */
  let ratio = Math.min(devicePixelRatio || 1, 2), sw = 0, sh = 0, sum = 0, cnt = 0, prev = 0, settled = false; const full = ratio;
  function fit(W, H) { if (W === sw && H === sh) return; sw = W; sh = H; R.setPixelRatio(ratio); R.setSize(W, H, false); }
  function pace(real) { // đo từng cụm 60 khung; hạ độ nét mà không mượt hơn (máy bị khóa 30 hình/giây) thì trả lại
    if (settled || real > .1 || real <= 0) return; sum += real; if (++cnt < 60) return;
    const avg = sum / cnt; sum = cnt = 0;
    if (prev && avg > prev * .92) { ratio = full; settled = true; sw = 0; return; }
    if (avg > .023 && ratio > 1) { prev = avg; ratio = Math.max(1, ratio - .4); sw = 0; } else prev = 0;
  }

  const POSE = { x: 1.05, y: -9.65, z: -47, lx: 5.8, ly: -6.7, pitch: .107, yaw: .146, roll: -.025 }; // vị trí cầm súng
  const demo = { ph: 0, shot: 9, vy: 0 }; let demoM = null, sway = [0,0], lastF = null;
  const api = { POSE, muzzle: { x: 0, y: 0 }, boom, hit, smokeAt, renderer: R, scene, gunScene, defs, get ratio() { return ratio; },
    setGun, SKINS: Object.keys(SKINS),
    snap(w, h, list, tint) { // chụp ảnh cảnh dựng sẵn cho thẻ chia sẻ; không bao giờ chứa hình camera
      const ms = list.map(([k, x, y, z, turn = 0]) => { const m = take(k); m.g.position.set(x, y, z); m.g.lookAt(ORIGIN); m.g.scale.setScalar(k === 'boss' ? .8 : k === 'tank' ? .42 : .3); animate(m, { shot: 9, vy: 0, ph: 1 }, { t: 2, adt: .016 }); m.body.rotation.y = turn; return m; });
      const vis = room.visible, fd = fog.density; room.visible = true; fog.density = .035; for (const l of roomL) l.intensity = 30; for (const x of shadows) x.visible = false;
      const fx = [...parts.map(p => p.o), ...debris.map(d => d.m), sparkMesh, ...(demoM ? [demoM.g] : [])].filter(o => o.visible), bl = boomLight.intensity; for (const o of fx) o.visible = false; boomLight.intensity = 0;
      R.setPixelRatio(1); R.setSize(w, h, false); camera.fov = 48; camera.aspect = w/h; camera.setViewOffset(w, h, 0, 0, w, h); camera.matrix.set(1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      R.clear(); R.render(scene, camera); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0);
      ms.forEach(give); for (const o of fx) o.visible = true; boomLight.intensity = bl; room.visible = vis; fog.density = fd; sw = 0; return c;
    },
    clear() { for (const m of live.values()) give(m); live.clear(); for (const w of wrecks) give(w.m); wrecks.length = 0; for (const p of parts) { p.o.visible = false; free.push(p.o); } parts.length = 0; for (const k of sparks) k.t = 9; for (const d of debris) { d.t = 9; d.m.visible = false; } boomLight.intensity = 0; },
    frame(s) {
      fit(s.W, s.H); pace(s.real); s.adt = s.real > .05 ? .05 : s.real; const dt = s.dt; sense(s.video, s.adt);
      camera.fov = 2*Math.atan(s.H/2/s.focal)*180/PI; camera.aspect = s.W/s.H; camera.setViewOffset(s.W, s.H, -s.sx, -s.sy, s.W, s.H);
      const { r, u, f } = s.view; camera.matrix.set(r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, 0,0,0,1); camera.matrixWorldNeedsUpdate = true;
      room.visible = !s.video; fog.density = s.video ? 0 : .035; for (const l of roomL) l.intensity = s.video ? 0 : 26; // giữ nguyên số đèn để khỏi biên dịch lại shader

      // quái đang sống
      const seen = new Set(); let n = 0; for (const x of shadows) x.visible = false;
      for (const d of s.drones) {
        seen.add(d); let m = live.get(d); if (!m) live.set(d, m = take(d.kind));
        const p = s.posOf(d); m.g.position.set(...p); m.g.lookAt(ORIGIN); m.g.scale.setScalar(d.r * 1.08 * clamp(d.born*3 + .1, .1, 1)); animate(m, d, s);
        if (d.hp < d.max*.35 && (m.smokeT -= dt) <= 0 && dt) { m.smokeT = .16; smokeAt(p, d.r*3); if (Math.random() < .3) spray(p, 3, 1.4, .3); }
        if (d.parts && dt && (m.partT = (m.partT || 0) - dt) <= 0) { m.partT = .12; for (const [k, i] of [['R',0],['L',1]]) if (d.parts[k] <= 0) { v1.setFromMatrixPosition(m.rotors[i].parent.matrixWorld); const q = [v1.x, v1.y, v1.z]; smokeAt(q, d.r*2.4); if (Math.random() < .5) spray(q, 3, 1.5, .3); } }
        const sd = shadows[n++]; if (sd) { sd.visible = true; sd.position.set(p[0], p[1], -1.385); sd.scale.setScalar(d.r*2.3); }
      }
      for (const [d, m] of live) if (!seen.has(d)) { live.delete(d); if (d.dead) { wrecks.push({ m, t: 0, v: new Vector3(rnd(-.5,.5), rnd(-.5,.5), .9), w: rnd(-5,5) }); for (const o of m.own) o.emissive.setRGB(0,0,0); m.halo.material.opacity = 0; m.iris.material.color.set('#220b06'); for (const c of m.charge) c.material.opacity = 0; } else give(m); }
      for (let i = wrecks.length; i--;) { const w = wrecks[i]; w.t += dt; w.v.z -= 5.5*dt; w.m.g.position.addScaledVector(w.v, dt); w.m.body.rotation.z += w.w*dt; w.m.body.rotation.x += w.w*.6*dt; if (dt && (w.s = (w.s||0) - dt) <= 0) { w.s = .09; const p = w.m.g.position; smokeAt([p.x,p.y,p.z], .9); } if (w.t > 1.1 || w.m.g.position.z < -1.25) { const p = w.m.g.position; spray([p.x,p.y,p.z], 10, 1.8, .4); give(w.m); wrecks.splice(i, 1); } }

      // drone ở màn hình đầu
      if (s.demo) {
        if (!demoM) { demoM = take('scout'); } const D = s.demo, dist = 4.6, size = D.r * dist / s.focal / .92, x = (D.x - s.W/2)/s.focal*dist, y = (s.H/2 - D.y)/s.focal*dist;
        demoM.g.visible = true; demoM.g.position.set(...[0,1,2].map(i => f[i]*dist + r[i]*x + u[i]*y)); demoM.g.lookAt(ORIGIN); demoM.g.scale.setScalar(size); demo.vy = Math.cos(s.t*.7)*.12; animate(demoM, demo, s); demoM.body.rotation.y = Math.sin(s.t*.55)*.75; demoM.body.rotation.x = .2 + Math.sin(s.t*.8)*.08;
       
      } else if (demoM) { give(demoM); demoM = null; }

      // đạn
      bolts.forEach((b, i) => { const o = s.orbs[i]; b.g.visible = !!o; if (!o) return; b.g.position.set(...o.p); const pulse = 1 + Math.sin(s.t*34 + i)*.12; b.c.scale.setScalar(o.r*.5); b.a.scale.setScalar(o.r*4.6*pulse); v1.set(...o.v); const L = v1.length() || 1; b.t.forEach((q, k) => { q.position.copy(v1).multiplyScalar(-(.13 + k*.15)/L); q.scale.setScalar(o.r*(3.4 - k*.9)); }); });

      // hạt
      for (let i = parts.length; i--;) { const p = parts[i]; p.t += dt; if (p.t < 0) continue; const k = p.t/p.life; if (k >= 1) { p.o.visible = false; free.push(p.o); parts.splice(i, 1); continue; } p.o.position.x += p.v[0]*dt; p.o.position.y += p.v[1]*dt; p.o.position.z += p.v[2]*dt; const e = 1 - (1-k)**3; p.o.scale.setScalar(lerp(p.s0, p.s1, e)); p.o.material.rotation += p.spin*dt; if (p.type === 'fire') burn(p.o.material.color, k); p.o.material.opacity = p.op * (p.type === 'smoke' ? Math.min(1, k*6) * (1-k) : p.type === 'fire' ? Math.min(1, (1-k)*2.6) : 1 - k*k); }
      for (let i = 0; i < NS; i++) { const k = sparks[i], j = i*6; if (k.t < k.life) { k.t += dt; k.v.z -= 5*dt; k.v.multiplyScalar(1 - 1.6*dt); k.p.addScaledVector(k.v, dt); const a = Math.max(0, 1 - k.t/k.life); sPos.set([k.p.x, k.p.y, k.p.z, k.p.x - k.v.x*.035, k.p.y - k.v.y*.035, k.p.z - k.v.z*.035], j); sCol.set([1.6*a, 1.05*a, .45*a, a*.7, a*.2, 0], j); } else for (let q = 0; q < 6; q++) sCol[j+q] = 0; }
      sGeo.attributes.position.needsUpdate = sGeo.attributes.color.needsUpdate = true;
      for (const q of debris) if (q.m.visible) { q.t += dt; q.v.z -= 6.5*dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x*dt; q.m.rotation.y += q.w.y*dt; if (q.t > 1.3 || q.m.position.z < -1.4) q.m.visible = false; }
      boomLight.intensity *= Math.exp(-dt*9);

      R.clear(); R.render(scene, camera);
      if (s.gun) {
        const g = s.gun, land = s.W > s.H, kick = g.kick; gunCam.aspect = s.W/s.H; gunCam.fov = land ? 34 : 46; gunCam.setViewOffset(s.W, s.H, -s.sx*.4, -s.sy*.4, s.W, s.H); gunCam.updateProjectionMatrix();
        if (lastF) { const yaw = Math.atan2(f[0], f[1]), dy = Math.atan2(Math.sin(yaw - lastF[0]), Math.cos(yaw - lastF[0])), dp = f[2] - lastF[1]; const c = 1 - Math.exp(-s.adt*9); sway[0] = lerp(sway[0], clamp(-dy*26, -2.2, 2.2), c); sway[1] = lerp(sway[1], clamp(-dp*22, -1.6, 1.6), c); lastF = [yaw, f[2]]; } else lastF = [Math.atan2(f[0], f[1]), f[2]];
        const side = g.left ? -1 : 1, ads = clamp(g.ads,0,1), hip = 1-ads;
        gunHold.scale.x = screen3.scale.x = side;
        const rl = g.reload, dip = Math.sin(clamp(rl,0,1)*PI), br = g.calm ? 0 : Math.sin(s.t*1.6)*.082;
        // Đưa đường ngắm của vũ khí đang dùng về tâm camera.
        const gx = side*(cur.pistol ? (land ? POSE.lx : POSE.x) : (land ? 6.3 : 2.55))*hip;
        const z = cur.pistol ? (land ? POSE.z : -Math.max(51, Math.min(70, 28*s.H/s.W))) : (land ? -29 : -Math.max(37,Math.min(51,20*s.H/s.W)));
        const sight = cur.pistol ? 2.55 : 3.85;
        const sx = g.calm ? 0 : sway[0]*hip, sy = g.calm ? 0 : sway[1]*hip;
        gunHold.position.set(gx+sx, lerp((cur.pistol ? (land ? POSE.ly : POSE.y) : (land ? -6.26 : -8.24))+br,-sight,ads)+sy-dip*6, z+kick*(cur.pistol ? 1.6 : .65)+dip*2+ads*(cur.pistol ? 9 : 2));
        // Trục nòng hướng về điểm hội tụ cố định trên đường ngắm. Khi ADS, căn theo kính.
        const rise = .018*kick*(1-g.flash);
        const convergence = land ? 70 : 86;
        const pitch = cur.pistol ? POSE.pitch*hip+kick*.045+sy*.02 :
          Math.atan2(-gunHold.position.y-sight*ads,convergence)+rise;
        const yaw = cur.pistol ? side*(land ? POSE.yaw : .085)*hip-sx*.025 :
          Math.atan2(gunHold.position.x,Math.hypot(convergence,gunHold.position.y+sight*ads));
        gunHold.rotation.set(pitch+dip*.42, yaw, side*(POSE.roll*hip+dip*.65)+sx*.04);
        slide.position.z = kick > .15 ? kick*cur.travel : 0; if (rl > .55 && rl < .8) slide.position.z = cur.travel*.9;
        const lit = rl > 0 ? Math.floor(rl*7) : Math.ceil(g.ammo/g.mag*6), low = g.ammo/g.mag <= .25; cells.forEach((c, i) => c.material.color.set(i < lit ? (low && !rl ? '#ff3b22' : accent) : '#1c1613').multiplyScalar(i < lit ? 1.35 : 1));
        for (const x of cur.hand) x.visible = true; dot.visible = !cur.pistol; const txt = rl > 0 ? '--' : '' + g.ammo; if (txt + low !== shown) { shown = txt + low; sg.fillStyle = '#0a0705'; sg.fillRect(0,0,128,72); sg.fillStyle = low || rl ? '#ff4a2e' : '#ffa24a'; sg.font = '700 58px ui-monospace,Menlo,monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText(txt, 64, 39); scrTex.needsUpdate = true; }
        const fl = g.flash; gunFlash.visible = fl > 0; gunFlash.material.opacity = fl * (g.calm ? .45 : 1); if (fl > .9) gunFlash.material.rotation = rnd(0, TAU); gunFlash.scale.setScalar(9 + fl*7); muzzleL.intensity = fl * (g.calm ? 60 : 200);
        gunHold.updateMatrixWorld(true); v2.copy(gunFlash.position).applyMatrix4(gun.matrixWorld).project(gunCam); api.muzzle.x = (v2.x*.5+.5)*s.W; api.muzzle.y = (-v2.y*.5+.5)*s.H;
        R.clearDepth(); R.render(gunScene, gunCam);
      } else if (s.show) { // xoay súng ở màn hình chọn súng
        const land = s.W > s.H; gunCam.aspect = s.W/s.H; gunCam.fov = 40; gunCam.setViewOffset(s.W, s.H, s.show.dx, s.show.dy, s.W, s.H); gunCam.updateProjectionMatrix(); for (const x of cur.hand) x.visible = false; dot.visible = gunFlash.visible = false; muzzleL.intensity = 0;
        const a = PI/2 + Math.sin(s.t*.6)*.55, mid = (cur.muzzle+(cur.pistol ? 0 : 20))/2; gunHold.scale.x = screen3.scale.x = 1; gunHold.rotation.set(.12, a, 0); gunHold.position.set(-Math.sin(a)*mid, 3, (land ? -62 : -118)*(cur.pistol ? 1 : 1.5) - Math.cos(a)*mid); slide.position.z = 0; cells.forEach(c => c.material.color.copy(accent).multiplyScalar(1.3));
        R.clearDepth(); R.render(gunScene, gunCam);
      }
    }
  };
  // dựng sẵn mô hình và biên dịch shader để không giật lúc quái xuất hiện lần đầu
  for (const k of ['dart','scout','scout','scout','tank','tank','boss']) { const m = makeEnemy(k); m.g.position.set(0, 5, 0); scene.add(m.g); pool[k].push(m); }
  api.ready = Promise.all([R.compileAsync(scene, camera), R.compileAsync(gunScene, gunCam)]).then(() => { for (const k in pool) for (const m of pool[k]) scene.remove(m.g); });
  // iPhone có thể thu hồi WebGL khi app nằm nền: tạm vẽ 2D rồi dựng lại khi được trả
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (window.GFX === api) window.GFX = null; canvas.hidden = true; }, { once: true });
  canvas.addEventListener('webglcontextrestored', () => { const c = canvas.cloneNode(); c.hidden = false; canvas.replaceWith(c); boot(); }, { once: true });
  return api;
}
function boot() { // biên dịch shader ở nền, xong mới bật 3D để màn hình đầu không bị đứng
  window.GFXready = (async () => { try { const g = create(); await g.ready; window.GFX = g; } catch (e) { window.GFXfail = true; console.warn('Không dùng được đồ họa 3D, chuyển sang bản 2D', e); } })();
}
boot();
