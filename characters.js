/* Mumbai character rig adapted from india_characters_3d_life(3).html.
 * Procedural local assets, articulated animation and visible equipment.
 */
(() => {
'use strict';
const CHARS = [
  { name:'Рохит', gg:true, topFab:'brocade', botFab:'silk', stubble:true, pearls:true, brooch:true, wear:'Шервани с плащом',
    skin:0x9a6340, hair:0x0d0d0d, hairStyle:'short', top:0x1d3f8f, bottom:0xf3ecd8,
    tunic:.55, flare:.09, sleeve:1, height:1.0, build:1.1, mustache:true, belt:0xf2c14e,
    trim:0xf2c14e, placket:true, buttons:2, hem:true, cuffs:true, epaulettes:true,
    necklace:true, bangles:true, cape:0xe8a317, shoe:0x6b3a1a },
  { name:'Рахул', topFab:'kurta', botFab:'cotton', tilak:true, wear:'Оранжевая курта',
    skin:0xb07a4f, hair:0x111111, hairStyle:'short', top:0xf08a24, bottom:0xf4f4f4, wideLegs:true,
    tunic:.45, flare:.07, sleeve:1, height:.98, build:1.0, beard:true, mustache:true,
    trim:0xfff1c9, placket:true, buttons:1, hem:true, cuffs:true, shoe:0x5a3a22 },
  { name:'Прия', topFab:'silk', wear:'Красное сари', fem:true,
    skin:0xa86f48, hair:0x120a08, hairStyle:'long', top:0xe0a82e, skirt:0xd81e3d, skirtR:.37,
    sash:0xe3274a, back:0xd81e3d, sleeve:.4, height:.93, build:.85, trim:0xf2c14e,
    bindi:true, earrings:true, bangles:true, necklace:true, anklets:true, nosering:true, tikka:true, kamar:true, bangleAlt:0xc1121f, shoe:0xc9972b },
  { name:'Викрам', topFab:'kurta', botFab:'cotton', wear:'Зелёная курта и тюрбан',
    skin:0x7a4a2c, hair:0x1f3a5f, fhair:0x141414, hairStyle:'turban', top:0x2f7d4f, bottom:0xe9e2d0, wideLegs:true,
    tunic:.4, flare:.06, sleeve:1, height:1.07, build:1.22, beard:true, mustache:true,
    trim:0xe6c36a, placket:true, buttons:1, cuffs:true, bangles:true, bangleCol:0xc4cad1, shoe:0x3a2616 },
  { name:'Ананья', topFab:'printed', botFab:'silk', wear:'Салвар-камиз и дупатта', fem:true,
    skin:0xd4a373, hair:0x1b0f0a, hairStyle:'braid', top:0x0f8b8d, bottom:0xe8d8b0, wideLegs:true,
    tunic:.55, flare:.1, sleeve:.6, sash:0xe86a92, back:0xe86a92, height:.92, build:.82, trim:0xf2c14e,
    hem:true, cuffs:true, bindi:true, earrings:true, nosepin:true, shoe:0xc9972b },
  { name:'Амит', topFab:'heather', botFab:'denim', stubble:true, watch:true, sneaker:true, wear:'Футболка и джинсы',
    skin:0xc48a5e, hair:0x14100d, hairStyle:'curly', top:0x2aa6a0, bottom:0x2b3f6b,
    sleeve:.4, height:.9, build:.92, glasses:true, belt:0x5b3a1e, print:0xffd166, shoe:0xf0f0f0 },
  { name:'Мира', topFab:'printed', botFab:'denim', sneaker:true, wear:'Жёлтая курти и дупатта', fem:true,
    skin:0x8c5a3c, hair:0x2a1810, hairStyle:'bun', top:0xf2c230, bottom:0x3d5a80,
    tunic:.35, flare:.06, sleeve:.5, sash:0x6a4c93, back:0x6a4c93, height:.88, build:.8, trim:0xf2f2f2,
    hem:true, glasses:true, earrings:true, bindi:true, shoe:0xe8e0d0 }
];
const pos = v => Math.max(0, v);
const sm = Math.sin, co = Math.cos, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEF = { by:0, ry:0, ux:0, uy:0, uz:0, hx:0, hy:0, hz:0, br:0, rx:0,
  pX:0, pZ:.09, pEx:-.15, pEz:0, nX:0, nZ:-.09, nEx:-.15, nEz:0, lpx:0, lnx:0, kp:.03, kn:.03 }, TG = {};
const SEAT = { lpx:-1.45, lnx:-1.45, kp:.85, kn:.85, ux:-.08, pX:-.75, nX:-.75, pEx:-.7, nEx:-.7, pZ:.12, nZ:-.12 };
const _rootInv = new THREE.Matrix4(), _footM = new THREE.Matrix4(), _contact = new THREE.Vector3(), _fallBox = new THREE.Box3();
const _geo = {}, _mat = {};
const G = (k, f) => _geo[k] || (_geo[k] = f());
const M = (col, r = .75, m = 0) => { const k = col + '|' + r + '|' + m; return _mat[k] || (_mat[k] = new THREE.MeshStandardMaterial({ color:col, roughness:r, metalness:m })); };
const cyl = (rt, rb, h, mat, seg = 16) => new THREE.Mesh(G('c' + [rt, rb, h, seg], () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
const sph = (r, mat, sx = 1, sy = 1, sz = 1, hi = false) => {
  const m = new THREE.Mesh(G('s' + r + hi, () => new THREE.SphereGeometry(r, hi ? 24 : 14, hi ? 18 : 10)), mat); m.scale.set(sx, sy, sz); return m;
};
const box = (x, y, z, mat) => new THREE.Mesh(G('b' + [x, y, z], () => new THREE.BoxGeometry(x, y, z)), mat);
const tor = (r, t, mat, rx = 0, seg = 24) => { const m = new THREE.Mesh(G('t' + [r, t, seg], () => new THREE.TorusGeometry(r, t, 8, seg)), mat); m.rotation.x = rx; return m; };
const put = (parent, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); parent.add(m); return m; };
// группа-сустав; st=true значит «неподвижная относительно родителя» — её содержимое будет склеено
const grp = (parent, x = 0, y = 0, z = 0, st = false) => { const g = new THREE.Group(); g.userData.static = st; return put(parent, g, x, y, z); };
// горизонтальное кольцо (пояс, кайма, браслет); zs — сплющивание по глубине
const ring = (parent, r, t, mat, y, zs = .7) => { const m = tor(r, t, mat, Math.PI / 2); m.scale.y = zs; return put(parent, m, 0, y, 0); };
function mergeGeos(items) {
  let nv = 0, ni = 0;
  items.forEach(({ g }) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
  const P3 = new Float32Array(nv * 3), N3 = new Float32Array(nv * 3), U2 = new Float32Array(nv * 2);
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  items.forEach(({ g, m }) => {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      const o = (vo + i) * 3;
      v.fromBufferAttribute(p, i).applyMatrix4(m); P3[o] = v.x; P3[o + 1] = v.y; P3[o + 2] = v.z;
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N3[o] = v.x; N3[o + 1] = v.y; N3[o + 2] = v.z;
      if (u) { U2[(vo + i) * 2] = u.getX(i); U2[(vo + i) * 2 + 1] = u.getY(i); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[io++] = g.index.getX(i) + vo;
    else for (let i = 0; i < p.count; i++) I[io++] = vo + i;
    vo += p.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P3, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N3, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
// склеивает неподвижные меши кости (включая статичные вложенные группы) по материалу
function bake(bone) {
  try {
    const list = [];
    const walk = (node, pm) => {
      node.children.slice().forEach(ch => {
        ch.updateMatrix();
        const m = new THREE.Matrix4().multiplyMatrices(pm, ch.matrix);
        if (ch.isMesh && !ch.userData.keep) list.push({ ch, m });
        else if (ch.isGroup && ch.userData.static) walk(ch, m);
      });
    };
    walk(bone, new THREE.Matrix4());
    const buckets = new Map();
    list.forEach(it => {
      const k = it.ch.material.uuid + (it.ch.userData.nosh ? 'n' : 's');
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(it);
    });
    buckets.forEach(items => {
      const mesh = new THREE.Mesh(mergeGeos(items.map(i => ({ g:i.ch.geometry, m:i.m }))), items[0].ch.material);
      const ns = !!items[0].ch.userData.nosh;
      mesh.castShadow = !ns; mesh.receiveShadow = !ns; mesh.userData.nosh = ns; mesh.matrixAutoUpdate = false;
      bone.add(mesh);
      items.forEach(i => i.ch.parent.remove(i.ch));
    });
  } catch (e) { console.warn('bake skipped', e); }   // при ошибке модель просто остаётся без склейки
}
const hx = v => '#' + new THREE.Color(v).getHexString();
const lt = (v, t) => '#' + new THREE.Color(v).lerp(new THREE.Color(1, 1, 1), t).getHexString();
const dk = (v, t) => '#' + new THREE.Color(v).lerp(new THREE.Color(0, 0, 0), t).getHexString();
const rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
const _cache = {};
function canvasTex(S, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  draw(cv.getContext('2d'), S);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}
// кайма с орнаментом (зигзаг или точки)
function band(g, S, y0, h, col, pat) {
  g.globalAlpha = .92; g.fillStyle = col; g.fillRect(0, y0, S, h); g.globalAlpha = 1;
  g.strokeStyle = g.fillStyle = 'rgba(0,0,0,.38)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, y0 + 2); g.lineTo(S, y0 + 2); g.moveTo(0, y0 + h - 2); g.lineTo(S, y0 + h - 2); g.stroke();
  for (let x = 0; x < S; x += 16) {
    if (pat === 'zig') { g.beginPath(); g.moveTo(x, y0 + h * .7); g.lineTo(x + 8, y0 + h * .3); g.lineTo(x + 16, y0 + h * .7); g.stroke(); }
    else { g.beginPath(); g.arc(x + 8, y0 + h / 2, h * .17, 0, 7); g.fill(); }
  }
}
function flower(g, x, y, col) {
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.fillStyle = col; g.beginPath(); g.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, 7); g.fill(); }
  g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
  g.fillStyle = 'rgba(30,110,60,.75)'; g.beginPath(); g.ellipse(x + 16, y + 12, 8, 3, .6, 0, 7); g.fill();
}
// ткань: cotton | kurta | silk | brocade | saree | sheer | printed | denim | heather | turban
function fab(base, kind = 'cotton', accent = 0xf2c14e, rep = [4, 1], rough) {
  const key = [base, kind, accent, rep, rough].join('|');
  if (_cache[key]) return _cache[key];
  const A = hx(accent);
  const tex = canvasTex(256, (g, S) => {
    g.fillStyle = hx(base); g.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 2) { g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(i, 0, 1, S); g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, i + 1, S, 1); }
    const n = kind === 'denim' || kind === 'heather' ? 5000 : 1800;
    for (let i = 0; i < n; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1); }
    const sheen = () => { for (let x = 0; x < S; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.17)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, 64, S); } };
    switch (kind) {
      case 'silk': sheen(); break;
      case 'kurta':
        for (let x = 8; x < S; x += 32) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 2, S); }
        band(g, S, S * .88, S * .12, A, 'zig'); band(g, S, 0, S * .09, A, 'dots'); break;
      case 'brocade':
        g.strokeStyle = g.fillStyle = A; g.globalAlpha = .55; g.lineWidth = 1.5;
        for (let y = 0; y < S * .88; y += 32) for (let x = 0; x < S; x += 32) {
          g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 30, y + 16); g.lineTo(x + 16, y + 30); g.lineTo(x + 2, y + 16); g.closePath(); g.stroke();
          g.beginPath(); g.arc(x + 16, y + 16, 3, 0, 7); g.fill();
        }
        g.globalAlpha = 1; sheen(); band(g, S, S * .9, S * .1, A, 'zig'); break;
      case 'saree':
        sheen(); g.fillStyle = A; g.globalAlpha = .6;
        for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S * .75; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y); g.lineTo(x, y + 5); g.lineTo(x - 4, y); g.fill(); }
        g.globalAlpha = 1; band(g, S, S * .82, S * .18, A, 'dots'); band(g, S, S * .72, S * .05, A, 'zig'); break;
      case 'sheer':
        for (let y = 12; y < S * .9; y += 24) for (let x = 12 + (y / 24 % 2) * 12; x < S; x += 24) { g.fillStyle = A; g.globalAlpha = .7; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
        g.globalAlpha = 1; sheen(); band(g, S, S * .92, S * .08, A, 'dots'); break;
      case 'printed':
        for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) flower(g, x + (y / 64 % 2) * 32 + 20, y + 24, A);
        break;
      case 'denim': {
        g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
        for (let i = -S; i < S * 2; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
        const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(0,0,0,.2)'); gr.addColorStop(.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.12)');
        g.fillStyle = gr; g.fillRect(0, 0, S, S); break;
      }
      case 'turban':
        for (let i = 0; i < 14; i++) {
          const y = i * S / 14, gr = g.createLinearGradient(0, y, 0, y + S / 14);
          gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
          g.fillStyle = gr; g.fillRect(0, y, S, S / 14);
        } break;
      default:
        for (let x = 0; x < S; x += 32) { g.fillStyle = 'rgba(0,0,0,.045)'; g.fillRect(x, 0, 2, S); }
    }
  }, rep);
  const shiny = ['silk', 'brocade', 'saree', 'sheer'].includes(kind);
  return _cache[key] = new THREE.MeshStandardMaterial({ color:0xffffff, map:tex, bumpMap:tex, bumpScale:.035, roughness:rough ?? (shiny ? .42 : .85), metalness:shiny ? .12 : 0 });
}
// кожа: поры, лёгкие пятна тона
function skinM(base) {
  const key = 'skin' + base; if (_cache[key]) return _cache[key];
  const tex = canvasTex(128, (g, S) => {
    g.fillStyle = lt(base, .1); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,230,210,.07)' : 'rgba(90,40,20,.08)'; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(70,30,15,.2)'; g.fillRect(rnd() * S, rnd() * S, 1, 1); }
  }, [2, 2]);
  return _cache[key] = new THREE.MeshStandardMaterial({ color:0xffffff, map:tex, roughness:.55 });
}
// волосы: прядки и блик
function hairM(base) {
  const key = 'hair' + base; if (_cache[key]) return _cache[key];
  const tex = canvasTex(256, (g, S) => {
    g.fillStyle = hx(base); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 480; i++) {
      g.globalAlpha = .22 + rnd() * .3; g.strokeStyle = rnd() > .5 ? lt(base, .42) : dk(base, .55); g.lineWidth = 1 + rnd() * 1.5;
      const x = rnd() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 10, S); g.stroke();
    }
    g.globalAlpha = 1; const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(.15, 'rgba(255,255,255,0)'); gr.addColorStop(.32, 'rgba(255,255,255,.22)'); gr.addColorStop(.5, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }, [2, 1]);
  return _cache[key] = new THREE.MeshStandardMaterial({ color:0xffffff, map:tex, bumpMap:tex, bumpScale:.025, roughness:.4 });
}
// мягкое цветное пятно (румянец, тени под глазами, блик)
function blobM(col, op) {
  const key = 'b' + col + op; if (_cache[key]) return _cache[key];
  const cc = new THREE.Color(col), rgb = `${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0}`;
  const tex = canvasTex(64, (g, S) => {
    const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, S, S);
  }, [1, 1]);
  return _cache[key] = new THREE.MeshBasicMaterial({ map:tex, transparent:true, opacity:op, depthWrite:false });
}


