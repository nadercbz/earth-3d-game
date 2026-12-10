// Brücken über Straßen, Gleise und Wege im Ortsworker (Wunsch Nr. 95, 09.11.2026, Nader: "Auch alle Brücken überall in Berlin sollen richtig gebaut sein,
// wie richtige Brücken ... Kann ich drunterherfahren oder drüberfahren?"). Bisher wurden nur Brücken über Wasser als Bauwerk gebaut, Brücken über
// Straßen und Gleise lagen flach auf dem Boden und kreuzten die untere Straße ebenerdig.
// Feste Regel: eine Straße mit brunnel=bridge, die eine Straße einer tieferen Ebene, ein ebenerdiges Gleis oder einen Weg kreuzt, ist ein Bauwerk.
// Aufeinanderfolgende Brückenstücke werden zu einem Lauf verbunden. Seine Zufahrten werden zu Rampen (bis RAMPE Meter, immer 8 m vor der nächsten
// Einmündung, Kreuzung oder Querung) und gehören zur Brücke. Die Rampen bleiben Linien der Straße (Verkehr fährt hinauf), sie haben nur keine
// Fahrbahn am Boden mehr. Die Höhen rechnet kit/bruecke.js: über jeder Kreuzung die Durchfahrtshöhe KLAR (Oberkante Fahrbahn über dem Boden),
// auf den Rampen höchstens rund 6 %, im Notfall 10 %.
// Ausgabe je Brücke: { p, w, hw, ueber, x: [[x, z, klar, ausdehnung], ...] Kreuzungen, k: [[x, z], [x, z]] Enden des Brückenteils, glieder: Linien }

export const BRUECKEN_UEBER_VERKEHR = true;   // Schalter: erst nach der Prüfung im Spiel an. Prüfstände in node setzen globalThis.__brueckeTest
export const RAMPE = 110, KLAR = { strasse: 5.9, bahn: 7.2, weg: 4.4 };   // 4,7 m, 6,0 m und 3,2 m lichte Höhe plus rund 1,2 m Überbau
const FANG = 1.8, RAND = 8;

export const laengeL = l => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
export const box = l => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of l) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, z0, x1, z1]; };
export const ueberlapp = (a, b, r = 2) => a[0] - r <= b[2] && b[0] - r <= a[2] && a[1] - r <= b[3] && b[1] - r <= a[3];
// Linie bei Abstand d teilen: [Anfang bis d, d bis Ende]
function teile(l, d) {
  let s = 0;
  for (let i = 1; i < l.length; i++) { const L = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (s + L >= d) { const t = (d - s) / Math.max(L, 1e-6), q = [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; return [[...l.slice(0, i), q], [q, ...l.slice(i)]]; } s += L; }
  return [l.slice(), [l[l.length - 1], l[l.length - 1]]];
}
function punktBei(l, d) {
  let s = 0;
  for (let i = 1; i < l.length; i++) { const L = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (s + L >= d) { const t = (d - s) / Math.max(L, 1e-6); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; } s += L; }
  return l[l.length - 1].slice();
}
// Schnittpunkte zweier Linien: Abstand auf a und Sinus des Winkels
export function schnitte(a, b) {
  const o = []; let sa = 0;
  for (let i = 1; i < a.length; i++) {
    const [ax, az] = a[i - 1], [bx, bz] = a[i], La = Math.hypot(bx - ax, bz - az); if (La < 1e-6) continue;
    for (let j = 1; j < b.length; j++) {
      const [cx, cz] = b[j - 1], [dx, dz] = b[j], r = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(r) < 1e-9) continue;
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / r, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / r;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { const Lb = Math.hypot(dx - cx, dz - cz) || 1; o.push({ d: sa + t * La, sin: Math.abs(r) / (La * Lb) }); }
    }
    sa += La;
  }
  return o;
}
// Abstand des Punktes q entlang l (Projektion) und quer dazu
export function projektion(l, q) {
  let s = 0, best = { s: 0, d: Infinity };
  for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, L = Math.sqrt(L2), t = L2 > 0 ? Math.min(1, Math.max(0, ((q[0] - ax) * dx + (q[1] - az) * dz) / L2)) : 0, d = Math.hypot(ax + dx * t - q[0], az + dz * t - q[1]); if (d < best.d) best = { s: s + t * L, d }; s += L; }
  return best;
}

