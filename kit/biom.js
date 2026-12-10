// Lebensräume der Erde (Nr. 115, 30.11.2026, Nader: "alle bekannten Habitate sollen aussehen wie in echt ... Die Wüste zum Beispiel: Da sollen noch Dünen sein, so wie man das kennt in der Sahara. Die Eislandschaften auch so, wie sie sind" und "Die Welt soll einfach überall abwechslungsreich aussehen. Und nicht überall gleich.").
// Ohne Abhängigkeiten, gilt im Worker und im Hauptfaden. Ein Ort bekommt genau einen Lebensraum (art) mit Kennwerten: Form des Kleinreliefs (Dünen, Windgangeln, Bülten), Bodenbild, Farbe, Bewuchs.
// Quelle der Entscheidung: Lage auf der Erde (Liste der Sandmeere, Eisschilde), Höhe über dem Meer, Statistik des Satellitenbilds (EOX 2016: helle Wüsten und Schnee sind dort ausgebrannt, darum kommt die Farbe von Sand und Schnee aus der Palette hier, nicht aus dem Bild).

const kl = v => v < 0 ? 0 : v > 1 ? 1 : v, weich = (a, b, v) => { const t = kl((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Bildpunkt (sRGB 0 bis 255) einordnen. 0 anderes, 1 Sand (hell, gelb bis orange), 2 Schnee oder Salz (weiß), 3 trockener Boden (Steppe, Geröll), 4 rote Erde, 5 Grün (Wald, Wiese)
export function pixelKlasse(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  if (mn > 205 && mx - mn < 34) return 2;
  if (g > r * 1.06 && lum < 0.42) return 5;
  if (r > 196 && b < g * 0.86 && g > r * 0.6 && lum > 0.6) return 1;
  if (g < r * 0.66 && r > 110) return 4;
  if (lum > 0.22 && g < r * 0.97 && b < g * 0.9) return 3;
  return 0;
}
// Anteile über eine oder mehrere Kacheln (jeder 16. Bildpunkt reicht)
export function fotoStat(fotos) {
  const z = [0, 0, 0, 0, 0, 0]; let n = 0, lum = 0, mr = 0, mg = 0, mb = 0;
  for (const f of fotos) { if (!f) continue; for (let j = 2; j < 256; j += 4) for (let i = 2; i < 256; i += 4) { const q = (j * 256 + i) * 4; z[pixelKlasse(f[q], f[q + 1], f[q + 2])]++; lum += (0.3 * f[q] + 0.59 * f[q + 1] + 0.11 * f[q + 2]) / 255; mr += f[q]; mg += f[q + 1]; mb += f[q + 2]; n++; } }
  if (!n) return null;
  return { sand: z[1] / n, schnee: z[2] / n, trocken: z[3] / n, rot: z[4] / n, gruen: z[5] / n, lum: lum / n, mittel: [mr / n / 255, mg / n / 255, mb / n / 255] };
}

// Sandmeere der Erde: [Breite, Länge, Halbachse Nord Süd in Grad, Halbachse Ost West in Grad, Dünenform, Farbe sRGB, Name]. Lage und Größe aus dem Gedächtnis gerundet (Fehler bis rund 50 km am Rand),
// Formen: quer (Querdünen in Reihen), stern (Sterndünen, hohe Pyramiden), laengs (lange Längsdünen), barchan (einzelne Sicheln auf ebenem Grund), kuppe (flache, bewachsene Kuppen)
const GOLD = [0.86, 0.6, 0.34], ORANGE = [0.86, 0.5, 0.27], ROT = [0.74, 0.44, 0.28], HELL = [0.88, 0.76, 0.56], WEISS = [0.93, 0.91, 0.86], OCKER = [0.8, 0.62, 0.4];
export const SANDMEERE = [
  [31.15, -3.98, 0.14, 0.1, 'stern', ORANGE, 'Erg Chebbi'], [29.83, -5.72, 0.14, 0.3, 'quer', GOLD, 'Erg Chigaga'],
  [30.6, 0.6, 1.6, 2.6, 'quer', GOLD, 'Grand Erg Occidental'], [30.6, 7.6, 2.3, 2.4, 'stern', GOLD, 'Grand Erg Oriental'], [26.0, -5.5, 1.6, 2.6, 'laengs', GOLD, 'Erg Iguidi'], [25.0, -2.0, 2.2, 2.0, 'laengs', GOLD, 'Erg Chech'],
  [27.3, 8.6, 1.0, 1.2, 'stern', ORANGE, 'Erg Issaouane'], [23.3, 9.3, 0.9, 1.1, 'stern', ORANGE, 'Erg Admer'], [25.9, 13.0, 1.1, 1.6, 'quer', ORANGE, 'Edeyen Murzuq'], [27.3, 12.3, 0.7, 2.0, 'laengs', GOLD, 'Edeyen Ubari'],
  [27.5, 21.5, 2.2, 1.6, 'laengs', HELL, 'Calanscio'], [24.5, 21.5, 1.6, 1.8, 'quer', GOLD, 'Rebiana'], [26.5, 26.0, 2.8, 1.3, 'laengs', HELL, 'Great Sand Sea'], [18.3, 12.8, 1.8, 2.4, 'laengs', GOLD, 'Ténéré'],
  [17.5, 18.5, 1.2, 2.2, 'barchan', HELL, 'Djourab'], [20.5, -9.5, 2.6, 3.6, 'laengs', ORANGE, 'Majabat al Koubra'], [18.2, -14.5, 1.6, 1.4, 'laengs', OCKER, 'Trarza'], [21.2, -12.8, 1.2, 1.6, 'laengs', ORANGE, 'Ouarane'],
  [20.0, 50.5, 3.2, 5.2, 'laengs', ROT, 'Rub al Khali'], [28.5, 41.0, 1.2, 2.2, 'quer', ROT, 'Nefud'], [25.0, 47.0, 4.2, 0.5, 'laengs', ROT, 'Dahna'], [22.0, 58.8, 0.9, 0.6, 'laengs', ORANGE, 'Wahiba'], [23.6, 54.3, 0.9, 1.6, 'quer', ORANGE, 'Liwa'],
  [30.9, 33.6, 0.4, 0.9, 'laengs', HELL, 'Nordsinai'], [-24.6, 15.3, 2.4, 0.75, 'stern', ROT, 'Namib'], [-25.5, 20.5, 2.0, 2.2, 'kuppe', ROT, 'Kalahari'],
  [38.9, 83.0, 2.0, 5.6, 'quer', OCKER, 'Taklamakan'], [39.9, 102.3, 0.8, 1.2, 'stern', GOLD, 'Badain Jaran'], [38.2, 104.2, 0.7, 1.0, 'quer', GOLD, 'Tengger'], [45.0, 88.0, 1.0, 2.2, 'kuppe', OCKER, 'Gurbantünggüt'],
  [39.5, 60.0, 1.8, 4.0, 'kuppe', OCKER, 'Karakum'], [42.3, 64.0, 1.6, 3.0, 'kuppe', ROT, 'Kysylkum'], [27.3, 70.8, 1.6, 1.6, 'quer', GOLD, 'Thar'], [30.6, 59.0, 0.9, 0.8, 'stern', OCKER, 'Lut'], [30.6, 64.6, 0.8, 1.3, 'quer', ROT, 'Registan'],
  [-25.3, 137.2, 1.6, 1.8, 'laengs', ROT, 'Simpson'], [-21.0, 124.5, 2.0, 3.2, 'laengs', ROT, 'Great Sandy'], [-28.5, 127.5, 1.5, 3.6, 'laengs', ROT, 'Great Victoria'], [-23.6, 131.5, 2.2, 3.2, 'kuppe', ROT, 'Rotes Zentrum'],
  [32.0, -114.2, 0.5, 0.9, 'stern', HELL, 'Gran Desierto'], [32.95, -115.1, 0.22, 0.22, 'quer', HELL, 'Algodones'], [32.82, -106.3, 0.12, 0.12, 'quer', WEISS, 'White Sands'], [37.77, -105.55, 0.07, 0.07, 'stern', OCKER, 'Great Sand Dunes'],
  [-2.55, -43.05, 0.2, 0.5, 'barchan', WEISS, 'Lençóis'], [-14.1, -75.75, 0.5, 0.3, 'barchan', HELL, 'Ica'], [-27.0, -69.9, 0.5, 0.3, 'quer', OCKER, 'Atacama Dünen'], [36.0, 0.0, 0, 0, 'quer', GOLD, '']
];
// Stärke 0 bis 1 und Eintrag des Sandmeers an der Stelle (Rand läuft über 12 Prozent der Halbachse aus)
export function sandmeerBei(lat, lon) {
  let best = null, bw = 0;
  for (const S of SANDMEERE) { if (!S[2]) continue; const d = Math.hypot((lat - S[0]) / S[2], (((lon - S[1] + 540) % 360) - 180) / S[3]); if (d >= 1) continue; const w = 1 - weich(0.86, 1, d); if (w > bw) { bw = w; best = S; } }
  return best ? { w: bw, form: best[4], farbe: best[5], name: best[6] } : null;
}
// Große Wüsten als Kasten: dort wächst nichts aus dem Bild heraus (heller Sand sah im Bild nach Wiese aus: Bäume und Blumen in der Namib)
const TROCKEN = [[16, 34, -17, 36], [12, 33, 34, 60], [22, 31, 60, 72], [36, 45.5, 75, 112], [36, 44, 52, 72], [-30, -15, 11, 21], [-31, -19, 119, 142], [22, 36.5, -118, -103], [-28, -17, -72, -66], [-17, -5, -81.5, -75], [27, 36, 52, 62]];
export function inTrockenGuertel(lat, lon) { return TROCKEN.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d); }
export function istEisschild(lat, lon) { return lat < -66 || (lat > 60 && lat < 84 && lon > -73 && lon < -12 && !(lat < 67 && lon > -25)) || (lat > 76 && lon > 10 && lon < 35) || lat > 84; }

// Bodenrolle (assets/textures/boden_*) und Maßstab je Lebensraum
export const BIOM_BODEN = { erg: 'boden_duene', reg: 'boden_kies', felswueste: 'boden_geroell', rotwueste: 'boden_roterde', eisschild: 'boden_schnee', gletscher: 'boden_schnee', salz: 'boden_salz', tundra: 'boden_tundra', hochgebirge: 'boden_geroell', savanne: 'boden_savanne', steppe: 'boden_savanne' };
// Farbe aus Palette und Bild mischen (nur wo das Bild nicht ausgebrannt ist)
function mitBild(b, s, k) { if (b.farbe && s.mittel && s.lum < 0.72) b.farbe = b.farbe.map((v, i) => v * (1 - k) + s.mittel[i] * k); return b; }
// Lebensraum eines Ortes. hm Höhe über dem Meer in Metern, stat aus fotoStat (oder null), rauh Streuung des Geländes im Ort in Metern
export function biomVon(p) { const b = biomRoh(p); if (b.art === 'erg' && b.form === 'kuppe') { b.boden = 'boden_roterde'; b.farbe = [0.66, 0.38, 0.24]; } return ['felswueste', 'rotwueste', 'savanne', 'steppe', 'hochgebirge', 'tundra'].includes(b.art) && p.stat ? mitBild(b, p.stat, 0.55) : b; }
function biomRoh({ lat, lon, hm = 0, stat = null, rauh = 0 }) {
  const a = Math.abs(lat), s = stat || { sand: 0, schnee: 0, trocken: 0, rot: 0, gruen: 0, lum: 0.3 }, erg = sandmeerBei(lat, lon), duerr = inTrockenGuertel(lat, lon);
  const wind = (((Math.floor(lat / 2) * 7 + Math.floor(lon / 3) * 13) % 16 + 16) % 16) / 16 * 6.2832;   // Windrichtung je Gegend (2 mal 3 Grad), fest
  const schneeGrenze = Math.max(700, 5200 - 78 * Math.max(0, a - 12));
  if (istEisschild(lat, lon) && s.schnee > 0.35) return { art: 'eisschild', wind, farbe: [0.93, 0.95, 0.98], kahl: true };
  if (s.schnee > 0.6 && a < 45 && duerr && hm < schneeGrenze - 300) return { art: 'salz', wind, farbe: [0.9, 0.89, 0.86], kahl: true };   // Salzpfanne: weiß wie Schnee, aber im Trockengürtel unter der Schneegrenze
  if (s.schnee > 0.45 && (a > 40 || hm > schneeGrenze - 900)) return { art: 'gletscher', wind, farbe: [0.92, 0.94, 0.97], kahl: true };
  if (erg && (s.sand + s.rot + s.trocken > 0.45 || s.schnee > 0.5)) return { art: 'erg', wind, form: erg.form, farbe: erg.farbe, staerke: erg.w, kahl: erg.form !== 'kuppe', name: erg.name };
  if (duerr && s.gruen < 0.12) {
    if (s.rot > 0.4) return { art: 'rotwueste', wind, farbe: [0.66, 0.38, 0.24], kahl: false };
    if (s.sand > 0.55) return rauh > 9 ? { art: 'erg', wind, form: 'quer', farbe: GOLD, staerke: 0.7, kahl: true, name: '' } : { art: 'reg', wind, farbe: [0.78, 0.66, 0.47], kahl: true };   // helle Ebene: Kieswüste. Mit Wellen im Gelände ein Dünenfeld, das nicht in der Liste steht
    return { art: 'felswueste', wind, farbe: [0.6, 0.5, 0.38], kahl: s.gruen < 0.03 };
  }
  if (s.rot > 0.5 && s.gruen < 0.15) return { art: 'rotwueste', wind, farbe: [0.66, 0.38, 0.24], kahl: false };
  if (a > 66 && s.gruen + s.trocken < 0.9 && hm < 900 || (a > 62 && s.gruen < 0.3 && s.schnee < 0.4 && lat > 0)) return { art: 'tundra', wind, farbe: [0.34, 0.36, 0.22], kahl: a > 70 };
  if (hm > schneeGrenze - 1500 && s.gruen < 0.25 && rauh > 25) return { art: 'hochgebirge', wind, farbe: [0.42, 0.4, 0.38], kahl: hm > schneeGrenze - 900 };
  if (s.gruen > 0.55) return { art: a < 24 ? 'regenwald' : a > 57 ? 'taiga' : 'wald', wind, farbe: null, kahl: false };
  if (s.trocken + s.sand > 0.5) return { art: a < 24 ? 'savanne' : 'steppe', wind, farbe: a < 24 ? [0.6, 0.45, 0.27] : [0.62, 0.54, 0.36], kahl: false };
  return { art: 'gemaessigt', wind, farbe: null, kahl: false };
}

// Rauschen mit festem Zufall (gleich in jedem Ort, an der Erde verankert)
function h2(i, j, s) { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rausch(x, z, s) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j, s) * (1 - a) + h2(i + 1, j, s) * a) * (1 - b) + (h2(i, j + 1, s) * (1 - a) + h2(i + 1, j + 1, s) * a) * b; }
function fbm(x, z, s, okt = 3) { let w = 0.5, sum = 0, n = 0; for (let o = 0; o < okt; o++) { sum += rausch(x, z, s + o * 17) * w; n += w; x = x * 2.03 + 11.3; z = z * 2.03 - 7.1; w *= 0.5; } return sum / n; }
// Dünenprofil über eine Wellenlänge: flacher Luvhang, scharfer Kamm, steiler Rutschhang (Schüttwinkel)
function profil(f, kamm = 0.7) { if (f < kamm) { const t = f / kamm; return Math.pow(Math.sin(t * 1.5708), 1.25); } const t = (f - kamm) / (1 - kamm); return Math.pow(1 - t, 1.35); }
function reihen(x, z, cw, sw, lam, s, verz = 1.1) { const u = (x * cw + z * sw) / lam + verz * (fbm(x / (lam * 2.6), z / (lam * 2.6), s) - 0.5) * 2.2, q = (-x * sw + z * cw) / (lam * 3.2), amp = 0.3 + 0.7 * rausch(q, Math.floor(u) * 0.37 + 5, s + 3); return profil(u - Math.floor(u)) * amp; }
// Sterndünen: Pyramiden mit Armen um feste Mittelpunkte. Seit Nr. 117 geschwungene Arme mit scharfem Kamm und weichem Tal (vorher Knick im Tal: bei tiefer Sonne sah das Feld wie gefaltetes Papier aus)
function sterne(x, z, R, s) {
  const i0 = Math.floor(x / R), j0 = Math.floor(z / R); let h = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    const cx = (i + 0.2 + 0.6 * h2(i, j, s)) * R, cz = (j + 0.2 + 0.6 * h2(i, j, s + 1)) * R, dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) / (R * 0.74); if (d >= 1) continue;
    const ph = h2(i, j, s + 2) * 6.28, w = Math.atan2(dz, dx) + ph + 0.8 * Math.sin(d * 5 + ph), arme = 3 + Math.floor(h2(i, j, s + 4) * 2.99), arm = 1 - Math.abs(Math.sin(w * arme * 0.5)), gr = 0.45 + 0.55 * h2(i, j, s + 3);
    h = Math.max(h, gr * Math.pow(1 - d, 1.75 + 1.5 * (1 - arm) * Math.min(1, d * 2.2)));   // Nr. 117: hohler Hang (oben steil, unten flach auslaufend), sonst stoßen die Kegel mit geraden Kanten aneinander
  }
  return h;
}
// Sicheldünen: einzelne Hügel mit Hörnern in Windrichtung auf ebenem Grund
function sicheln(x, z, cw, sw, R, s) {
  const i0 = Math.floor(x / R), j0 = Math.floor(z / R); let h = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    if (h2(i, j, s + 5) < 0.42) continue;
    const cx = (i + 0.15 + 0.7 * h2(i, j, s)) * R, cz = (j + 0.15 + 0.7 * h2(i, j, s + 1)) * R, gr = (0.22 + 0.2 * h2(i, j, s + 3)) * R, dx = x - cx, dz = z - cz, l = (dx * cw + dz * sw) / gr, q = (-dx * sw + dz * cw) / gr;
    const kern = l + 0.55 * q * q, r2 = kern * kern * (kern < 0 ? 0.55 : 3.4) + q * q; if (r2 >= 1) continue;   // Luv lang und flach, Lee kurz, die Flanken eilen voraus (Hörner)
    h = Math.max(h, (0.55 + 0.45 * h2(i, j, s + 3)) * Math.pow(1 - r2, kern < 0 ? 1.1 : 0.7));
  }
  return h;
}
// Kleinrelief in Metern an der Weltstelle (xw nach Osten, zw nach Süden, in Metern, an der Erde verankert). Immer 0 oder höher
export function reliefFunktion(biom) {
  const cw = Math.cos(biom.wind || 0), sw = Math.sin(biom.wind || 0), k = biom.staerke ?? 1;
  switch (biom.art) {
    case 'erg': {
      if (biom.form === 'stern') return (x, z) => k * (46 * sterne(x, z, 520, 3) + 5.5 * reihen(x, z, cw, sw, 62, 7) * (0.5 + 0.5 * fbm(x / 260, z / 260, 9)) + 0.8 * fbm(x / 28, z / 28, 11));
      if (biom.form === 'laengs') return (x, z) => { const u = (-x * sw + z * cw) / 420 + 0.5 * (fbm(x / 1500, z / 1500, 4) - 0.5), f = u - Math.floor(u), kamm = Math.pow(Math.max(0, 1 - Math.abs(f - 0.5) * 3.1), 1.3) * (0.7 + 0.3 * rausch((x * cw + z * sw) / 300, Math.floor(u), 5)); return k * (24 * kamm + 3.2 * reihen(x, z, cw, sw, 48, 7) * (0.3 + 0.7 * kamm) + 0.6 * fbm(x / 24, z / 24, 11)); };
      if (biom.form === 'barchan') return (x, z) => k * (13 * sicheln(x, z, cw, sw, 210, 3) + 2.2 * sicheln(x + 71, z - 33, cw, sw, 64, 8) + 0.35 * fbm(x / 20, z / 20, 11));
      if (biom.form === 'kuppe') return (x, z) => k * (7 * Math.pow(fbm(x / 240, z / 240, 3), 1.6) * 2 + 1.1 * fbm(x / 38, z / 38, 7));
      return (x, z) => { const feld = 0.25 + 0.75 * weich(0.3, 0.6, fbm(x / 1100, z / 1100, 2)); return k * feld * (17 * reihen(x, z, cw, sw, 175, 3) + 3.6 * reihen(x, z, cw, sw, 52, 7, 0.8) + 0.5 * fbm(x / 22, z / 22, 11)); };
    }
    case 'reg': return (x, z) => 0.9 * fbm(x / 140, z / 140, 3) + 0.14 * fbm(x / 13, z / 13, 7);
    case 'felswueste': return (x, z) => 2.4 * Math.pow(fbm(x / 170, z / 170, 3, 4), 1.4) + 0.3 * fbm(x / 16, z / 16, 7);
    case 'rotwueste': return (x, z) => { const u = (-x * sw + z * cw) / 260, f = u - Math.floor(u); return 5 * Math.pow(Math.max(0, 1 - Math.abs(f - 0.5) * 3.4), 1.5) * (0.5 + 0.5 * rausch((x * cw + z * sw) / 400, Math.floor(u), 5)) + 0.5 * fbm(x / 40, z / 40, 7); };
    case 'eisschild': return (x, z) => { const u = (-x * sw + z * cw) / 26 + 1.6 * (fbm(x / 90, z / 90, 4) - 0.5), f = u - Math.floor(u); return 1.6 * fbm(x / 420, z / 420, 3) + 0.95 * profil(f, 0.78) * rausch((x * cw + z * sw) / 55, Math.floor(u) * 0.31, 5); };   // Windgangeln (Sastrugi) quer zum Wind auf langen Wellen
    case 'gletscher': return (x, z) => 1.2 * fbm(x / 160, z / 160, 3) + 0.5 * fbm(x / 22, z / 22, 7);
    case 'salz': return () => 0;
    case 'tundra': return (x, z) => 0.5 * fbm(x / 60, z / 60, 3) + 0.38 * Math.pow(fbm(x / 7, z / 7, 7, 2), 1.5);   // Bülten und Frostbuckel
    case 'savanne': case 'steppe': return (x, z) => 0.7 * fbm(x / 110, z / 110, 3) + 0.12 * fbm(x / 9, z / 9, 7, 2);
    default: return null;
  }
}
// Wo kein Baum und kein Gras aus dem Bild wachsen darf
export function biomKahl(biom) { return !!biom && !!biom.kahl; }