function buildEquipment(root, rig, up, w, armP, armN) {
  const metal = M(0x252b31, .32, .72), leather = M(0x38281e, .82), fabric = M(0x334d43, .92);
  const pistol = (parent, x, y, z, flip=1) => {
    const g = grp(parent, x, y, z, true);
    put(g, box(.055,.16,.07,leather),0,-.035,0);
    put(g, box(.045,.045,.19,metal),0,.055,.055);
    put(g, box(.05,.12,.045,leather),0,-.01,-.005).rotation.x = -.2 * flip;
    g.rotation.z = flip * .12;
    return g;
  };
  const rifle = (parent, x, y, z, flip=1) => {
    const g = grp(parent,x,y,z,true);
    put(g,box(.065,.55,.075,metal),0,0,0);
    put(g,box(.085,.23,.09,leather),0,-.33,0);
    put(g,box(.035,.28,.035,metal),0,.39,0);
    put(g,box(.05,.14,.08,metal),flip*.055,-.04,0);
    g.rotation.z = flip * .22;
    return g;
  };
  const shotgun = (parent,x,y,z) => {
    const g=grp(parent,x,y,z,true);
    put(g,box(.065,.5,.075,metal),0,0,0);
    put(g,box(.085,.2,.09,leather),0,-.34,0);
    put(g,box(.035,.34,.035,metal),0,.39,0);
    put(g,box(.05,.12,.08,metal),.05,-.05,0);
    g.rotation.z=.2;
    return g;
  };
  const smg = (parent,x,y,z) => {
    const g=grp(parent,x,y,z,true);
    put(g,box(.065,.4,.075,metal),0,0,0);
    put(g,box(.085,.2,.09,leather),0,-.28,0);
    put(g,box(.035,.18,.035,metal),0,.28,0);
    put(g,box(.05,.17,.08,metal),.05,-.08,0);
    g.rotation.z=.18;
    return g;
  };
  const awp = (parent,x,y,z) => {
    const g=grp(parent,x,y,z,true);
    put(g,box(.07,.55,.08,metal),0,0,0);
    put(g,box(.09,.24,.1,leather),0,-.34,0);
    put(g,box(.035,.48,.035,metal),0,.48,0);
    put(g,box(.12,.09,.13,metal),0,.12,0);
    put(g,cyl(.055,.055,.24,metal,10),0,.2,0);
    put(g,box(.04,.04,.3,metal),0,.2,.04);
    return g;
  };
  const holsterP = pistol(rig,.255*w,.88,.035,1), holsterN = pistol(rig,-.255*w,.88,.035,-1);
  const backP = rifle(up,.11,.32,-.23,1), backN = rifle(up,-.11,.32,-.23,-1);
  const bag = grp(rig,.43*w,.91,-.10,true);
  put(bag,box(.34,.28,.24,fabric),0,0,0);
  put(bag,cyl(.025,.025,.35,leather,8),-.12,.20,0).rotation.z=-.25;
  put(bag,cyl(.025,.025,.35,leather,8),.12,.20,0).rotation.z=.25;
  const strap = tor(.37*w,.018,leather,0,20); strap.scale.set(.65,1.35,1); strap.rotation.set(Math.PI/2,.35,.4); put(up,strap,0,.35,-.04);
  const heldPistol = pistol(armP.hand, 0, -.09, .045);
  heldPistol.rotation.x = -.18;
  const heldRifle = rifle(armP.hand, 0, -.11, .14);
  heldRifle.rotation.set(Math.PI / 2, 0, -.08);
  put(heldRifle,box(.07,.22,.07,leather),0,-.17,0);
  const heldShotgun=shotgun(armP.hand,0,-.11,.14);
  heldShotgun.rotation.set(Math.PI/2,0,-.08);
  const heldSmg=smg(armP.hand,0,-.11,.14);
  heldSmg.rotation.set(Math.PI/2,0,-.08);
  const heldAwp=awp(armP.hand,0,-.11,.14);
  heldAwp.rotation.set(Math.PI/2,0,-.08);
  const group = { holsters:[holsterP,holsterN], back:[backP,backN], bag, strap, held:[heldPistol,heldRifle,heldShotgun,heldSmg,heldAwp] };
  Object.values(group).flat().forEach(o => { if(o && o.isObject3D) o.visible=false; });
  return group;
}
function syncEquipment(a, inventory, selected = 'none') {
  if (!a.equipment) return;
  const pistols = inventory.filter(i => i.slot === 'pistol').length;
  const large = inventory.filter(i => i.slot === 'large').length;
  a.equipment.holsters.forEach((o,i) => o.visible = i < pistols && !(i === 0 && selected === 'pistol'));
  a.equipment.back.forEach((o,i) => o.visible = i < large && !(i === 0 && selected !== 'pistol' && selected !== 'none'));
  const heldTypes=['pistol','rifle','shotgun','smg','awp'];
  a.equipment.held.forEach((object,i)=>object.visible=selected===heldTypes[i]&&(i===0?pistols>0:large>0));
  a.equipment.bag.visible = a.equipment.strap.visible = !!inventory.bag;
}