// strassenLinien wie in kit/ortbau.js. gleise: [{ l, art: 'bahn' | 'strasse' }] ebenerdige Gleise, wege: Linien der Fuß und Radwege am Boden.
// bekannt: Linien, die schon Brücke sind (über Wasser). Teilt die Zufahrten der Brücken (Rampe und Rest bleiben Linien derselben Straße)
export function brueckenSammeln(strassenLinien, gleise = [], wege = [], { bekannt = new Set(), halb = 600 } = {}) {
  if (!BRUECKEN_UEBER_VERKEHR && !globalThis.__brueckeTest) return [];
  const ebene = s => s.f.p.brunnel === 'bridge' ? Math.max(1, +s.f.p.layer || 1) : (+s.f.p.layer || 0);
  const amRand = q => Math.abs(q[0]) > halb - 2 || Math.abs(q[1]) > halb - 2;
  // Brückenstücke zu Läufen verbinden (Enden auf 1,6 m, in gerader Fortsetzung bis 3,5 m, gleiche Ebene, Breite höchstens 2,5 m verschieden)
  const laeufe = [];
  for (const s of strassenLinien) {
    if (s.tunnel || s.f.p.brunnel !== 'bridge' || /service|track|path|steps|footway|cycleway|pedestrian/.test(s.hw)) continue;
    for (const l of s.f.linien) if (l.length >= 2 && !bekannt.has(l) && laengeL(l) > 2) laeufe.push({ p: l.slice(), gl: [l], s, e: ebene(s), w: s.w });
  }
  if (globalThis.__brueckeLog) for (const l of laeufe) globalThis.__brueckeLog.push({ a: l.p[0], b: l.p[l.p.length - 1], L: Math.round(laengeL(l.p)), w: l.w, e: l.e, hw: l.s.hw, n: l.p.length });   // nur für Prüfstände in node
  const nah = (q, r) => Math.hypot(q[0] - r[0], q[1] - r[1]) < 1.6;
  for (let wieder = true; wieder;) {
    wieder = false;
    suche: for (let i = 0; i < laeufe.length; i++) for (let j = 0; j < laeufe.length; j++) {
      const A = laeufe[i], B = laeufe[j]; if (i === j || A.e !== B.e || Math.abs(A.w - B.w) > 2.5) continue;
      const a = A.p, b = B.p, e = a[a.length - 1]; let neu = null;
      if (nah(e, b[0])) neu = a.concat(b.slice(1)); else if (nah(e, b[b.length - 1])) neu = a.concat(b.slice(0, -1).reverse());
      // Lücke an der Kachelgrenze (19.11.2026, Putlitzbrücke: zwei Stücke derselben Fahrbahn lagen 1,8 m auseinander, die Brücke tauchte dazwischen
      // auf den Boden ab, während die Gegenfahrbahn 5,7 m hoch blieb): bis 3,5 m verbinden, wenn das zweite Stück das erste gerade fortsetzt
      else for (const vorn of [true, false]) {
        const q = vorn ? b[0] : b[b.length - 1], q2 = vorn ? b[1] : b[b.length - 2], lx = q[0] - e[0], lz = q[1] - e[1], lg = Math.hypot(lx, lz); if (lg >= 3.5) continue;
        const v = a[a.length - 2], ax = e[0] - v[0], az = e[1] - v[1], al = Math.hypot(ax, az) || 1, bx = q2[0] - q[0], bz = q2[1] - q[1], bl = Math.hypot(bx, bz) || 1;
        if ((ax * bx + az * bz) / (al * bl) > 0.94 && (ax * lx + az * lz) / (al * lg) > 0.5) { neu = a.concat(vorn ? b : b.slice().reverse()); break; }
      }
      if (neu) { A.p = neu; A.gl.push(...B.gl); A.w = Math.max(A.w, B.w); laeufe.splice(j, 1); wieder = true; break suche; }
    }
  }
  if (!laeufe.length) return [];
  // alle Linien mit Rahmen, Enden aller Straßenlinien für Anschlüsse
  const strassen = [], enden = [];
  for (const s of strassenLinien) { if (s.tunnel) continue; for (const l of s.f.linien) if (l.length >= 2) { strassen.push({ s, l, b: box(l), e: ebene(s) }); enden.push({ s, l, ende: 'a', q: l[0] }, { s, l, ende: 'b', q: l[l.length - 1] }); } }
  const troege = []; for (const s of strassenLinien) if (s.trog) for (const l of s.f.linien) if (l.length >= 2) troege.push({ l, w: s.w, b: box(l) });
  const gl = gleise.filter(g => g.l?.length >= 2).map(g => ({ ...g, b: box(g.l) })), wg = wege.filter(l => l?.length >= 2).map(l => ({ l, b: box(l) }));
  const endenBei = q => enden.filter(e => !tot.has(e.l) && Math.hypot(e.q[0] - q[0], e.q[1] - q[1]) < FANG);
  const aus = [], vergeben = new Set();
  const AB = h => /^(motorway|trunk)/.test(h || ''), tot = new Set(), stoss = [], neben = [], r2 = v => Math.round(v * 100) / 100;
  const spaeter = [];
  const neuesEnde = (s, l) => { enden.push({ s, l, ende: 'a', q: l[0] }, { s, l, ende: 'b', q: l[l.length - 1] }); };
  // gerade Fortsetzung über ein Ende hinaus (v0 nach v1 ist die Richtung): die Linie mit dem kleinsten Knick, gleiche Klasse bevorzugt
  const fortsetzung = (zu, v0, v1, hw) => { const ax = v1[0] - v0[0], az = v1[1] - v0[1], al = Math.hypot(ax, az) || 1; let best = null, bw = 0.8;
    for (const o of zu) { const l = o.ende === 'b' ? o.l.slice().reverse() : o.l, q = punktBei(l, Math.min(12, laengeL(l))), bx = q[0] - l[0][0], bz = q[1] - l[0][1], bl = Math.hypot(bx, bz) || 1, c = (ax * bx + az * bz) / (al * bl) + (o.s.hw === hw ? 0.08 : 0); if (c > bw) { bw = c; best = o; } }
    return best; };
  // Rampe ziehen: von einem Linienende (start) weg bis RAMPE Meter, immer 8 m vor der nächsten Einmündung, Kreuzung oder Querung.
  // Autobahn und Zubringer (Nr. 112, 26.11.2026, Dreieck Funkturm und Kreuz Schöneberg): die Rampe läuft über Einmündungen auf der geraden Fortsetzung
  // weiter (auch über mehrere Linien), einmündende Zubringer bekommen eine eigene Rampe auf der Höhe der Einmündung (nebenRampe). Trifft sie auf die
  // nächste Brücke derselben Straße oder deren Rampe, ist das ein Stoß: beide bleiben oben (kit/bruecke.js gleicht die Höhe an), statt dazwischen
  // steil auf den Boden zu tauchen. Vorher endete die Brücke an jeder Einmündung ohne Rampe am Boden, die Gegenfahrbahn lag bis 4 m höher daneben
  const ziehe = (start, hwLauf, eigen, glieder) => {
    let cur = start, uebrig = RAMPE, w = 0; const nebenListe = [], stuecke = [];
    for (let runde = 0; runde < 8 && cur; runde++) {
      const z = cur, l0 = z.ende === 'b' ? z.l.slice().reverse() : z.l, b0 = box(l0), L0 = laengeL(l0), ab = AB(hwLauf) && AB(z.s.hw), nebenAuf = [], fernQ = l0[l0.length - 1];
      const fern = endenBei(fernQ).filter(o => o.l !== z.l && !eigen.has(o.l));
      let grenze = Infinity;
      for (const e of enden) { if (tot.has(e.l) || e.l === z.l || eigen.has(e.l) || e.q[0] < b0[0] - 3 || e.q[0] > b0[2] + 3 || e.q[1] < b0[1] - 3 || e.q[1] > b0[3] + 3) continue; const pr = projektion(l0, e.q); if (pr.d < 2.5 && pr.s > 1 && pr.s < L0 - 1) { if (ab && AB(e.s.hw) && e.s.f.p.brunnel !== 'bridge' && !vergeben.has(e.l)) nebenAuf.push({ o: e, s: pr.s }); else grenze = Math.min(grenze, pr.s - RAND); } }
      for (const o of strassen) if (o.e < 1 && o.l !== z.l && !tot.has(o.l) && !eigen.has(o.l) && ueberlapp(b0, o.b)) for (const c of schnitte(l0, o.l)) if (c.d > 1 && c.d < L0 - 1 && !nebenAuf.some(n => n.o.l === o.l)) grenze = Math.min(grenze, c.d - RAND);   // höhere Brücken gehen darüber
      for (const g of gl) if (ueberlapp(b0, g.b)) for (const c of schnitte(l0, g.l)) grenze = Math.min(grenze, c.d - RAND);
      for (const w of wg) if (ueberlapp(b0, w.b)) for (const c of schnitte(l0, w.l)) if (c.d > 1) grenze = Math.min(grenze, c.d - RAND);
      let weiter = null, amStoss = false;
      if (ab && grenze === Infinity && uebrig > L0 && fern.length && fern.every(o => AB(o.s.hw)) && !amRand(fernQ)) {
        if (uebrig > L0 + 10) weiter = fortsetzung(fern.filter(o => o.s.f.p.brunnel !== 'bridge' && !vergeben.has(o.l)), l0[l0.length - 2], fernQ, z.s.hw);
        if (!weiter && fortsetzung(fern.filter(o => o.s.f.p.brunnel === 'bridge' || vergeben.has(o.l)), l0[l0.length - 2], fernQ, z.s.hw)) amStoss = true;
      }
      const frei = weiter || amStoss ? L0 : Math.min(L0 - (fern.length ? RAND : 0), grenze, uebrig);
      if (globalThis.__rampeLog) console.log('RAMPE', hwLauf, start.q.map(Math.round), 'zu', z.s.hw, 'L', Math.round(L0), 'frei', Math.round(frei), weiter ? 'weiter' : amStoss ? 'stoss' : '', 'neben', nebenAuf.map(n => n.o.s.hw + '@' + Math.round(n.s)));
      if (!weiter && !amStoss && frei < (stuecke.length ? 2 : 10)) break;
      const i = z.s.f.linien.indexOf(z.l); if (i < 0) break;
      let stueck = l0;
      if (frei < L0 - 0.5) { const [vorn, rest] = teile(l0, frei), vornL = z.ende === 'b' ? vorn.slice().reverse() : vorn, restL = z.ende === 'b' ? rest.slice().reverse() : rest; z.s.f.linien.splice(i, 1, restL, vornL); stueck = vorn; tot.add(z.l); vergeben.add(vornL); eigen.add(vornL); glieder.push(vornL); neuesEnde(z.s, vornL); neuesEnde(z.s, restL); strassen.push({ s: z.s, l: restL, b: box(restL), e: ebene(z.s) }); }   // Netz bleibt: die Zufahrt ist jetzt Rest und Rampe
      else { vergeben.add(z.l); eigen.add(z.l); glieder.push(z.l); }
      stuecke.push(stueck); w = Math.max(w, z.s.w); uebrig -= laengeL(stueck);
      for (const n of nebenAuf) if (weiter || amStoss || n.s < frei - 4) nebenListe.push(n.o);
      if (weiter) for (const o of fern) if (o !== weiter && AB(o.s.hw) && o.s.f.p.brunnel !== 'bridge') nebenListe.push(o);
      if (amStoss) stoss.push(fernQ);
      cur = weiter;
    }
    if (!stuecke.length) return null;
    const rampe = stuecke[0].slice(); for (let k = 1; k < stuecke.length; k++) rampe.push(...stuecke[k].slice(1));
    return { rampe, w, nebenListe };
  };
  // Rampe eines Zubringers, der an einer Brücke oder ihrer Rampe einmündet: beginnt auf der Höhe der Einmündung (kit/bruecke.js ketteUeber liest sie
  // vom schon gebauten Damm) und fällt auf ihrer eigenen Linie zum Boden
  const nebenRampe = (o, e, tiefe = 0) => {
    if (tot.has(o.l) || vergeben.has(o.l) || o.s.f.p.brunnel === 'bridge' || tiefe > 3) return;
    const gl2 = [], r = ziehe(o, o.s.hw, new Set(), gl2); if (!r) return;
    const p = r.rampe.map(([x, z]) => [r2(x), r2(z)]), q1 = punktBei(r.rampe, 0.6).map(r2);
    neben.push({ p, w: o.s.w, hw: o.s.hw, sp: o.s.abSpuren || 0, lw: o.s.abLw || 0, ueber: 'strasse', e: e + 0.25, x: [], k: [p[0], p[0]], kern: [p[0], q1], glieder: gl2, neben: 1 });
    for (const n of r.nebenListe) nebenRampe(n, e + 0.25, tiefe + 1);
  };
  // Brücke zu kurz (Nr. 119, Schönhauser Allee über der Ringbahn): quert ein Gleis genau am Brückenende oder bis 18 m dahinter auf der Zufahrt (die Karte
  // schneidet das Brückenstück manchmal vor dem Gleis ab), wird die Brücke um das fehlende Stück der Zufahrt verlängert, bis das Gleis mit seinem
  // Lichtraum ganz unter ihr liegt. Vorher lag das Brückenende im Einschnitt des Gleises, die Fahrbahn fiel 6 m hinein (12 Stufen)
  if (!globalThis.__ohneVerlaengern) for (const lauf of laeufe) for (const ende of ['a', 'b']) {
    const P = lauf.p, q = ende === 'a' ? P[0] : P[P.length - 1]; if (amRand(q)) continue;
    const an = endenBei(q).filter(o => !lauf.gl.includes(o.l)); if (globalThis.__rampeLog) console.log('VERL?', lauf.s.hw, q.map(Math.round), an.map(o => o.s.hw + (o.s.f.p.brunnel || '') + ' L' + Math.round(laengeL(o.l)))); if (an.length !== 1 || an[0].s.f.p.brunnel === 'bridge' || vergeben.has(an[0].l)) continue;
    const z = an[0], l0 = z.ende === 'b' ? z.l.slice().reverse() : z.l, L0 = laengeL(l0), b0 = box(l0), Pa = ende === 'a' ? P : P.slice().reverse(), bPa = box(Pa); let noetig = 0;
    for (const g of gl) { if (g.art === 'strasse') continue;
      if (ueberlapp(b0, g.b)) for (const c of schnitte(l0, g.l)) if (c.d < 18) noetig = Math.max(noetig, c.d + Math.min(12, 4.1 / Math.max(0.35, c.sin)) + 3);
      if (ueberlapp(bPa, g.b)) for (const c of schnitte(Pa, g.l)) { const pl = Math.min(12, 4.1 / Math.max(0.35, c.sin)); if (c.d < pl + 3) noetig = Math.max(noetig, pl + 3 - c.d); } }
    if (globalThis.__rampeLog) console.log('  noetig', r2(noetig), 'L0', Math.round(L0));
    if (noetig < 0.5 || L0 < noetig * 0.6) continue;
    const ganz = L0 <= noetig + 3, bis = ganz ? L0 - 1 : noetig + 1; let frei = true;
    for (const e of enden) { if (tot.has(e.l) || e.l === z.l || lauf.gl.includes(e.l) || e.q[0] < b0[0] - 3 || e.q[0] > b0[2] + 3 || e.q[1] < b0[1] - 3 || e.q[1] > b0[3] + 3) continue; const pr = projektion(l0, e.q); if (pr.d < 2.5 && pr.s > 1 && pr.s < bis) { frei = false; break; } }   // Einmündung auf dem Stück: nicht verlängern
    const i = z.s.f.linien.indexOf(z.l); if (!frei || i < 0) continue;
    let stueck = l0;
    if (!ganz) { const [vorn, rest] = teile(l0, noetig), vornL = z.ende === 'b' ? vorn.slice().reverse() : vorn, restL = z.ende === 'b' ? rest.slice().reverse() : rest; z.s.f.linien.splice(i, 1, restL, vornL); tot.add(z.l); lauf.gl.push(vornL); neuesEnde(z.s, vornL); neuesEnde(z.s, restL); strassen.push({ s: z.s, l: restL, b: box(restL), e: ebene(z.s) }); stueck = vorn; }
    else lauf.gl.push(z.l);
    lauf.p = ende === 'a' ? [...stueck.slice(1).reverse(), ...P] : [...P, ...stueck.slice(1)];
    if (globalThis.__rampeLog) console.log('VERLAENGERT', lauf.s.hw, q.map(Math.round), 'um', r2(ganz ? L0 : noetig));
  }
  for (const lauf of laeufe) {
    const P = lauf.p, bP = box(P), eigen = new Set(lauf.gl);
    // was kreuzt der Lauf? Straßen tieferer Ebene, ebenerdige Gleise, Wege
    const unten = [];
    for (const o of strassen) if (o.e < lauf.e && !o.s.oben && ueberlapp(bP, o.b)) { const LP0 = laengeL(P); for (const c of schnitte(P, o.l)) { if (o.e < 1 && (c.d < 4 || c.d > LP0 - 4)) { unten.push({ ...c, art: 'strasse', hb: o.s.w / 2, l: null, ecke: true }); continue; }   // Straße am Boden, die das Brückenende berührt: Einmündung, keine Unterführung (Nr. 112: solche Scheinkreuzungen verlangten 5,9 m Höhe direkt am Brückenende)
      unten.push({ ...c, art: 'strasse', hb: o.s.w / 2, l: o.e < 1 ? o.l : null, o }); } }
    for (const g of gl) if (ueberlapp(bP, g.b)) for (const c of schnitte(P, g.l)) unten.push({ ...c, art: g.art || 'bahn', hb: g.art === 'strasse' ? 3.2 : 2.6, l: g.l });
    // Brücke über dem offenen Trog eines Tunnels (Nr. 119, Dreieck Funkturm): Tröge sind Tunnellinien und zählten nicht als Straße darunter, die Brücke
    // wurde nicht gebaut, ihre Fahrbahn fiel 7 m in den Trog. Sie bleibt auf Straßenhöhe (der Trog liegt schon tief), braucht aber ihr Deck
    for (const t of troege) if (ueberlapp(bP, t.b)) for (const c of schnitte(P, t.l)) unten.push({ ...c, art: 'strasse', hb: t.w / 2, l: null, trog: true });
    for (const w of wg) if (ueberlapp(bP, w.b)) for (const c of schnitte(P, w.l)) unten.push({ ...c, art: 'weg', hb: 1.6, l: w.l });
    if (!unten.length) continue;
    // Rampen auf den Zufahrten: genau eine Straße schließt an, kein Ortsrand, frei bis 8 m vor dem nächsten Anschluss
    const rampen = {};
    for (const [ende, q] of [['a', P[0]], ['b', P[P.length - 1]]]) {
      rampen[ende] = [];
      if (amRand(q)) continue;
      // Das Ende schließt an eine andere Brücke an (Abzweig auf dem Bauwerk, zweites Stück derselben Brücke) und keine Straße am Boden: Stoß, keine Rampe. Vorher fiel das
      // Deck dort auf den Boden und kreuzte die untere Straße ebenerdig (Kreuz Schöneberg, 26.11.2026)
      if (!endenBei(q).some(o => !eigen.has(o.l) && o.s.f.p.brunnel !== 'bridge') && strassen.some(o => o.s.f.p.brunnel === 'bridge' && !eigen.has(o.l) && q[0] > o.b[0] - 3 && q[0] < o.b[2] + 3 && q[1] > o.b[1] - 3 && q[1] < o.b[3] + 3 && projektion(o.l, q).d < 2.5)) { stoss.push(q); continue; }
      const alleEnden = endenBei(q).filter(o => !eigen.has(o.l));
      let zu = alleEnden.filter(o => o.s.f.p.brunnel !== 'bridge' && !vergeben.has(o.l)), nebenAmEnde = [];
      if (zu.length !== 1 || alleEnden.length !== 1) {   // Kreuzung oder Sackgasse am Brückenende: keine Rampe
        if (globalThis.__rampeLog) console.log('ENDE', lauf.s.hw, q.map(Math.round), 'alle', alleEnden.map(o => o.s.hw + (o.s.f.p.brunnel || '') + (vergeben.has(o.l) ? 'V' : '')), 'zu', zu.length);
        // Autobahnkreuz (Nr. 112, 26.11.2026, Dreieck Funkturm): mündet am Brückenende ein Zubringer ein, endete die Brücke ohne Rampe am Boden,
        // die Gegenfahrbahn daneben lag bis 4 m höher auf ihrem Damm. Jetzt läuft die Rampe auf der geraden Fortsetzung weiter, der Zubringer
        // bekommt eine eigene Rampe, die auf der Höhe der Einmündung beginnt (nebenRampe)
        if (!AB(lauf.s.hw) || !zu.length) continue;
        const [v0, v1] = ende === 'a' ? [P[1], P[0]] : [P[P.length - 2], P[P.length - 1]], best = fortsetzung(zu, v0, v1, lauf.s.hw);
        if (!best) continue;
        nebenAmEnde = zu.filter(o => o !== best && AB(o.s.hw)); zu = [best];
      }
      const r = ziehe(zu[0], lauf.s.hw, eigen, lauf.gl); if (!r) continue;
      rampen[ende] = r.rampe; lauf.w = Math.max(lauf.w, r.w);   // rampe läuft vom Brückenende weg. Breite der Zufahrt: sie hat oft mehr Spuren als das Brückenstück, die äußere Spur lag sonst neben dem Deck im Geländer (Moltkebrücke, 18.11.2026)
      for (const o of nebenAmEnde.concat(r.nebenListe)) spaeter.push([o, lauf.e]);   // erst nach allen Brücken: sonst nimmt ein Zubringer der nächsten Brücke die Zufahrt weg
    }
    // Brückenende ohne Rampe in einer Kreuzung (Nr. 112, Brücke über die Bahn am Kaiserdamm): auf der Breite der Querstraße kein Geländer, es stand
    // sonst quer auf deren Fahrspur (unsichtbare Wand). gf: Meter ab dem Ende a und ab dem Ende b ohne Geländer
    const gf = [0, 0]; [['a', P[0]], ['b', P[P.length - 1]]].forEach(([ende, q], n) => { if (rampen[ende].length || amRand(q)) return; let w = 0; for (const o of strassen) { if (tot.has(o.l) || eigen.has(o.l) || o.s.f.p.brunnel === 'bridge' || q[0] < o.b[0] - 3 || q[0] > o.b[2] + 3 || q[1] < o.b[1] - 3 || q[1] > o.b[3] + 3) continue; const d = projektion(o.l, q).d; if (d < o.s.w / 2 + 1.5) w = Math.max(w, o.s.w / 2 + d + 2); } if (w) gf[n] = r2(w); });
    const A = rampen.a, B = rampen.b, p = [...A.slice().reverse(), ...P.slice(A.length ? 1 : 0), ...B.slice(1)];
    const art = unten.some(u => u.art === 'bahn') ? 'bahn' : unten.some(u => u.art === 'strasse') ? 'strasse' : 'weg';
    for (const l of lauf.gl) vergeben.add(l);
    aus.push({ p: p.map(([x, z]) => [r2(x), r2(z)]), w: lauf.w, hw: lauf.s.hw, sp: lauf.s.abSpuren || 0, lw: lauf.s.abLw || 0, ueber: art, e: lauf.e,
      x: unten.map(u => { const q = punktBei(P, u.d); return [r2(q[0]), r2(q[1]), u.ecke ? 0.1 : u.trog ? 0.25 : KLAR[u.art], r2(u.ecke ? 1 : Math.min(40, (u.hb + 1.5) / Math.max(0.25, u.sin))), u.o && (u.o.e >= 1 || u.o.s.f.p.brunnel === 'bridge') ? 1 : 0]; }),   /* fünfter Wert (Nr. 133): das Untere liegt selbst auf einer Brücke, nur dann zählt deren Deck für die Sollhöhe */
      k: [P[0].map(r2), P[P.length - 1].map(r2)], kern: P.map(([x, z]) => [r2(x), r2(z)]), glieder: lauf.gl, _u: unten, _P: P, _la: A.length ? laengeL(A) : 0, _lb: B.length ? laengeL(B) : 0, ...(gf[0] || gf[1] ? { gf: [A.length ? 0 : gf[0], B.length ? 0 : gf[1]] } : {}) });
  }
  for (const [o, e] of spaeter) nebenRampe(o, e);
  // Stoß: Enden, an denen zwei Bauwerke derselben Straße aneinander anschließen
  const alle = aus.concat(neben);
  for (const b of alle) { const st = [b.p[0], b.p[b.p.length - 1]].filter(q => stoss.some(t => Math.hypot(t[0] - q[0], t[1] - q[1]) < 2.5)); if (st.length) b.st = st; }
  // Einschnitt (Nr. 112 Runde 3, 26.11.2026): kann eine Brücke über einer Kreuzung ihre Durchfahrtshöhe nicht erreichen (Kreuzung am Brückenende,
  // Rampe zu kurz: mit 10 % fehlen mehr als 1,5 m), bleibt sie auf Straßenhöhe und das Untere wird abgesenkt, wie die Ringbahn in echt im Einschnitt
  // liegt. Vorher lagen solche Brücken flach am Boden und kreuzten Gleis oder Straße ebenerdig (rund 50 an 26 Berliner Ausschnitten).
  // Je Einschnitt: Stück der unteren Linie um die Kreuzung, volle Tiefe unter der Brücke (pl), davor und dahinter Rampe (Gleis 4 %, Straße 7 %, Weg 8 %)
  const stueck = (l, a, b) => { const L = laengeL(l); a = Math.max(0, a); b = Math.min(L, b); if (b - a < 2) return null; const hinten = a > 0.01 ? teile(l, a)[1] : l, vorn = b < L - 0.01 ? teile(hinten, b - a)[0] : hinten; return vorn; };
  const einschnitte = [], NEIG = { bahn: 0.04, strasse: 0.07, weg: 0.08 }, STEIL = { bahn: 0.16, strasse: 0.12, weg: 0.16 };
  const glEnden = []; for (const g of gl) glEnden.push({ l: g.l, q: g.l[0], a: true }, { l: g.l, q: g.l[g.l.length - 1], a: false });
  // Gleis über seine Linienenden hinaus verlängern (die Karte teilt Gleise an jeder Weiche): sonst endete der Einschnitt mit voller Tiefe am Linienende
  const verlaengern = (l, noetig) => { const P = l.slice(), benutzt = new Set([l]);
    for (const hinten of [false, true]) { let weg = 0; for (let n = 0; n < 14 && weg < noetig; n++) { const q = hinten ? P[P.length - 1] : P[0], v = hinten ? P[P.length - 2] : P[1], ax = q[0] - v[0], az = q[1] - v[1], al = Math.hypot(ax, az) || 1; let best = null, bw = 0.9;
        for (const e of glEnden) { if (benutzt.has(e.l) || Math.abs(e.q[0] - q[0]) > 1.5 || Math.abs(e.q[1] - q[1]) > 1.5) continue; const m = e.a ? e.l : e.l.slice().reverse(), bx = m[1][0] - m[0][0], bz = m[1][1] - m[0][1], c = (ax * bx + az * bz) / (al * (Math.hypot(bx, bz) || 1)); if (c > bw) { bw = c; best = { m, l: e.l }; } }
        if (!best) { if (!amRand(q)) { const d = noetig - weg, e = [q[0] + ax / al * d, q[1] + az / al * d]; if (hinten) P.push(e); else P.unshift(e); } break; }   // keine Fortsetzung gefunden (Weiche mit Knick, Gleis auf anderer Ebene): gerade weiter, damit alle Gleise unter einer Brücke gleich tief liegen
        benutzt.add(best.l); weg += laengeL(best.m); if (hinten) P.push(...best.m.slice(1)); else P.unshift(...best.m.slice(1).reverse()); } }
    return P; };
  const gesenkt = new Set(), schnittBox = [], trogReq = [];
  for (const b of alle) { const U = b._u, P = b._P; if (U && !b.neben) { const LP = laengeL(P), offenA = amRand(b.p[0]) || !!b.st?.some(t => Math.hypot(t[0] - b.p[0][0], t[1] - b.p[0][1]) < 2.5), eB = b.p[b.p.length - 1], offenB = amRand(eB) || !!b.st?.some(t => Math.hypot(t[0] - eB[0], t[1] - eB[1]) < 2.5);
      for (const u of U) { if (globalThis.__untenLog && !u.ecke && !u.trog) { const pl = Math.min(40, (u.hb + 1.5) / Math.max(0.25, u.sin)), ra = offenA ? 99 : 0.10 * Math.max(0, b._la + u.d - pl), rb = offenB ? 99 : 0.10 * Math.max(0, b._lb + LP - u.d - pl); console.log('UNTEN', JSON.stringify({ q: punktBei(P, u.d).map(Math.round), ob: b.hw, obE: b.e, art: u.art, hw: u.o?.s.hw || '', uE: u.o?.e ?? 0, uT: !!u.o?.s.tunnel, uW: u.o?.s.w || 0, fehlt: r2(KLAR[u.art] - Math.min(ra, rb)), LP: Math.round(LP), la: Math.round(b._la), lb: Math.round(b._lb) })); }
        if (u.art === 'strasse' && u.l && u.o && AB(u.o.s.hw) && !tot.has(u.l) && !vergeben.has(u.l) && !globalThis.__ohneTrog) { const pl = Math.min(40, (u.hb + 1.5) / Math.max(0.25, u.sin)), ra = offenA ? 99 : 0.10 * Math.max(0, b._la + u.d - pl), rb = offenB ? 99 : 0.10 * Math.max(0, b._lb + LP - u.d - pl); if (KLAR.strasse - Math.min(ra, rb) >= 1.5) trogReq.push({ o: u.o, q: punktBei(P, u.d), b, P }); continue; }
        if (!u.l || u.art !== 'bahn') continue;   // nur Gleise: abgesenkte Straßen bekamen an Widerlagern und Einmündungen Buckel (Versuch 26.11.2026), dafür braucht es eine eigene Unterführung
        const klar = KLAR[u.art], pl = Math.min(40, (u.hb + 1.5) / Math.max(0.25, u.sin)), ra = offenA ? 99 : 0.10 * Math.max(0, b._la + u.d - pl), rb = offenB ? 99 : 0.10 * Math.max(0, b._lb + LP - u.d - pl), fehlt = klar - Math.min(ra, rb);
        if (fehlt < 1.5) continue;
        const q = punktBei(P, u.d), halbB = Math.min(40, (b.w / 2 + 4) / Math.max(0.25, u.sin)), rl = klar / NEIG[u.art], E = u.art === 'bahn' ? verlaengern(u.l, halbB + rl) : u.l, s0 = projektion(E, q).s, LE = laengeL(E), bE = box(E);
        // frei je Seite: bis zur nächsten ebenerdigen Straße, die quert (sie fiele sonst in den Einschnitt), bei Straße und Weg auch bis zur nächsten Einmündung
        let fa = amRand(E[0]) ? 1e6 : s0, fb = amRand(E[E.length - 1]) ? 1e6 : LE - s0;   // am Ortsrand läuft der Einschnitt bis zur Kante weiter
        const grenze = (sd, rand) => { if (sd < s0 - halbB) fa = Math.min(fa, s0 - sd - rand); else if (sd > s0 + halbB) fb = Math.min(fb, sd - s0 - rand); else { fa = -1; fb = -1; } };
        for (const o of strassen) { if (o.e >= 1 || tot.has(o.l) || o.l === u.l || o.s.f.p.brunnel === 'bridge' || b.glieder.includes(o.l) || !ueberlapp(bE, o.b)) continue; for (const c of schnitte(E, o.l)) grenze(c.d, 8 + o.s.w / 2); }
        if (u.art !== 'bahn') for (const e of enden) { if (tot.has(e.l) || e.l === u.l || e.q[0] < bE[0] - 3 || e.q[0] > bE[2] + 3 || e.q[1] < bE[1] - 3 || e.q[1] > bE[3] + 3) continue; const pr = projektion(E, e.q); if (pr.d < 2.5) grenze(pr.s, 8); }
        const rla = Math.min(rl, fa - halbB), rlb = Math.min(rl, fb - halbB); if (globalThis.__einschnittLog) console.log('EINSCHNITT', b.hw, u.art, q.map(Math.round), 'fehlt', r2(fehlt), 'LE', Math.round(LE), 's0', Math.round(s0), 'fa', Math.round(fa), 'fb', Math.round(fb), 'rla', Math.round(rla), 'rlb', Math.round(rlb), rla < klar / STEIL[u.art] || rlb < klar / STEIL[u.art] ? 'NEIN' : 'ja');
        if (rla < klar / STEIL[u.art] || rlb < klar / STEIL[u.art]) continue;
        const st = stueck(E, s0 - halbB - rla, s0 + halbB + rlb); if (!st) continue;
        gesenkt.add(u.l); schnittBox.push(box(st));
        einschnitte.push({ p: st.map(([x, z]) => [r2(x), r2(z)]), m: [r2(q[0]), r2(q[1])], pl: r2(halbB), ra: r2(rla), rb: r2(rlb), t: klar, hb: r2(u.hb + 1.2), ko: [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]].map(([e, v]) => { const l = Math.hypot(e[0] - v[0], e[1] - v[1]) || 1; return [r2(e[0]), r2(e[1]), r2((e[0] - v[0]) / l), r2((e[1] - v[1]) / l), r2(b.w / 2 + 6)]; }) }); } }   // ko: Brückenende, Richtung nach außen, halbe Breite des Widerlagers
    }
  // Widerlager auch für Brücken, die keinen eigenen Einschnitt ausgelöst haben, aber über einem abgesenkten Gleis liegen (Nr. 119, Schönhauser Allee
  // über der Ringbahn: die zweite Fahrbahn hatte keinen Eintrag, ihr Ende lag 6 m tief im Einschnitt der ersten, die Fahrbahn fiel hinein)
  if (einschnitte.length) for (const b of alle) { if (!b._u || b.neben || !b._u.some(u => u.art === 'bahn' && u.l && gesenkt.has(u.l))) continue; const P = b._P;
    for (const [e, v] of [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]]) { if (b.st?.some(t => Math.hypot(t[0] - e[0], t[1] - e[1]) < 2.5)) continue; let ziel = null, zd = 120;
      for (const E of einschnitte) { if (E.ko.some(k => Math.hypot(k[0] - e[0], k[1] - e[1]) < 1)) { ziel = null; zd = -1; break; } const d = Math.hypot(E.m[0] - e[0], E.m[1] - e[1]); if (d < zd) { zd = d; ziel = E; } }
      if (ziel) { const l = Math.hypot(e[0] - v[0], e[1] - v[1]) || 1; ziel.ko.push([r2(e[0]), r2(e[1]), r2((e[0] - v[0]) / l), r2((e[1] - v[1]) / l), r2(b.w / 2 + 6)]); } } }
  // Trog (Nr. 119 Runde 3, 30.11.2026, Nader: "alle Straßenunterführungen, alles perfekt"): Stadtstraßen über der Stadtautobahn (A100, A111, A103) lagen
  // flach am Boden und kreuzten die Autobahn ebenerdig, weil am Brückenende eine Kreuzung liegt und keine Rampe Platz hat (84 von 105 flachen Straßenbrücken
  // in Berlin). In echt liegt die Autobahn dort im Trog. Regel: kann eine Brücke über einer Autobahn oder ihrem Zubringer die Durchfahrtshöhe nicht erreichen
  // (es fehlen mehr als 1,5 m), bleibt sie auf Straßenhöhe und das Autobahnnetz wird abgesenkt. Anders als beim Gleis rechnet die Tiefe über das ganze
  // Netz (Fahrbahn und alle Zubringer, durch Einmündungen hindurch): volle Tiefe bis PLAT Meter um die Brücke, dann 5 % hinauf. Wo das Netz auf eine
  // Stadtstraße, eine Brücke, einen Tunnel oder eine ebenerdige Querung trifft, ist die Tiefe 0, davor höchstens 12 %. Der Versuch vom 26.11.2026 senkte je
  // Brücke nur ein Stück einer Linie ab, Zubringer und Einmündungen bekamen Buckel (34 Stufen an einem Ort).
  const schutz = [];
  if (trogReq.length) {
    const NEIGT = 0.05, STEILT = 0.12, PLAT = 60, VOR = 8, T = KLAR.strasse, SCHRITT = 8;
    const netz = strassen.filter(o => AB(o.s.hw) && o.e < 1 && o.s.f.p.brunnel !== 'bridge' && !tot.has(o.l) && !vergeben.has(o.l));
    const inNetz = new Set(netz.map(o => o.l)), X = [], Zk = [], nb = [], von = new Map();   // Knoten: Abtastpunkte je Linie
    const kante = (a, b, l) => { nb[a].push([b, l]); nb[b].push([a, l]); };
    for (const o of netz) { const idx = []; let vor = -1;
      for (let i = 0; i < o.l.length; i++) { const q = o.l[i];
        if (i) { const v = o.l[i - 1], L = Math.hypot(q[0] - v[0], q[1] - v[1]), n = Math.max(1, Math.ceil(L / SCHRITT)); for (let j = 1; j < n; j++) { X.push(v[0] + (q[0] - v[0]) * j / n); Zk.push(v[1] + (q[1] - v[1]) * j / n); nb.push([]); kante(vor, X.length - 1, L / n); vor = X.length - 1; idx.push(vor); } X.push(q[0]); Zk.push(q[1]); nb.push([]); kante(vor, X.length - 1, L / n); vor = X.length - 1; idx.push(vor); }
        else { X.push(q[0]); Zk.push(q[1]); nb.push([]); vor = X.length - 1; idx.push(vor); } }
      von.set(o.l, idx); o._i = idx; }
    // Nachbarn: Fahrbahnen, die sich überdecken (Gegenfahrbahn, Zubringer neben der Fahrbahn), hängen quer zusammen. Sonst liegen zwei Fahrbahnen
    // nebeneinander verschieden tief, sobald nur eine von ihnen an einem Tunnel oder einer Stadtstraße endet (Kante von 1,7 m am Tunnel Tegel)
    const quer = X.map(() => []);
    { const ZQ = 14, gitter = new Map(), lin = new Int32Array(X.length), hw = new Float32Array(X.length); netz.forEach((o, n) => { for (const i of o._i) { lin[i] = n; hw[i] = o.s.w / 2; } });
      for (let i = 0; i < X.length; i++) { const k = Math.floor(X[i] / ZQ) * 100003 + Math.floor(Zk[i] / ZQ); (gitter.get(k) || gitter.set(k, []).get(k)).push(i); }
      for (let i = 0; i < X.length; i++) { const a = Math.floor(X[i] / ZQ), c = Math.floor(Zk[i] / ZQ); for (let u = a - 1; u <= a + 1; u++) for (let v = c - 1; v <= c + 1; v++) for (const j of gitter.get(u * 100003 + v) || []) { if (j <= i || lin[j] === lin[i]) continue; const d = Math.hypot(X[i] - X[j], Zk[i] - Zk[j]); if (d < hw[i] + hw[j] - 0.4 && d < ZQ) { quer[i].push(j); quer[j].push(i); } } } }
    const naechsterK = (o, q) => { let bi = -1, bd = Infinity; for (const i of o._i) { const d = Math.hypot(X[i] - q[0], Zk[i] - q[1]); if (d < bd) { bd = d; bi = i; } } return [bi, bd]; };
    const anker = new Set(), grund = new Map(), ank = (i, g) => { anker.add(i); if (globalThis.__trogLog && !grund.has(i)) grund.set(i, g); };
    // Nr. 127 (09.12.2026, Grenzallee): Brücken, die den Trog verlangen, bleiben auf Straßenhöhe und haben keine echte Rampe. Ihre Linienenden und die
    // kurzen Brückenstücke daneben liegen in der Karte oft genau über der Autobahn (Knoten aus vielen kurzen Stücken) und setzten dort die Tiefe auf 0:
    // 12 zu niedrige Durchfahrten an einer Stelle. Ein Rampenfuß bis 20 m um eine solche Kreuzung ist kein Rampenfuß
    const trogEigen = new Set(); if (!globalThis.__ohneTrogEigen) for (const r of trogReq) for (const l of r.b.glieder || []) trogEigen.add(l);
    const trogNah = q => !globalThis.__ohneTrogEigen && trogReq.some(r => Math.hypot(r.q[0] - q[0], r.q[1] - q[1]) < 20);
    // Anschlüsse: Linienenden des Netzes untereinander (auch Einmündung mitten auf einer Linie), Enden an fremden Linien sind Anker
    for (const o of netz) for (const e of [0, o.l.length - 1]) { const q = o.l[e], k = e ? o._i[o._i.length - 1] : o._i[0]; if (amRand(q)) continue;
      for (const p of netz) { if (p === o || q[0] < p.b[0] - 3 || q[0] > p.b[2] + 3 || q[1] < p.b[1] - 3 || q[1] > p.b[3] + 3) continue; const [i, d] = naechsterK(p, q); if (d < SCHRITT / 2 + 2.5 && projektion(p.l, q).d < 2.5) kante(k, i, d); }
      for (const p of strassen) { if (inNetz.has(p.l) || tot.has(p.l) || q[0] < p.b[0] - 3 || q[0] > p.b[2] + 3 || q[1] < p.b[1] - 3 || q[1] > p.b[3] + 3) continue; if (projektion(p.l, q).d < 2.5 && (p.e < 1 || p.s.f.p.brunnel === 'bridge' || vergeben.has(p.l)) && !trogEigen.has(p.l) && !(vergeben.has(p.l) && trogNah(q))) { ank(k, 'ende an ' + p.s.hw + (p.s.f.p.brunnel || '') + (vergeben.has(p.l) ? ' rampe' : '')); break; } } }
    for (const s of strassenLinien) if (s.tunnel) for (const l of s.f.linien) for (const q of [l[0], l[l.length - 1]]) for (const o of netz) { if (q[0] < o.b[0] - 3 || q[0] > o.b[2] + 3 || q[1] < o.b[1] - 3 || q[1] > o.b[3] + 3) continue; const [i, d] = naechsterK(o, q); if (d < SCHRITT / 2 + 2.5 && projektion(o.l, q).d < 2.5) ank(i, 'tunnel'); }
    // Rampen der Brücken (aus den Zufahrten geschnitten, stehen nicht in der Liste der Straßen): wo das Netz auf den Fuß einer Rampe trifft, ist die Tiefe 0.
    // Vorher lief der Trog mit voller Tiefe bis an den Damm (Stufen von 5,9 m an der A100 in Treptow und am Kreuz Schmargendorf)
    for (const e of enden) { if (tot.has(e.l) || !vergeben.has(e.l) || inNetz.has(e.l) || trogEigen.has(e.l) || trogNah(e.q)) continue; for (const o of netz) { if (e.q[0] < o.b[0] - 3 || e.q[0] > o.b[2] + 3 || e.q[1] < o.b[1] - 3 || e.q[1] > o.b[3] + 3) continue; if (projektion(o.l, e.q).d < 2.5) ank(naechsterK(o, e.q)[0], 'rampe ' + e.s.hw); } }
    // fremde Linien am Boden: Ende mündet mitten auf einer Netzlinie ein oder quert sie ebenerdig
    for (const p of strassen) { if (inNetz.has(p.l) || tot.has(p.l) || p.e >= 1 || p.s.f.p.brunnel === 'bridge') continue;
      for (const o of netz) { if (!ueberlapp(p.b, o.b, 3)) continue;
        for (const q of [p.l[0], p.l[p.l.length - 1]]) if (projektion(o.l, q).d < 2.5) ank(naechsterK(o, q)[0], 'mündet ' + p.s.hw);
        for (const c of schnitte(o.l, p.l)) ank(naechsterK(o, punktBei(o.l, c.d))[0], 'quert ' + p.s.hw); } }
    for (const g of gl) for (const o of netz) if (ueberlapp(g.b, o.b)) for (const c of schnitte(o.l, g.l)) ank(naechsterK(o, punktBei(o.l, c.d))[0], 'gleis');   // ebenerdiges Gleis quert
    // kürzeste Wege im Netz von den Brücken (Soll) und von den Ankern (Deckel)
    const weit = quellen => { const D = new Float64Array(X.length).fill(Infinity), offen = []; for (const i of quellen) { D[i] = 0; offen.push(i); }
      while (offen.length) { let bi = 0; for (let i = 1; i < offen.length; i++) if (D[offen[i]] < D[offen[bi]]) bi = i; const k = offen[bi]; offen[bi] = offen[offen.length - 1]; offen.pop(); for (const [n, l] of nb[k]) if (D[k] + l < D[n] - 1e-6) { if (D[n] === Infinity) offen.push(n); D[n] = D[k] + l; } }
      return D; };
    const soll = new Set(); for (const r of trogReq) if (r.o._i) soll.add(naechsterK(r.o, r.q)[0]);
    const dS = weit(soll), dA = weit(anker), tief = new Float64Array(X.length);
    for (let i = 0; i < X.length; i++) { if (dS[i] === Infinity) continue; tief[i] = Math.max(0, Math.min(T, T - NEIGT * Math.max(0, dS[i] - PLAT), STEILT * Math.max(0, dA[i] - VOR))); }
    // Fahrbahnen, die sich überdecken, liegen gleich tief (die tiefere gilt): ein Zubringer steigt erst, wenn er sich von der Fahrbahn gelöst hat. Danach
    // entlang der Linien wieder höchstens 12 %, vor einem Anker höchstens 20 % (kurzer Zubringer)
    { const roh = Float64Array.from(tief); for (let i = 0; i < X.length; i++) for (const j of quer[i]) if (roh[j] > tief[i]) tief[i] = roh[j];
      const offen = []; for (let i = 0; i < X.length; i++) if (tief[i] > 0) offen.push(i);
      while (offen.length) { let bi = 0; for (let i = 1; i < offen.length; i++) if (tief[offen[i]] > tief[offen[bi]]) bi = i; const k = offen[bi]; offen[bi] = offen[offen.length - 1]; offen.pop(); for (const [n, l] of nb[k]) { const t = tief[k] - STEILT * l; if (t > tief[n] + 1e-6) { tief[n] = t; offen.push(n); } } }
      for (let i = 0; i < X.length; i++) tief[i] = Math.max(0, Math.min(tief[i], 0.20 * Math.max(0, dA[i] - 4))); }
    // Ausgabe: je Linie die zusammenhängenden Stücke mit Tiefe, Widerlager der Brücken, Stadtstraßen daneben als Stützmauer
    // Widerlager: jede Brücke über einem abgesenkten Stück, auch die, die ihre Höhe selbst erreicht (sonst liegt ihr Ende in der Böschung und zieht das
    // Gelände ringsum mit hinunter). Nicht am Stoß zweier Brückenstücke mitten über dem Trog
    const ko = [], uebertrog = new Set(trogReq.map(r => r.b));
    for (const b of alle) if (b._u && !b.neben && !uebertrog.has(b)) for (const u of b._u) if (u.o?._i && tief[naechsterK(u.o, punktBei(b._P, u.d))[0]] > 0.3) { uebertrog.add(b); break; }
    for (const b of uebertrog) { const P = b._P; for (const [e, v] of [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]]) { if (b.st?.some(t => Math.hypot(t[0] - e[0], t[1] - e[1]) < 2.5)) continue; const l = Math.hypot(e[0] - v[0], e[1] - v[1]) || 1; if (!ko.some(k => Math.hypot(k[0] - e[0], k[1] - e[1]) < 1)) ko.push([r2(e[0]), r2(e[1]), r2((e[0] - v[0]) / l), r2((e[1] - v[1]) / l), r2(b.w / 2 + 6)]); } }
    const boxen = [];
    for (const o of netz) { const I = o._i; let a = -1;
      for (let i = 0; i <= I.length; i++) { const t = i < I.length ? tief[I[i]] : 0;
        if (t > 0.05 && a < 0) a = Math.max(0, i - 1);
        else if (t <= 0.05 && a >= 0) { const st = I.slice(a, Math.min(I.length, i + 1)); if (st.length >= 2) { const p = st.map(k => [r2(X[k]), r2(Zk[k])]), bx = box(p); einschnitte.push({ p, d: st.map(k => r2(tief[k])), hb: r2(o.s.w / 2 + 1.2), kern: r2(o.s.w / 2 + 0.3), ko: ko.filter(k => k[0] > bx[0] - 60 && k[0] < bx[2] + 60 && k[1] > bx[1] - 60 && k[1] < bx[3] + 60) }); boxen.push(bx); gesenkt.add(o.l); } a = -1; } }
      delete o._i; }
    // Stücke des Netzes ohne Tiefe (Zubringer oben neben dem Trog, Fahrbahn vor dem Tunnel) und Tunnellinien: wie Stadtstraßen daneben eine Stützmauer,
    // sonst gräbt die Böschung der tieferen Nachbarin eine Grube in ihre Fahrbahn
    for (const o of netz) { if (!boxen.some(b => ueberlapp(o.b, b, 14))) continue; const I = von.get(o.l); let a = -1; for (let i = 0; i <= I.length; i++) { const flach = i < I.length && tief[I[i]] <= 0.05; if (flach && a < 0) a = i; else if (!flach && a >= 0) { if (i - a >= 2) schutz.push({ p: I.slice(a, i).map(k => [r2(X[k]), r2(Zk[k])]), w: r2(o.s.w / 2) }); a = -1; } } }
    for (const s of strassenLinien) if (s.tunnel) for (const l of s.f.linien) if (l.length >= 2 && boxen.some(b => ueberlapp(box(l), b, 14))) schutz.push({ p: l.map(([x, z]) => [r2(x), r2(z)]), w: r2(s.w / 2) });
    for (const p of strassen) { if (inNetz.has(p.l) || tot.has(p.l) || p.e >= 1 || p.s.f.p.brunnel === 'bridge' || !boxen.some(b => ueberlapp(p.b, b, 14))) continue; schutz.push({ p: p.l.map(([x, z]) => [r2(x), r2(z)]), w: r2(p.s.w / 2) }); }
    // Nr. 127 und 133: die Sollhöhe einer Brücke über dem Trog stimmt von selbst (abgesenkter Boden plus Durchfahrt gleich Straßenhöhe), seit das Deck der
    // Schwesterbrücke nicht mehr als das Untere zählt (fünfter Wert in x, kit/bruecke.js ketteUeber). Der Abzug der Tiefe von der Durchfahrt (Nr. 127) ist wieder heraus:
    // derselbe Abzug am Gleis drückte eine Brücke im Wedding 0,66 m zu tief (Stufe)
    if (globalThis.__trogLog) console.log('TROG', JSON.stringify({ brücken: trogReq.length, netz: netz.length, knoten: X.length, anker: anker.size, stücke: boxen.length, tiefMax: r2(Math.max(0, ...tief)), sollTief: [...soll].map(i => r2(tief[i])), ankerNah: [...grund].filter(([i]) => dS[i] < 250).map(([i, g]) => [Math.round(X[i]), Math.round(Zk[i]), g, Math.round(dS[i])]) }));
  }
  for (const b of alle) { delete b._u; delete b._P; delete b._la; delete b._lb; }
  alle.einschnitte = einschnitte; alle.schutz = schutz;
  return alle;
}