// ---------- Dünen auf der Kugel (Nr. 117, 30.11.2026, Nader: "die Weitsicht deutlich verbessern, sodass man hier schon die Wüsten sieht und die Dünen") ----------
// Dieselben Formen wie reliefFunktion, im Shader der Kugel als Licht und Schatten gerechnet (kein Netz). Damit die Dünen der Kugel genau an die des Ortes anschließen, rechnet der Shader mit ganzen Zahlen
// für die Zelle und einem kleinen Rest: je Maßstab ein Kanal (2 x 2 Matrix und Versatz), dessen Wert am Anker der Szene hier doppelt genau gerechnet wird. Float32 allein wäre bei 20.000 km auf 2 m ungenau
export const DUENEN_KANAELE = 12;
const FORM_NR = { quer: 1, stern: 2, laengs: 3, barchan: 4, kuppe: 5 }, FORM_HOCH = [1, 17, 46, 24, 13, 14];
const fbmK = a => [[[1 / a, 0, 0, 1 / a], [0, 0]], [[2.03 / a, 0, 0, 2.03 / a], [11.3, -7.1]], [[2.03 * 2.03 / a, 0, 0, 2.03 * 2.03 / a], [2.03 * 11.3 + 11.3, -(2.03 * 7.1 + 7.1)]]];
const reihenK = (cw, sw, lam) => [[[cw / lam, sw / lam, -sw / (lam * 3.2), cw / (lam * 3.2)], [0, 0]], ...fbmK(lam * 2.6)];
// Stand für den Shader an der Kamera (lat, lon) mit dem Anker der Szene. null, wenn kein Sandmeer in der Nähe liegt
export function duenenStand(lat, lon, anker) {
  let best = null, bd = 1.7;
  for (const S of SANDMEERE) { if (!S[2]) continue; const d = Math.hypot((lat - S[0]) / S[2], (((lon - S[1] + 540) % 360) - 180) / S[3]); if (d < bd) { bd = d; best = S; } }
  if (!best) return null;
  const wind = (((Math.floor(lat / 2) * 7 + Math.floor(lon / 3) * 13) % 16 + 16) % 16) / 16 * 6.2832, cw = Math.cos(wind), sw = Math.sin(wind), form = FORM_NR[best[4]] || 1;
  const kx = 111320 * Math.cos(Math.round(lat / 2) * 2 * Math.PI / 180), phi = anker.lat * Math.PI / 180, K_LAT = 111132.954 - 559.822 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi), K_LON = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi);
  const xa = anker.lon * kx, za = -anker.lat * 111132, E = [[1, 0, 0, 1], [0, 0]];
  let K;
  if (form === 2) K = [[[1 / 520, 0, 0, 1 / 520], [0, 0]], ...reihenK(cw, sw, 62), ...fbmK(260)];
  else if (form === 3) K = [[[cw / 300, sw / 300, -sw / 420, cw / 420], [0, 0]], ...fbmK(1500), ...reihenK(cw, sw, 48)];
  else if (form === 4) K = [[[1 / 210, 0, 0, 1 / 210], [0, 0]], [[1 / 64, 0, 0, 1 / 64], [71 / 64, -33 / 64]]];
  else if (form === 5) K = [...fbmK(240), ...fbmK(38)];
  else K = [...fbmK(1100), ...reihenK(cw, sw, 175), ...reihenK(cw, sw, 52)];
  while (K.length < DUENEN_KANAELE - 1) K.push(E);
  // Kanal 11: Großform für die Ferne (Dünenzüge von Kilometern): Längsdünen und Sterne in Windrichtung gestreckt, Querdünen quer dazu
  const la = form === 1 ? 2100 : 6200, lq = form === 1 ? 6200 : form === 2 ? 3400 : 2100; K.push([[cw / la, sw / la, -sw / lq, cw / lq], [0, 0]]);
  const I = new Int32Array(DUENEN_KANAELE * 2), F = new Float32Array(DUENEN_KANAELE * 2), M = new Float32Array(DUENEN_KANAELE * 4);
  K.forEach(([m, c], k) => { const qx = m[0] * xa + m[1] * za + c[0], qz = m[2] * xa + m[3] * za + c[1], ix = Math.floor(qx), iz = Math.floor(qz); I[k * 2] = ix; I[k * 2 + 1] = iz; F[k * 2] = qx - ix; F[k * 2 + 1] = qz - iz; M.set(m, k * 4); });
  return { form, cw, sw, sx: kx / K_LON, sz: 111132 / K_LAT, hoch: FORM_HOCH[form], ellipse: [best[0], best[1], 1 / best[2], 1 / best[3]], farbe: best[5], name: best[6], I, F, M };
}
// GLSL (WebGL 2: ganze Zahlen ohne Vorzeichen für denselben Zufall wie h2 oben). p: Meter nach Osten und Süden ab dem Anker, im Maßstab des Ortsbaus
export const DUENEN_GLSL = `
  uniform ivec2 uDI[${DUENEN_KANAELE}]; uniform vec2 uDF[${DUENEN_KANAELE}]; uniform vec4 uDM[${DUENEN_KANAELE}];
  float dH2(ivec2 i, int s) { uint h = (uint(i.x) * 374761393u) ^ (uint(i.y) * 668265263u) ^ (uint(s) * 2246822519u); h = (h ^ (h >> 13)) * 1274126177u; return float(h ^ (h >> 16)) / 4294967296.0; }
  void dKan(int k, vec2 p, out ivec2 i, out vec2 f) { vec2 t = uDF[k] + vec2(dot(uDM[k].xy, p), dot(uDM[k].zw, p)), fl = floor(t); i = uDI[k] + ivec2(fl); f = t - fl; }
  float dRauschIF(ivec2 i, vec2 f, int s) { vec2 a = f * f * (3.0 - 2.0 * f); return mix(mix(dH2(i, s), dH2(i + ivec2(1, 0), s), a.x), mix(dH2(i + ivec2(0, 1), s), dH2(i + ivec2(1, 1), s), a.x), a.y); }
  float dRausch(int k, vec2 p, int s) { ivec2 i; vec2 f; dKan(k, p, i, f); return dRauschIF(i, f, s); }
  float dFbm(int k, vec2 p, int s) { return (dRausch(k, p, s) * 0.5 + dRausch(k + 1, p, s + 17) * 0.25 + dRausch(k + 2, p, s + 34) * 0.125) / 0.875; }
  float dProfil(float f) { if (f < 0.7) return pow(sin(f / 0.7 * 1.5708), 1.25); return pow(max(0.0, 1.0 - (f - 0.7) / 0.3), 1.35); }
  float dReihen(int k, vec2 p, int s, float verz) { ivec2 i; vec2 f; dKan(k, p, i, f); float u = f.x + verz * (dFbm(k + 1, p, s) - 0.5) * 2.2, fu = floor(u); int n = (i.x + int(fu)) * 37 + 500, zq = n / 100; if (n < zq * 100) zq--;
    return dProfil(u - fu) * (0.3 + 0.7 * dRauschIF(ivec2(i.y, zq), vec2(f.y, float(n - zq * 100) / 100.0), s + 3)); }
  float dSterne(int k, vec2 p, int s) { ivec2 i0; vec2 f; dKan(k, p, i0, f); float h = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 c = i0 + ivec2(i, j); vec2 d2 = f - vec2(float(i), float(j)) - vec2(0.2 + 0.6 * dH2(c, s), 0.2 + 0.6 * dH2(c, s + 1)); float d = length(d2) / 0.74; if (d >= 1.0) continue;
      float ph = dH2(c, s + 2) * 6.28, w = atan(d2.y, d2.x) + ph + 0.8 * sin(d * 5.0 + ph), arme = 3.0 + floor(dH2(c, s + 4) * 2.99), arm = 1.0 - abs(sin(w * arme * 0.5)), gr = 0.45 + 0.55 * dH2(c, s + 3);
      h = max(h, gr * pow(1.0 - d, 1.75 + 1.5 * (1.0 - arm) * min(1.0, d * 2.2))); }
    return h; }
  float dSicheln(int k, vec2 p, int s, float cw, float sw) { ivec2 i0; vec2 f; dKan(k, p, i0, f); float h = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 c = i0 + ivec2(i, j); if (dH2(c, s + 5) < 0.42) continue;
      vec2 d2 = f - vec2(float(i), float(j)) - vec2(0.15 + 0.7 * dH2(c, s), 0.15 + 0.7 * dH2(c, s + 1)); float gz = dH2(c, s + 3), gr = 0.22 + 0.2 * gz, l = (d2.x * cw + d2.y * sw) / gr, q = (-d2.x * sw + d2.y * cw) / gr, kern = l + 0.55 * q * q, r2 = kern * kern * (kern < 0.0 ? 0.55 : 3.4) + q * q; if (r2 >= 1.0) continue;
      h = max(h, (0.55 + 0.45 * gz) * pow(1.0 - r2, kern < 0.0 ? 1.1 : 0.7)); }
    return h; }
  // Höhe in Metern. form: 1 quer, 2 Sterne, 3 längs, 4 Sicheln, 5 Kuppen. mittel: Anteil der kleineren Dünen (nur nah), gross: Anteil der Großform (nur fern)
  float duenenHoehe(vec2 p, int form, float cw, float sw, float haupt, float mittel, float gross) {
    float h = 0.0;
    if (haupt > 0.001) {
      if (form == 2) { h = 46.0 * dSterne(0, p, 3); if (mittel > 0.001) h += mittel * 5.5 * dReihen(1, p, 7, 1.1) * (0.5 + 0.5 * dFbm(5, p, 9)); }
      else if (form == 3) { ivec2 i; vec2 f; dKan(0, p, i, f); float u = f.y + 0.5 * (dFbm(1, p, 4) - 0.5), fu = floor(u), kamm = pow(max(0.0, 1.0 - abs(u - fu - 0.5) * 3.1), 1.3) * (0.7 + 0.3 * dRauschIF(ivec2(i.x, i.y + int(fu)), vec2(f.x, 0.0), 5)); h = 24.0 * kamm; if (mittel > 0.001) h += mittel * 3.2 * dReihen(4, p, 7, 1.1) * (0.3 + 0.7 * kamm); }
      else if (form == 4) { h = 13.0 * dSicheln(0, p, 3, cw, sw); if (mittel > 0.001) h += mittel * 2.2 * dSicheln(1, p, 8, cw, sw); }
      else if (form == 5) { h = 14.0 * pow(dFbm(0, p, 3), 1.6); if (mittel > 0.001) h += mittel * 1.1 * dFbm(3, p, 7); }
      else { float feld = 0.25 + 0.75 * smoothstep(0.3, 0.6, dFbm(0, p, 2)); h = 17.0 * dReihen(3, p, 3, 1.1); if (mittel > 0.001) h += mittel * 3.6 * dReihen(7, p, 7, 0.8); h *= feld; }
      h *= haupt;
    }
    if (gross > 0.001) { float n = dRausch(${DUENEN_KANAELE - 1}, p, 23); h += gross * 90.0 * pow(1.0 - abs(2.0 * n - 1.0), 1.6); }
    return h;
  }`;