function buildHuman(c) {
  const w = c.build, F = !!(c.fem || c.skirt);
  const root = new THREE.Group(), rig = new THREE.Group();
  rig.scale.setScalar(c.height); root.add(rig);

  /* ---------- материалы ---------- */
  const trimHex = c.trim ?? 0xf2c14e;
  const skin = skinM(c.skin);
  const skin2 = skinM(new THREE.Color(c.skin).lerp(new THREE.Color(0x7a3b2a), .12).getHex());   // кисти и предплечья темнее
  const topFab = c.topFab || (c.skirt ? 'silk' : 'cotton');
  const top = fab(c.top, topFab, trimHex, [2, 1]), bot = fab(c.bottom, c.botFab || 'cotton', trimHex, [3, 2]);
  const torsoMat = fab(c.top, topFab, trimHex, [5, 1]).clone(); torsoMat.side = THREE.DoubleSide;
  const gold = M(0xf2c14e, .3, .85), trim = M(trimHex, .35, .6), dark = M(0x1a1a1a, .5), white = M(0xffffff, .6);
  const hair = hairM(c.hair), fh = hairM(c.fhair ?? c.hair);
  const shoeCol = c.shoe ?? 0x2b2018, shoeM = M(shoeCol, .6), soleM = M(dk(shoeCol, .55), .8);
  const capeMaterials = [];

  /* ---------- ноги: бедро > колено > голень > стопа ---------- */
  const mkLeg = s => {
    const hip = grp(rig, s * .1 * w, .95, 0);
    const k = c.wideLegs ? 1.45 : 1, mat = c.skirt ? skin : bot;
    put(hip, cyl(.088 * w * k, .066 * w * k, .48, mat), 0, -.24, 0);
    const knee = grp(hip, 0, -.48, 0);
    put(knee, sph(.066 * w * k, mat));
    put(knee, cyl(.064 * w * k, .044 * w * k, .47, mat), 0, -.235, 0);
    if (!c.skirt && !c.wideLegs) ring(knee, .05 * w, .012, M(lt(c.bottom, .18), .8), -.43, 1);   // подвёрнутая штанина
    const foot = grp(knee, 0, -.47, 0, true);
    put(foot, box(.095 * w, .055, .17, shoeM), 0, -.03, .035);
    put(foot, sph(.05 * w, shoeM, 1, .6, 1.05), 0, -.03, .12);
    put(foot, sph(.04 * w, M(lt(shoeCol, .22), .45), 1, .55, 1), 0, -.022, .135);   // светлая накладка
    put(foot, box(.1 * w, .022, .19, soleM), 0, -.058, .045);                      // подошва
    put(foot, box(.09 * w, .03, .04, soleM), 0, -.05, -.05);                       // каблук
    if (c.sneaker) [-.01, .035, .08].forEach(z => put(foot, box(.08 * w, .006, .012, white), 0, .002, z));   // шнуровка
    if (c.anklets) ring(foot, .05, .008, gold, 0, 1);
    return { hip, knee, foot };
  };
  const legP = mkLeg(1), legN = mkLeg(-1);
  if (!c.skirt) put(rig, sph(.2 * w, bot, 1, .72, .78), 0, .96, 0);   // таз

  /* ---------- юбка сари: складки и золотая кайма ---------- */
  let skirtMesh = null;
  if (c.skirt) {
    const R = c.skirtR * w;
    skirtMesh = put(rig, cyl(.22 * w, R, .9, fab(c.skirt, 'saree', trimHex, [3, 1]), 36), 0, .52, 0);
    skirtMesh.geometry = skirtMesh.geometry.clone(); // деформация ткани не должна затрагивать других персонажей
    const pm = fab(dk(c.skirt, .3), 'silk', trimHex, [1, 1]), pr = .297 * w + .012;
    for (let i = -4; i <= 4; i++) {
      const a = i * .17, p = put(rig, box(.045 * w, .86, .02, pm), Math.sin(a) * pr, .52, Math.cos(a) * pr);
      p.rotation.order = 'YXZ'; p.rotation.set(-.165, a, 0);
    }
    ring(rig, R * 1.005, .02, trim, .08, 1); ring(rig, R * .93, .01, trim, .22, 1);
    if (c.kamar) ring(rig, .226 * w, .018, gold, .965, 1);                       // золотой пояс
  }

  /* ---------- верх тела: плавный торс и детали одежды ---------- */
  const up = grp(rig, 0, .95, 0);
  const L = c.tunic || 0, fl = c.flare || 0;
  const prof = F
    ? [[(.2 + fl) * w, -L - .02], [.225 * w, 0], [.17 * w, .2], [.215 * w, .5], [.19 * w, .66], [.09, .75]]
    : [[(.2 + fl) * w, -L - .02], [.21 * w, 0], [.195 * w, .2], [.24 * w, .5], [.21 * w, .66], [.095, .75]];
  const curve = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(p[0], p[1])));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(32), 36), torsoMat);
  torso.scale.z = .7; torso.userData.keep = true; up.add(torso);            // остаётся отдельным мешем (дыхание)

  const fz = .17 * w;
  ring(up, .097, .014, trim, .745, .85);                                      // воротник
  if (F) [-1, 1].forEach(s => put(up, sph(.075 * w, top, 1, 1, .9), s * .075 * w, .5, .095 * w));   // грудь
  if (c.placket) put(up, box(.035, .44, .012, trim), 0, .52, fz).rotation.x = -.12;
  (c.buttons === 2 ? [-.045, .045] : c.buttons ? [0] : []).forEach(x =>
    [.66, .54, .42, .3].forEach(y => put(up, sph(.014, gold), x, y, fz - (y > .6 ? .02 : y < .35 ? .015 : 0) + .006)));
  if (c.hem && L > 0) ring(up, (.2 + fl) * w * 1.02, .016, trim, -L + .01, .7);
  if (c.belt) { ring(up, .205 * w, .022, M(c.belt, .4, .4), .12, .72); put(up, box(.05, .04, .012, gold), 0, .12, .148 * w + .01); }
  if (c.print) put(up, box(.13, .09, .006, M(c.print, .6)), 0, .46, fz);
  if (c.necklace) { ring(up, .13, .012, gold, .7, .9); put(up, sph(.02, gold), 0, .6, .14 * w + .005); }
  if (c.pearls) { ring(up, .15, .014, M(0xfff4e6, .2, .15), .66, .85); ring(up, .165, .014, M(0xfff4e6, .2, .15), .6, .85); }
  if (c.brooch) { put(up, sph(.022, gold), -.1 * w, .6, fz + .002); put(up, sph(.012, M(0xc1121f, .2, .2)), -.1 * w, .6, fz + .02); }
  if (c.epaulettes) [-1, 1].forEach(s => put(up, box(.1 * w, .02, .08, gold), s * .22 * w, .715, 0));
  if (c.sash) {                                                               // шарф через плечо
    const g = grp(up, 0, .42, 0, true); g.rotation.z = .5;
    const t = tor(.235 * w, .04, fab(c.sash, 'sheer', trimHex, [8, 1], .5), Math.PI / 2); t.scale.set(1, .74, 2.2); put(g, t);
    [-.085, .085].forEach(dy => { const e = tor(.238 * w, .008, trim, Math.PI / 2); e.scale.y = .74; put(g, e, 0, dy, 0); });
    put(up, box(.4 * w, .76, .035, fab(c.back || c.sash, 'sheer', trimHex, [2, 2], .5)), 0, .28, -.19 * w);
    put(up, box(.4 * w, .025, .04, trim), 0, -.09, -.19 * w);
    for (let i = -4; i <= 4; i++) put(up, cyl(.008, .004, .05, gold, 6), i * .045 * w, -.125, -.19 * w);   // кисточки
  }
  if (c.cape) {                                                               // плащ ГГ
    const capeFront=fab(c.cape, 'brocade', trimHex, [2, 2], .45),capeBack=M(dk(c.cape, .5), .6);
    capeMaterials.push(capeFront,capeBack);
    put(up, box(.6 * w, 1.1, .035, capeFront), 0, .2, -.2 * w).rotation.x = .08;
    put(up, box(.57 * w, 1.07, .01, capeBack), 0, .2, -.2 * w + .02).rotation.x = .08;
    [-1, 1].forEach(s => put(up, sph(.025, gold), s * .17 * w, .7, -.12 * w));
  }
  put(up, cyl(.05, .058, .15, skin), 0, .8, 0);                               // шея

  /* ---------- руки: плечо > локоть > кисть с пальцами и ногтями ---------- */
  const mkArm = s => {
    const sh = grp(up, s * ((F ? .2 : .235) * w + .045), .66, 0);
    const sv = (c.sleeve ?? .4) * .59, su = Math.min(sv, .3), sl = Math.max(0, sv - .3);
    put(sh, sph(.072 * w, top));
    put(sh, cyl(.052 * w, .044 * w, .3, skin), 0, -.15, 0);
    if (su > 0) put(sh, cyl(.06 * w, .054 * w, su, top), 0, -su / 2, 0);
    const el = grp(sh, 0, -.3, 0);
    put(el, sph(.046 * w, sl > 0 ? top : skin2));
    put(el, cyl(.043 * w, .031 * w, .29, skin2), 0, -.145, 0);
    if (sl > 0) put(el, cyl(.05 * w, .045 * w, sl, top), 0, -sl / 2, 0);
    if (c.cuffs && sl > .27) ring(el, .047 * w, .01, trim, -.27, 1);
    if (c.bangles) {
      const bm = c.bangleCol ? M(c.bangleCol, .3, .9) : gold, n = c.bangleAlt ? 5 : 3;
      for (let i = 0; i < n; i++) ring(el, .038, .007, (i % 2 && c.bangleAlt) ? M(c.bangleAlt, .35, .3) : bm, -.25 + i * .012, 1);
    }
    if (c.watch) { ring(el, .037 * w, .007, dark, -.24, 1); put(el, box(.012, .034, .034, M(0x333840, .3, .6)), s * .038 * w, -.24, 0); }
    const hand = grp(el, 0, -.29, 0, true);
    put(hand, box(.07, .08, .03, skin2), 0, -.04, 0);
    const nail = M(lt(c.skin, .35), .3);
    [[-.027, .05], [-.009, .064], [.009, .06], [.027, .046]].forEach(([x, l]) => {
      const g = grp(hand, x, -.08, 0, true); g.rotation.x = -.25;
      put(g, cyl(.011, .009, l, skin2, 8), 0, -l / 2, 0); put(g, sph(.009, skin2), 0, -l, 0);
      put(g, box(.004, .014, .01, nail), s * .008, -l + .004, 0);                      // ноготь
    });
    const th = grp(hand, -s * .036, -.03, .01, true); th.rotation.set(-.3, 0, -s * .5);
    put(th, cyl(.012, .009, .05, skin2, 8), 0, -.025, 0);
    return { sh, el, hand };
  };
  const armP = mkArm(1), armN = mkArm(-1);

  /* ---------- голова и лицо ---------- */
  const head = grp(up, 0, .8, 0);
  put(head, sph(.16, skin, .95, 1.12, 1, true), 0, .17, 0);                  // череп
  put(head, sph(.12, skin, F ? .88 : .96, .9, 1, true), 0, .08, .025);       // челюсть
  put(head, sph(.045, skin, 1.1, .8, .9, true), 0, .02, .1);                 // подбородок
  const lipM = M(F ? 0xb23a4e : new THREE.Color(c.skin).multiplyScalar(.7).getHex(), .4);
  const eyeW = M(0xf5f1ea, .3), iris = M(0x3b2412, .25), amber = M(0x8a5a22, .3), glint = new THREE.MeshBasicMaterial({ color:0xffffff });
  const lids = [], irises = [], beardParts = [];
  [-1, 1].forEach(s => {
    const ex = s * .058;
    put(head, sph(.025, eyeW, 1.15, .8, .6, true), ex, .19, .14);            // белок
    const ir = grp(head, ex, .19, 0);                                          // группа взгляда (смещается)
    put(ir, sph(.0125, iris, 1, 1, .5, true), 0, 0, .153);
    put(ir, sph(.009, amber, 1, 1, .5), 0, 0, .1545);
    put(ir, sph(.0065, dark), 0, 0, .157);
    put(ir, sph(.003, glint), s * .003, .004, .159);
    irises.push({ g:ir, base:ex });
    const lid = sph(.027, skin, 1.15, 1, .72, true); lid.userData.keep = true;   // моргающее веко
    put(head, lid, ex, .222, .146); lids.push(lid);
    put(head, box(.052, .008, .012, F ? dark : fh), ex, .207, .148).rotation.z = -s * .12;   // ресницы / веко
    put(head, box(.058, F ? .009 : .015, .012, fh), ex, .235, .147).rotation.z = -s * .14;   // бровь
    put(head, sph(.03, skin, .5, 1, .8), s * .152, .17, -.005);              // ухо
    put(head, sph(.013, M(new THREE.Color(c.skin).multiplyScalar(.7).getHex(), .6), .5, 1, .6), s * .157, .17, .006);   // внутри уха
    if (c.earrings) {                                                         // джумка
      put(head, sph(.012, gold), s * .158, .125, 0);
      put(head, cyl(.004, .02, .034, gold, 10), s * .158, .1, 0); put(head, sph(.007, gold), s * .158, .078, 0);
    }
    if (c.glasses) {
      put(head, tor(.04, .005, dark, 0, 20), ex, .19, .16);
      const lens = new THREE.Mesh(G('lens', () => new THREE.CircleGeometry(.04, 20)), M(0x99ccff, .1)); lens.material.transparent = true; lens.material.opacity = .15;
      lens.userData.nosh = true; put(head, lens, ex, .19, .161);
      put(head, box(.006, .006, .15, dark), s * .108, .195, .085);
    }
    put(head, sph(.014, skin), s * .02, .13, .155);                           // крылья носа
    put(head, sph(.006, M(0x2a120c, .6), 1, 1, .8), s * .011, .12, .179);     // ноздри
    put(head, sph(.004, M(0x4a1a1a, .5)), s * .027, .091, .152);              // уголки рта
    if (c.nosepin && s > 0) put(head, sph(.006, gold), s * .022, .133, .173);
    if (c.nosering && s > 0) put(head, tor(.012, .002, gold, 0, 16), s * .026, .124, .17);
    if (c.mustache) put(head, sph(.022, fh, 1.7, .55, .8), s * .026, .116, .158).rotation.z = -s * .3;
    if (c.beard) beardParts.push(put(head, sph(.05, fh, .55, 1.1, .9), s * .105, .08, .06));
  });
  if (c.glasses) put(head, box(.04, .006, .006, dark), 0, .195, .162);
  put(head, box(.022, .06, .02, skin), 0, .17, .15).rotation.x = .28;         // переносица
  put(head, sph(.022, skin, 1, .9, 1, true), 0, .133, .165);                  // кончик носа
  put(head, sph(.02, lipM, 2, .5, .8), 0, .1, .15);                           // верхняя губа
  put(head, sph(.02, lipM, 1.75, .6, .85), 0, .082, .148);                    // нижняя губа
  put(head, box(.05, .004, .008, M(0x4a1a1a)), 0, .091, .164);                // линия рта
  if (c.bindi) put(head, sph(.011, M(0xd10f2f)), 0, .258, .143);
  if (c.tilak) put(head, box(.008, .04, .006, M(0xd32f2f, .7)), 0, .25, .143).rotation.x = .1;
  if (c.tikka) { put(head, sph(.011, gold), 0, .232, .147); put(head, sph(.006, M(0xc1121f, .2, .3)), 0, .232, .158); }
  if (c.beard) beardParts.push(put(head, sph(.082, fh, 1.15, .95, .75), 0, .035, .075));

  /* мягкие тени, румянец, блики и щетина (плоские пятна, не отбрасывают тень) */
  const skinDark = new THREE.Color(c.skin).multiplyScalar(.55).getHex();
  const blob = (parent, col, op, bw, bh, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(G('p' + bw + '|' + bh, () => new THREE.PlaneGeometry(bw, bh)), blobM(col, op)); m.rotation.y = ry; m.userData.nosh = true;
    return put(parent, m, x, y, z);
  };
  [-1, 1].forEach(s => {
    blob(head, F ? 0xe0607a : 0xc9604a, F ? .38 : .24, .075, .06, s * .088, .128, .129, s * .55);
    blob(head, skinDark, .28, .055, .028, s * .058, .163, .151, s * .15);
    if (F) put(head, box(.048, .005, .008, dark), s * .058, .173, .148).rotation.z = -s * .08;   // подводка
  });
  blob(head, 0xffffff, .12, .1, .05, 0, .268, .14);
  blob(head, 0xd9604a, .22, .04, .035, 0, .134, .19);
  blob(head, 0xffffff, .28, .03, .012, 0, .08, .168);
  blob(up, skinDark, .4, .13, .07, 0, .79, .062);
  if (c.stubble) {
    const st = sph(.123, M(0x24160f, .9), .96, .9, 1); st.material = new THREE.MeshBasicMaterial({ color:0x24160f, transparent:true, opacity:.2, depthWrite:false });
    st.userData.nosh = true; put(head, st, 0, .08, .025);
  }

  /* ---------- причёски ---------- */
  const hairBefore = new Set(head.children);
  const cap = (k = 1) => {
    const m = new THREE.Mesh(G('cap', () => new THREE.SphereGeometry(.17, 24, 16, 0, Math.PI * 2, 0, Math.PI * .6)), hair);
    m.scale.set(.98 * k, 1.12 * k, 1.04 * k); m.rotation.x = -.22; return put(head, m, 0, .185, -.015);
  };
  switch (c.hairStyle) {
    case 'short':
      cap(); put(head, sph(.06, hair, 1.4, .7, 1), 0, .335, .05);
      [-1, 0, 1].forEach(i => put(head, sph(.04, hair, 1, .6, .8), i * .055, .275, .1));                 // чёлка
      [-1, 1].forEach(s => put(head, box(.02, .07, .06, hair), s * .15, .2, 0)); break;
    case 'long':
      cap(); put(head, sph(.15, hair, 1, 2.1, .7), 0, -.1, -.07); put(head, sph(.13, hair, 1, 2.3, .6), -.035, -.16, -.095);
      [-1, 1].forEach(s => put(head, cyl(.028, .02, .42, hair, 10), s * .145, -.08, .03)); break;
    case 'bun':
      cap(); put(head, sph(.075, hair), 0, .34, -.09); put(head, tor(.07, .01, M(0xe0457b), 0, 16), 0, .31, -.09);
      [-1, 1].forEach(s => put(head, sph(.03, hair, .7, 1.5, .8), s * .14, .17, .04)); break;
    case 'braid':
      cap(); put(head, sph(.12, hair, 1, 1.2, .6), 0, .1, -.085);
      for (let i = 0; i < 9; i++) put(head, sph(.04 - i * .002, hair, 1, .85, 1), (i % 2 ? .008 : -.008), -.02 - i * .058, -.17 - i * .004);
      put(head, sph(.03, M(0xe0457b)), 0, -.55, -.2); break;
    case 'curly':
      cap(1.04);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4, ph = .35 + ((i * 37) % 10) / 10 * .9;
        const x = sm(ph) * co(a) * .15, y = .19 + co(ph) * .17, z = sm(ph) * sm(a) * .15 - .01;
        if (z < .09) put(head, sph(.05, hair), x, y, z);
      } break;
    case 'turban': {
      const t = fab(c.hair, 'turban', trimHex, [2, 1], .9);
      put(head, sph(.185, t, 1, .9, 1.06), 0, .23, -.01);
      for (let i = 0; i < 4; i++) {
        const r = tor(.165 - i * .008, .04, t, 0); r.scale.y = 1.1;
        r.rotation.set(Math.PI / 2 + (i - 1.5) * .12, 0, (i % 2 ? 1 : -1) * .08); put(head, r, 0, .17 + i * .05, -.01);
      }
      put(head, sph(.07, t, 1, .8, 1), 0, .4, 0); break;
    }
  }

  const hairParts = head.children.filter(o => !hairBefore.has(o));
  [...hairParts, ...beardParts].forEach(o => { o.userData.keep = true; o.userData.baseScale = o.scale.clone(); o.userData.basePosition = o.position.clone(); });

  /* ---------- дополнительные мелкие детали модели ---------- */
  // Тонкие швы и декоративные линии одежды делают силуэт менее «игрушечным».
  const detailGold = M(trimHex, .42, .42);
  const seamMat = M(dk(c.top, .28), .88, 0);
  const addTube = (parent, pts, radius, material, segments = 18) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 5, false), material);
    mesh.userData.nosh = true; parent.add(mesh); return mesh;
  };

  // Центральная отстрочка, боковые швы и маленькая вышивка на груди.
  if (L > .12) {
    addTube(up, [[0,.68,.169*w],[0,.54,.174*w],[0,.38,.17*w],[0,.18,.16*w], [0,-L+.04,(.2+fl)*w*.67]], .0035, detailGold, 24);
    [-1,1].forEach(side => {
      addTube(up, [[side*.145*w,.57,.112*w],[side*.17*w,.38,.105*w],[side*.16*w,.12,.12*w],[side*(.18+fl*.4)*w,-L+.04,.10*w]], .0025, seamMat, 18);
    });
    // Вышитые ромбы у воротника.
    for (let i=-2;i<=2;i++) {
      const x=i*.035*w;
      const stitch=put(up, box(.012,.025,.006, detailGold), x,.69,.164*w);
      stitch.rotation.z=Math.PI/4;
    }
  }
  // Складки на рукавах и локтях.
  [armP,armN].forEach(({sh,el}) => {
    [-1,1].forEach(side => {
      const fold=put(sh, box(.012,.11,.008, M(dk(c.top,.18),.9)), side*.047*w,-.19,.047*w);
      fold.rotation.z=side*.16;
    });
    if (c.cuffs) {
      ring(el,.048*w,.006,detailGold,-.265,1);
    }
  });
  // Текстильные складки на брюках и обувные детали.
  if (!c.skirt) {
    [legP,legN].forEach(({hip,knee}) => {
      [-1,1].forEach(side => {
        const f=put(hip, box(.012,.12,.009, M(dk(c.bottom,.16),.92)), side*.045*w,-.31,.052*w);
        f.rotation.z=side*.12;
        const kf=put(knee, box(.075,.012,.008, M(lt(c.bottom,.12),.9)),0,-.08,.052*w);
        kf.rotation.z=.08;
      });
    });
  }
  // Сари: несколько тонких складок и дополнительная вышивка по нижнему краю.
  if (c.skirt) {
    for (let i=0;i<18;i++) {
      const a=i*Math.PI*2/18, r=c.skirtR*w*.94;
      const x=Math.sin(a)*r, z=Math.cos(a)*r;
      const fold=put(rig, box(.009,.66,.008, M(dk(c.skirt,.22),.9)),x,.48,z);
      fold.rotation.y=a; fold.rotation.z=(i%2?.035:-.035);
    }
    for (let i=0;i<24;i++) {
      const a=i*Math.PI*2/24, r=c.skirtR*w*.985;
      put(rig,sph(.009,detailGold,.8,1,.8),Math.sin(a)*r,.105,Math.cos(a)*r);
    }
  }
  // Дополнительные пряди волос по контуру причёски.
  if (c.hairStyle !== 'turban') {
    for (let i=0;i<9;i++) {
      const a=(i/9)*Math.PI*2, x=Math.cos(a)*.12, z=Math.sin(a)*.115;
      const strand = addTube(head, [[x*.96,.31,z*.96],[x*1.04,.26,z*1.04],[x*1.08,.17,z*1.08]], .0035, M(lt(c.hair,.16),.55), 8);
      strand.userData.keep = true; strand.userData.baseScale = strand.scale.clone(); strand.userData.basePosition = strand.position.clone(); hairParts.push(strand);
    }
  }
  // Тонкая линия ресниц, блики глаз и небольшие детали лица.
  [-1,1].forEach(side => {
    addTube(head, [[side*.034,.214,.151],[side*.058,.219,.153],[side*.082,.214,.149]], .0028, dark, 8);
    put(head,sph(.0028,glint),side*.054,.195,.162);
  });
  // Подошва с отдельным рантом, язычок и шнурки кроссовок.
  // Небольшие складки/стыки на обуви добавляются на уже существующие ступни через группы ног.
  [legP,legN].forEach(({knee}) => {
    const foot=knee.children.find(ch=>ch.isGroup && ch.userData.static);
    if (foot) {
      addTube(foot,[[-.045,-.045,.11],[-.02,-.048,.145],[.02,-.048,.145],[.045,-.045,.11]],.003,detailGold,10);
      if (c.sneaker) put(foot,box(.035,.012,.055,white),0,.005,.075);
    }
  });

  /* ---------- контактная тень и невидимая зона клика ---------- */
  const ct = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * w * c.height, 1.5 * w * c.height), blobM(0x000000, .45));
  ct.rotation.x = -Math.PI / 2; ct.position.y = .012; ct.userData.nosh = true; root.add(ct);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(.5 * w, .5 * w, 2.2 * c.height, 8), new THREE.MeshBasicMaterial({ visible:false }));
  hit.position.y = 1.1 * c.height; root.add(hit);

  /* ---------- склейка неподвижных частей и тени ---------- */
  [rig, up, head, armP.sh, armP.el, armN.sh, armN.el, legP.hip, legP.knee, legN.hip, legN.knee].forEach(bake);
  root.traverse(o => { if (o.isMesh && o !== hit) { o.castShadow = !o.userData.nosh; o.receiveShadow = !o.userData.nosh; } });
  // Сохраняем исходную геометрию одежды: дальше она будет мягко деформироваться при движении.
  const cloth = { torsoBase: torso.geometry.attributes.position.array.slice(), skirtMesh, skirtBase: skirtMesh ? skirtMesh.geometry.attributes.position.array.slice() : null, sit: 0, velocity: 0, initialized:false };
  const equipment = buildEquipment(root, rig, up, w, armP, armN);
  Object.values(equipment).flat().forEach(o => { if (o && o.isObject3D) o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); });
  return { root, rig, up, head, torso, cloth, armP, armN, legP, legN, hit, lids, irises, hairParts, beardParts, equipment,
    clothing:{ top:[top,torsoMat], bottom:[bot], trim:[trim,detailGold], shoe:[shoeM], sole:[soleM], cape:capeMaterials } };
}
function pose(a, t) {
  const p = Object.assign(TG, DEF);   // переиспользуем один объект, без мусора в памяти
  switch (a) {
    case 'idle':
      p.br = sm(t * 1.6) * .015; p.ux = sm(t * 1.6) * .012; p.uz = sm(t * .8) * .02; p.hy = sm(t * .7) * .25;
      p.pZ = .09 + sm(t * 1.6) * .015; p.nZ = -p.pZ; break;
    case 'wave':
      p.pZ = 1.45; p.pEx = 0; p.pEz = 1.3 + sm(t * 9) * .45; p.hz = .1; p.hy = .15; p.uz = -.05; break;
    case 'walk': case 'run': {
      const fast = a === 'run', rate = fast ? 10.5 : 6, amp = fast ? .88 : .6;
      const s = sm(t * rate), c = co(t * rate);
      p.lpx = s * amp; p.lnx = -s * amp; p.kp = pos(-c) * (fast ? 1.15 : .8) + .05; p.kn = pos(c) * (fast ? 1.15 : .8) + .05;
      p.pX = -s * (fast ? .72 : .5); p.nX = s * (fast ? .72 : .5); p.pEx = -.3 - pos(s) * .55; p.nEx = -.3 - pos(-s) * .55;
      p.by = Math.abs(s) * (fast ? .085 : .04); p.uy = s * (fast ? .18 : .12); p.hy = -s * .08; break;
    }
    case 'phone':
      p.pZ = 1.05; p.pX = -.12; p.pEx = -1.05; p.pEz = .08; p.hy = .2 + sm(t*1.1)*.08; p.ux = .025; p.nZ = -.12; p.nEx = -.2; break;
    case 'smoke':
      p.pZ = .62; p.pX = -.25; p.pEx = -1.0; p.pEz = .28 + sm(t*1.7)*.12; p.hy = .18; p.nZ = -.12; p.ux = sm(t*1.5)*.025; break;
    case 'sit':
      p.by = -.28; p.ux = .12; p.lpx = -1.18; p.lnx = -1.18; p.kp = 1.35; p.kn = 1.35; p.pZ = .12; p.nZ = -.12; p.pEx = -.18; p.nEx = -.18; p.hy = sm(t*.8)*.08; break;
    case 'work':
      p.ux = .28 + sm(t*2.8)*.04; p.hx = .12; p.pZ = .35; p.pX = -.45; p.pEx = -1.05 + sm(t*5)*.18; p.pEz = .2; p.nZ = -.3; p.nX = -.25; p.nEx = -.65; p.uy = sm(t*2.8)*.035; break;
    case 'inspect':
      p.ux = .48; p.hx = .2; p.hy = sm(t*.8)*.28; p.pZ = .52; p.pX = -.5; p.pEx = -1.15; p.nZ = -.52; p.nX = -.5; p.nEx = -1.1; break;
    case 'scared':
      p.ux = -.18; p.hx = -.2; p.pZ = 1.15; p.nZ = -1.15; p.pEx = -.55; p.nEx = -.55; p.hy = sm(t*3)*.16; p.by = sm(t*8)*.025; break;
    case 'panic':
      p.pZ = 1.5 + sm(t*8)*.25; p.nZ = -1.5 - sm(t*8)*.25; p.pEx = -.4; p.nEx = -.4; p.ux = sm(t*7)*.12; p.hy = sm(t*9)*.35; p.by = Math.abs(sm(t*8))*.07; break;
    case 'cover':
      p.by = -.12; p.ux = .55; p.hx = -.22; p.pZ = 1.2; p.nZ = -1.2; p.pEx = -1.25; p.nEx = -1.25; p.lpx = -.5; p.lnx = -.5; p.hy = .25; break;
    case 'clap':
      p.pZ = .85 + sm(t*5)*.12; p.nZ = -.85 - sm(t*5)*.12; p.pEx = -1.05; p.nEx = -1.05; p.pX = -.18; p.nX = -.18; p.uy = sm(t*5)*.04; break;
    case 'angry':
      p.ux = -.12; p.hx = -.12; p.pZ = .85; p.nZ = -.25; p.pEx = -.8; p.nEx = -.35; p.pEz = sm(t*3)*.45; p.hy = sm(t*2)*.12; break;
    case 'accident':
      p.ux = -.2; p.hx = -.15; p.hy = .5 + sm(t*1.3)*.12; p.pZ = .95; p.nZ = -.95; p.pEx = -.55; p.nEx = -.55; p.by = Math.abs(sm(t*3))*.035; break;
    case 'guard':
      p.pZ = .08; p.nZ = -.08; p.pEx = -.08; p.nEx = -.08; p.ux = -.015; p.hy = sm(t*.55)*.12; break;
    case 'rest':
      p.ux = .16; p.hx = .08; p.pZ = .55; p.pX = -.18; p.pEx = -1.0; p.nZ = -.2; p.nEx = -.25; p.hy = sm(t*.7)*.12; p.br = sm(t*1.2)*.01; break;
    case 'train':
      p.pZ = .9; p.nZ = -.9; p.pEx = -1.2 + sm(t*3)*.35; p.nEx = -1.2 - sm(t*3)*.35; p.ux = sm(t*3)*.08; p.by = Math.abs(sm(t*3))*.045; break;
    case 'aim':
      p.pZ = .12; p.nZ = -.18; p.pX = -1.15; p.nX = -1.05; p.pEx = -.35; p.nEx = -.55; p.hx = -.05; p.hy = 0; p.ux = .03; break;
    case 'reload':
      p.pZ = .72; p.nZ = -.5; p.pX = -.3; p.nX = -.35; p.pEx = -.95 + sm(t*4)*.35; p.nEx = -.85 - sm(t*4)*.3; p.hx = .08; p.ux = .12; break;
    case 'fall':
      p.by = -.48; p.ux = 1.05; p.uz = .72; p.hx = .5; p.pZ = 1.35; p.nZ = -1.35; p.pEx = -.4; p.nEx = -.4; p.lpx = .9; p.lnx = -.8; p.kp = 1.1; p.kn = .7; break;
    case 'dead':
      // Лёжа на спине: лицо остаётся видимым камере, а rig опирается на землю.
      p.by = -1.02; p.rx = -1.48; p.ux = -.04; p.hx = -.08; p.hz = .12;
      p.pZ = .72; p.nZ = -.88; p.pX = -.18; p.nX = .12; p.pEx = -.22; p.nEx = -.12;
      p.lpx = -.08; p.lnx = .1; p.kp = .12; p.kn = .04; break;
    case 'arrested':
      // Обе руки подняты, ладони открыты; корпус и стопы остаются вертикальными.
      p.ux = -.06; p.hx = .06; p.pX = p.nX = -2.75; p.pEx = p.nEx = -.28;
      p.pZ = .18; p.nZ = -.18; p.lpx = -.04; p.lnx = .04; break;
    case 'vehicle':
    case 'seated': Object.assign(p, SEAT); p.hy = sm(t * .8) * .1; p.br = sm(t * 1.6) * .012; break;
    case 'drive': Object.assign(p, SEAT); p.ux = .05; p.hy = sm(t * .6) * .04; p.pX = -.75 + sm(t * 1.3) * .03; break;
    case 'enter': Object.assign(p, SEAT, { ux:.45, pX:-.5, nX:-.5, pEx:-.3, nEx:-.3, lpx:-.9, lnx:-.5, kp:.5, kn:.9 }); break;
    case 'closeDoor': Object.assign(p, SEAT, { ux:.12, uy:.3, pX:-.3, pZ:1.35, pEx:-.35, pEz:.2 }); break;
    case 'startled': Object.assign(p, SEAT, { ux:-.2, hx:-.15, pX:-.5, nX:-.5, pEx:-1.7, nEx:-1.7, pZ:.3, nZ:-.3, br:sm(t * 18) * .03, uz:sm(t * 20) * .02 }); break;
    case 'reach': p.ux = .15; p.pX = -1.2; p.pEx = -.3; p.pZ = .25; p.lpx = .2; p.lnx = -.15; p.kp = .15; p.br = sm(t * 3) * .02; break;
    case 'pull':
      p.ux = -.15 + sm(t * 6) * .12; p.pX = -1 + sm(t * 6) * .3; p.nX = p.pX; p.pEx = p.nEx = -.9;
      p.pZ = .15; p.nZ = -.15; p.lpx = .35; p.lnx = -.25; p.kp = .35; p.kn = .2; p.hx = .1; break;
    case 'menace':
      p.ux = .1; p.pX = p.nX = -.4; p.pEx = p.nEx = -1.3; p.br = sm(t * 3) * .02; p.hy = sm(t * 1.2) * .08; break;
    case 'pulled': {
      const q = sm(t * 8); p.ux = .25 + sm(t * 7) * .25; p.uy = sm(t * 6) * .35; p.uz = sm(t * 9) * .2; p.hz = sm(t * 10) * .2; p.hx = .2;
      p.pZ = 1 + q * .8; p.pX = sm(t * 7) * .8; p.pEx = -.8 - sm(t * 9) * .5;
      p.nZ = -(1 + sm(t * 9) * .8); p.nX = -q * .8; p.nEx = -.8 - sm(t * 7) * .5;
      p.lpx = q * .7 - .6; p.lnx = -q * .7 - .6; p.kp = pos(q) * .9 + .3; p.kn = pos(-q) * .9 + .3; break;
    }
    case 'fear':
      p.by = -.1; p.ux = .4; p.hx = .3; p.pX = p.nX = -2.4; p.pEx = p.nEx = -1.2; p.lpx = p.lnx = -.4; p.kp = p.kn = .7; p.uz = sm(t * 25) * .04; break;
    case 'interact':
      p.pZ = .65; p.nZ = -.65; p.pX = -.2; p.nX = -.2; p.pEx = -.55; p.nEx = -.55; p.ux = -.08; p.hy = sm(t*1.1)*.12; break;
    case 'jump': {
      const s = sm(t * 4), h = pos(s);
      p.by = s > 0 ? h * .75 : s * .2;
      p.lpx = p.lnx = s < 0 ? s * .8 : -h * .5; p.kp = p.kn = s < 0 ? -s * .9 : h * .7;
      p.pZ = .4 + h * 1.9; p.nZ = -p.pZ; p.pEz = h * .3; p.nEz = -h * .3;
      p.pX = p.nX = s < 0 ? -s * .7 : 0; p.ux = s < 0 ? -s * .25 : -.08 * h; break;
    }
    case 'dance': {
      const s = sm(t * 5), c = co(t * 5);
      p.by = Math.abs(s) * .07; p.ry = sm(t * 2.5) * .4; p.uy = sm(t * 2.5) * .3; p.uz = s * .1; p.hz = s * .15;
      p.pZ = 1.3 + s * .4; p.pEz = 1.1 + c * .6; p.nZ = -(1.3 - s * .4); p.nEz = -(1.1 - c * .6);
      p.pX = c * .3; p.nX = -c * .3; p.lpx = s * .3; p.lnx = -s * .3; p.kp = pos(-s) * .5; p.kn = pos(s) * .5; break;
    }
    // Хореография перенесена из strip_club_3d(1).html.
    case 'poleDance': {
      const s2 = sm(t * 2.2);
      p.pX = -2.9; p.pEx = -.15; p.nZ = -.8; p.nEx = -1.7;
      p.nX = -.2; p.ux = -.12; p.uy = s2 * .3;
      p.uz = sm(t * 2.2 + 1) * .12; p.hz = s2 * .12; p.hx = -.1;
      p.lpx = -.35 + s2 * .35; p.lnx = -.1 - s2 * .35;
      p.kp = pos(s2) * .8; p.kn = pos(-s2) * .8;
      p.by = Math.abs(sm(t * 1.1)) * .03; break;
    }
    case 'dance2': {
      const q = sm(t * 6);
      p.by = Math.abs(q) * .08;
      p.pZ = 1.5 + q * .9; p.nZ = -(1.5 - q * .9);
      p.pEz = .6 * co(t * 6); p.nEz = -.6 * co(t * 6);
      p.uz = q * .12; p.uy = sm(t * 3) * .3;
      p.lpx = q * .3; p.lnx = -q * .3;
      p.kp = pos(-q) * .6; p.kn = pos(q) * .6; p.hz = q * .15; break;
    }
    case 'dance3': {
      const q = sm(t * 2.6), c3 = co(t * 2.6);
      p.pZ = 2.6 + q * .3; p.nZ = -(2.6 - q * .3);
      p.pEz = .5; p.nEz = -.5;
      p.uy = q * .45; p.uz = c3 * .12;
      p.by = -.04 + Math.abs(c3) * .05;
      p.kp = p.kn = .35 + c3 * .25;
      p.lpx = -.15 + q * .15; p.lnx = -.15 - q * .15;
      p.hz = q * .2; p.hx = -.1; break;
    }
    case 'sway': {
      const q = sm(t * 2.4), c3 = co(t * 2.4);
      p.uy = q * .4; p.uz = c3 * .1;
      p.pX = -2.2; p.pEx = -1.6; p.pZ = .2;
      p.nZ = -.5 - q * .2; p.nEx = -.3;
      p.hz = q * .18; p.hx = -.1;
      p.lpx = q * .2; p.lnx = -q * .2;
      p.kp = .2 + pos(-q) * .3; p.kn = .2 + pos(q) * .3;
      p.by = -.03 + Math.abs(c3) * .03; break;
    }
    case 'seatedRest':
      Object.assign(p, SEAT, {
        pX:-.3, nX:-.3, pEx:-.9, nEx:-.9, pZ:.2, nZ:-.2, ux:0
      }); break;
    case 'bow': {
      const b = clamp(sm(t * 1.2) * 1.8, 0, 1);
      p.ux = b * 1.05; p.hx = b * .25;
      p.pX = -.5 * b; p.nX = -.5 * b; p.pEx = -.15 - 1.8 * b; p.nEx = p.pEx;
      p.pZ = .15 - .45 * b; p.nZ = -p.pZ; break;
    }
  }
  return p;
}

