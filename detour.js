/* Détourage automatique d'un objet posé sur un fond plutôt uni.
   Principe : on apprend la couleur du fond sur les bords de la photo, on repère ce qui s'en
   écarte, on garde la plus grosse forme bien centrée, on bouche les trous et on lisse.
   Pur calcul sur des pixels (aucune dépendance) : Detour.detect(rgba, largeur, hauteur). */
(function (root) {
  'use strict';

  const LUT = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const F = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const WL_DARK = 0.3, WL_LIGHT = 0.55; // la luminosité compte peu, surtout quand c'est plus sombre : ça ignore la plupart des ombres
  const MAX_BACKGROUND_NOISE = 8;

  function toLab(px, n) {
    const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = LUT[px[p]], g = LUT[px[p + 1]], b = LUT[px[p + 2]];
      const fx = F((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
      const fy = F(0.2126 * r + 0.7152 * g + 0.0722 * b);
      const fz = F((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
      L[i] = 116 * fy - 16; A[i] = 500 * (fx - fy); B[i] = 200 * (fy - fz);
    }
    return [L, A, B];
  }

  function boxBlur(src, w, h, r) {
    const k = 2 * r + 1, tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { tmp[o + x] = s / k; s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { out[y * w + x] = s / k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
    }
    return out;
  }

  function solve(M, r) {
    const n = r.length, a = M.map((row, i) => row.concat(r[i]));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
      if (Math.abs(a[p][i]) < 1e-9) return null;
      [a[i], a[p]] = [a[p], a[i]];
      for (let j = i + 1; j < n; j++) { const f = a[j][i] / a[i][i]; for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k]; }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let k = i + 1; k < n; k++) s -= a[i][k] * x[k]; x[i] = s / a[i][i]; }
    return x;
  }

  // Surface colorée avec un éclairage radial, ajustée sur les pixels de bord retenus
  function fitSurface(ids, use, ch, w, h) {
    const size = 4, M = Array.from({ length: size }, () => new Array(size).fill(0)), r = new Array(size).fill(0);
    let n = 0, sv = 0;
    for (let k = 0; k < ids.length; k++) {
      if (!use[k]) continue;
      const i = ids[k], x = (i % w) / w - 0.5, y = Math.floor(i / w) / h - 0.5, v = ch[i];
      const b = [1, x, y, Math.hypot(x, y)];
      n++; sv += v;
      for (let a = 0; a < size; a++) {
        r[a] += b[a] * v;
        for (let c = 0; c < size; c++) M[a][c] += b[a] * b[c];
      }
    }
    if (!n) return [0, 0, 0, 0];
    return solve(M, r) || [sv / n, 0, 0, 0];
  }

  const median = (arr) => { const s = Float32Array.from(arr).sort(); return s.length ? s[s.length >> 1] : 0; };
  const percentile = (arr, p) => { const s = Float32Array.from(arr).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };

  function morph(mask, w, h, r, dil) {
    const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = dil ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const xx = x + d; if (xx < 0 || xx >= w) continue;
        if (dil ? mask[y * w + xx] : !mask[y * w + xx]) { v = dil ? 1 : 0; break; }
      }
      tmp[y * w + x] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = dil ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const yy = y + d; if (yy < 0 || yy >= h) continue;
        if (dil ? tmp[yy * w + x] : !tmp[yy * w + x]) { v = dil ? 1 : 0; break; }
      }
      out[y * w + x] = v;
    }
    return out;
  }

  function fillHoles(mask, w, h, filled) {
    const n = w * h, seen = new Uint8Array(n), st = new Int32Array(n); let sp = 0;
    const push = (p) => { if (!mask[p] && !seen[p]) { seen[p] = 1; st[sp++] = p; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (sp) {
      const p = st[--sp], x = p % w;
      if (x > 0) push(p - 1);
      if (x < w - 1) push(p + 1);
      if (p >= w) push(p - w);
      if (p < n - w) push(p + w);
    }
    for (let i = 0; i < n; i++) if (!mask[i] && !seen[i]) { mask[i] = 1; if (filled) filled[i] = 1; }
  }

  function components(mask, w, h) {
    const n = w * h, lab = new Int32Array(n), st = new Int32Array(n), comps = [null];
    const maxComponents = Math.max(128, Math.min(4096, Math.floor(n * 0.02)));
    let nl = 0;
    for (let s = 0; s < n; s++) {
      if (!mask[s] || lab[s]) continue;
      nl++; let sp = 0, area = 0, sx = 0, sy = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
      if (nl > maxComponents) return null;
      st[sp++] = s; lab[s] = nl;
      while (sp) {
        const p = st[--sp], x = p % w, y = (p - x) / w;
        area++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && mask[p - 1] && !lab[p - 1]) { lab[p - 1] = nl; st[sp++] = p - 1; }
        if (x < w - 1 && mask[p + 1] && !lab[p + 1]) { lab[p + 1] = nl; st[sp++] = p + 1; }
        if (y > 0 && mask[p - w] && !lab[p - w]) { lab[p - w] = nl; st[sp++] = p - w; }
        if (y < h - 1 && mask[p + w] && !lab[p + w]) { lab[p + w] = nl; st[sp++] = p + w; }
      }
      comps.push({ area, cx: sx / area, cy: sy / area, x0, y0, x1, y1 });
    }
    return { lab, comps };
  }

  function otsu(values, max, bins) {
    const hist = new Float64Array(bins); let total = 0;
    for (let i = 0; i < values.length; i++) { hist[Math.min(bins - 1, Math.floor(values[i] / max * bins))]++; total++; }
    let sumAll = 0; for (let i = 0; i < bins; i++) sumAll += i * hist[i];
    let wB = 0, sumB = 0, best = 0, bestT = 0;
    for (let t = 0; t < bins; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = total - wB; if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sumAll - sumB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; bestT = t; }
    }
    return (bestT + 1) * max / bins;
  }

  /** Renvoie { mask, w, h, bbox:{x0,y0,x1,y1}, frac } ou null si aucun objet net n'est trouvé. */
  function detect(px, w, h) {
    const n = w * h;
    const lab = toLab(px, n).map((c) => boxBlur(c, w, h, 1));

    // 1. fond : surface de couleur ajustée sur les quatre coins (le jeu occupe souvent le centre
    //    et touche les bords : le pourtour complet fausserait la couleur du fond).
    const rw = Math.max(4, Math.round(0.08 * Math.min(w, h))), ids = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const side = (x < rw || x >= w - rw), edge = (y < rw || y >= h - rw);
      if (side && edge) ids.push(y * w + x);
    }
    const use = new Uint8Array(ids.length).fill(1);
    let coef = lab.map((c) => fitSurface(ids, use, c, w, h));
    const pred = (c, i) => {
      const x = (i % w) / w - 0.5, y = Math.floor(i / w) / h - 0.5, a = coef[c];
      return a[0] + a[1] * x + a[2] * y + a[3] * Math.hypot(x, y);
    };
    const dist = (i) => {
      const dl0 = lab[0][i] - pred(0, i), dl = dl0 * (dl0 < 0 ? WL_DARK : WL_LIGHT), da = lab[1][i] - pred(1, i), db = lab[2][i] - pred(2, i);
      return Math.sqrt(dl * dl + da * da + db * db);
    };
    const mags = ids.map(dist), lim = median(mags) * 3 + 3;
    mags.forEach((m, k) => { use[k] = m <= lim ? 1 : 0; });
    coef = lab.map((c) => fitSurface(ids, use, c, w, h));
    const edge = []; ids.forEach((i, k) => { if (use[k]) edge.push(dist(i)); });
    const noise = percentile(edge, 0.95);
    if (noise > MAX_BACKGROUND_NOISE) return null;

    // 2. écart au fond pour chaque pixel, puis seuil automatique
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = dist(i);
    // Otsu seul se laisse piéger par une étiquette très colorée : on le plafonne à un seuil proche du bruit du fond
    const base = Math.max(Math.min(otsu(d, 100, 128) * 0.85, Math.max(noise * 3.5, 14)), noise * 1.8, 5);

    // 3. plusieurs seuils : une photo serrée ou un fond texturé fait échouer un seuil unique.
    //    On garde le premier résultat crédible, sinon le meilleur des essais.
    let fallback = null, bestColor = null;
    for (const f of [1, 0.72, 1.4, 0.45]) {
      const r = build(d, w, h, base * f);
      if (!r || r.frac < 0.015 || r.frac > 0.93) continue;
      if (r.strict && r.frac >= 0.12) return r;
      if (!fallback || r.score > fallback.score) fallback = r;
      if (r.strict && (!bestColor || r.frac > bestColor.frac)) bestColor = r;
    }
    let best = fallback || bestColor;
    if (!best || best.frac < 0.15) {
      const edge = buildEdges(lab[0], w, h);
      if (edge && edge.strict && (!best || edge.frac > best.frac * 1.35)) return edge;
      if (edge && !best) best = edge;
    }
    return best && best.touches <= 3 && best.fill >= 0.15 ? best : null;
  }

  /** Masque + nettoyage + sélection de la forme principale pour un seuil donné. */
  function build(d, w, h, thr) {
    const n = w * h;
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) mask[i] = d[i] > thr ? 1 : 0;
    return finish(mask, w, h);
  }

  /** Variante pour les objets clairs sur fond clair : le contour suffit à fermer la forme. */
  function buildEdges(L, w, h) {
    const n = w * h, g = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      g[i] = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + w] - L[i - w]);
    }
    const thr = Math.max(8, percentile(g, 0.9));
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) mask[i] = g[i] > thr ? 1 : 0;
    return finish(mask, w, h);
  }

  function finish(mask, w, h) {
    const n = w * h;

    // pixels rebouchés (trou central, reflets…) : ils seront réparés avec les couleurs voisines
    const holes = new Uint8Array(n);

    // fermeture (bouche les petites fentes), ouverture (retire les poussières), trous
    mask = morph(morph(mask, w, h, 2, true), w, h, 2, false);
    mask = morph(morph(mask, w, h, 1, false), w, h, 1, true);
    fillHoles(mask, w, h, holes);

    // on garde la forme la plus grosse et la plus centrée
    const found = components(mask, w, h);
    if (!found) return null;
    const { lab: cl, comps } = found;
    if (comps.length < 2) return null;
    const diag = Math.hypot(w / 2, h / 2);
    let best = 0, bestScore = -1;
    for (let k = 1; k < comps.length; k++) {
      const c = comps[k];
      const central = 1 - 0.5 * Math.hypot(c.cx - w / 2, c.cy - h / 2) / diag;
      const score = c.area * Math.max(0.15, central);
      if (score > bestScore) { bestScore = score; best = k; }
    }
    const main = comps[best];
    const selected = new Uint8Array(comps.length);
    selected[best] = 1;
    // morceaux proches de la forme principale (télécommande, câble, notice…) : on les garde aussi
    for (let k = 1; k < comps.length; k++) {
      if (k === best) continue;
      const c = comps[k];
      if (c.area < main.area * 0.06) continue;
      const pad = Math.max(6, Math.round(0.04 * Math.max(w, h)));
      if (c.x1 < main.x0 - pad || c.x0 > main.x1 + pad || c.y1 < main.y0 - pad || c.y0 > main.y1 + pad) continue;
      selected[k] = 1;
    }
    const keep = new Uint8Array(n);
    for (let i = 0; i < n; i++) keep[i] = selected[cl[i]] ? 1 : 0;

    // recolle les zones transparentes internes (trou central d’un CD, reflets, poignée…)
    // fermeture large : les trous et les fentes se bouchent, le contour extérieur est conservé
    const seal = Math.max(3, Math.round(0.04 * Math.max(w, h)));
    let solid = morph(keep, w, h, seal, true);
    fillHoles(solid, w, h, holes);
    solid = morph(solid, w, h, seal, false);
    for (let i = 0; i < n; i++) if (solid[i] && !keep[i]) holes[i] = 1;

    // bords lissés puis resserrés d'un cran (évite la frange de fond)
    const soft = boxBlur(Float32Array.from(solid), w, h, 2);
    let fin = new Uint8Array(n);
    for (let i = 0; i < n; i++) fin[i] = soft[i] > 0.5 ? 1 : 0;
    fin = morph(fin, w, h, 1, false);

    // contrôles de vraisemblance
    let area = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < n; i++) if (fin[i]) {
      area++; const x = i % w, y = (i - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!area) return null;
    const frac = area / n;
    const fill = area / ((x1 - x0 + 1) * (y1 - y0 + 1));
    const touches = (x0 <= 1) + (y0 <= 1) + (x1 >= w - 2) + (y1 >= h - 2);
    const repaired = new Uint8Array(n);
    for (let i = 0; i < n; i++) repaired[i] = holes[i] && fin[i] ? 1 : 0;
    return {
      mask: fin, holes: repaired, w, h, bbox: { x0, y0, x1, y1 }, frac, fill, touches,
      strict: frac >= 0.03 && frac <= 0.93 && touches < 3 && fill >= 0.3,
      score: frac * Math.max(0.2, fill) * (1 - 0.06 * touches)
    };
  }

  const api = { detect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Detour = api;
})(typeof window !== 'undefined' ? window : globalThis);
