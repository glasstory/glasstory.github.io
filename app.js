(function () {
  const C = window.CONFIG, D = [{ id: 'REF', name: 'Your own reference', theme: 'Your reference', video: 'made to match your custom design', ref: true }, ...window.DESIGNS];
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = id => `img/${id}.jpg`;
  const INV = 'Invitations', isInv = it => it && it.use === 'invite';
  const THEMES = [INV, ...new Set(D.map(d => d.theme).filter(t => t !== INV))];
  const STYLES = ['Roast & Stories', 'Heartfelt', 'Memory Lane', 'Superlatives', 'Family & Elders', 'My own labels'];
  const PARTS = ['Layout', 'Colours', 'Fonts', 'Photo frame', 'Background', 'Borders & details'];
  const STATUSES = ['New', 'Advance paid', 'Content in', 'Proofs sent', 'Approved', 'Cutting', 'Printing', 'Packed', 'Dispatched', 'Delivered', 'Cancelled'];
  const sizeOf = it => C.sizes.find(z => z.id === it.size) || C.sizes[0];
  // short code that changes if the total changes; shown in WhatsApp and on the orders page
  const checkCode = (id, total) => { let h = 5381; for (const ch of id + '|' + Math.round(total)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(36).toUpperCase().slice(-4).padStart(4, '0'); };
  const QRN = { none: 'No QR', voice: 'QR Voice (photo slideshow + your voice note)', mission: 'QR Mission (scripted video + quiz)' };

  // ---------- storage ----------
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let cart = load('gs_cart', []);
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(x => x && typeof x === 'object' && D.some(d => d.id === x.design) && parseInt(x.qty, 10) >= 1).map(x => ({ ...x, qty: Math.min(500, parseInt(x.qty, 10)), addons: x.addons || {}, mix: Array.isArray(x.mix) ? x.mix : [] }));
  const setCart = c => { cart = c; save('gs_cart', c); $('#cartcount').textContent = cart.length; };

  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); setTimeout(() => e.classList.remove('show'), 2200); }


  // ---------- colour palettes + live preview ----------
  const PAL = [['Emerald & Gold','#0e7c5a','#c9a227'],['Royal Blue & Gold','#1f3fa8','#d4af37'],['Maroon & Gold','#7b1e2b','#c9a227'],['Blush & Rose Gold','#e8a0a8','#b76e79'],['Navy & Silver','#16243d','#9aa3ad'],['Teal & Coral','#0e7c80','#ff6f59'],['Sage & Cream','#8a9a7b','#d9c9a3'],['Lavender & Plum','#a78bca','#5b2a6e'],['Peach & Mint','#f5a97f','#7fcfb0'],['Mustard & Charcoal','#d9a21b','#3a3a3a'],['Rani Pink & Orange','#d81b72','#f28c28'],['Peacock & Magenta','#006d7a','#c2187a'],['Wine & Blush','#5e1a2e','#e7b3b8'],['Forest & Copper','#1f4d36','#b5651d'],['Sky & Lemon','#5aa9e6','#f4d35e'],['Black & Gold','#1a1a1a','#d4af37'],['Terracotta & Sand','#c1582f','#d8b890'],['Purple & Gold','#5a2d91','#d4af37'],['Red & Ivory','#c0202a','#e9dcc0'],['Turquoise & Yellow','#12a8a0','#f2c230'],['Dusty Rose & Grey','#c98b93','#7d8088'],['Olive & Rust','#6b7a2a','#a8421f'],['Ice Blue & Navy','#9cc7e8','#1c2f57'],['Marigold & Fuchsia','#f2a20c','#c4127a'],['Mint & Lilac','#86d1b3','#b49ad8'],['Chocolate & Caramel','#4a2c1a','#c58b4a'],['Coral & Navy','#f26b5b','#1c2f57'],['Bottle Green & Pink','#0f5a43','#ec8fa8'],['Indigo & Saffron','#2c2a7a','#f28c1e'],['Monochrome','#2b2b2b','#8c8c8c']];
  const palLabel = n => PAL[n - 1] ? `Palette ${n} · ${PAL[n - 1][0]}` : '';
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const ycc = ([R, G, B]) => { const Y = .299 * R + .587 * G + .114 * B; return [Y, (B - Y) * .564, (R - Y) * .713]; };
  const ang = (a, b) => { let d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
  const isSkin = ([R, G, B, sh]) => { const mx = Math.max(R, G, B), mn = Math.min(R, G, B), L = (mx + mn) / 510, d = mx - mn; if (!d || sh > .2) return false; const S = d / 255 / (1 - Math.abs(2 * L - 1)); const H = mx === R ? ((G - B) / d * 60 + 360) % 360 : 999; return H >= 8 && H <= 36 && L > .28 && L < .88 && S > .2 && S < .92; };
  // roles for each colour cluster of a design: 'a' main hue, 'b' second hue, 'n' neutral, 'k' keep
  function roles(id) {
    const base = (window.DCOL || {})[id] || []; let A = null;
    const far = a => base.every(c => isSkin(c) || Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) > 48);
    const cl = base.concat([[255, 219, 172], [236, 181, 143], [224, 172, 105], [198, 134, 66], [226, 140, 70], [172, 96, 42], [141, 85, 36], [92, 56, 30], [48, 32, 24]].filter(far).map(a => [...a, 0, 1]));
    return cl.map(c => { const [Y, cb, cr] = ycc(c), mag = Math.hypot(cb, cr), h = Math.atan2(cr, cb);
      if (c[4] || isSkin(c)) return { c, Y, mag, h, role: 'k' };
      if (mag < 11) return { c, Y, mag, h, role: 'n' };
      if (A == null) A = h; return { c, Y, mag, h, role: ang(h, A) < .75 ? 'a' : 'b' }; });
  }
  function palGroups(id) {
    const main = roles(id).find(x => x.role === 'a'), all = PAL.map((p, i) => i + 1);
    if (!main) return [['Colour palettes', all]];
    const sorted = all.slice().sort((x, y) => { const hx = ycc(hex(PAL[x - 1][1])), hy = ycc(hex(PAL[y - 1][1])); return ang(Math.atan2(hx[2], hx[1]), main.h) - ang(Math.atan2(hy[2], hy[1]), main.h); });
    return [['Matches this design', sorted.slice(0, 15).sort((a, b) => a - b)], ['Contrast', sorted.slice(15).sort((a, b) => a - b)]];
  }
  // returns f(R,G,B) -> [r,g,b] for design id in palette n (same maths for pixels and for CSS colours)
  function mapper(id, n) {
    const rl = roles(id), nocol = !rl.some(x => x.role === 'a'), pa = ycc(hex(PAL[n - 1][1])), pb = ycc(hex(PAL[n - 1][2]));
    const T = rl.map((x, i) => {
      if (x.role === 'k') return [1, 0, 0, 1, 0, 0];
      const p = x.role === 'b' ? pb : pa, pm = Math.hypot(p[1], p[2]), ph = Math.atan2(p[2], p[1]);
      if (x.role === 'n') { const k = (nocol && i > 0 ? .55 : .12) * Math.min(1, x.Y / 60, (255 - x.Y) / 60); return [1, 0, 0, 1, p[1] * k, p[2] * k]; }
      const sc = Math.min(3, (.4 * x.mag + .6 * pm) / x.mag), d = ph - x.h, co = Math.cos(d) * sc, si = Math.sin(d) * sc; return [co, -si, si, co, 0, 0]; });
    const K = rl.length, inv = 1 / (2 * 34 * 34), o = [0, 0, 0];
    return (R, G, B) => {
      const Y = .299 * R + .587 * G + .114 * B, cb = (B - Y) * .564, cr = (R - Y) * .713;
      let ws = 0, ob = 0, or = 0;
      for (let k = 0; k < K; k++) { const c = rl[k].c, dr = R - c[0], dg = G - c[1], db = B - c[2], w = Math.exp(-(dr * dr + dg * dg + db * db) * inv) + 1e-6, t = T[k]; ws += w; ob += w * (t[0] * cb + t[1] * cr + t[4]); or += w * (t[2] * cb + t[3] * cr + t[5]); }
      ob /= ws; or /= ws;
      const r = 1.403 * or, g = -.344 * ob - .714 * or, bl = 1.773 * ob; let sc = 1;
      if (Y + r > 255) sc = Math.min(sc, (255 - Y) / r); else if (Y + r < 0) sc = Math.min(sc, -Y / r);
      if (Y + g > 255) sc = Math.min(sc, (255 - Y) / g); else if (Y + g < 0) sc = Math.min(sc, -Y / g);
      if (Y + bl > 255) sc = Math.min(sc, (255 - Y) / bl); else if (Y + bl < 0) sc = Math.min(sc, -Y / bl);
      o[0] = Y + r * sc; o[1] = Y + g * sc; o[2] = Y + bl * sc; return o;
    };
  }
  const pxCache = {};
  function recolour(id, n) {
    return new Promise(done => {
      const go = src => {
        if (!n || !PAL[n - 1]) return done(img(id));
        const mp = mapper(id, n), out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height), D = out.data;
        for (let i = 0; i < D.length; i += 4) { const v = mp(D[i], D[i + 1], D[i + 2]); D[i] = v[0]; D[i + 1] = v[1]; D[i + 2] = v[2]; }
        const c = document.createElement('canvas'); c.width = out.width; c.height = out.height; c.getContext('2d').putImageData(out, 0, 0); done(c.toDataURL('image/jpeg', .88));
      };
      if (pxCache[id]) return go(pxCache[id]);
      const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); pxCache[id] = x.getImageData(0, 0, c.width, c.height); go(pxCache[id]); } catch (e) { done(img(id)); } };
      im.onerror = () => done(img(id)); im.src = img(id);
    });
  }

  // ---------- live card: real layout with the typed name and chosen colours ----------
  const CPROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'boxShadow', 'textShadow', 'outlineColor', 'textDecorationColor', 'fill', 'stroke'];
  function livePaint(doc, id, n) {
    if (!doc || !doc.body) return; const mp = n && PAL[n - 1] ? mapper(id, n) : null, win = doc.defaultView;
    doc.body.querySelectorAll('*').forEach(el => {
      if (el.tagName === 'STYLE' || el.tagName === 'IMG' || el.classList.contains('ph') || el.closest('.qr')) return;
      if (!el._o) { const cs = win.getComputedStyle(el); el._o = {}; CPROPS.forEach(p => { const v = cs[p]; if (v && v.indexOf('rgb') >= 0 && !(p === 'backgroundImage' && v.indexOf('url(') >= 0)) el._o[p] = v; }); }
      for (const p in el._o) el.style[p] = mp ? el._o[p].replace(/rgba?\(([^)]+)\)/g, (m, a) => { const q = a.split(/[\s,\/]+/).filter(Boolean).map(parseFloat); if (q.length > 3 && q[3] === 0) return m; const v = mp(q[0], q[1], q[2]); return q.length > 3 ? `rgba(${Math.round(v[0])},${Math.round(v[1])},${Math.round(v[2])},${q[3]})` : `rgb(${Math.round(v[0])},${Math.round(v[1])},${Math.round(v[2])})`; }) : el._o[p];
    });
    const pg = doc.querySelector('.page'); if (pg) doc.body.style.background = win.getComputedStyle(pg).backgroundColor;
  }
  function liveName(doc, id, who) {
    const nm = (window.DNAME || {})[id]; if (!doc || !doc.body || !nm) return false;
    let first = '', last = '', nick = '';
    const one = String(who || '').split(/[,;&\n]| and /i)[0].trim().slice(0, 60), q = one.match(/["“'‘]([^"”'’]{1,16})["”'’]/);
    if (q) nick = q[1].trim(); const parts = one.replace(/["“'‘][^"”'’]*["”'’]/, ' ').replace(/[^\p{L}\p{M}.\- ]/gu, '').trim().split(/\s+/).filter(Boolean);
    first = (parts[0] || '').slice(0, 20); last = parts.slice(1).join(' ').slice(0, 22);
    const escR = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), like = (src, t) => src === src.toUpperCase() && /[A-Z]/.test(src) ? t.toUpperCase() : src === src.toLowerCase() ? t.toLowerCase() : t;
    const re = new RegExp(`(^|[^A-Za-z])(${escR(nm[0])})((?:\\s+["“][^"”]*["”])?)${nm[1] ? `(\\s+${escR(nm[1])})?` : '()'}(?![A-Za-z])`, 'gi');
    const reNick = nm[2] ? new RegExp(`(["“])${escR(nm[2])}(["”])`, 'gi') : null;
    const win = doc.defaultView, blockOf = n => { let e = n.parentElement; while (e && e !== doc.body && win.getComputedStyle(e).display.indexOf('inline') === 0) e = e.parentElement; return e; };
    if (!doc._fit) { // remember how every name-carrying block looked with the sample name
      doc._fit = []; doc._fitS = []; const pw0 = (doc.querySelector('.page') || doc.body).getBoundingClientRect().width; const w0 = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT); let t0;
      while ((t0 = w0.nextNode())) { if (t0.parentNode.tagName === 'STYLE') continue; re.lastIndex = 0; if (!re.test(t0.nodeValue) && !(reNick && (reNick.lastIndex = 0, reNick.test(t0.nodeValue)))) continue;
        const sv = t0.parentElement && t0.parentElement.closest('text'); if (sv) { if (!sv._f0) { sv._f0 = parseFloat(sv.getAttribute('font-size')) || parseFloat(win.getComputedStyle(sv).fontSize); try { sv._l0 = sv.getComputedTextLength(); } catch (x) { sv._l0 = 0; } doc._fitS.push(sv); } continue; }
        const e = blockOf(t0); if (!e || e === doc.body || e._fit) continue; const b = e.getBoundingClientRect();
        let lim = pw0 - Math.max(8, Math.min(b.left, 60));
        doc.querySelectorAll('.page .a, .page .ph, .page img').forEach(o => { if (o === e || o.contains(e) || e.contains(o)) return; const q = o.getBoundingClientRect(); if (q.width && q.left >= b.right - 1 && q.top < b.bottom && q.bottom > b.top) lim = Math.min(lim, q.left - 4); });
        const ext = x => { const g = doc.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect(); }, t0r = ext(e); let lo = 34, hi = pw0 - 34, bw = pw0;
        doc.querySelectorAll('.page .a').forEach(o => { if (o === e || e.contains(o)) return; const q = o.getBoundingClientRect(); if (q.width < bw - 1 && q.width >= t0r.width && q.left <= t0r.left + 1 && q.right >= t0r.right - 1 && q.top <= t0r.top + 2 && q.bottom >= t0r.bottom - 2) { bw = q.width; lo = q.left + q.width * .03; hi = q.right - q.width * .03; } });
        e._ext = ext; e._lo = Math.min(lo, t0r.left); e._hi = Math.max(hi, t0r.right);
        e._fit = { h: b.height, r: Math.max(b.right, lim), sw: Math.max(0, e.scrollWidth - e.clientWidth), els: [e, ...e.querySelectorAll('*')].map(x => [x, x.style.fontSize, parseFloat(win.getComputedStyle(x).fontSize)]) }; doc._fit.push(e); }
      re.lastIndex = 0;
    }
    const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) {
      if (t.parentNode && t.parentNode.tagName === 'STYLE') continue;
      if (t._o == null) t._o = t.nodeValue; let v = t._o;
      if (first) {
        v = v.replace(re, (m, pre, f, nk, l) => pre + like(f, first) + (nk && nick ? nk.replace(/(["“])[^"”]*(["”])/, (x, a, b) => a + like(nk.replace(/[\s"“”]/g, ''), nick) + b) : nk) + (l ? (last ? ' ' + like(l.trim(), last) : '') : ''));
        if (reNick && nick) v = v.replace(reNick, (m, a, b) => a + like(nm[2], nick) + b);
      }
      if (t.nodeValue !== v) t.nodeValue = v;
    }
    // shrink any block that grew: same number of lines as the sample, never past the card edge
    const pw = (doc.querySelector('.page') || doc.body).getBoundingClientRect().width;
    doc._fitS.forEach(sv => { sv.setAttribute('font-size', sv._f0); if (!sv._l0) return; let l = 0; try { l = sv.getComputedTextLength(); } catch (x) {} if (l > sv._l0 * 1.5) sv.setAttribute('font-size', (sv._f0 * sv._l0 * 1.5 / l).toFixed(2)); });
    doc._fit.forEach(e => { const m = e._fit; m.els.forEach(x => { x[0].style.fontSize = x[1]; });
      let k = 1; for (let i = 0; i < 60; i++) { const b = e.getBoundingClientRect(); const x = e._ext(e); if (b.height <= m.h + 1.5 && b.right <= m.r + .5 && x.left >= e._lo - .5 && x.right <= e._hi + .5 && e.scrollWidth - e.clientWidth <= m.sw + 1) break; k *= .95; if (k < .3) break; m.els.forEach(x => { x[0].style.fontSize = (x[2] * k).toFixed(2) + 'px'; }); } });
    return true;
  }
  function liveCard(box, id, onready) {
    const fr = document.createElement('iframe'); fr.title = 'Live card preview'; fr.setAttribute('scrolling', 'no'); fr.tabIndex = -1;
    const fit = () => { const w = box.clientWidth; if (w) fr.style.transform = `scale(${w / 794})`; };
    fetch(`cards/${id}.html`).then(r => { if (!r.ok) throw 0; return r.text(); }).then(html => {
      if (!box.isConnected) return;
      fr.onload = () => { const doc = fr.contentDocument; if (!doc || !doc.querySelector('.page')) return; fit();
        const show = () => { if (!box.isConnected) return; onready(doc); box.classList.add('on'); };
        (doc.fonts && doc.fonts.ready ? Promise.race([doc.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(show, show); };
      fr.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><base href="${new URL('cards/', location.href.split('#')[0]).href}"><link rel="stylesheet" href="card.css"></head><body>${html}</body></html>`;
      box.appendChild(fr); if (window.ResizeObserver) new ResizeObserver(fit).observe(box); else window.addEventListener('resize', fit);
    }).catch(() => {});
  }
  const surprise = () => { const ds = window.DESIGNS, d = ds[Math.floor(Math.random() * ds.length)]; location.hash = `#design-${d.id}.p${1 + Math.floor(Math.random() * PAL.length)}`; };

  // ---------- pricing ----------
  const tierText = () => C.priceTiers.slice().reverse().map((t, i, arr) => `${arr[i + 1] ? t.from + '–' + (arr[i + 1].from - 1) : t.from + '+'} card${t.from === 1 && arr[i + 1] && arr[i + 1].from === 2 ? '' : 's'}: ${rs(t.price)} each`).join(' · ');
  const grpText = () => C.volumeDiscounts[0] ? ` · ${C.volumeDiscounts[0].from}+ cards: ${C.volumeDiscounts[0].pct}% off the whole order` : '';
  const cartQty = (skip) => cart.reduce((s, x, i) => s + (i === skip ? 0 : (+x.qty || 0)), 0);
  function linePrice(it, orderQty) {
    const fin = C.finishes.find(f => f.id === it.finish) || C.finishes[0];
    const q = orderQty || it.qty, tier = C.priceTiers.find(t => q >= t.from) || C.priceTiers[C.priceTiers.length - 1];
    const perCard = tier.price + (C.qr[it.qr] || 0) + fin.price + sizeOf(it).price;
    const cards = perCard * it.qty;
    const vd = C.volumeDiscounts.find(v => (orderQty || it.qty) >= v.from);
    const addons = C.addons.reduce((s, a) => s + (it.addons?.[a.id] || 0) * a.price, 0);
    const mix = it.design === 'REF' ? C.refFee : (it.mix?.length ? C.mixFee : 0);
    const disc = vd ? Math.round((cards + addons + mix) * vd.pct / 100) : 0;
    return { perCard, cards, disc, discPct: vd?.pct || 0, addons, mix, total: cards - disc + addons + mix };
  }
  const qrList = items => ['voice', 'mission'].filter(k => items.some(i => i.qr === k)).map(k => ({ name: QRN[k] + ' (whole order)', price: C.qr[k] }));
  const qrSum = items => qrList(items).reduce((s, x) => s + x.price, 0);
  const qrRows = (items, cls) => qrList(items).map(x => `<${cls === 'tr' ? 'tr><td' : 'div class="row"><span'}>${esc(x.name)}</${cls === 'tr' ? 'td><td' : 'span><span'}>${rs(x.price)}</${cls === 'tr' ? 'td></tr' : 'span></div'}>`).join('');
  const grpRow = items => { const q = items.reduce((s, x) => s + (+x.qty || 0), 0), d = items.reduce((s, it) => s + linePrice(it, q).disc, 0), v0 = C.volumeDiscounts[0]; return d ? `<div class="row" style="color:#0e7c80"><span>Includes ${v0.pct}% group discount (${v0.from}+ cards)</span><span>− ${rs(d)}</span></div>` : (v0 ? `<div class="row muted" style="font-size:13px"><span>${v0.from - q} more card${v0.from - q === 1 ? '' : 's'} for ${v0.pct}% off the whole order</span><span></span></div>` : ''); };
  const cartTotal = () => { const q = cartQty(); return cart.reduce((s, it) => s + linePrice(it, q).total, 0); };

  // ---------- views ----------
  function home() {
    const feat = ['006', '013', '026', '031', '042', '066', '088', '095'];
    const picks = ['006', '202', '026', '205', '066', '208', '013', '110', '031', '159', '088', '135', '042', '180', '095'].map(id => D.find(d => d.id === id)).filter(Boolean);
    app.innerHTML = `
    <div class="wrap">
      <div class="hero">
        <div class="htxt">
          <div class="kick">Personalised glass keepsakes · ${esc(C.city)}</div>
          <h1>Gifts and invites,<br>printed on glass.</h1>
          <p class="lead">${esc(C.tagline)} Personalised glass cards for any occasion. Give one as a gift, with their own stories and photo, or send one as an invite no one will throw away. Made to order, with an optional QR video.</p>
        </div>
        <div class="swwrap">
          <div class="swipe" id="sw">${[0, 1, 2].map(() => picks.map(d => `<a class="swc" href="#design-${d.id}"><img src="${img(d.id)}" alt="${esc(d.name)}" draggable="false"><span>${d.id} · ${esc(d.name)}</span></a>`).join('')).join('')}</div>
          <p class="swhint">Swipe to see more · Tap a card to open it</p>
        </div>
        <div class="hact">
          <div class="btnrow"><a class="btn" href="#designs">See all 200+ designs</a><a class="btn ghost" href="#how">How it works</a></div>
          <p class="muted mt">${tierText()}${grpText()} · ${C.bulkFrom}+ cards: special bulk price</p>
        </div>
      </div>
    </div>
    <section class="alive"><div class="wrap"><div class="alivegrid">
      <div class="atxt">
        <div class="kick">See it before you order</div>
        <h2>Type a name. Pick your colours. Watch the card change.</h2>
        <p class="lead">Open any design, type your friend's name and tap through 30 colour palettes. The card updates in front of you.</p>
        <div class="btnrow mt"><a class="btn" href="#design-001">Try it on a design</a><button type="button" class="btn ghost" id="sup0">Surprise me</button></div>
      </div>
      <div class="reelbox"><video id="herov" src="media/hero.mp4" poster="media/hero.jpg" muted loop playsinline preload="none"></video></div>
      <div class="scanbox">
        <div id="scanqr" class="only-d"></div>
        <div><b>The card can talk</b>
          <p class="muted only-d">Scan this with your phone camera. Answer three questions and the mission video opens, just as your friend would see it.</p>
          <p class="muted only-m">Every card can carry a QR. Answer three questions and the mission video opens, just as your friend would see it.</p>
          <a class="btn dark mt" href="#m-01">▶ Try a sample QR Mission</a></div>
      </div>
    </div></div></section>
    <section><div class="wrap">
      <div class="kick">QR Mission</div>
      <h2>They scan. They answer. Then it plays.</h2>
      <p class="muted" style="max-width:620px">The QR on the card opens a short quiz only your friend can answer. Get through it and their own mission video opens. Tap one to try it.</p>
      <div class="mrow mt">${[...MS.filter(x => x.set !== 2).slice(0, 1), ...MS.filter(x => x.set === 2), ...MS.filter(x => x.set !== 2).slice(1)].map(mtile).join('')}</div>
      <p class="muted mt" style="font-size:14px;max-width:620px">These are samples. Your mission video is made in the style of whichever card design you choose, any of the 200+, or a new one made for you.</p>
      <p class="mt"><a class="btn ghost" href="#missions">See all sample missions</a></p>
    </div></section>
    <section><div class="wrap">
      <h2>How it works</h2>
      <div class="howrow"><img src="media/how.webp" alt="How Glasstory works: pick a design, send stories, add a QR voice video, get your glass card on a stand" class="howanim">
      <div class="steps">
        <div class="step"><b>1</b>Pick a design and personalise your order: number of cards, QR video, finish.</div>
        <div class="step"><b>2</b>Place the order and pay a ${C.advancePct}% advance by UPI.</div>
        <div class="step"><b>3</b>Add the stories and photos, or your event details, on your private page.</div>
        <div class="step"><b>4</b>Approve the proofs. We print, pack and deliver.</div>
      </div></div></div>
    </div></section>
    <section><div class="wrap">
      <h2>Why ${esc(C.brand)}</h2>
      <div class="why">
        <div><b>Glassmakers, not a print shop</b>From a Bangalore glass family in the trade since 1987. We cut, polish and print every piece in-house.</div>
        <div><b>One of a kind, every card</b>Their real stories, inside jokes and photo. For invites, each guest's own name.</div>
        <div><b>The card can talk</b>An optional QR opens a personal video, made in the same design as the card.</div>
        <div><b>200+ designs, or your own idea</b>Mix parts of our designs, or send a screenshot you like and we create an original design inspired by it.</div>
        <div><b>Easy for planners</b>One coordinator per order. Every person's stories, photo or event details go on one private page.</div>
        <div><b>Started as a real gift</b>A groom wanted to invite his boys with something more personal than a hamper. <a href="#about">Read our story</a></div>
      </div>
    </div></section>
    <section><div class="wrap">
      <div class="kick">As a gift</div><h2>For anyone, on any occasion</h2>
      <div class="occ">
        <a href="#gifts">Birthdays &amp; anniversaries<span>Their stories, their photo, one big laugh</span></a>
        <a href="#gifts">Wedding party<span>Groomsmen, bridesmaids, cousins</span></a>
        <a href="#gifts">Parents &amp; elders<span>Respectful, heartfelt, traditional</span></a>
        <a href="#corporate">Teams &amp; clients<span>Farewells, awards, thank-yous</span></a>
      </div>
      <div class="kick" style="margin-top:40px">As an invite</div><h2>For any event you are hosting</h2>
      <div class="occ">
        <a href="#invites">Weddings<span>Save the date, sangeet, ring ceremony</span></a>
        <a href="#invites">Birthdays &amp; anniversaries<span>Milestones and surprise parties</span></a>
        <a href="#invites">Family functions<span>Housewarming, naming, baby shower</span></a>
        <a href="#invites">Business events<span>Openings, launches, previews</span></a>
      </div>
      <p class="mt btnrow"><a class="btn" href="#invites">See invitation designs</a><a class="btn ghost" href="#gifts">Gift ideas</a></p>
    </div></section>
    <section><div class="wrap">
      <h2>Popular designs</h2>
      ${ILL()}
      <div class="grid">${feat.map(id => dcard(D.find(d => d.id === id))).join('')}</div>
      <p class="mt"><a class="btn dark" href="#designs">See all designs</a> <a class="btn ghost" href="#design-REF">Send us your reference</a></p>
    </div></section>
    <section><div class="wrap"><div class="band">
      <div><h2>Add a video they'll replay</h2><p>Each card can carry a QR that opens a personal video, made in the same design as the card.</p></div>
      <a class="btn" href="#how">See the options</a>
    </div></div></section>
    <section><div class="wrap"><div class="band">
      <div><div class="kick">Also from our plant</div><h2>Printed glass, any size</h2><p>Museum-style placards, clinic walls, menus, signage and wall art. Toughened in our own plant for larger pieces.</p></div>
      <a class="btn" href="#printed-glass">Explore printed glass</a>
    </div></div></section>`;
    $('#sup0').onclick = surprise;
    try { const q = qrcode(0, 'M'); q.addData(`${location.href.split('#')[0]}#m-01`); q.make(); $('#scanqr').innerHTML = q.createImgTag(8, 24, 'Scan to try a sample QR Mission'); } catch (e) {}
    const sw = $('#sw');
    if (sw) {
      const n = picks.length, cards = [...sw.children];
      const mid = () => { const c = sw.scrollLeft + sw.clientWidth / 2; let b = cards[0], bd = 1e9; cards.forEach(x => { const d = Math.abs(x.offsetLeft + x.offsetWidth / 2 - c); if (d < bd) { bd = d; b = x; } }); cards.forEach(x => x.classList.toggle('mid', x === b)); return cards.indexOf(b); };
      const centre = (i, smooth) => { const x = cards[i]; if (x) sw.scrollTo({ left: x.offsetLeft + x.offsetWidth / 2 - sw.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' }); };
      let t, auto, raf;
      const stop = () => { clearInterval(auto); auto = 0; };
      sw.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; mid(); }); clearTimeout(t); t = setTimeout(() => { const i = mid(); if (i < n) centre(i + n); else if (i >= 2 * n) centre(i - n); mid(); }, 140); }, { passive: true });
      ['touchstart', 'pointerdown', 'wheel'].forEach(e => sw.addEventListener(e, stop, { passive: true }));
      requestAnimationFrame(() => { centre(n); mid(); });
      auto = setInterval(() => { if (!document.body.contains(sw)) return stop(); if (document.hidden) return; centre(mid() + 1, true); }, 2800);
    }
    const hv = $('#herov'); if (hv) { const go = () => hv.play().catch(() => {}); if (window.IntersectionObserver) new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { go(); ob.disconnect(); } }, { threshold: .25 }).observe(hv); else go(); }
  }

  const ILL = () => `<div class="illnote"><b>These are sample illustrations.</b> The faces, names and stories shown are made up. On your cards we use the real photos and words you send us.</div>`;
  const SV = new Set(["001", "004", "008", "013", "056", "032", "071", "075", "079", "014", "017", "021", "092", "026", "065", "070", "090", "036", "049", "054", "059", "043", "050", "063", "020", "025", "082", "027", "035", "012"]);
  const dcard = d => `<a class="dcard" href="#design-${d.id}">${SV.has(d.id) ? '<span class="vbadge">▶ Video</span>' : ''}<img loading="lazy" src="${img(d.id)}" alt="${esc(d.name)}">${d.ref ? '' : '<span class="illtag sm">Sample</span>'}<div><b>${d.ref ? '' : d.id + ' · '}${esc(d.name)}</b><small>${esc(d.theme)}</small></div></a>`;

  const TAGS = { '201': 'wedding shaadi', '202': 'wedding marriage invite', '203': 'engagement sagai', '204': 'wedding mehendi party', '205': 'housewarming new home', '206': 'baby shower godh bharai', '207': 'baby naamkaran', '208': 'birthday milestone surprise party', '209': 'anniversary parents 50', '210': 'business launch opening store' };
  const byId = l => l.map(x => D.find(d => d.id === x)).filter(Boolean).map(dcard).join('');
  function invites() {
    app.innerHTML = `<div class="wrap"><section>
      <div class="kick">Glass invitations</div><h2>An invite they keep on the shelf</h2>
      <p class="muted" style="max-width:680px">Each guest's own name on glass, with your event details, on a stand. Made for the people you most want there: family elders, close friends, chief guests, VIP clients.</p>
      <h3 class="mt">Invitation designs</h3>${ILL()}<div class="grid mt">${D.filter(d => d.theme === INV).map(dcard).join('')}</div>
      <div class="stepbox" style="margin-top:28px"><h3>Any event, any design</h3><p>Weddings, engagements, sangeet, birthdays, anniversaries, housewarmings, baby showers, naming ceremonies, festivals, reunions, launches, openings and award nights. You are not limited to these samples: pick any of our 200+ designs and choose "An invitation" when you order. We rewrite it as an invite for your event.</p></div>
      <div class="stepbox"><h3>What you send us</h3><p>The event, hosts, date, time, venue and RSVP details once, and the guest names. You approve every card before we print. An optional QR can open a personal video invite in your own voice.</p><p class="mt"><b>${tierText()}</b>${grpText()}. Keep about five weeks between ordering and handing them out.</p>${bulkLine()}</div>
      <p class="mt btnrow"><a class="btn" href="#designs">Browse all designs</a><a class="btn ghost" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Hi, I want glass invitations for an event.')}" target="_blank" rel="noopener">Ask on WhatsApp</a></p></section></div>`;
  }
  function gifts() {
    const G = [['Birthdays', '181 100 013 188'], ['Anniversaries & couples', '099 026 173 169'], ['Parents, grandparents & elders', '051 174 164 048'], ['Festivals', '060 058 059 165'], ['Groomsmen, bridesmaids & friends', '102 006 178 036'], ['Farewells, awards & thank-yous', '139 031 095 042']];
    app.innerHTML = `<div class="wrap"><section>
      <div class="kick">Glass gifts</div><h2>A gift made only for them</h2>
      <p class="muted" style="max-width:680px">Their name, their photo and your real stories on glass, on a stand. For a birthday, an anniversary, a festival, a farewell, a thank-you, or no reason at all. Start with one card.</p>
      ${ILL()}${G.map(([t, l]) => `<h3 style="margin-top:30px">${esc(t)}</h3><div class="grid mt">${byId(l.split(' '))}</div>`).join('')}
      <p class="muted mt">These are only starting points. Every one of our 200+ designs works for any person and any occasion.</p>
      <p class="mt btnrow"><a class="btn" href="#designs">See all designs</a><a class="btn ghost" href="#invites">Need invites instead?</a></p></section></div>`;
  }

  const bulkWa = n => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(`Hi, I need ${n ? n + ' cards' : 'a bulk order of glass cards'}. Please share your special bulk price.`)}`;
  const bulkNote = n => n >= C.bulkFrom ? `<div class="okbox" style="margin:12px 0"><b>${n} cards? You get a special bulk discount.</b> Message us for your price before you order. <a href="${bulkWa(n)}" target="_blank" rel="noopener">Ask for the bulk price</a></div>` : '';
  const bulkLine = () => `<p class="mt"><b>Bulk orders of ${C.bulkFrom} cards or more get a special discount.</b> <a href="${bulkWa()}" target="_blank" rel="noopener">Ask for the bulk price</a></p>`;

  const slugify = t => t.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function designs(tslug) {
    let theme = THEMES.find(t => slugify(t) === tslug) || 'All', term = '';
    app.innerHTML = `<div class="wrap"><section>
      <h2>Over 200 designs <button type="button" class="btn ghost" id="sup2" style="font-size:14px;padding:8px 14px;vertical-align:middle;margin-left:8px">🎲 Surprise me</button></h2><p class="muted">Every design works as a gift or as an invite, for any occasion, and can be recoloured to match your event. Like parts of two or three designs? Open one and mix in the others. Have something else in mind? Start with "Your own reference".</p>
      ${ILL()}
      <div class="chips" id="chips"></div>
      <input class="search" id="q" placeholder="Search: birthday, cricket, royal, housewarming…">
      <div class="grid mt" id="g"></div></section></div>`;
    const draw = () => {
      $('#chips').innerHTML = ['All', ...THEMES].map(t => `<button class="chip ${t === theme ? 'on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('');
      const list = D.filter(d => (theme === 'All' || d.theme === theme) && (d.name + ' ' + d.theme + ' ' + d.video + ' ' + (TAGS[d.id] || '')).toLowerCase().includes(term));
      $('#g').innerHTML = list.map(dcard).join('') || '<p class="muted">No designs match.</p>';
    };
    $('#chips').onclick = e => { const t = e.target.dataset.t; if (t) { theme = t; draw(); } };
    $('#q').oninput = e => { term = e.target.value.toLowerCase().trim(); draw(); };
    $('#sup2').onclick = surprise;
    draw();
  }

  function stepper(name, val, min) {
    return `<div class="qty" data-q="${name}"><button type="button" data-d="-1">−</button><input inputmode="numeric" name="${name}" value="${val}" data-min="${min}"><button type="button" data-d="1">+</button></div>`;
  }

  function design(rid, editIndex) {
    const [id, urlPal] = String(rid).split('.p');
    const d = D.find(x => x.id === id); if (!d) return notFound();
    const it = editIndex != null ? JSON.parse(JSON.stringify(cart[editIndex])) :
      { design: id, qty: 1, size: C.sizes[0].id, qr: 'none', finish: 'clear', mix: [], parts: {}, changes: '', style: STYLES[0], lang: 'English', colours: '', addons: {}, notes: '', palette: PAL[+urlPal - 1] ? +urlPal : '', use: d.theme === INV ? 'invite' : 'gift' };
    it.use = it.use || 'gift';
    it.mix = it.mix || []; it.parts = it.parts || {}; it.size = it.size || C.sizes[0].id; it.changes = it.changes || '';
    app.innerHTML = `<div class="wrap"><div class="cust">
      <div class="preview"><div class="illwrap"><img src="${img(id)}" alt="${esc(d.name)}"><div class="live" id="live"></div><span class="illtag">Sample illustration</span></div>
        <div class="pvact"><button type="button" class="btn ghost" id="shr">Share this design</button><button type="button" class="btn ghost" id="sup">🎲 Surprise me</button></div>${d.ref ? '' : ILL()}${SV.has(id) ? `<div class="svid"><div class="kick">Sample QR video for this design</div><video src="media/sv/${id}.mp4?v=2" controls playsinline preload="none" poster="${img(id)}"></video><p class="muted" style="font-size:13px">Sample with a demo narrator voice. Your real video uses your own photos and your own voice recording.</p></div>` : ''}<p class="muted mt" style="font-size:14px">${d.ref ? 'Your design is made from scratch, inspired by the screenshot you send us.' : ''}</p></div>
      <form id="f">
        <div class="kick">${d.ref ? 'Custom design' : `Design ${d.id} · ${esc(d.theme)}`}</div>
        <h2>${esc(d.name)}</h2>
        <p class="muted">Matching QR video style: ${esc(d.video.replace(/\.$/, ""))}.</p>
        <div class="field"><span class="flabel">What is this card for?</span><div class="opts">
          <label class="opt"><input type="radio" name="use" value="gift" ${isInv(it) ? '' : 'checked'}>A gift<span class="price">their stories and photo</span></label>
          <label class="opt"><input type="radio" name="use" value="invite" ${isInv(it) ? 'checked' : ''}>An invitation<span class="price">your event details</span></label>
        </div><div class="hint" id="usehint"></div></div>
        <div class="field"><label>${(window.DNAME || {})[id] ? '✨ Type their name and watch the card change' : 'Who is this design for? (names)'}</label><input type="text" name="who" value="${esc(it.who || '')}" placeholder="e.g. Rohan Mehta, or Rohan, Karan, Dev" autocomplete="off"><div class="hint">${(window.DNAME || {})[id] ? 'The preview shows the first name you type. The stories are samples; your card carries your own. For several people, separate names with commas.' : "Helps us match each person's photos and stories to the right design."}</div></div>
        <div class="field"><label>Number of cards in this design</label>${stepper('qty', it.qty, 1)}<div class="hint">Price per card depends on the total cards in your whole order: ${tierText()}${grpText()}. Different design for each person? Add each design with its own number of cards; they all count towards the total.</div></div>
        ${C.sizes.length > 1 ? `<div class="field"><span class="flabel">Card size</span><div class="opts">
          ${C.sizes.map(z => `<label class="opt ${it.size === z.id ? 'on' : ''}"><input type="radio" name="size" value="${z.id}" ${it.size === z.id ? 'checked' : ''}>${esc(z.name)}<span class="price">${z.price ? '+ ' + rs(z.price) + ' / card' : 'included'}</span></label>`).join('')}
        </div><div class="hint">${esc(C.bigSizeNote)}</div></div>` : `<div class="field"><span class="flabel">Card size</span><div class="hint" style="margin:0">${esc(C.sizes[0].name)}. ${esc(C.bigSizeNote.replace('See Printed Glass.', ''))}<a href="#printed-glass">See Printed Glass</a>.</div><input type="hidden" name="size" value="${C.sizes[0].id}"></div>`}
        ${d.ref ? `<div class="field mixbox"><span class="flabel">How it works</span><div class="hint" style="margin:0">1. Place this order. 2. Send your screenshot on WhatsApp with your order number. 3. We send you an original design proof to approve. Custom design: + ${rs(C.refFee)} for this design (covers all its cards).<br><br><b>${esc(C.refNote)}</b></div></div>` : ''}
        <div class="field mixbox" ${d.ref ? 'style="display:none"' : ''}><span class="flabel">Mix designs (optional)</span>
          <div class="hint" style="margin:0 0 10px">Like parts of 2 or 3 designs? Add their numbers and choose which part comes from which. Custom mix: + ${rs(C.mixFee)} for this design (covers all its cards).</div>
          <div class="mixin">
            <div><label>Design 2</label><input type="text" name="mix0" inputmode="numeric" maxlength="3" placeholder="e.g. 055" value="${esc(it.mix[0] || '')}"><img id="mx0" alt=""></div>
            <div><label>Design 3</label><input type="text" name="mix1" inputmode="numeric" maxlength="3" placeholder="optional" value="${esc(it.mix[1] || '')}"><img id="mx1" alt=""></div>
          </div>
          <div id="parts"></div>
        </div>
        <div class="field"><label>${d.ref ? 'Describe your reference (what you like about it)' : 'What would you like done differently? (optional)'}</label><textarea name="changes" placeholder="${d.ref ? 'e.g. the vintage newspaper look, gold borders, big photo in the centre' : 'e.g. use a bigger photo, swap the red for maroon, add our hashtag at the bottom'}">${esc(it.changes)}</textarea></div>
        <div class="field"><span class="flabel">QR video (optional)</span><div class="opts">
          ${Object.keys(C.qr).map(k => `<label class="opt ${it.qr === k ? 'on' : ''}"><input type="radio" name="qr" value="${k}" ${it.qr === k ? 'checked' : ''}>${QRN[k]}<span class="price">${C.qr[k] ? '+ ' + rs(C.qr[k]) + ' / card' : 'no video'}</span></label>`).join('')}
        </div><div class="hint">${esc(C.qrVoiceNote)}</div></div>
        <div class="field"><span class="flabel">Finish</span><div class="opts">
          ${C.finishes.map(f => `<label class="opt ${it.finish === f.id ? 'on' : ''}"><input type="radio" name="finish" value="${f.id}" ${it.finish === f.id ? 'checked' : ''}>${esc(f.name)}<span class="price">${f.price ? '+ ' + rs(f.price) + ' / card' : 'included'}</span></label>`).join('')}
        </div></div>
        <div class="field" id="stylef"><label>Content style</label><select name="style">${STYLES.map(s => `<option ${s === it.style ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <div class="hint">Roast &amp; Stories is funny; Heartfelt is a thank-you; Family &amp; Elders is respectful. You write the words after ordering.</div></div>
        <div class="field"><label>Language</label><select name="lang">${['English', 'Hinglish', 'Hindi', 'Other'].map(s => `<option ${s === it.lang ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        <div class="field"><label>Colours</label><div class="hint" style="margin:0 0 8px">Tap a palette to see this design in those colours. Keep the original, or pick any of 30.</div>
          <div class="swrow"><div class="swthumb illwrap"><img id="swthumb" src="${img(id)}" alt="Live colour preview"><div class="live" id="live2"></div></div><div style="flex:1;min-width:0">
            <div class="swg"><span class="swl">Original</span><div class="sws"><button type="button" class="sw swo ${it.palette ? '' : 'on'}" data-p="0" title="Original colours" aria-label="Original colours">✓</button></div></div>
            ${palGroups(id).map(([name, list]) => `<div class="swg"><span class="swl">${name}</span><div class="sws">${list.map(n => `<button type="button" class="sw ${+it.palette === n ? 'on' : ''}" data-p="${n}" title="${esc(PAL[n - 1][0])}" aria-label="${esc(palLabel(n))}" style="background:linear-gradient(135deg,${PAL[n - 1][1]} 50%,${PAL[n - 1][2]} 50%)"></button>`).join('')}</div></div>`).join('')}
          </div></div>
          <div id="swname" class="swname">${it.palette ? esc(palLabel(+it.palette)) : 'Original colours'}</div>
          <div class="hint">${d.ref ? 'We apply your chosen palette to the design we create from your reference.' : 'The preview is a guide. Your photos keep their natural colours, and you see the exact colours on your proof before we print.'}</div>
          <input type="text" name="colours" value="${esc(it.colours)}" placeholder="Other colour notes (optional), e.g. match our event colours" style="margin-top:8px"></div>
        <div class="field"><span class="flabel">Add-ons</span><div class="opts">
          ${C.addons.map(a => `<div class="addon"><div>${esc(a.name)}<div class="hint">${rs(a.price)} per ${a.unit}</div></div>${stepper('a_' + a.id, it.addons?.[a.id] || 0, 0)}</div>`).join('')}
        </div></div>
        <div class="field"><label>Anything else? (optional)</label><textarea name="notes" placeholder="Names of the group, a hashtag, a special request">${esc(it.notes)}</textarea></div>
        <div class="total" id="tot"></div>
        <button class="btn block mt" type="submit">${editIndex != null ? 'Update cart' : 'Add to cart'}</button>
      </form></div></div>`;

    const f = $('#f');
    f.addEventListener('change', e => { const q = e.target.closest('.qty'); if (q && e.target.tagName === 'INPUT') e.target.value = Math.min(500, Math.max(+e.target.dataset.min || 0, parseInt(e.target.value, 10) || 0)); });
    f.querySelectorAll('textarea').forEach(t => t.maxLength = 500); f.querySelectorAll('input[type=text]').forEach(t => t.maxLength = 200);
    let palSeq = 0;
    const showPal = async n => { const my = ++palSeq; it.palette = n || '';
      f.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', +b.dataset.p === (n || 0))); $('#swname').textContent = n ? palLabel(n) : 'Original colours';
      if (d.ref) return; liveDocs.forEach(x => livePaint(x, id, n)); const url = await recolour(id, n); if (my !== palSeq) return; const big = $('.cust .preview .illwrap img'); if (big) big.src = url; $('#swthumb').src = url; };
    const liveDocs = [];
    if (!d.ref) ['#live', '#live2'].forEach(sel => liveCard($(sel), id, doc => { liveDocs.push(doc); liveName(doc, id, f.who.value); livePaint(doc, id, +it.palette || 0); }));
    f.who.addEventListener('input', () => liveDocs.forEach(x => liveName(x, id, f.who.value)));
    $('#sup').onclick = surprise;
    $('#shr').onclick = async () => { const url = `${location.href.split('#')[0]}#design-${id}${it.palette ? '.p' + it.palette : ''}`, text = `Look at this Glasstory design: ${d.name}`;
      try { if (navigator.share) { await navigator.share({ title: 'Glasstory', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(url); toast('Link copied. Paste it in your group chat.'); } catch (e) { prompt('Copy this link:', url); } };
    f.addEventListener('click', e => { const b = e.target.closest('.sw'); if (b) showPal(+b.dataset.p); });
    if (it.palette) showPal(+it.palette);
    let lastPool = [id, ...it.mix].join(',');
    const read = () => {
      const fd = new FormData(f);
      const clamp = (n, m) => Math.min(500, Math.max(m, parseInt(n || 0, 10) || 0));
      it.qty = clamp(fd.get('qty'), 1); it.qr = fd.get('qr'); it.finish = fd.get('finish'); it.size = fd.get('size');
      const pad = v => { const n = parseInt(String(v || '').trim(), 10); return n >= 1 && n <= window.DESIGNS.length ? String(n).padStart(3, '0') : null; };
      it.mix = [pad(fd.get('mix0')), pad(fd.get('mix1'))].filter(x => x && x !== id).filter((x, i, a) => a.indexOf(x) === i);
      const pool = [id, ...it.mix]; const parts = {};
      PARTS.forEach((p, k) => { const v = fd.get('part_' + p); parts[p] = lastPool === pool.join(',') ? (pool.includes(v) ? v : (pool.includes(it.parts[p]) ? it.parts[p] : id)) : pool[k % pool.length]; });
      it.parts = it.mix.length ? parts : {}; lastPool = pool.join(','); it.changes = (fd.get('changes') || '').trim();
      it.use = fd.get('use') === 'invite' ? 'invite' : 'gift'; it.who = (fd.get('who') || '').trim(); it.style = isInv(it) ? 'Invitation' : fd.get('style'); it.lang = fd.get('lang'); it.colours = fd.get('colours').trim(); it.notes = fd.get('notes').trim();
      it.addons = {}; C.addons.forEach(a => { const v = clamp(fd.get('a_' + a.id), 0); if (v) it.addons[a.id] = v; });
    };
    let partsKey = '';
    const drawParts = () => {
      [0, 1].forEach(k => { const v = f['mix' + k].value.trim(); const n = parseInt(v, 10); const im = $('#mx' + k);
        if (n >= 1 && n <= window.DESIGNS.length) { im.src = img(String(n).padStart(3, '0')); im.style.display = 'block'; } else im.style.display = 'none'; });
      const pool = [id, ...it.mix], key = pool.join(',');
      if (key === partsKey) return; partsKey = key;
      $('#parts').innerHTML = it.mix.length ? `<div class="parts">${PARTS.map(p => `<label><span>${p}</span><select name="part_${p}">${pool.map(x => `<option value="${x}" ${it.parts[p] === x ? 'selected' : ''}>from ${x} · ${esc(D.find(d => d.id === x).name)}</option>`).join('')}</select></label>`).join('')}</div>` : '';
    };
    const draw = () => {
      read(); drawParts(); $('#stylef').style.display = isInv(it) ? 'none' : '';
      $('#usehint').textContent = isInv(it) ? (d.theme === INV ? 'Any event works. You add your own event details and guest names after ordering.' : 'We keep this look and rewrite the card as an invite for your event. You add the event details after ordering.') : (d.theme === INV ? 'We keep this look and rewrite the card with their stories.' : 'Works for any occasion. You add their stories and photo after ordering.');
      f.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.querySelector('input').checked));
      const p = linePrice(it, cartQty(editIndex != null ? +editIndex : -1) + it.qty);
      $('#tot').innerHTML = `
        <div class="row"><span>${it.qty} card${it.qty === 1 ? '' : 's'} × ${rs(p.perCard)}</span><span>${rs(p.cards)}</span></div>
        ${p.disc ? `<div class="row"><span>Group discount ${p.discPct}% (8+ cards)</span><span>− ${rs(p.disc)}</span></div>` : ''}
        ${p.addons ? `<div class="row"><span>Add-ons</span><span>${rs(p.addons)}</span></div>` : ''}
        ${p.mix ? `<div class="row"><span>${d.ref ? 'Custom design from your reference' : 'Custom mix of ' + [id, ...it.mix].join(' + ')}</span><span>${rs(p.mix)}</span></div>` : ''}
        <div class="row big"><span>Total</span><span>${rs(p.total)}</span></div>
        <div class="row muted"><span>${C.advancePct}% advance to start</span><span>${rs(p.total * C.advancePct / 100)}</span></div>
        <div class="row muted"><span>${esc(C.gstNote)}</span><span></span></div>${bulkNote(cartQty(editIndex != null ? +editIndex : -1) + it.qty)}`;
    };
    f.addEventListener('click', e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      const inp = b.parentElement.querySelector('input'); const min = +inp.dataset.min;
      inp.value = Math.max(min, (parseInt(inp.value, 10) || 0) + (+b.dataset.d)); draw();
    });
    f.addEventListener('input', draw); f.addEventListener('change', draw);
    f.addEventListener('submit', e => {
      e.preventDefault(); read();
      const c = [...cart]; if (editIndex != null) c[editIndex] = it; else c.push(it);
      setCart(c); toast(editIndex != null ? 'Cart updated' : 'Added to cart'); location.hash = '#cart';
    });
    draw();
  }

  function itemSummary(it) {
    const fin = C.finishes.find(f => f.id === it.finish) || C.finishes[0];
    const ad = C.addons.filter(a => it.addons?.[a.id]).map(a => `${it.addons[a.id]} × ${a.name}`);
    const mix = it.design === 'REF' ? ['Original design from your reference screenshot (sent on WhatsApp)'] : it.mix?.length ? [`Mix of ${[it.design, ...it.mix].join(' + ')}: ` + PARTS.map(p => `${p} ${it.parts[p] || it.design}`).join(', ')] : [];
    return [isInv(it) ? 'Invitation' : 'Gift', it.who && `For: ${it.who}`, `${it.qty} card${+it.qty === 1 ? '' : 's'}`, sizeOf(it).name, QRN[it.qr], fin.name, ...mix, `${it.style} · ${it.lang}`, it.palette && palLabel(+it.palette), it.colours && `Colours: ${it.colours}`, ...ad, it.changes && `Do differently: ${it.changes}`, it.notes && `Notes: ${it.notes}`].filter(Boolean);
  }

  function cartView() {
    if (!cart.length) { app.innerHTML = `<div class="wrap"><section><h2>Your cart is empty</h2><p class="muted">Pick a design to start.</p><p class="mt"><a class="btn" href="#designs">Browse designs</a></p></section></div>`; return; }
    const t = cartTotal();
    app.innerHTML = `<div class="wrap"><section><h2>Your cart</h2><div class="two"><div>
      ${cart.map((it, i) => { const d = D.find(x => x.id === it.design), p = linePrice(it, cartQty()); return `
        <div class="citem"><img src="${img(it.design)}" alt=""><div><b>${d.id} · ${esc(d.name)}</b><ul>${itemSummary(it).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <div class="mt" style="margin-top:8px"><button class="linkbtn" data-edit="${i}">Edit</button><button class="linkbtn" data-del="${i}">Remove</button></div></div><b>${rs(p.total)}</b></div>`; }).join('')}
      </div><div><div class="total">
        ${grpRow(cart)}
        <div class="row big" style="border:0;margin:0;padding:0"><span>Total</span><span>${rs(t)}</span></div>
        <div class="row muted"><span>${C.advancePct}% advance</span><span>${rs(t * C.advancePct / 100)}</span></div>
        <div class="row muted"><span>${esc(C.gstNote)}</span><span></span></div>
        ${bulkNote(cartQty())}${cartQty() < C.minCards ? `<div class="warn mt">${cartQty()} card${cartQty() === 1 ? '' : 's'} so far. The minimum order is ${C.minCards} cards in total. Add more people or designs to check out.</div><a class="btn ghost block mt" href="#designs">Add another design</a>` : `<a class="btn block mt" href="#checkout">Checkout</a><a class="btn ghost block mt" href="#designs">Add another design</a>`}
        <p class="muted mt" style="font-size:13px">${esc(C.freeDeliveryNote)}</p>
      </div></div></div></section></div>`;
    app.onclick = e => {
      const ed = e.target.dataset.edit, dl = e.target.dataset.del;
      if (ed != null) { app.onclick = null; location.hash = `#edit-${ed}`; }
      if (dl != null) { const c = [...cart]; c.splice(+dl, 1); setCart(c); cartView(); }
    };
  }

  function checkout() {
    if (!cart.length || cartQty() < C.minCards) return cartView();
    const t = cartTotal();
    const needQR = cart.some(i => i.qr === 'mission') ? 'mission' : cart.some(i => i.qr === 'voice') ? 'voice' : 'none';
    const lead = C.leadDays[needQR];
    const saved = load('gs_cust', {});
    app.innerHTML = `<div class="wrap"><section><h2>Checkout</h2><div class="two"><form id="co">
      <div class="field"><label>Your name</label><input type="text" name="name" required value="${esc(saved.name)}"></div>
      <div class="field"><label>Phone (WhatsApp)</label><input type="tel" name="phone" required value="${esc(saved.phone)}" placeholder="10-digit mobile"></div>
      <div class="field"><label>Email (optional)</label><input type="email" name="email" value="${esc(saved.email)}"></div>
      <div class="field"><label>Occasion</label><select name="occasion">${['Wedding', 'Engagement, sangeet or mehendi', 'Birthday', 'Anniversary', 'Housewarming', 'Baby shower or naming ceremony', 'Festival', 'Farewell or retirement', 'Award or thank-you', 'Business launch or opening', 'Just because', 'Other'].map(o => `<option>${o}</option>`).join('')}</select></div>
      <div class="field"><label>Event date, or the day you will give them</label><input type="date" name="event" required></div>
      <div class="field"><label>Date you need the cards in hand</label><input type="date" name="needby" required>${cart.some(isInv) ? '<div class="hint">For invites, leave enough time before the event to hand them out. Two to three weeks works well.</div>' : ''}<div id="lt"></div></div>
      <div class="field"><label>Delivery city / address</label><textarea name="address" required placeholder="Full address, or 'pickup'">${esc(saved.address)}</textarea></div>
      <div class="field"><label>Event planner (optional)</label><input type="text" name="planner"></div>
      <div class="field"><label>GSTIN for invoice (optional)</label><input type="text" name="gstin"></div>
      <label class="check"><input type="checkbox" name="consent" required> Everyone on these cards would be comfortable with their photos and stories being printed and shared on a private link.</label>
      <label class="check"><input type="checkbox" name="terms" required> <span>I understand production starts once all content is received, 3 changes per card are free (₹100 after), the ${C.advancePct}% advance books the slot, and cards are packed carefully but breakage in transit is not replaced or refunded. <a href="#faq">Terms</a></span></label>
      <button class="btn block mt" type="submit">Place order</button>
    </form><div><div class="total">
      ${cart.map(it => { const d = D.find(x => x.id === it.design); return `<div class="row"><span>${d.id} · ${esc(d.name)} × ${it.qty}</span><span>${rs(linePrice(it, cartQty()).total)}</span></div>`; }).join('')}
      ${grpRow(cart)}
      <div class="row big"><span>Total</span><span>${rs(t)}</span></div>
      <div class="row muted"><span>Advance now (${C.advancePct}%)</span><span>${rs(t * C.advancePct / 100)}</span></div>
    </div>${bulkNote(cartQty())}<p class="muted mt" style="font-size:13px">Lead time for this order: about ${lead} days from the day all photos and stories reach us.</p></div></div></section></div>`;
    const co = $('#co');
    co.needby.onchange = () => {
      const days = Math.round((new Date(co.needby.value) - new Date()) / 864e5);
      $('#lt').innerHTML = !co.needby.value ? '' : days < 0 ? `<div class="warn">That date has already passed. Please pick a future date.</div>` : days < lead ? `<div class="warn">That's ${days} day${days === 1 ? '' : 's'} away. This order needs about ${lead} days after we receive all content. Message us before ordering and we'll tell you if a rush slot is free.</div>` : '';
    };
    let sent = false;
    co.querySelectorAll('textarea').forEach(t => t.maxLength = 400); co.querySelectorAll('input[type=text]').forEach(t => t.maxLength = 120);
    { const td = new Date(Date.now() + 19800000).toISOString().slice(0, 10); co.event.min = td; co.needby.min = td; }
    co.onsubmit = e => {
      e.preventDefault();
      if (sent) return;
      const fd = Object.fromEntries(new FormData(co));
      const ph = String(fd.phone || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
      if (!/^[6-9]\d{9}$/.test(ph)) { toast('Please enter a valid 10-digit mobile number'); co.phone.focus(); return; }
      fd.phone = ph;
      if (!String(fd.name || '').trim() || !String(fd.address || '').trim()) { toast('Please fill in your name and address'); return; }
      if (fd.needby && fd.event && fd.needby > fd.event) { toast('The date you need the cards should be on or before the event date'); co.needby.focus(); return; }
      sent = true;
      save('gs_cust', { name: fd.name, phone: fd.phone, email: fd.email, address: fd.address });
      const dt = new Date(), id = 'GS-' + dt.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const order = { id, at: dt.toISOString(), customer: fd, items: cart.map(x => { if (!x.palette) return x; const y = { ...x, colours: [palLabel(+x.palette), x.colours].filter(Boolean).join(' · ') }; delete y.palette; return y; }), total: Math.round(t), advance: Math.round(Math.round(t) * C.advancePct / 100) };
      order.ckey = [...crypto.getRandomValues(new Uint8Array(10))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); order.check = checkCode(id, t); order.text = waText(order);
      let orders = load('gs_orders', []); if (!Array.isArray(orders)) orders = []; orders = orders.slice(-30); orders.push(order); save('gs_orders', orders);
      if (C.sheetWebhook) { try { fetch(C.sheetWebhook, { method: 'POST', mode: 'no-cors', body: JSON.stringify(order) }); } catch (err) {} }
      setCart([]); location.hash = '#done-' + id;
    };
  }

  function waText(o) {
    const c = o.customer, L = [];
    L.push(`New order ${o.id}`, `${c.name} · ${c.phone}${c.email ? ' · ' + c.email : ''}`, `Occasion: ${c.occasion}`, `Event: ${c.event} · Need by: ${c.needby}`, `Delivery: ${c.address}`);
    if (c.planner) L.push(`Planner: ${c.planner}`); if (c.gstin) L.push(`GSTIN: ${c.gstin}`);
    L.push('');
    o.items.forEach((it, i) => { const d = D.find(x => x.id === it.design); L.push(`${i + 1}. Design ${d.id} ${d.name}: ${rs(linePrice(it, o.items.reduce((s, x) => s + (+x.qty || 0), 0)).total)}`); itemSummary(it).forEach(s => L.push('   - ' + s)); });
    { const q = o.items.reduce((s, x) => s + (+x.qty || 0), 0), d = o.items.reduce((s, it) => s + linePrice(it, q).disc, 0); if (d) L.push(`Includes group discount: − ${rs(d)}`); }
    L.push('', `Total ${rs(o.total)} · Advance ${rs(o.advance)}`, `Check code: ${checkCode(o.id, o.total)}`, 'I will pay the advance by UPI and send the screenshot here.');
    if (o.ckey) L.push('', `My page for photos and stories: ${contentUrl(o.id, o.ckey)}`);
    return L.join('\n');
  }

  function done(id) {
    const _os = load('gs_orders', []); const o = (Array.isArray(_os) ? _os : []).find(x => x && x.id === id);
    if (!o) return notFound();
    const upi = `upi://pay?pa=${encodeURIComponent(C.upiId)}&pn=${encodeURIComponent(C.upiName)}&am=${o.advance}&cu=INR&tn=${encodeURIComponent(o.id)}`;
    const wa = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(waText(o))}`;
    app.innerHTML = `<div class="wrap"><section style="max-width:760px">
      <div class="okbox">Order <b>${esc(o.id)}</b> is ready. Three quick steps to confirm it.</div>
      ${o.items.some(x => x.design === 'REF') ? `<div class="stepbox"><h3>Send your reference screenshot</h3><p class="muted">Tap below and attach your screenshot in WhatsApp. We create an original design inspired by its feel, without copying anyone else's artwork, logos, characters or brand names.</p><p class="mt"><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Reference screenshot for order ' + o.id + ' (attached)')}">Send screenshot on WhatsApp</a></p></div>` : ''}
      <div class="stepbox"><h3>Your quote</h3><p class="muted">Your chosen designs, choices and full price, as a PDF to keep or share.</p><p class="mt"><a class="btn ghost" href="#quote-${esc(o.id)}">Download quote (PDF)</a></p></div>
      <div class="stepbox"><h3>1 · Send the order on WhatsApp</h3><p class="muted">This sends us your full order. Nothing is booked until we receive it.</p><p class="mt"><a class="btn wa" href="${wa}" target="_blank" rel="noopener">Send order on WhatsApp</a></p></div>
      <div class="stepbox"><h3>2 · Pay the ${C.advancePct}% advance: ${rs(o.advance)}</h3>
        <div class="pay mt"><div id="qr"></div><div><p>Scan with any UPI app, or tap below on your phone.</p><p class="mt"><b>UPI ID:</b> ${esc(C.upiId)}<br><b>Amount:</b> ${rs(o.advance)}<br><b>Note:</b> ${esc(o.id)}</p><p class="mt"><a class="btn dark" href="${upi}">Pay with UPI app</a></p><p class="muted mt" style="font-size:13px">Send the payment screenshot on the same WhatsApp chat. Your slot is confirmed once we see it.</p></div></div></div>
      <div class="stepbox"><h3>3 · Add your photos and stories</h3><p class="muted">One private page for this order, with a section for each card. ${o.items.some(isInv) ? 'Add the event details and guest names for your invites. ' : ''}Type the stories, add the photos and record any voice notes there. It saves as you go, and the same link is in your WhatsApp message. Your delivery time starts when everything is in.</p><p class="mt"><a class="btn" href="${o.ckey ? '#content-' + esc(o.id) + '.' + esc(o.ckey) : esc(C.contentFormUrl)}">Add photos and stories</a></p></div>
    </section></div>`;
    try { const q = qrcode(0, 'M'); q.addData(upi); q.make(); $('#qr').innerHTML = q.createImgTag(5, 8, 'UPI QR'); } catch (e) { $('#qr').textContent = ''; }
  }

  function videos() {
    app.innerHTML = `<div class="wrap"><section>
      <div class="band" style="margin-bottom:28px"><div><div class="kick">New · QR Mission</div><h2>They scan. They answer. Then it plays.</h2><p>Sample missions with a quiz before the video. Yours is made to match the card you choose.</p></div><a class="btn" href="#missions">Try the missions</a></div>
      <h2>Sample QR videos</h2><p class="muted">Every card can come with a QR code that opens a short video, made in the same design as the card. Here are 30 samples across our themes, with a demo narrator voice so you can hear the idea. Real videos use your own photos and <b>your own voice recording</b>, never a computer voice.</p>
      <video class="reel" src="media/sv/showreel.mp4?v=2" controls playsinline preload="none" poster="img/006.jpg"></video>
      <div class="vgrid mt">${[...SV].map(id => { const d = D.find(x => x.id === id); return `<div class="vcell"><video src="media/sv/${id}.mp4?v=2" controls playsinline preload="none" poster="${img(id)}"></video><a href="#design-${id}"><b>${id} · ${esc(d.name)}</b></a><small>${esc(d.theme)}</small></div>`; }).join('')}</div>
    </section></div>`;
  }

  function how() {
    app.innerHTML = `<div class="wrap"><section style="max-width:820px">
      <h2>How it works</h2>
      <img src="media/how.webp" alt="How Glasstory works" class="howanim"><p><a class="btn ghost" href="#videos">Watch 30 sample QR videos</a></p>
      <div class="stepbox"><h3>The card</h3><p>A personalised A4 glass card with polished edges, on a solid plywood stand. A4 is the maximum size. Pick from over 200 designs, mix parts of two or three, or send a screenshot and we make an original design from it. Each card carries a title, a photo, up to six short boxes and one main story, in the style you choose.</p><p class="mt"><b>${tierText()}</b>. Order even a single card.</p></div>
      <div class="stepbox"><h3>Optional QR video</h3><p><b>QR Voice (+${rs(C.qr.voice)} per card)</b>: a photo slideshow with your recorded voice message.<br><b>QR Mission (+${rs(C.qr.mission)} per card)</b>: a scripted 30–45 second video with photos, clips and effects, behind a personal quiz, plus a private page where the whole group can watch every video. Every video is made in the same design as its card.<br><b>${esc(C.qrVoiceNote)}</b></p></div>
      <div class="stepbox"><h3>Gift or invite</h3><p>Give a card as a gift for any occasion, or use it as an invitation to any event. Choose when you open a design. You can have both in one order. <a href="#invites">See invitation designs</a></p></div>
      <div class="stepbox"><h3>Content styles</h3><p>Roast &amp; Stories · Heartfelt · Memory Lane · Superlatives · Family &amp; Elders · or name the boxes yourself. Mix styles in one order if you like.</p></div>
      <div class="stepbox"><h3>Timeline</h3><p>About ${C.leadDays.none} days for cards, ${C.leadDays.voice} with QR Voice, ${C.leadDays.mission} with QR Mission, counted from the day all photos and stories reach us. Order at least five weeks before you need the cards in hand.</p></div>
      <p class="mt"><a class="btn" href="#designs">Choose a design</a></p></section></div>`;
  }

  function corporate() {
    app.innerHTML = `<div class="wrap"><section style="max-width:820px">
      <div class="kick">For teams &amp; companies</div><h2>Recognition your team will actually keep</h2>
      <p class="muted">Farewells, work anniversaries, team awards, offsites and client thank-yous. Invites for launches, openings and award nights too. Company logo and colours included, GST invoice on request, delivery across India.</p>
      <div class="stepbox"><h3>Designs that suit work</h3><p>Breaking News (006), Superhero League (013), Achievement Unlocked (025), Award Night (031), Share Certificate (042), Trophy Cabinet (095), Letterpress (096), and Grand Opening (210) for invites.</p></div>
      <div class="stepbox"><h3>Set pricing</h3><p>${tierText()}${grpText()}. The price is set by the total cards in your order, across all designs, and applied automatically in the cart.</p>${bulkLine()}</div>
      <p class="mt"><a class="btn" href="#designs">Browse designs</a> &nbsp; <a class="btn ghost" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Hi, I want a quote for team keepsakes.')}" target="_blank" rel="noopener">Ask for a quote</a></p>
    </section></div>`;
  }

  function faq() {
    const Q = [
      ['What exactly do I get?', `A personalised A4 glass card with polished edges on a plywood stand for each person, in the design you choose. QR video and finishes are optional.`],
      ['Is this only for weddings?', 'No. The cards work as gifts or as invitations, for any occasion: birthdays, anniversaries, housewarmings, baby showers, festivals, farewells, launches and more. Choose "A gift" or "An invitation" when you open a design.'],
      ['What do you need for an invitation?', 'The event, hosts, date, time, venue and RSVP details once, plus the guest names. A photo is optional. Leave two to three weeks before the event to hand them out.'],
      ['How do I send the stories and photos?', 'After ordering you get one private page with a section for each card. Type the stories, add a clear solo photo and, for QR videos, more photos, clips and your voice recording. You can record the voice on the page itself. It saves as you go.'],
      ['Do you record the voice for the QR video?', C.qrVoiceNote + ' For QR Mission we send you a short script to read. A phone voice note is fine.'],
      ['Can I change the text after seeing the proof?', 'Yes. 3 changes per card are free at proof stage. Each further change is ₹100. Changes after printing need a reprint at the full card price.'],
      ['When do you start?', `Once the ${C.advancePct}% advance is paid and all content is received. Late content moves the delivery date.`],
      ['Is my content private?', 'Videos sit behind an access code. We never post your content without written permission, and we delete raw files 60 days after delivery.'],
      ['Can you make a design from my screenshot?', 'Yes. Choose "Your own reference" on the designs page, place the order, and send the screenshot on WhatsApp. ' + C.refNote],
      ['Is the card toughened?', 'No. Cards and invites are A4 at most, and glass that small cannot be toughened. Edges are polished smooth. For bigger or toughened pieces, see our Printed Glass range.'],
      ['Can I get a bigger or smaller card?', 'Smaller, yes, at the same price: write the size you want in the notes when you order. Bigger, no: A4 (300 × 210 mm) is our maximum for cards and invites, so the stand stays sturdy. For anything larger, ask for a Printed Glass quote.'],
      ['Is there a discount for bulk orders?', `Yes. Orders of ${C.bulkFrom} cards or more get a special price. WhatsApp us the number of cards and the date before you place the order.`],
      ['Can I mix two designs?', `Yes. Open a design, add up to two more design numbers, and choose which part (layout, colours, fonts and so on) comes from which. A custom mix costs ${rs(C.mixFee)} per custom design, however many cards use it.`],
      ['What if a card breaks in transit?', 'We pack every card carefully in protective packaging, and packing it properly is our responsibility. Glass is fragile and courier handling is outside our control, so cards broken in transit cannot be replaced or refunded.'],
      ['Can I cancel?', 'The advance is refundable until proofs are sent. After that it is not.'],
      ['Consent', 'You confirm that everyone on the cards would be comfortable with their photos and stories being printed and shared privately. We may decline content that could hurt someone.']
    ];
    app.innerHTML = `<div class="wrap"><section class="faq" style="max-width:820px"><h2>FAQ &amp; terms</h2>${Q.map(q => `<details><summary>${esc(q[0])}</summary><p>${esc(q[1])}</p></details>`).join('')}</section></div>`;
  }


  function printed() {
    const USES = [
      ['Museum & exhibition placards', 'Artifact labels and story panels that read like a gallery'],
      ['Clinic & office walls', 'Patient info, credentials, brand story, displayed on glass'],
      ['Restaurant & café', 'Menus, specials boards, table stands, wall quotes'],
      ['Retail & showrooms', 'Product info cards, price panels, brand walls'],
      ['Wedding & events', 'Welcome boards, seating charts, signage that becomes a keepsake'],
      ['Donor & achievement walls', 'Names, milestones and timelines for schools, temples and companies'],
      ['Wayfinding & signage', 'Room names, directories, door signs'],
      ['Wall art & photos', 'Your photos or artwork printed on glass, any size']
    ];
    app.innerHTML = `<div class="wrap"><section>
      <div class="kick">Printed glass · any size</div>
      <h1 style="font-size:clamp(32px,5vw,52px)">Print anything on glass.<br>Make it look like it belongs in a museum.</h1>
      <p class="lead muted" style="font-size:18px;max-width:640px;margin:16px 0 26px">From a small table card to a full wall panel, printed in full colour, with the mounting you need. Pieces over 1 ft are toughened in our own plant. Premium, durable, easy to clean, and far more striking than a print on paper or acrylic.</p>
      <a class="btn" href="#pgq" onclick="document.getElementById('pgq').scrollIntoView();return false">Get a quote</a>
    </section>
    <section><h2>Where it works</h2><div class="occ">
      ${USES.map(u => `<div style="background:var(--ink);color:#fff;border-radius:var(--r);padding:22px;min-height:140px;display:flex;flex-direction:column;justify-content:space-between"><b style="font-family:'DM Serif Display';font-size:21px;font-weight:400">${u[0]}</b><span style="color:#b9c9c6;font-size:14px">${u[1]}</span></div>`).join('')}
    </div></section>
    <section><h2>What you can choose</h2><div class="steps">
      <div class="step"><b>Size</b>Any size, from a 10 cm table card to large wall panels.</div>
      <div class="step"><b>Glass</b>Clear, extra-clear, frosted or back-painted, 5–12 mm. Toughened for pieces over 1 ft.</div>
      <div class="step"><b>Print</b>Full colour, white backing for strong colours, single or double-sided.</div>
      <div class="step"><b>Mounting</b>Steel standoffs, wall clips, table stands, hanging cables.</div>
    </div></section>
    <section id="pgq"><div class="two"><form id="pq">
      <h2>Request a quote</h2>
      <div class="field"><label>What is it for?</label><select name="use">${USES.map(u => `<option>${u[0]}</option>`).join('')}<option>Something else</option></select></div>
      <div class="field"><span class="flabel">Size of each piece</span><div style="display:grid;grid-template-columns:1fr 1fr 110px;gap:10px">
        <input type="text" name="w" inputmode="decimal" placeholder="Width" required><input type="text" name="h" inputmode="decimal" placeholder="Height" required>
        <select name="unit"><option>mm</option><option>inches</option><option>feet</option></select></div></div>
      <div class="field"><label>Number of pieces</label>${stepper('pcs', 1, 1)}</div>
      <div class="field"><label>Glass</label><select name="glass"><option>Clear</option><option>Extra-clear (low iron)</option><option>Frosted</option><option>Back-painted colour</option><option>Not sure, advise me</option></select></div>
      <div class="field"><label>Toughened?</label><select name="tough"><option>Yes, toughened (pieces over 1 ft only)</option><option>Not needed</option><option>Not sure, advise me</option></select></div>
      <div class="field"><label>Thickness</label><select name="thick"><option>Not sure, advise me</option><option>5 mm</option><option>6 mm</option><option>8 mm</option><option>10 mm</option><option>12 mm</option></select></div>
      <div class="field"><label>Mounting</label><select name="mount"><option>Steel standoffs on the wall</option><option>Wall clips / frameless</option><option>Table stand</option><option>Hanging cable</option><option>None, glass only</option><option>Not sure, advise me</option></select></div>
      <div class="field"><label>Artwork</label><select name="art"><option>I have print-ready artwork</option><option>I have text and photos, please design it</option><option>I need help with everything</option></select></div>
      <div class="field"><label>Your name</label><input type="text" name="name" required></div>
      <div class="field"><label>Phone</label><input type="tel" name="phone" required></div>
      <div class="field"><label>City / site</label><input type="text" name="city" required></div>
      <div class="field"><label>Details (optional)</label><textarea name="notes" placeholder="What goes on it, where it will hang, deadline"></textarea></div>
      <button class="btn block mt" type="submit">Send quote request on WhatsApp</button>
      <p class="muted mt" style="font-size:13px">You can send artwork, photos of the wall and measurements in the same chat.</p>
    </form><div><div class="total" id="pgsum"></div></div></div></section></div>`;
    const f = $('#pq');
    const area = () => {
      const u = { mm: 1 / 304.8, inches: 1 / 12, feet: 1 }[f.unit.value];
      const w = parseFloat(f.w.value) || 0, h = parseFloat(f.h.value) || 0, n = Math.max(1, parseInt(f.pcs.value, 10) || 1);
      return { each: w * u * h * u, n };
    };
    const tooSmall = () => { const u = { mm: 1, inches: 25.4, feet: 304.8 }[f.unit.value]; const w = (parseFloat(f.w.value) || 0) * u, h = (parseFloat(f.h.value) || 0) * u; return /^Yes/.test(f.tough.value) && w > 0 && h > 0 && Math.max(w, h) < 310; };
    const draw = () => { const a = area(); $('#pgsum').innerHTML = (tooSmall() ? `<div class="warn" style="margin-bottom:10px">Glass this small can't be toughened. Toughening needs at least one side over about 310 mm (1 ft). We'll quote it as untoughened, or make it larger.</div>` : '') + `<div class="row"><span>Area per piece</span><span>${a.each ? a.each.toFixed(2) + ' sq ft' : '–'}</span></div><div class="row"><span>Pieces</span><span>${a.n}</span></div><div class="row big"><span>Total area</span><span>${a.each ? (a.each * a.n).toFixed(2) + ' sq ft' : '–'}</span></div><p class="muted mt" style="font-size:13px">We quote within one working day, based on size, glass, print and mounting.</p>`; };
    f.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const inp = b.parentElement.querySelector('input'); inp.value = Math.max(+inp.dataset.min, (parseInt(inp.value, 10) || 0) + (+b.dataset.d)); draw(); });
    f.addEventListener('input', draw); f.addEventListener('change', draw); draw();
    f.onsubmit = e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)); const a = area();
      { const ph = String(v.phone || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); if (!/^[6-9]\d{9}$/.test(ph)) { toast('Please enter a valid 10-digit mobile number'); f.phone.focus(); return; } v.phone = ph; }
      const msg = [`Printed glass quote request`, `${v.name} · ${v.phone} · ${v.city}`, `For: ${v.use}`, `Size: ${v.w} × ${v.h} ${v.unit} · ${v.pcs} piece(s) · about ${(a.each * a.n).toFixed(2)} sq ft total`, `Glass: ${v.glass} · ${v.thick} · Toughened: ${v.tough}`, `Mounting: ${v.mount}`, `Artwork: ${v.art}`, v.notes && `Details: ${v.notes}`].filter(Boolean).join('\n');
      if (C.sheetWebhook && f.dataset.sent !== msg) { f.dataset.sent = msg; try { fetch(C.sheetWebhook, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ id: 'QUOTE-' + Date.now(), type: 'printed-glass', request: v, text: msg }) }); } catch (err) {} }
      const url = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}`;
      const box = document.createElement('div'); box.className = 'okbox mt';
      box.innerHTML = `Your request is ready. <a class="btn wa mt" style="display:flex" href="${url}" target="_blank" rel="noopener">Open WhatsApp to send it</a>`;
      f.querySelector('.okbox')?.remove(); f.appendChild(box); box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }

  // ---------- quote (printable PDF) ----------
  function findOrder(id) {
    return [].concat(load('gs_orders', []) || []).find(x => x && x.id === id) || (() => { try { const o = JSON.parse(sessionStorage.getItem('gs_view')); return o && o.id === id ? o : null; } catch (e) { return null; } })();
  }
  function quote(id) {
    const o = findOrder(id); if (!o) return notFound();
    const c = o.customer || {}, dt = new Date(o.at);
    app.innerHTML = `<div class="wrap noprint" style="padding-top:20px"><div class="qbar"><a class="linkbtn" href="javascript:history.back()">← Back</a>
        <button class="btn" id="pr">Save as PDF</button></div>
        <p class="muted" style="font-size:13px;margin:8px 0 0">On a phone: tap Save as PDF, then choose "Save as PDF" as the printer.</p></div>
      <div class="quote">
        <div class="qhead"><div><img class="qlogo" src="media/logo-mark.png" alt=""><div class="qbrand" style="display:inline-block;vertical-align:middle">${esc(C.brand)}</div><div class="muted">${esc(C.tagline)} · ${esc(C.city)}</div></div>
          <div style="text-align:right"><div class="kick" style="margin:0">Quote</div><b>${esc(o.id)}</b><div class="muted">${dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div></div></div>
        <div class="qcust"><div><span>For</span>${esc(c.name)}<br>${esc(c.phone)}${c.email ? '<br>' + esc(c.email) : ''}</div>
          <div><span>Occasion</span>${esc(c.occasion || '')}<br>Event ${esc(c.event || '–')}<br>Needed by ${esc(c.needby || '–')}</div>
          <div><span>Delivery</span>${esc(c.address || '')}${c.planner ? '<br>Planner: ' + esc(c.planner) : ''}${c.gstin ? '<br>GSTIN: ' + esc(c.gstin) : ''}</div></div>
        ${o.items.map((it, i) => { const d = D.find(x => x.id === it.design), p = linePrice(it, o.items.reduce((s, x) => s + (+x.qty || 0), 0)), all = [it.design, ...(it.mix || [])];
          return `<div class="qitem">
            <div class="qthumbs">${all.map(x => `<figure><img src="${img(x)}" alt=""><figcaption>${x}</figcaption></figure>`).join('')}</div>
            <div class="qbody"><h3>${i + 1}. ${d.id} · ${esc(d.name)}${it.mix?.length ? ' (custom mix)' : ''}</h3>
              <ul>${itemSummary(it).map(sx => `<li>${esc(sx)}</li>`).join('')}</ul>
              <table class="qt"><tr><td>${it.qty} card${it.qty === 1 ? '' : 's'} × ${rs(p.perCard)}</td><td>${rs(p.cards)}</td></tr>
                ${p.disc ? `<tr><td>Group discount ${p.discPct}% (8+ cards)</td><td>− ${rs(p.disc)}</td></tr>` : ''}
                ${p.addons ? `<tr><td>Add-ons</td><td>${rs(p.addons)}</td></tr>` : ''}
                ${p.mix ? `<tr><td>${it.design === 'REF' ? 'Custom design from your reference' : 'Custom mix'}</td><td>${rs(p.mix)}</td></tr>` : ''}
                <tr class="b"><td>Item total</td><td>${rs(p.total)}</td></tr></table></div></div>`; }).join('')}
        <table class="qt qsum"><tr class="b big"><td>Total</td><td>${rs(o.total)}</td></tr>
          <tr><td>Advance to book (${C.advancePct}%)</td><td>${rs(o.advance)}</td></tr>
          <tr><td>Balance before dispatch</td><td>${rs(o.total - o.advance)}</td></tr>
          <tr><td colspan="2" class="muted">${esc(C.gstNote)} ${esc(C.freeDeliveryNote)}</td></tr></table>
        <div class="qterms"><b>Terms in short</b><br>Production starts once the advance is paid and all photos and stories are received. 3 changes per card are free at proof stage; each further change is ₹100. Designs are shown with sample names and faces; your cards carry your own content. QR videos are made only with the voice recording you send us. Check code ${checkCode(o.id, o.total)}. Cards are packed carefully; breakage in transit is not covered.</div>
        <div class="qfoot">${esc(C.brand)} · ${esc(C.address || '')}<br><a href="https://wa.me/${C.whatsapp}">WhatsApp +91 ${esc(C.whatsapp.slice(2, 7))} ${esc(C.whatsapp.slice(7))}</a>${C.email ? ' · ' + esc(C.email) : ''}</div>
      </div>`;
    $('#pr').onclick = () => window.print();
  }

  // ---------- orders page (owner only) ----------
  const stMsg = r => { const n = r.name || '', o = `your Glasstory order ${r.id}`, k = (r.details || {}).ckey; return ({
    'New': `Hi ${n}, thank you for ${o}. To book your slot, please pay the ${C.advancePct}% advance of ${rs(r.advance)} by UPI to ${C.upiId} and send the screenshot here.`,
    'Advance paid': `Hi ${n}, we have received the advance for ${o}. Your slot is booked.` + (k ? ` Next, please add your photos and stories here:\n${contentUrl(r.id, k)}\n\nYour delivery time starts when everything is in.` : ''),
    'Content in': `Hi ${n}, all the content for ${o} is in. We are designing your cards now and will send the proofs for your approval.`,
    'Cutting': `Hi ${n}, ${o} is approved and the glass is being cut.`, 'Printing': `Hi ${n}, the cards for ${o} are being printed.`,
    'Packed': `Hi ${n}, ${o} is packed and ready. Please pay the balance using your proof page, and we will dispatch it.`,
    'Dispatched': `Hi ${n}, ${o} is on its way. Please open the box carefully, as it is glass.`,
    'Delivered': `Hi ${n}, hope everyone loved the cards. We would love to see their reactions. If you post, please tag @${C.instagram}.` })[r.status] || ''; };
  function admin() {
    if (!C.sheetWebhook) {
      app.innerHTML = `<div class="wrap"><section style="max-width:720px"><h2>Orders</h2><div class="warn">The orders page is not connected yet. Follow "Orders page setup" in README.txt, then paste the web-app link into config.js → sheetWebhook.</div></section></div>`; return;
    }
    let pin = load('gs_pin', ''), rows = [], filter = 'Open', term = '';
    app.innerHTML = `<div class="wrap"><section><div class="ahead"><h2>Orders</h2><button class="btn dark" id="rf">Refresh</button></div>
      <div id="login" style="display:none" class="stepbox"><label class="flabel">PIN</label><div style="display:flex;gap:8px"><input type="tel" id="pin" style="max-width:160px"><button class="btn" id="go">Open</button></div><div id="perr"></div></div>
      <div id="stats" class="astats"></div>
      <div class="chips" id="af"></div><input class="search" id="aq" placeholder="Search name, phone, order no.">
      <div id="list" class="mt"></div></section></div>`;
    const open = s => !['Delivered', 'Cancelled'].includes(s);
    const draw = () => {
      const keeps = rows.filter(r => r.type !== 'printed-glass');
      const openK = keeps.filter(r => open(r.status));
      $('#stats').innerHTML = `<div><b>${openK.length}</b>open orders</div><div><b>${rs(openK.reduce((a, r) => a + (+r.total || 0), 0))}</b>open order value</div><div><b>${rows.filter(r => r.type === 'printed-glass' && open(r.status)).length}</b>glass quotes to answer</div><div><b>${rows.filter(r => r.status === 'New').length}</b>new</div>`;
      $('#af').innerHTML = ['Open', 'New', 'Glass quotes', 'All', ...STATUSES.slice(1)].map(t => `<button class="chip ${t === filter ? 'on' : ''}" data-t="${t}">${t}</button>`).join('');
      const list = rows.filter(r => filter === 'All' || (filter === 'Open' ? open(r.status) : filter === 'Glass quotes' ? r.type === 'printed-glass' : r.status === filter))
        .filter(r => !term || (r.id + ' ' + r.name + ' ' + r.phone).toLowerCase().includes(term));
      $('#list').innerHTML = list.map(r => {
        const o = r.details || {}, isQ = r.type === 'printed-glass';
        const LB = { use: 'For', w: 'Width', h: 'Height', unit: 'Unit', pcs: 'Pieces', glass: 'Glass', tough: 'Toughened', thick: 'Thickness', mount: 'Mounting', art: 'Artwork', city: 'City / site', notes: 'Details' };
        const body = isQ ? Object.entries(o.request || {}).filter(([k, v]) => LB[k] && v).map(([k, v]) => `<li><b>${LB[k]}</b>: ${esc(v)}</li>`).join('')
          : (o.items || []).map((it, i) => { const d = D.find(x => x.id === it.design) || { name: '' }; return `<li><b>${i + 1}. ${esc(it.design)} ${esc(d.name)}</b> · ${esc(itemSummary(it).join(' · '))}</li>`; }).join('');
        const days = r.needby ? Math.round((new Date(r.needby) - new Date()) / 864e5) : null;
        return `<details class="ord"><summary>
            <div><b>${esc(r.name || '–')}</b> <span class="muted">${esc(r.id)}</span><br><span class="muted">${new Date(r.received).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}${isQ ? ' · Printed glass quote' : ''}${days != null ? ` · needed in ${days} days` : ''}</span></div>
            <div style="text-align:right"><b>${isQ ? '' : rs(r.total)}</b><br><span class="pill s${STATUSES.indexOf(r.status)}">${esc(r.status)}</span></div></summary>
          <ul class="olist">${body}</ul>
          ${isQ ? '' : `<p class="muted" style="font-size:14px">Advance ${rs(r.advance)} · Check code <b>${esc(checkCode(r.id, r.total))}</b> (must match the customer's WhatsApp)</p>`}
          <div class="oact"><select data-st="${esc(r.id)}">${STATUSES.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
            <a class="btn wa" href="${isQ ? `https://wa.me/91${esc(String(r.phone).replace(/\D/g, '').slice(-10))}` : esc(waTo(r.phone, stMsg(r)))}" target="_blank" rel="noopener">WhatsApp${!isQ && stMsg(r) ? ' update' : ''}</a>
            ${isQ ? '' : `<button class="btn ghost" data-q="${esc(r.id)}">Quote PDF</button><a class="btn dark" href="#acontent-${esc(r.id)}">Content${r.content ? ' ✓' : ''}</a><a class="btn dark" href="#aproof-${esc(r.id)}">Proofs</a><a class="btn dark" href="#job-${esc(r.id)}">Job sheet</a>`}</div></details>`;
      }).join('') || '<p class="muted">No orders here.</p>';
    };
    const fetchRows = async () => {
      $('#list').innerHTML = '<p class="muted">Loading…</p>';
      try {
        const res = await fetch(`${C.sheetWebhook}?pin=${encodeURIComponent(pin)}`); const j = await res.json();
        if (!j.ok) { $('#login').style.display = 'block'; $('#perr').innerHTML = pin ? '<div class="warn">Wrong PIN.</div>' : ''; $('#list').innerHTML = ''; return; }
        $('#login').style.display = 'none'; save('gs_pin', pin); rows = j.rows.reverse(); draw();
      } catch (e) { $('#list').innerHTML = '<div class="warn">Could not reach the order sheet. Check your internet, or the sheetWebhook link in config.js.</div>'; }
    };
    $('#go').onclick = () => { pin = $('#pin').value.trim(); fetchRows(); };
    $('#rf').onclick = fetchRows;
    $('#af').onclick = e => { const t = e.target.dataset.t; if (t) { filter = t; draw(); } };
    $('#aq').oninput = e => { term = e.target.value.toLowerCase().trim(); draw(); };
    $('#list').addEventListener('change', e => {
      const id = e.target.dataset.st; if (!id) return; const st = e.target.value, row = rows.find(r => r.id === id), ix = x => STATUSES.indexOf(x);
      if (row.type !== 'printed-glass' && st !== 'Cancelled') {
        const why = ix(st) >= ix('Cutting') && ix(row.status) < ix('Approved') ? 'The customer has NOT signed off the proofs. Cutting or printing now is at our own risk.' : ix(st) >= ix('Dispatched') && ix(row.status) < ix('Dispatched') ? 'Has the balance been received? Cards go out only after full payment.' : '';
        if (why && !confirm(why + '\n\nChange the status to "' + st + '"?')) { e.target.value = row.status; return; }
      }
      fetch(C.sheetWebhook, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ action: 'status', pin, id, status: st }) });
      rows.find(r => r.id === id).status = st; toast('Status saved'); draw();
    });
    $('#list').addEventListener('click', e => {
      const id = e.target.dataset.q; if (!id) return;
      const r = rows.find(x => x.id === id); sessionStorage.setItem('gs_view', JSON.stringify(r.details)); location.hash = '#quote-' + id;
    });
    if (pin) fetchRows(); else { $('#login').style.display = 'block'; $('#list').innerHTML = ''; }
  }


  // ---------- proofs ----------
  const api = async (q) => { const r = await fetch(`${C.sheetWebhook}?${new URLSearchParams(q)}`); return r.json(); };
  const apiPost = async (o) => { const r = await fetch(C.sheetWebhook, { method: 'POST', body: JSON.stringify(o) }); return r.json(); };
  const proofUrl = (id, t) => `${location.origin}${location.pathname}#proof-${id}.${t}`;
  const PST = { 'Waiting for customer': 'pw', 'Change requested': 'pc', 'Approved': 'pa' };
  const shrink = file => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.86)); URL.revokeObjectURL(im.src); }; im.onerror = no; im.src = URL.createObjectURL(file); });
  const media = c => c.kind === 'video' ? `<p><a class="btn ghost" href="${esc(c.link)}" target="_blank" rel="noopener">▶ Watch QR video proof</a></p>` : `<a href="${esc(c.link)}" target="_blank" rel="noopener"><img class="pimg" src="${esc(c.link)}" alt="Card ${c.card} proof" loading="lazy"></a>`;

  async function proof(arg) {
    const [id, t] = arg.split('.');
    app.innerHTML = `<div class="wrap"><section style="max-width:820px"><p class="muted">Loading your proofs…</p></section></div>`;
    let st;
    try { st = await api({ proof: id, t }); } catch (e) { st = { ok: false, err: 'net' }; }
    if (!st.ok) { app.innerHTML = `<div class="wrap"><section style="max-width:720px"><h2>Proofs</h2><div class="warn">${st.err === 'net' ? 'Could not load the proofs. Check your internet and refresh.' : 'This proof link is not valid. Please use the latest link we sent on WhatsApp.'}</div></section></div>`; return; }
    const draw = () => {
      const ready = st.cards.length >= st.ordered && st.cards.every(c => c.status === 'Approved');
      const upi = `upi://pay?pa=${encodeURIComponent(C.upiId)}&pn=${encodeURIComponent(C.upiName)}&am=${st.balance}&cu=INR&tn=${encodeURIComponent(st.id + ' balance')}`;
      app.innerHTML = `<div class="wrap"><section style="max-width:820px">
        <h2>Your proofs · ${esc(st.id)}</h2>
        ${st.signed ? `<div class="okbox">Approved for printing by <b>${esc(st.signedBy)}</b> on ${esc(st.signedAt)}. Your cards are now in production.</div>`
          : `<div class="stepbox"><p><b>Please check every card carefully:</b> names, spellings, dates, stories and photos. What you approve is exactly what we print on glass, and glass can't be corrected after printing.</p><p class="muted mt">Each card has ${st.free} free changes. After that, each change is ${rs(st.fee)}.</p></div>`}
        ${st.cards.length < st.ordered ? `<div class="warn mt">${st.cards.length} of ${st.ordered} card proofs are ready. We'll message you when the rest are up.</div>` : ''}
        <div id="pl">${st.cards.map(c => { const left = Math.max(0, st.free - c.used); return `
          <div class="pcard"><div class="phead"><b>Card ${c.card}${c.who ? ' · ' + esc(c.who) : ''}</b><span class="pill ${PST[c.status] || ''}">${esc(c.status)}</span></div>
            <p class="muted" style="font-size:13px">Version ${c.version} · ${c.used} change${c.used === 1 ? '' : 's'} used${c.extra ? ` · extra ${rs(c.extra)}` : ''}</p>
            ${media(c)}
            ${c.status === 'Change requested' ? `<p class="muted mt">Your change request: “${esc(c.note)}”. We're working on it and will send a new version.</p>` : ''}
            ${!st.signed && c.status === 'Waiting for customer' ? `<div class="pact" data-c="${c.card}">
              <button class="btn" data-a="ok">Approve this card</button><button class="btn ghost" data-a="ch">Request a change</button>
              <div class="chbox" style="display:none"><textarea placeholder="What should we change? e.g. spelling of the name, a different photo, swap a line"></textarea>
                <p class="${left ? 'muted' : 'warn'}" style="font-size:13px">${left ? `${left} of ${st.free} free changes left on this card.` : `Free changes used. This change costs ${rs(st.fee)}, added to your balance.`}</p>
                <button class="btn dark" data-a="send">Send change request</button></div></div>` : ''}
            ${c.history.length > 1 ? `<details class="mt"><summary class="muted">Earlier versions (${c.history.length - 1})</summary>${c.history.slice(0, -1).map(h => `<p class="muted" style="font-size:13px">Version ${h.version}: ${esc(h.status)}${h.note ? ' – “' + esc(h.note) + '”' : ''}</p>`).join('')}</details>` : ''}
          </div>`; }).join('')}</div>
        ${!st.signed && ready ? `<div class="stepbox mt" id="sign"><h3>Final approval for printing</h3>
          <label class="check"><input type="checkbox" id="sgok"> I have checked ${st.cards.length === 1 ? 'my card' : `all ${st.cards.length} cards`}, including names, spellings, dates and photos, and approve ${st.cards.length === 1 ? 'it' : 'them'} for printing exactly as shown.</label>
          <div class="field mt"><label>Your full name</label><input type="text" id="sgname" value="${esc(st.name)}"></div>
          <button class="btn block" id="sgo">Approve all for printing</button></div>` : ''}
        ${!st.signed && !ready && st.cards.length >= st.ordered ? `<p class="muted mt">Approve every card to unlock the final approval.</p>` : ''}
        ${st.signed ? `<div class="stepbox mt"><h3>Balance: ${rs(st.balance)}</h3><p class="muted">Order total ${rs(st.total)}${st.extra ? ` + extra changes ${rs(st.extra)}` : ''} − advance ${rs(st.advance)}. Due before dispatch.</p>
          <div class="pay mt"><div id="qr"></div><div><p><b>UPI ID:</b> ${esc(C.upiId)}<br><b>Amount:</b> ${rs(st.balance)}<br><b>Note:</b> ${esc(st.id)} balance</p><p class="mt"><a class="btn dark" href="${upi}">Pay with UPI app</a></p></div></div></div>` : ''}
        <p class="mt"><a class="btn wa ghost" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Hi, about my proofs for order ' + st.id)}" target="_blank" rel="noopener">Questions? WhatsApp us</a></p>
      </section></div>`;
      if (st.signed) { try { const q = qrcode(0, 'M'); q.addData(upi); q.make(); $('#qr').innerHTML = q.createImgTag(4, 8, 'UPI QR'); } catch (e) {} }
      app.onclick = async e => {
        const a = e.target.dataset.a; if (!a) return; const box = e.target.closest('.pact'), card = +box.dataset.c;
        if (a === 'ch') { box.querySelector('.chbox').style.display = 'block'; box.querySelector('textarea').focus(); return; }
        const note = a === 'send' ? box.querySelector('textarea').value.trim() : '';
        if (a === 'send' && !note) { toast('Please write what to change'); return; }
        e.target.disabled = true; e.target.textContent = 'Saving…';
        try { const r = await apiPost({ action: 'proofFeedback', id, t, card, decision: a === 'ok' ? 'approve' : 'change', note }); if (!r.ok) throw r; st = r; toast(a === 'ok' ? 'Card approved' : 'Change request sent'); draw(); }
        catch (err) { toast('Could not save. Please try again.'); e.target.disabled = false; e.target.textContent = 'Try again'; }
      };
      const sg = $('#sgo'); if (sg) sg.onclick = async () => {
        if (!$('#sgok').checked) { toast('Please tick the box to confirm'); return; }
        const name = $('#sgname').value.trim(); if (name.length < 2) { toast('Please type your name'); return; }
        sg.disabled = true; sg.textContent = 'Saving…';
        try { const r = await apiPost({ action: 'proofSign', id, t, name }); if (!r.ok) throw r; st = r; draw(); window.scrollTo(0, 0); }
        catch (err) { toast('Could not save. Please try again.'); sg.disabled = false; sg.textContent = 'Approve all for printing'; }
      };
    };
    draw();
  }

  async function aproof(id) {
    const pin = load('gs_pin', '');
    if (!pin) { location.hash = '#admin'; return; }
    app.innerHTML = `<div class="wrap"><section style="max-width:820px"><p class="muted">Loading…</p></section></div>`;
    let st;
    const reload = async () => { st = await api({ proofsFor: id, pin }); };
    try { await reload(); } catch (e) { st = { ok: false }; }
    if (!st.ok) { app.innerHTML = `<div class="wrap"><section><h2>Proofs</h2><div class="warn">Could not load this order. Open it again from the Orders page.</div><p class="mt"><a class="btn" href="#admin">Orders</a></p></section></div>`; return; }
    const draw = () => {
      const link = proofUrl(st.id, st.token), phone = '91' + String(st.phone).replace(/\D/g, '').slice(-10);
      const changed = st.cards.filter(c => c.status === 'Change requested'), waiting = st.cards.filter(c => c.status === 'Waiting for customer');
      const msg = (st.cards.some(c => c.version > 1) ? `Hi ${st.name}, updated proofs for your Glasstory order ${st.id} are ready.` : `Hi ${st.name}, your Glasstory proofs for order ${st.id} are ready.`) + ` Please check every card and tap Approve, or ask for a change:\n${link}\n\nEach card has ${st.free} free changes.`;
      const who = []; (st.items || []).forEach(it => { const names = String(it.who || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean); for (let k = 0; k < (+it.qty || 0); k++) who.push({ name: names[k] || '', design: it.design, qr: it.qr }); });
      const slots = Math.max(st.ordered, st.cards.length);
      app.innerHTML = `<div class="wrap"><section style="max-width:900px">
        <p><a href="#admin">← Orders</a></p>
        <h2>Proofs · ${esc(st.id)} · ${esc(st.name)}</h2>
        <div class="astats"><div><b>${st.cards.length}/${st.ordered}</b>uploaded</div><div><b>${st.cards.filter(c => c.status === 'Approved').length}</b>approved</div><div><b>${changed.length}</b>changes asked</div><div><b>${rs(st.extra)}</b>extra charges</div></div>
        ${st.signed ? `<div class="okbox mt">Signed off by <b>${esc(st.signedBy)}</b> on ${esc(st.signedAt)}. Balance due ${rs(st.balance)}.</div>` : ''}
        <div class="stepbox mt"><h3>Customer's proof link</h3><p style="word-break:break-all"><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></p>
          <p class="mt"><a class="btn wa" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Send proofs on WhatsApp</a> <button class="btn ghost" id="cp">Copy link</button></p></div>
        ${Array.from({ length: slots }, (_, i) => { const n = i + 1, c = st.cards.find(x => x.card === n), w = who[i] || {}; return `
          <div class="pcard"><div class="phead"><b>Card ${n}</b><span class="muted">Design ${esc(w.design || '')}${w.qr && w.qr !== 'none' ? ' · ' + esc(QRN[w.qr].split(' (')[0]) : ''}</span>${c ? `<span class="pill ${PST[c.status] || ''}">${esc(c.status)} · v${c.version}</span>` : '<span class="pill">No proof yet</span>'}</div>
            ${c ? `${media(c)}${c.note ? `<p class="${c.status === 'Change requested' ? 'warn' : 'muted'} mt">Customer: “${esc(c.note)}”</p>` : ''}<p class="muted" style="font-size:13px">${c.used} change${c.used === 1 ? '' : 's'} used${c.extra ? ' · extra ' + rs(c.extra) : ''}</p>` : ''}
            ${st.signed ? '' : `<div class="pup" data-c="${n}"><input type="text" class="pwho" placeholder="Name on this card" value="${esc(c ? c.who : w.name)}">
              <input type="file" accept="image/*" class="pfile"><input type="url" class="pvid" placeholder="…or QR video link (Drive / YouTube)">
              <button class="btn dark" data-up="1">${c ? 'Upload new version' : 'Upload proof'}</button></div>`}
          </div>`; }).join('')}
        <p class="mt" style="text-align:right"><button class="linkbtn" id="delo" style="color:#b3261e">Delete this order (test or duplicate only)</button></p>
      </section></div>`;
      $('#cp').onclick = () => { navigator.clipboard?.writeText(link); toast('Link copied'); };
      $('#delo').onclick = async () => {
        if (prompt(`This removes order ${st.id} from the sheet, with all its proofs. Use it only for test or duplicate orders. Type DELETE to confirm.`) !== 'DELETE') return;
        try { const r = await apiPost({ action: 'deleteOrder', pin, id: st.id }); if (!r.ok) throw r; toast('Order deleted'); location.hash = '#admin'; } catch (e) { toast('Could not delete. Try again.'); }
      };
      app.onclick = async e => {
        if (!e.target.dataset.up) return; const box = e.target.closest('.pup'), card = +box.dataset.c;
        const f = box.querySelector('.pfile').files[0], vid = box.querySelector('.pvid').value.trim(), who = box.querySelector('.pwho').value.trim();
        if (!f && !vid) { toast('Choose an image or paste a video link'); return; }
        e.target.disabled = true; e.target.textContent = 'Uploading…';
        try { const body = { action: 'proofUpload', pin, id: st.id, card, who }; if (f) { body.kind = 'image'; body.data = await shrink(f); } else { body.kind = 'video'; body.link = vid; }
          const r = await apiPost(body); if (!r.ok) throw r; st = r; toast('Proof uploaded'); draw(); }
        catch (err) { toast('Upload failed' + (err && err.err ? ': ' + err.err : '')); e.target.disabled = false; e.target.textContent = 'Try again'; }
      };
    };
    draw();
  }

  // ---------- customer content page ----------
  const contentUrl = (id, t) => `${location.origin}${location.pathname}#content-${id}.${t}`;
  const CLIM = { solo: 3, together: 8, voice: 3, clip: 4, logo: 4 };
  const CFL = [
    ['name', 'Name on the card', 'Exactly as it should be printed', 1, 1], ['nick', 'Nickname or funny title', 'e.g. The Human Alarm Clock', 0, 1],
    ['rel', 'How do you know them?', 'e.g. School friends since 2010', 0, 1], ['good', 'What are they known for?', 'Their best quality or a talent they brag about', 0],
    ['habit', 'A funny habit or weakness', 'Always late, never replies, steals fries…', 0], ['role', 'Their role or duty', 'e.g. In charge of the playlist, or keeping everyone on time', 0],
    ['story', 'The main story', 'One real incident you both still laugh about, or a memory that matters. Rough points are fine; we write it properly.', 1],
    ['line', 'Closing line or message', 'The last thing you want them to read', 0], ['avoid', 'Anything we must avoid?', 'Names, topics or jokes that should not appear', 0]];
  const IFL = [['name', 'Guest name on the invite', 'e.g. Sharma family. No name? Write "To all"', 1, 1], ['story', 'A personal line for this guest (optional)', 'e.g. You taught him to ride a bike. Come see him get married.', 0], ['avoid', 'Anything we must avoid?', 'Names, topics or jokes that should not appear', 0]];
  const markEv = st => st.cards.forEach(c => { c.noEv = isInv(c) && !String(st.all.data.event || '').trim(); });
  const cMissing = c => { // what a card still needs; {now: must have, later: can follow}
    if (c.data.same) return { now: [], later: [] };
    const n = k => c.files.filter(f => f.kind === k).length, now = [], later = [];
    if (isInv(c)) { if (c.noEv) now.push('event details'); if (!c.data.name) now.push('guest name'); } else { if (!c.data.name) now.push('name'); if (!c.data.story) now.push('main story'); if (!n('solo')) now.push('1 clear solo photo'); }
    if (c.qr !== 'none' && n('together') < 4) now.push(`${4 - n('together')} more photo${n('together') === 3 ? '' : 's'} together`);
    if (c.qr === 'voice' && !n('voice')) now.push('your voice note');
    if (c.qr === 'mission') { if (!c.data.quiz) now.push('quiz questions'); if (!n('voice')) later.push('your voice recording (after we send the script)'); if (n('clip') < 2) later.push('2 or more short video clips'); }
    return { now, later };
  };
  const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  // big photos are resized to 3500 px (plenty for A4); anything the browser can't open goes up as it is
  const photoData = f => new Promise(ok => { const im = new Image(), u = URL.createObjectURL(f), raw = () => { URL.revokeObjectURL(u); readFile(f).then(d => ok({ d, short: 0 })); };
    im.onerror = raw; im.onload = () => { const s = Math.min(im.width, im.height), k = Math.min(1, 3500 / Math.max(im.width, im.height)); if (k === 1 && f.size < 6e6) { URL.revokeObjectURL(u); return readFile(f).then(d => ok({ d, short: s })); }
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok({ d: c.toDataURL('image/jpeg', .93), short: s }); }; im.src = u; });

  async function content(arg) {
    const cut = arg.lastIndexOf('.'), id = arg.slice(0, cut), t = arg.slice(cut + 1);
    app.innerHTML = `<div class="wrap"><section style="max-width:820px"><p class="muted">Loading your order…</p></section></div>`;
    const waHelp = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Hi, about the photos and stories for order ' + id)}`;
    const stop = msg => { app.innerHTML = `<div class="wrap"><section style="max-width:720px"><h2>Photos &amp; stories</h2><div class="warn">${msg}</div><p class="mt"><a class="btn wa" href="${waHelp}" target="_blank" rel="noopener">WhatsApp us</a></p></section></div>`; };
    let st = null;
    for (let k = 0; k < 4 && !(st && st.ok); k++) { try { st = await api({ content: id, t }); } catch (e) { st = { ok: false, err: 'net' }; } if (st.ok || !st.err) break; if (st.err === 'link' && !load('gs_orders', []).some?.(x => x && x.id === id)) break; if (k < 3) await new Promise(r => setTimeout(r, 2500)); }
    if (!location.hash.startsWith('#content-')) return;
    if (!st.ok && !st.err) return stop(`This page is being set up. For now, please <a href="${esc(C.contentFormUrl)}" target="_blank" rel="noopener">fill this form</a> once per person, and send the photos on WhatsApp as a Document with your order number ${esc(id)}.`);
    if (!st.ok) return stop(st.err === 'net' ? 'Could not load your order. Check your internet and refresh.' : 'We could not find this order. Please use the link from your order page, or message us.');
    const dk = 'gs_c_' + id, draft = load(dk, {}); let busy = 0; const openSet = new Set();
    const get = n => n ? st.cards[n - 1] : st.all;
    const absorb = r => { st = r; [st.all, ...st.cards].forEach(c => { if (draft[c.card]) c.data = { ...c.data, ...draft[c.card] }; }); markEv(st); }; absorb(st);
    const anyInv = st.cards.some(isInv); if (anyInv) openSet.add(0);
    const first = st.cards.find(c => cMissing(c).now.length); openSet.add(first ? first.card : 1);
    const thumbs = {};
    const fileBox = (c, kind, title, hint, accept) => { const fs = c.files.filter(f => f.kind === kind), can = st.open || ((kind === 'voice' || kind === 'clip') && st.voiceOpen);
      return `<div class="cfile"><div class="cfh"><b>${title}</b><span class="muted">${fs.length} of ${CLIM[kind]}</span></div><p class="muted">${hint}</p>
        ${fs.length ? `<ul>${fs.map(f => `<li>${thumbs[f.id] ? `<img src="${thumbs[f.id]}" alt="">` : ''}<span>✓ ${esc(f.name)}</span>${can ? `<button type="button" class="linkbtn" data-rm="${esc(f.id)}" data-n="${c.card}">Remove</button>` : ''}</li>`).join('')}</ul>` : ''}
        ${can && fs.length < CLIM[kind] ? `<div class="cfb"><label class="btn ghost sm">Add file${CLIM[kind] - fs.length > 1 ? 's' : ''}<input type="file" hidden multiple accept="${accept}" data-up="${kind}" data-n="${c.card}"></label>${kind === 'voice' && window.MediaRecorder && navigator.mediaDevices ? `<button type="button" class="btn ghost sm" data-rec="${c.card}">● Record now</button>` : ''}</div>` : ''}</div>`; };
    const fld = (c, [k, label, ph, req, short]) => `<div class="field"><label for="f${c.card}${k}">${label}${req ? ' <em>needed</em>' : ''}</label>${short ? `<input type="text" id="f${c.card}${k}" maxlength="200" data-f="${k}" data-n="${c.card}" placeholder="${esc(ph)}" value="${esc(c.data[k] ?? (k === 'name' ? c.who : ''))}" ${st.open ? '' : 'disabled'}>` : `<textarea id="f${c.card}${k}" maxlength="3000" data-f="${k}" data-n="${c.card}" placeholder="${esc(ph)}" ${st.open ? '' : 'disabled'}>${esc(c.data[k])}</textarea>`}</div>`;
    const pillOf = c => { const m = cMissing(c); return m.now.length ? `<span class="pill pw">${m.now.length} to add</span>` : m.later.length ? '<span class="pill pa">Ready · voice or clips to follow</span>' : '<span class="pill pa">Complete</span>'; };
    const missTxt = c => { const m = cMissing(c); return m.now.length ? `Still needed: ${m.now.join(', ')}.` : m.later.length ? `Can follow later: ${m.later.join(', ')}.` : c.data.same ? `Same as card ${esc(c.data.same)}.` : 'Everything is in for this card.'; };
    const cardBody = c => c.data.same && st.open === false ? `<p class="muted">Same as card ${esc(c.data.same)}.</p>` : `
        ${c.card > 1 ? `<div class="field"><label>Is this an exact copy of another card?</label><select data-f="same" data-n="${c.card}" ${st.open ? '' : 'disabled'}><option value="">No, it has its own content</option>${st.cards.filter(x => x.card < c.card && !x.data.same).map(x => `<option value="${x.card}" ${String(c.data.same) === String(x.card) ? 'selected' : ''}>Yes, same as card ${x.card}${x.data.name || x.who ? ' · ' + esc(x.data.name || x.who) : ''}</option>`).join('')}</select></div>` : ''}
        ${c.data.same ? '' : `${(isInv(c) ? IFL : CFL).map(f => fld(c, f)).join('')}
        ${isInv(c) ? fileBox(c, 'solo', 'Photo for this invite (optional)', 'Only if you want one printed on it, such as the couple or the birthday person.', 'image/*') : fileBox(c, 'solo', 'Clear solo photo <em>needed</em>', 'Face visible, facing the camera, no filters or screenshots. This one gets printed.', 'image/*')}
        ${c.qr === 'none' ? fileBox(c, 'together', 'Photos together (optional)', 'If you want one on the card.', 'image/*') : fileBox(c, 'together', 'Photos of you together <em>4 to 8</em>', 'For the QR video.', 'image/*')}
        ${c.qr === 'mission' ? fld(c, ['quiz', 'Quiz: 3 questions only they can answer', 'One per line, with the answer.\ne.g. Where did we first meet? · Football ground', 1]) : ''}
        ${c.qr === 'voice' ? fileBox(c, 'voice', 'Your voice note <em>needed</em>', '30 to 40 seconds in your own voice. Quiet room, fan off, phone about 15 cm from your mouth. Say their name at the start.', 'audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac') : ''}
        ${c.qr === 'mission' ? fileBox(c, 'voice', 'Your voice recording', 'We send you a short script first. Record it here afterwards, in your own voice.', 'audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac') + fileBox(c, 'clip', 'Short video clips', '2 to 4 clips of 3 to 10 seconds each, up to 20 MB per clip.', 'video/*') : ''}`}`;
    const summary = () => { const left = st.cards.filter(c => cMissing(c).now.length); return { left, done: st.cards.length - left.length }; };
    const allPill = () => !anyInv ? '<span class="pill">Optional</span>' : String(st.all.data.event || '').trim() ? '<span class="pill pa">Complete</span>' : '<span class="pill pw">1 to add</span>';
    const allBlock = () => `<details class="ccard" data-card="0" ${openSet.has(0) ? 'open' : ''}><summary><div><b>For all cards</b><br><span class="muted">${anyInv ? 'Event details for your invites' : 'Event line, logo, anything common'}${st.ref ? ' · your reference screenshot' : ''}</span></div><span class="cpill">${allPill()}</span></summary><div class="cbody">
          ${fld(st.all, ['from', 'Who are the cards from?', 'e.g. Rohan, or Team Finance', 0, 1])}${fld(st.all, anyInv ? ['event', 'Event details for the invites', 'Event: Housewarming\nHosts: The Kulkarni family\nDate and time: 9 May 2027, 10 am\nVenue and map link:\nRSVP name and number:\nAnything else guests should know:', 1] : ['event', 'Event line or hashtag', 'e.g. Goa, 14 February · #RohanKiShaadi', 0, 1])}
          ${fld(st.all, ['note', 'Note for all cards', 'Tone, language, family-friendly or not, colours…', 0])}
          ${fileBox(st.all, 'logo', st.ref ? 'Reference screenshot, logo or your own photo' : 'Logo or your own photo', st.ref ? 'We make an original design inspired by it.' : 'If the same logo or photo goes on every card.', 'image/*')}</div></details>`;
    const draw = () => {
      const ae = document.activeElement, keep = ae && ae.dataset && ae.dataset.f ? [ae.id, ae.selectionStart, ae.selectionEnd] : null, sy = window.scrollY;
      const s = summary(), pct = Math.round(s.done / st.cards.length * 100);
      app.innerHTML = `<div class="wrap"><section style="max-width:820px" class="cpage">
        <div class="kick">Order ${esc(st.id)}</div><h2>Your photos &amp; stories</h2>
        ${!st.open ? `<div class="okbox">Your content is locked because we're already working on your cards.${st.voiceOpen ? ' You can still add voice recordings and clips.' : ''} Need a change? <a href="${waHelp}" target="_blank" rel="noopener">WhatsApp us</a>.</div>`
          : st.submitted ? `<div class="okbox">Submitted on <b>${esc(st.submitted)}</b>. You can still edit until we start designing.</div>`
          : `<p class="muted">Fill in one section per card. It saves as you go, so you can stop and come back with the same link.</p>`}
        <div class="cbar mt"><i style="width:${pct}%"></i></div><p class="muted" id="cprog">${s.done} of ${st.cards.length} card${st.cards.length === 1 ? '' : 's'} ready</p>
        ${anyInv ? allBlock() : ''}${st.cards.map(c => `<details class="ccard" data-card="${c.card}" ${openSet.has(c.card) ? 'open' : ''}><summary><div><b>Card ${c.card}${c.data.name || c.who ? ' · ' + esc(c.data.name || c.who) : ''}</b><br><span class="muted">${esc(c.design === 'REF' ? 'Your own reference' : 'Design ' + c.design)} · ${isInv(c) ? 'Invitation · ' : ''}${esc(QRN[c.qr].split(' (')[0])}</span></div><span class="cpill">${pillOf(c)}</span></summary>
          <div class="cbody">${cardBody(c)}<p class="cmiss">${missTxt(c)}</p></div></details>`).join('')}
        ${anyInv ? '' : allBlock()}
        ${st.open ? `<div class="stepbox mt" id="csub"><h3>${st.submitted ? 'Changed something? Submit again' : 'All done? Submit'}</h3><div id="cleft"></div>
          <label class="check"><input type="checkbox" id="cok"> Everyone on these cards would be comfortable with these photos, names and stories being printed.</label>
          <button type="button" class="btn block mt" id="cgo">Submit to Glasstory</button><p class="muted mt" style="font-size:13px">Your delivery time is counted from the day everything needed is in and the advance is paid.</p></div>` : ''}
        <p class="mt"><a class="btn wa" href="${waHelp}" target="_blank" rel="noopener">Need help? WhatsApp us</a></p></section></div><div class="csave" id="csave" role="status"></div>`;
      leftBox();
      app.querySelectorAll('.ccard').forEach(d => d.ontoggle = () => { const n = +d.dataset.card; d.open ? openSet.add(n) : openSet.delete(n); });
      const go = $('#cgo'); if (go) go.onclick = submit;
      if (keep) { const f = document.getElementById(keep[0]); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(keep[1], keep[2]); } catch (e) {} } } window.scrollTo(0, sy);
    };
    const leftBox = () => { const b = $('#cleft'); if (!b) return; const s = summary(); b.innerHTML = s.left.length ? `<div class="warn">${s.left.slice(0, 6).map(c => `<b>Card ${c.card}</b>: ${esc(cMissing(c).now.join(', '))}`).join('<br>')}${s.left.length > 6 ? `<br>and ${s.left.length - 6} more cards` : ''}</div>` : '<p class="muted">Everything we need is in.</p>'; };
    const refresh = n => { if (!n && anyInv) { markEv(st); app.querySelector('.ccard[data-card="0"] .cpill').innerHTML = allPill(); st.cards.forEach(x => refresh(x.card)); } const c = get(n), d = app.querySelector(`.ccard[data-card="${n}"]`); if (n && d) { d.querySelector('.cpill').innerHTML = pillOf(c); d.querySelector('.cmiss').textContent = missTxt(c); } const s = summary(); $('#cprog').textContent = `${s.done} of ${st.cards.length} card${st.cards.length === 1 ? '' : 's'} ready`; app.querySelector('.cbar i').style.width = s.done / st.cards.length * 100 + '%'; leftBox(); };
    const say = (m, bad) => { const b = $('#csave'); if (b) { b.textContent = m; b.className = 'csave' + (m ? ' on' : '') + (bad ? ' bad' : ''); } };
    const timers = {}, saving = {};
    const push = async n => { clearTimeout(timers[n]); delete timers[n]; if (!draft[n]) return true; if (saving[n]) { await saving[n]; if (!draft[n]) return true; }
      const c = get(n), snap = JSON.stringify(draft[n]); say('Saving…');
      saving[n] = (async () => { try { const r = await apiPost({ action: 'contentSave', id, t, card: n, data: { ...c.data } }); if (!r.ok) throw r; if (JSON.stringify(draft[n]) === snap) { delete draft[n]; save(dk, draft); } say('Saved'); setTimeout(() => say(''), 1500); return true; } catch (e) { say(e && e.err === 'locked' ? 'Locked: we have started designing' : 'Not saved yet. Check your internet.', true); return false; } })();
      const ok = await saving[n]; delete saving[n]; return ok; };
    const edit = e => { const k = e.target.dataset.f; if (!k) return; const n = +e.target.dataset.n, c = get(n); c.data[k] = e.target.value; if (n && c.who && c.data.name == null) c.data.name = c.who; draft[n] = { ...c.data }; save(dk, draft); clearTimeout(timers[n]); timers[n] = setTimeout(() => push(n), 1600); if (k === 'same') { draw(); push(n); } else refresh(n); };
    st.cards.forEach(c => { if (c.who && c.data.name == null) c.data.name = c.who; });
    const sendFile = async (n, kind, name, data) => { await push(n); const r = await apiPost({ action: 'contentFile', id, t, card: n, kind, name, data }); if (!r.ok) throw r; const old = new Set(get(n).files.map(f => f.id)); absorb(r); st.cards.forEach(c => { if (c.who && c.data.name == null) c.data.name = c.who; }); return get(n).files.find(f => !old.has(f.id)); };
    const ERR = { size: 'That file is too big. Send it on WhatsApp as a Document.', max: 'You have reached the limit for this section.', type: 'That file type is not supported.', locked: 'We have started designing. Please WhatsApp us.' };
    const upload = async (n, kind, list) => {
      const room = CLIM[kind] - get(n).files.filter(f => f.kind === kind).length, fs = [...list].slice(0, room); if (list.length > room) toast(`Only ${room} more can be added here`);
      busy++; let small = 0;
      for (let i = 0; i < fs.length; i++) { const f = fs[i]; say(`Uploading ${i + 1} of ${fs.length}… keep this page open`);
        try { let d; if (/^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)) { const p = await photoData(f); d = p.d; if (p.short && p.short < 1200 && kind === 'solo') small++; if (d.startsWith('data:application') || d.startsWith('data:;')) d = d.replace(/^data:[^;]*/, 'data:image/heic'); } else { if (f.size > 20.5e6) throw { err: 'size' }; d = await readFile(f); if (!/^data:(audio|video)/.test(d)) d = d.replace(/^data:[^;]*/, kind === 'clip' ? 'data:video/mp4' : 'data:audio/mpeg'); }
          if (d.length * .75 > 20.9e6) throw { err: 'size' };
          const nf = await sendFile(n, kind, f.name, d); if (nf && /^image\/(jpeg|png|webp)/.test(f.type)) thumbs[nf.id] = URL.createObjectURL(f);
        } catch (e) { toast(ERR[e && e.err] || 'Upload failed. Please try again.'); } }
      busy--; say(''); draw(); if (small) toast('That photo is small and may print soft. Send a bigger one if you have it.');
    };
    const submit = async () => {
      if (!$('#cok').checked) { toast('Please tick the box to confirm'); return; } if (busy) { toast('Please wait for the upload to finish'); return; }
      const s = summary(); if (s.left.length && !confirm(`${s.left.length} card${s.left.length === 1 ? ' is' : 's are'} still missing something. We can't start those until it's in. Submit anyway?`)) return;
      const b = $('#cgo'); b.disabled = true; b.textContent = 'Submitting…';
      try { for (const n of Object.keys(draft)) if (!await push(+n)) throw 0; const miss = st.cards.map(c => { const m = cMissing(c), a = [...m.now, ...m.later]; return a.length ? `Card ${c.card}${c.data.name ? ' (' + c.data.name + ')' : ''}: ${a.join(', ')}` : ''; }).filter(Boolean).join('\n');
        const r = await apiPost({ action: 'contentSubmit', id, t, missing: miss }); if (!r.ok) throw r; absorb(r); draw(); window.scrollTo(0, 0); toast('Submitted. Thank you!'); }
      catch (e) { toast('Could not submit. Please try again.'); b.disabled = false; b.textContent = 'Submit to Glasstory'; }
    };
    let rec = null;
    const record = async (b, n) => {
      if (rec) { rec.stop(); return; }
      let ms; try { ms = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast('Allow the microphone, or add an audio file instead'); return; }
      const parts = [], t0 = Date.now(); rec = new MediaRecorder(ms); rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); if (b.isConnected) b.textContent = `■ Stop · ${s}s`; if (s >= 120 && rec) rec.stop(); }, 500); busy++; b.classList.add('rec'); b.textContent = '■ Stop · 0s';
      rec.onstop = async () => { clearInterval(tick); ms.getTracks().forEach(x => x.stop()); const ty = (rec.mimeType || 'audio/webm').split(';')[0]; rec = null; busy--; const blob = new Blob(parts, { type: ty }); await upload(n, 'voice', [new File([blob], `recording.${/mp4/.test(ty) ? 'm4a' : /ogg/.test(ty) ? 'ogg' : 'webm'}`, { type: ty.replace('video/', 'audio/') })]); };
      rec.start();
    };
    app.oninput = edit; app.onchange = e => { const k = e.target.dataset.up; if (k && e.target.files.length) { upload(+e.target.dataset.n, k, e.target.files); return; } };
    app.onclick = async e => { const b = e.target; if (b.dataset.rec) return record(b, +b.dataset.rec);
      if (b.dataset.rm) { if (!confirm('Remove this file?')) return; b.disabled = true; try { const r = await apiPost({ action: 'contentRemove', id, t, card: +b.dataset.n, file: b.dataset.rm }); if (!r.ok) throw r; absorb(r); draw(); } catch (x) { toast('Could not remove it. Try again.'); b.disabled = false; } } };
    draw();
  }

  // ---------- content check (owner only) ----------
  const adminLoad = async (id, title) => {
    const pin = load('gs_pin', ''); if (!pin) { location.hash = '#admin'; return null; }
    app.innerHTML = `<div class="wrap"><section style="max-width:900px"><p class="muted">Loading…</p></section></div>`; let st; try { st = await api({ contentFor: id, pin }); } catch (e) { st = { ok: false }; }
    if (!st.ok) { app.innerHTML = `<div class="wrap"><section><h2>${title}</h2><div class="warn">${st.err ? 'Could not load this order. Open it again from the Orders page.' : 'The order script needs its update before this page works.'}</div><p class="mt"><a class="btn" href="#admin">Orders</a></p></section></div>`; return null; }
    st.pin = pin; return st;
  };
  const waTo = (phone, msg) => `https://wa.me/91${String(phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(msg)}`;
  async function acontent(id) {
    let st = await adminLoad(id, 'Content'); if (!st) return; markEv(st);
    const KN = { solo: 'Solo photo', together: 'Together', voice: 'Voice', clip: 'Clip', logo: 'Logo / reference' }, LB = { nick: 'Known as', rel: 'How they know each other', good: 'Known for', habit: 'Funny habit', role: 'Role / duty', story: 'Main story', line: 'Closing line', avoid: 'AVOID', quiz: 'Quiz', event: 'Event details', from: 'From', note: 'Note' };
    const files = c => c.files.length ? `<p class="aflinks">${c.files.map(f => `<a href="${esc(f.link)}" target="_blank" rel="noopener">${KN[f.kind]} · ${esc(f.name)}</a>`).join('')}</p>` : '<p class="muted">No files yet.</p>';
    const text = c => Object.entries(LB).filter(([k]) => c.data[k]).map(([k, l]) => `<li><b>${l}</b>: ${esc(c.data[k]).replace(/\n/g, '<br>')}</li>`).join('');
    const link = contentUrl(st.id, st.token), miss = st.cards.map(c => ({ c, m: cMissing(c) })), left = miss.filter(x => x.m.now.length), later = miss.filter(x => !x.m.now.length && x.m.later.length);
    const ask = `Hi ${st.name}, to start your Glasstory order ${st.id} we need the ${st.cards.some(isInv) ? 'event details, guest names, photos and stories' : 'photos and stories for each card'}. Everything goes on this one private page, and it saves as you go:\n${link}\n\nYour delivery time is counted from the day everything is in.`;
    const remind = `Hi ${st.name}, your Glasstory order ${st.id} is almost ready to start. Still needed:\n${[...left.map(x => `• Card ${x.c.card}${x.c.data.name || x.c.who ? ' (' + (x.c.data.name || x.c.who) + ')' : ''}: ${x.m.now.join(', ')}`), ...later.map(x => `• Card ${x.c.card}${x.c.data.name ? ' (' + x.c.data.name + ')' : ''}: ${x.m.later.join(', ')}`)].slice(0, 25).join('\n')}\n\nAdd it here:\n${link}`;
    app.innerHTML = `<div class="wrap"><section style="max-width:900px"><p><a href="#admin">← Orders</a></p><h2>Content · ${esc(st.id)} · ${esc(st.name)}</h2>
      <div class="astats"><div><b>${st.cards.length - left.length}/${st.cards.length}</b>cards ready</div><div><b>${st.submitted ? 'Yes' : 'No'}</b>submitted${st.submitted ? ' ' + esc(st.submitted) : ''}</div><div><b>${[st.all, ...st.cards].reduce((a, c) => a + c.files.length, 0)}</b>files in</div><div><b>${esc(st.status)}</b>status</div></div>
      ${st.status === 'New' ? '<div class="warn mt">The advance is not marked as paid. Don\'t start designing yet.</div>' : ''}
      <div class="stepbox mt"><h3>Customer's upload link</h3><p style="word-break:break-all"><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></p><p class="mt btnrow"><a class="btn wa" href="${waTo(st.phone, ask)}" target="_blank" rel="noopener">Send link on WhatsApp</a>${left.length || later.length ? `<a class="btn wa" href="${waTo(st.phone, remind)}" target="_blank" rel="noopener">Remind what's missing</a>` : ''}${st.folder ? `<a class="btn ghost" href="${esc(st.folder)}" target="_blank" rel="noopener">Open Drive folder</a>` : ''}</p></div>
      ${text(st.all) || st.all.files.length ? `<div class="pcard"><div class="phead"><b>For all cards</b></div><ul class="olist">${text(st.all)}</ul>${files(st.all)}</div>` : ''}
      ${miss.map(({ c, m }) => `<div class="pcard"><div class="phead"><b>Card ${c.card} · ${esc(c.data.name || c.who || 'No name yet')}</b><span class="muted">${isInv(c) ? 'Invitation · ' : ''}Design ${esc(c.design)} · ${esc(QRN[c.qr].split(' (')[0])}</span><span class="pill ${m.now.length ? 'pw' : 'pa'}">${m.now.length ? 'Incomplete' : m.later.length ? 'Can start' : 'Complete'}</span></div>
        ${c.data.same ? `<p>Same as card ${esc(c.data.same)}.</p>` : `${m.now.length ? `<p class="warn">Missing: ${esc(m.now.join(', '))}</p>` : ''}${m.later.length ? `<p class="muted">To follow: ${esc(m.later.join(', '))}</p>` : ''}<ul class="olist">${text(c)}</ul>${files(c)}`}</div>`).join('')}
      <p class="muted mt" style="font-size:13px">Drive links open when you are signed in as ${esc(C.email)}.</p>
      ${['Delivered', 'Cancelled'].includes(st.status) ? '<p class="mt" style="text-align:right"><button class="linkbtn" id="cpur" style="color:#b3261e">Delete the customer\'s raw files</button></p>' : ''}</section></div>`;
    const p = $('#cpur'); if (p) p.onclick = async () => { if (prompt('This moves all photos, voice notes and clips for this order to the bin. We promise customers this within 60 days of delivery. Type DELETE to confirm.') !== 'DELETE') return; try { const r = await apiPost({ action: 'contentPurge', pin: st.pin, id }); if (!r.ok) throw r; toast('Raw files deleted'); acontent(id); } catch (e) { toast('Could not delete. Try again.'); } };
  }

  // ---------- workshop job sheet (owner only) ----------
  async function jobsheet(id) {
    const st = await adminLoad(id, 'Job sheet'); if (!st) return; let pr = {}; try { pr = await api({ proofsFor: id, pin: st.pin }); } catch (e) {}
    if (!pr.ok) { app.innerHTML = `<div class="wrap"><section><h2>Job sheet</h2><div class="warn">Could not load the approvals for this order, so the job sheet is not shown. Refresh and try again.</div></section></div>`; return; }
    const signed = !!pr.signed, by = {}; st.cards.forEach(c => { const f = (C.finishes.find(x => x.id === c.finish) || C.finishes[0]).id; by[f] = (by[f] || 0) + 1; });
    const FN = f => f === 'clear' ? 'Clear' : (C.finishes.find(x => x.id === f) || {}).name || f, sp = n => Math.ceil(n / 8);
    const qty = st.cards.length, spare = Object.values(by).reduce((a, n) => a + sp(n), 0), ad = {}; st.items.forEach(it => Object.entries(it.addons || {}).forEach(([k, v]) => { if (+v) ad[k] = (ad[k] || 0) + +v; }));
    const nm = c => { const s = c.data.same ? st.cards[c.data.same - 1] : null, p = (pr.cards || []).find(x => x.card === c.card); return (p && p.who) || (s ? s.data.name : c.data.name) || c.who || ''; };
    const col = c => { let n = 0; for (const it of st.items) { n += +it.qty || 0; if (c.card <= n) return it.colours || ''; } return ''; }, pf = c => `${st.id}-C${String(c.card).padStart(2, '0')}${nm(c) ? '-' + nm(c).replace(/[^\w]+/g, '') : ''}.pdf`, cu = st.customer || {}, dt = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–', qr = st.cards.filter(c => c.qr !== 'none').length;
    const jnotes = st.items.map(it => { const n = [it.changes, it.notes].filter(Boolean).join(' · '); return n && `Design ${it.design} × ${it.qty}: ${n}`; }).filter(Boolean);
    app.innerHTML = `<div class="wrap noprint"><section style="padding-bottom:0"><p><a href="#admin">← Orders</a></p>${signed ? '' : '<div class="warn"><b>Do not cut or print yet.</b> The customer has not signed off the proofs.</div>'}<p class="mt"><button class="btn" id="pr">Print job sheet</button></p></section></div>
      <div class="quote job"><div class="qhead"><div><div class="qbrand">Job sheet</div><b>${esc(st.id)}</b> · ${esc(st.name)}</div><div style="text-align:right">Needed by <b>${dt(cu.needby)}</b><br><span class="muted">Printed ${dt(new Date())}</span></div></div>
      <div class="${signed ? 'jok' : 'jno'}">${signed ? `Approved for printing by ${esc(pr.signedBy)} on ${esc(pr.signedAt)}` : 'NOT APPROVED: DO NOT CUT OR PRINT'}</div>
      <h3>1 · Materials</h3><table class="jt"><tr><th>Item</th><th>Needed</th><th>Spare</th><th>Total</th><th>Ready</th></tr>
        ${Object.entries(by).map(([f, n]) => `<tr><td>A4 glass, 300 × 210 mm, 5 mm thick, polished edges · <b>${esc(FN(f))}</b></td><td>${n}</td><td>${sp(n)}</td><td><b>${n + sp(n)}</b></td><td>☐</td></tr>`).join('')}
        <tr><td>Stand</td><td>${qty}</td><td>0</td><td><b>${qty}</b></td><td>☐</td></tr>
        ${Object.entries(ad).map(([k, n]) => `<tr><td>${esc((C.addons.find(a => a.id === k) || { name: k }).name)}</td><td>${n}</td><td>0</td><td><b>${n}</b></td><td>☐</td></tr>`).join('')}
        <tr><td>Protective packing</td><td>${qty}</td><td>0</td><td><b>${qty}</b></td><td>☐</td></tr></table>
      <p class="jn">Total glass to cut: <b>${qty + spare} pieces</b> (${qty} card${qty === 1 ? '' : 's'} + ${spare} spare). Not toughened. Maximum size 300 × 210 mm, maximum thickness 5 mm. Glass cut on: ________</p>
      ${jnotes.length ? `<p class="jn"><b>Customer notes (check for a smaller size):</b><br>${jnotes.map(esc).join('<br>')}</p>` : ''}
      <h3>2 · Cards</h3><table class="jt jc"><tr><th>#</th><th>Name</th><th>Print file</th><th>Glass</th><th>QR</th><th>Cut</th><th>Print</th><th>QR test</th><th>Stand</th><th>Pack</th></tr>
        ${st.cards.map(c => `<tr><td>${c.card}</td><td><b>${esc(nm(c) || '–')}</b>${isInv(c) ? '<br><small>Invite</small>' : ''}</td><td class="jf">${esc(pf(c))}</td><td>${esc(FN((C.finishes.find(x => x.id === c.finish) || C.finishes[0]).id))}${c.finish === 'backpaint' && col(c) ? `<br><small>${esc(col(c))}</small>` : ''}</td><td>${c.qr === 'none' ? '–' : c.qr === 'voice' ? 'Voice' : 'Mission'}</td><td>☐</td><td>☐</td><td>${c.qr === 'none' ? '–' : '☐'}</td><td>☐</td><td>☐</td></tr>`).join('')}</table>
      <h3>3 · Check before packing</h3><ul class="jl"><li>☐ Every name and photo matches the approved proof</li><li>☐ No scratches, chips or sharp edges</li>${qr ? `<li>☐ All ${qr} QR codes scanned on a phone, and each opens the right video</li>` : ''}<li>☐ Glass cleaned, stand fits firmly</li><li>☐ Each card wrapped separately, corners protected, box marked FRAGILE · GLASS</li><li>☐ Photo taken of the packed box</li></ul>
      <h3>4 · Dispatch</h3><table class="jt"><tr><td><b>${esc(st.name)}</b> · ${esc(st.phone)}<br>${esc(cu.address || '')}</td><td>Balance <b>${rs(pr.balance)}</b><br>☐ Received</td><td>Sent by ____________<br>Tracking ____________</td></tr></table></div>`;
    $('#pr').onclick = () => { if (signed || confirm('The customer has not signed off yet. Print it only as a draft?')) window.print(); };
  }

  function play(id) {
    if (!SV.has(id)) id = '001'; const d = D.find(x => x.id === id);
    app.innerHTML = `<div class="wrap"><section style="max-width:460px;margin:0 auto;text-align:center">
      <div class="kick">Sample QR video · ${esc(d.name)}</div><h2 style="margin:6px 0 12px">This is what they see when they scan their card</h2>
      <video class="playv" src="media/sv/${id}.mp4?v=2" poster="${img(id)}" controls playsinline preload="metadata"></video>
      <p class="muted mt" style="font-size:14px">Sample with a demo narrator voice. Your real video uses your own photos and your own voice recording.</p>
      <p class="mt"><a class="btn" href="#design-${id}">Make this card yours</a> &nbsp; <a class="btn ghost" href="#designs">See all designs</a></p></section></div>`;
  }

  const MS = window.MISSIONS || [];
  const mtile = x => `<a class="mtile" href="#m-${x.id}"><img loading="lazy" src="media/mv/${x.id}.jpg" alt="${esc(x.name)} sample"><span class="mplay">▶</span><div><b>${esc(x.name)}</b><small>For ${/^[aeiou]/i.test(x.who) ? 'an' : 'a'} ${esc(x.who.toLowerCase())}</small></div></a>`;
  function missions() {
    app.innerHTML = `<div class="wrap"><section>
      <div class="kick">QR Mission · samples</div>
      <h2>They scan. They answer. Then it plays.</h2>
      <p class="muted" style="max-width:640px">With QR Mission, the QR on the card opens a short quiz that only your friend can answer. Get through it and their own mission video opens, made in the same style as their card. Tap any sample to try it the way they would.</p>
      <p style="max-width:640px" class="mt"><b>These are only samples.</b> You are not limited to these styles: your mission is made to match whichever card design you choose, any of the 200+, or a new style made for you.</p>
      <h3 class="mt">Sample missions</h3>
      <div class="mgrid mt">${MS.filter(x => x.set === 2).map(mtile).join('')}</div>
      <h3 class="mt" style="margin-top:34px">More samples</h3>
      <div class="mgrid mt">${MS.filter(x => x.set !== 2).map(mtile).join('')}</div>
      <p class="muted mt" style="font-size:14px;max-width:640px">These are samples: the names and stories are invented and the voice is a demo narrator. In your order the questions, the stories and the voice are yours. We only make QR videos with <b>your own voice recording</b>.</p>
      <p class="mt"><a class="btn" href="#designs">Choose a design</a> &nbsp; <a class="btn ghost" href="#videos">More sample videos</a></p>
    </section></div>`;
  }
  function mission(id) {
    const x = MS.find(v => v.id === id) || MS[0]; if (!x) return notFound();
    app.innerHTML = `<div class="wrap"><section class="msec">
      <div class="mg" id="mg" style="--mb:${x.bg};--mf:${x.fg};--ma:${x.ac};--mh:${x.hc};--mfont:'M-${x.font}'">
        <div class="mgtop"><span>QR Mission · sample</span><span id="mgdots"></span></div>
        <div class="mgbody" id="mgb"></div>
      </div>
      <video class="mgv" id="mgv" src="media/mv/${x.id}.mp4" poster="media/mv/${x.id}.jpg" playsinline preload="auto" controls hidden></video>
      <div id="mgafter" hidden>
        <p class="muted" style="font-size:14px">Sample with invented names and a demo narrator voice. Your real video uses your own stories, photos and voice recording, and you choose the questions.</p>
        <p class="mt btnrow" style="justify-content:center"><button type="button" class="btn ghost" id="mgre">Play it again</button><a class="btn" href="#missions">Try another mission</a></p>
        <p class="mt"><a class="linkbtn" href="#designs">Add QR Mission to a card</a></p>
      </div>
    </section></div>`;
    const b = $('#mgb'), v = $('#mgv'), dots = $('#mgdots'); let i = 0, busy = false;
    const draw = () => {
      const q = x.qs[i]; dots.textContent = `${i + 1} / ${x.qs.length}`;
      b.innerHTML = `<div class="mgk">${esc(x.gate)}</div><h3 class="mgq">${esc(q.q)}</h3><div class="mgopts">${q.a.map(a => `<button type="button" class="mgo">${esc(a)}</button>`).join('')}</div><div class="mgr" id="mgr">&nbsp;</div>`;
      b.querySelectorAll('.mgo').forEach(o => o.onclick = () => {
        if (busy) return; busy = true; o.classList.add('on'); $('#mgr').textContent = q.r;
        const last = i === x.qs.length - 1;
        if (last) { try { v.muted = false; const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.currentTime = 0; }).catch(() => {}); } catch (e) {} }
        setTimeout(() => { busy = false; if (!document.body.contains(b)) return; if (last) grant(); else { i++; draw(); } }, 900);
      });
    };
    const grant = () => {
      dots.textContent = '';
      b.innerHTML = `<div class="mgk">${esc(x.name)}</div><div class="mggrant">${esc(x.grant)}</div><div class="mgbar"><i></i></div>`;
      setTimeout(() => { if (!document.body.contains(v)) return; $('#mg').hidden = true; v.hidden = false; $('#mgafter').hidden = false; v.currentTime = 0; v.play().catch(() => {}); }, 1300);
    };
    $('#mgre').onclick = () => { v.pause(); v.hidden = true; $('#mgafter').hidden = true; $('#mg').hidden = false; i = 0; draw(); window.scrollTo(0, 0); };
    draw();
  }
  function about() {
    app.innerHTML = `<div class="wrap"><section style="max-width:720px">
      <div class="kick">Our story</div>
      <h2>It started with a groom and a boring hamper.</h2>
      <div class="story">
        <p>With his wedding coming up, a groom in Bangalore had to ask his boys to stand by him. Everyone sends the same thing: a hamper, a box, a card nobody keeps. He wanted to do it differently, with something that had a personal touch for each of them.</p>
        <p>So he made every one of his groomsmen a glass card of their own. Their name, their stories, the inside jokes only that group would get, and a QR that opened a video made just for them.</p>
        <p>The boys loved them. Then they wanted to see each other's. Then other people started asking where they could get one.</p>
        <p>That gift became ${esc(C.brand)}. We come from a Bangalore glass family that has been in the trade since 1987, so the glass is cut, polished and printed in-house. Every card is made to order, with your people's own stories.</p>
      </div>
      <p class="mt btnrow"><a class="btn" href="#designs">Choose a design</a><a class="btn ghost" href="#missions">Try a QR Mission</a></p>
    </section></div>`;
  }

  function notFound() { app.innerHTML = `<div class="wrap"><section><h2>Page not found</h2><p class="mt"><a class="btn" href="#home">Home</a></p></section></div>`; }

  // ---------- router ----------
  function route() {
    { const cur = (location.hash || '#home').slice(1), key = cur.startsWith('design') || cur.startsWith('theme') ? 'designs' : (cur === 'missions' || cur.startsWith('m-') || cur.startsWith('play-')) ? 'videos' : cur; document.querySelectorAll('.top nav .links a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#' + key)); }
    app.onclick = app.oninput = app.onchange = null;
    const h = decodeURIComponent(location.hash.slice(1)) || 'home';
    window.scrollTo(0, 0);
    const m = (p) => h.startsWith(p) ? h.slice(p.length) : null;
    if (h === 'home') home();
    else if (h === 'designs') designs('');
    else if (m('theme-') != null) designs(m('theme-'));
    else if (m('design-') != null) design(m('design-'));
    else if (m('edit-') != null) { const i = +m('edit-'); cart[i] ? design(cart[i].design, i) : cartView(); }
    else if (h === 'cart') cartView();
    else if (h === 'checkout') checkout();
    else if (m('done-') != null) done(m('done-'));
    else if (h === 'how') how();
    else if (h === 'videos') videos();
    else if (h === 'corporate') corporate();
    else if (h === 'invites') invites();
    else if (h === 'gifts') gifts();
    else if (h === 'faq') faq();
    else if (h === 'printed-glass') printed();
    else if (m('quote-') != null) quote(m('quote-'));
    else if (m('play-') != null) play(m('play-'));
    else if (h === 'missions') missions();
    else if (m('m-') != null) mission(m('m-'));
    else if (h === 'about') about();
    else if (h === 'admin') admin();
    else if (m('content-') != null) content(m('content-'));
    else if (m('acontent-') != null) acontent(m('acontent-'));
    else if (m('job-') != null) jobsheet(m('job-'));
    else if (m('proof-') != null) proof(m('proof-'));
    else if (m('aproof-') != null) aproof(m('aproof-'));
    else notFound();
  }

  $('#logo').textContent = C.brand;
  document.title = `GLASSTORY · Personalised Glass Keepsakes`;
  $('#foot').innerHTML = `<b>${esc(C.brand)}</b> · ${esc(C.tagline)}<br><a href="#about">Our story</a> · <a href="#missions">QR Mission samples</a> · <a href="#printed-glass">Printed Glass</a> · <a href="#faq">FAQ &amp; terms</a><br>${esc(C.address || C.city)}<br> <a href="https://wa.me/${C.whatsapp}">WhatsApp +91 ${esc(C.whatsapp.slice(2, 7))} ${esc(C.whatsapp.slice(7))}</a>${C.email ? ` · <a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : ''} · <a href="https://instagram.com/${esc(C.instagram)}" target="_blank" rel="noopener">Instagram @${esc(C.instagram)}</a>`;
  setCart(cart);
  window.addEventListener('hashchange', route);
  route();
})();