function updateCloth(a, dt) {
  const sitting = ['sit','vehicle','seated','seatedRest','drive','enter','closeDoor','startled'].includes(a.anim);
  const target = sitting ? (a.anim === 'sit' ? 1 : .55) : a.anim === 'fall' ? .72 : a.anim === 'cover' ? .25 : 0;
  const cl = a.cloth;
  // В устойчивой позе геометрия уже совпадает с целью: не тратим CPU и не создаём GPU-загрузки.
  if (cl.initialized && Math.abs(target - cl.sit) < .0005 && Math.abs(cl.velocity) < .001) return;
  cl.initialized = true;
  // Инерция ткани: она догоняет позу с небольшой задержкой, а не меняет форму мгновенно.
  const old = cl.sit;
  cl.sit += (target - cl.sit) * (1 - Math.exp(-dt * (target > cl.sit ? 5.5 : 3.2)));
  cl.velocity = (cl.sit - old) / Math.max(dt, .001);
  const fold = cl.sit, pulse = Math.min(1, Math.abs(cl.velocity) * .09 + fold * .35);
  const attr = a.torso.geometry.attributes.position, base = cl.torsoBase;
  for (let i=0;i<attr.count;i++) {
    const x=base[i*3], y=base[i*3+1], z=base[i*3+2];
    const waist = Math.exp(-Math.pow((y + .035)/.16,2));
    const lower = Math.max(0, Math.min(1, (.22-y)*2.8));
    const wrinkles = Math.sin(Math.atan2(z,x)*8 + y*19 + tSafe(a.phase))*waist;
    const radial = 1 + fold*(.035*lower + .018*wrinkles) + pulse*.012*wrinkles;
    attr.array[i*3] = x*radial;
    attr.array[i*3+1] = y - fold*.025*waist + fold*.012*wrinkles*waist;
    attr.array[i*3+2] = z*radial;
  }
  attr.needsUpdate = true; a.torso.geometry.computeVertexNormals();
  if (cl.skirtMesh) {
    const sa=cl.skirtMesh.geometry.attributes.position, sb=cl.skirtBase;
    for (let i=0;i<sa.count;i++) {
      const x=sb[i*3], y=sb[i*3+1], z=sb[i*3+2];
      const h=Math.max(0,Math.min(1,(.2-y)/.65)), angle=Math.atan2(z,x);
      const pleat=Math.sin(angle*10 + y*5 + a.phase)*Math.sin(angle*3);
      const front=Math.max(0,z/(Math.abs(z)+.0001));
      const bunch=fold*h;
      const r=1 + bunch*(.055 + .035*pleat) + pulse*.012*pleat;
      sa.array[i*3]=x*r;
      sa.array[i*3+1]=y - bunch*(.07 + .025*front) + bunch*.018*pleat;
      sa.array[i*3+2]=z*r - bunch*front*.025;
    }
    sa.needsUpdate=true; cl.skirtMesh.geometry.computeVertexNormals();
  }
}
function tSafe(v) { return v * .7; }

function updateActor(a, t, dt) {
  const bodyH = a.c.height, bodyW = bodyH * (1 + (a.fat || 0) * .24 + (a.muscle || 0) * .08);
  a.rig.scale.set(bodyW, bodyH * (1 + (a.muscle || 0) * .035), bodyW);
  const growth = a.growth || 0;
  [...a.hairParts, ...a.beardParts].forEach(o => {
    o.scale.copy(o.userData.baseScale); o.scale.y *= 1 + growth * .55;
    o.position.copy(o.userData.basePosition); if (o.userData.basePosition.y < .1) o.position.y -= growth * .07;
  });
  const tg = pose(a.anim, t + a.phase), k = 1 - Math.exp(-dt * 9), c = a.cur;
  updateCloth(a, dt);
  tg.hy += a.look * (a.anim === 'idle' || a.anim === 'wave' ? .55 : .12);   // голова следит за камерой
  for (const key in c) c[key] += (tg[key] - c[key]) * k;
  a.rig.position.y = .074 + c.by; a.rig.rotation.set(c.rx, c.ry, 0);
  a.up.rotation.set(c.ux, c.uy, c.uz);
  a.torso.scale.set(1 + c.br, 1, .7 * (1 + c.br));
  a.head.rotation.set(c.hx, c.hy, c.hz);
  a.armP.sh.rotation.set(c.pX, 0, c.pZ); a.armP.el.rotation.set(c.pEx, 0, c.pEz);
  a.armN.sh.rotation.set(c.nX, 0, c.nZ); a.armN.el.rotation.set(c.nEx, 0, c.nEz);
  a.legP.hip.rotation.x = c.lpx; a.legP.knee.rotation.x = c.kp;
  a.legN.hip.rotation.x = c.lnx; a.legN.knee.rotation.x = c.kn;
  const gz = a.look * .007;                                                  // взгляд в сторону камеры
  a.irises.forEach(e => { e.g.position.x = e.base + gz; });
  if (t > a.nextBlink) { a.bt = t; a.nextBlink = t + 2 + Math.random() * 3.5; }   // моргание
  const d = t - a.bt, b = d < .16 ? sm(d / .16 * Math.PI) : 0;
  a.lids.forEach(l => { l.position.y = .222 - b * .032; l.scale.y = .08 + b * .92; });
  // Коррекция опоры по фактическим углам подошвы: стопы не проходят сквозь дорогу/тротуар.
  const seatedPose = ['vehicle','seated','seatedRest','drive','enter','closeDoor','startled'].includes(a.anim);
  if (a.anim !== 'fall' && a.anim !== 'dead' && !seatedPose && a.anim !== 'jump') {
    a.root.updateMatrixWorld(true); _rootInv.copy(a.root.matrixWorld).invert();
    let lowest = Infinity;
    const halfWidth = .05 * a.c.build;
    for (const leg of [a.legP, a.legN]) {
      _footM.multiplyMatrices(_rootInv, leg.foot.matrixWorld);
      for (const x of [-halfWidth, halfWidth]) for (const z of [-.05, .14]) {
        _contact.set(x, -.069, z).applyMatrix4(_footM); lowest = Math.min(lowest, _contact.y);
      }
    }
    if (Number.isFinite(lowest)) a.rig.position.y += clamp(.006 - lowest, -.55, .8);
  } else if (a.anim === 'fall' || a.anim === 'dead') {
    a.root.updateMatrixWorld(true); _rootInv.copy(a.root.matrixWorld).invert();
    _fallBox.setFromObject(a.rig).applyMatrix4(_rootInv);
    if (!_fallBox.isEmpty() && Number.isFinite(_fallBox.min.y)) a.rig.position.y += clamp(.015 - _fallBox.min.y, -1.2, 1.2);
  }
}
function buildCar(color = 0xb3202a) {
  const root = new THREE.Group(), inner = new THREE.Group();
  root.add(inner); inner.scale.setScalar(1.3);
  const paint = M(color, .3, .55), chrome = M(0xdfe3e8, .2, .95), blk = M(0x161616, .7);
  const seatM = M(0x3a2f2a, .9), dash = M(0x262626, .8), tireM = M(0x121212, .95);
  const glass = new THREE.MeshStandardMaterial({ color:0x9fc4d8, roughness:.08, metalness:.15, transparent:true, opacity:.32, depthWrite:false });
  const lamp = new THREE.MeshStandardMaterial({ color:0xfff2c0, emissive:0xffe9a0, emissiveIntensity:0, roughness:.2 });
  const tail = new THREE.MeshStandardMaterial({ color:0x7a0d12, emissive:0xff1a1a, emissiveIntensity:.15, roughness:.3 });
  const P = (x,y,z,sx,sy,sz,mat=paint,rx=0) => { const m=put(inner,box(sx,sy,sz,mat),x,y,z); m.rotation.x=rx; return m; };
  const GL = (x,y,z,sx,sy,sz,rx=0) => { const m=P(x,y,z,sx,sy,sz,glass,rx); m.userData.nosh=true; return m; };
  P(0,.34,0,1.7,.08,4.2,blk);
  P(-.79,.62,0,.08,.52,4.2);
  P(.79,.62,1.3,.08,.52,1.6); P(.79,.62,-1.3,.08,.52,1.6); P(.79,.43,0,.08,.14,1);
  P(0,.62,2.05,1.7,.55,.1); P(0,.62,-2.05,1.7,.55,.1);
  P(0,.9,1.3,1.7,.07,1.55); P(0,.92,-1.6,1.7,.07,.9);
  P(0,.42,2.14,1.8,.18,.12,chrome); P(0,.42,-2.14,1.8,.18,.12,chrome);
  P(0,.72,2.11,.9,.22,.03,blk);
  [-1,1].forEach(sx => {
    P(sx*.78,1.3,.72,.07,.9,.07,paint,-.4); P(sx*.8,1.28,-.55,.07,.8,.08);
    P(sx*.78,1.3,-1.08,.07,.9,.07,paint,.3); P(sx*.92,1.05,.45,.1,.1,.12);
  });
  P(0,1.72,-.15,1.6,.07,1.9); P(.8,1.28,.62,.06,.8,.12);
  GL(0,1.3,.76,1.5,.8,.03,-.4); GL(0,1.3,-1.1,1.5,.75,.03,.3);
  GL(-.8,1.28,.05,.03,.76,1.1); GL(-.8,1.28,-.8,.03,.76,.4); GL(.8,1.28,-.8,.03,.76,.4);
  [-1,1].forEach(sx => {
    P(sx*.42,.6,-.1,.55,.14,.55,seatM); P(sx*.42,1,-.38,.55,.7,.12,seatM,-.12);
    P(sx*.42,1.45,-.43,.3,.18,.1,seatM,-.12);
  });
  P(0,.6,-.78,1.55,.14,.5,seatM); P(0,1,-1.02,1.55,.7,.1,seatM,-.05);
  P(0,.97,.62,1.55,.24,.42,dash); P(0,.39,-.1,1.5,.01,2,blk);
  put(inner,tor(.17,.018,blk,-1.05,20),.42,1.08,.42);
  [-1,1].forEach(sx => { put(inner,sph(.14,lamp,1,.8,.5),sx*.6,.74,2.08); put(inner,box(.22,.16,.04,tail),sx*.65,.78,-2.1); });
  const plate = new THREE.MeshStandardMaterial({ roughness:.5, map:canvasTex(256,(g,S) => {
    g.fillStyle='#f4f0e0'; g.fillRect(0,0,S,S); g.fillStyle='#1d4ea0'; g.fillRect(0,0,S,S*.1);
    g.fillStyle='#111'; g.font='bold 66px sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText('MH 01 AB',S/2,S*.38); g.fillText('4521',S/2,S*.76);
  },[1,1]) });
  put(inner,box(.5,.14,.02,plate),0,.5,2.16); put(inner,box(.5,.14,.02,plate),0,.55,-2.16);
  const door=grp(inner,.83,0,.5);
  const D=(x,y,z,sx,sy,sz,mat=paint)=>put(door,box(sx,sy,sz,mat),x,y,z);
  D(0,.63,-.5,.07,.56,.98); D(0,1.69,-.5,.07,.05,.98); D(0,1.27,-.02,.07,.85,.05); D(0,1.27,-.97,.07,.85,.05);
  const dg=D(0,1.27,-.5,.03,.78,.9,glass); dg.userData.nosh=true;
  D(.055,.88,-.85,.03,.03,.16,chrome); D(.12,1.02,-.08,.1,.1,.06);
  const wheels=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz]) => {
    const steer=grp(inner,sx*.84,.33,sz*1.3),spin=grp(steer);
    put(spin,cyl(.33,.33,.22,tireM,20)).rotation.z=Math.PI/2;
    put(spin,cyl(.21,.21,.23,chrome,18)).rotation.z=Math.PI/2;
    put(spin,cyl(.07,.07,.25,blk,10)).rotation.z=Math.PI/2;
    for(let i=0;i<5;i++) put(spin,box(.236,.04,.4,blk)).rotation.x=i*Math.PI/5;
    bake(spin); wheels.push({steer,spin,front:sz>0});
  });
  bake(inner); bake(door);
  inner.traverse(o => { if(o.isMesh){o.castShadow=!o.userData.nosh;o.receiveShadow=!o.userData.nosh;} });
  return {root,inner,door,wheels,lamp,tail};
}
window.MumbaiCharacters = Object.freeze({ CHARS, build:buildHuman, buildCar, pose, update:updateActor, syncEquipment });
})();
