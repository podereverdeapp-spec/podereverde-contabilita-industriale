// ─── LETTORE DELLA VISURA CAMERALE (versione 416) ──────────────────────────
// Legge, senza scrivere niente, la visura del Registro Imprese (InfoCamere) in PDF di testo:
// numero del documento, data di estrazione, codice fiscale della società, capitale,
// elenco dei soci con le quote, elenco degli amministratori con nomina e poteri.
// Fa i controlli del giro (quote = capitale, numero dei soci, codici fiscali validi).
// I controlli li rifà il database (ci_visura_carica): qui servono a far vedere che cosa è stato letto.
// Gli importi si contano in centesimi interi.

export const CF_SOCIETA = "15117871002";

export function centesimi(testo) {
  const t = String(testo ?? "").replace(/[€\s]/g, "");
  const m = t.match(/^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/);
  return m ? Number(m[1].replace(/\./g, "")) * 100 + Number(m[2]) : null;
}
export const euro = (c) => c == null ? "—" : Math.floor(c / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + String(c % 100).padStart(2, "0");
export function dataIso(testo) {
  const m = String(testo || "").trim().match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  if (d.getUTCFullYear() !== +m[3] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[1]) return null;
  return d.toISOString().slice(0, 10);
}

// ─── codici fiscali ─────────────────────────────────────────────────────────
const DISPARI = { 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21, A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23 };
const valPari = (c) => /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 65;
export function codiceFiscaleValido(cf) {
  const s = String(cf || "").toUpperCase().trim();
  if (/^\d{11}$/.test(s)) {                       // società: partita IVA / codice numerico
    let t = 0;
    for (let i = 0; i < 10; i++) { let d = Number(s[i]); if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; } t += d; }
    return (10 - (t % 10)) % 10 === Number(s[10]);
  }
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(s)) return false;
  let t = 0;
  for (let i = 0; i < 15; i++) t += i % 2 === 0 ? DISPARI[s[i]] : valPari(s[i]);
  return String.fromCharCode(65 + (t % 26)) === s[15];
}

// ─── testo del PDF in righe, con colonna sinistra (etichette) e destra (valori) ──
export async function pagineDalPdf(dati, pdfjs) {
  const doc = await pdfjs.getDocument({ data: dati, verbosity: 0 }).promise;
  const pagine = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    pagine.push(tc.items.filter(v => v.str && v.str.trim()).map(v => ({ s: v.str, x: v.transform[4], y: v.transform[5] })));
  }
  return pagine;
}
const INTESTAZIONE = /^(Registro Imprese$|Archivio ufficiale della CCIAA|Documento n ?\.|estratto dal Registro Imprese|LIMITATA$|Codice Fiscale \d{11}$|SOCIETA' AGRICOLA PODERE VERDE A RESPONSABILITA'$|.*•|Servizio realizzato|di$|\d{1,2}$)/;
export function righe(pagine) {
  const out = [];
  pagine.forEach((voci, i) => {
    const ord = [...voci].sort((a, b) => b.y - a.y || a.x - b.x), rr = [];
    for (const v of ord) { const r = rr.find(r => Math.abs(r.y - v.y) <= 2); if (r) r.v.push(v); else rr.push({ y: v.y, v: [v] }); }
    for (const r of rr) {
      r.v.sort((a, b) => a.x - b.x);
      const tutto = r.v.map(v => v.s).join(" ").replace(/\s+/g, " ").trim();
      const v = r.v.filter(x => !INTESTAZIONE.test(x.s.trim()));
      const sx = v.filter(x => x.x < 190).map(x => x.s).join(" ").replace(/\s+/g, " ").trim();
      const dx = v.filter(x => x.x >= 190).map(x => x.s).join(" ").replace(/\s+/g, " ").trim();
      out.push({ p: i + 1, tutto, sx, dx, vuota: !sx && !dx });
    }
  });
  return out;
}

const DIRITTO = /^(nuda propriet|propriet|usufrutto|pegno|compropriet|sequestro|vincolo)/i;
const FINE_SOCI = /^(Variazioni sulle quote|che hanno prodotto|sopra riportato|pratica con atto|domicilio)/i;

export function leggiVisura(pagine) {
  const R = righe(pagine);
  const testo = R.map(r => r.tutto).join("\n");
  const esito = { numero: null, data_estrazione: null, tipo: null, cf_societa: null, capitale: null, capitale_dichiarato: null,
    soci_dichiarati: null, elenco_soci_al: null, soci: [], cariche: [], controlli: [], errori: [], pagine_pdf: pagine.length };
  const caratteri = testo.replace(/\s/g, "").length;
  if (caratteri < 500) { esito.errori.push("Il PDF non ha testo (scansione): caricare la visura in PDF di testo scaricata dal Registro Imprese."); return esito; }
  const doc = testo.match(/Documento n ?\. ?([A-Z]) ?([A-Z0-9]{6,})\s+estratto dal Registro Imprese in data\s+(\d{2}\/\d{2}\/\d{4})/);
  if (doc) { esito.numero = (doc[1] + " " + doc[2]).trim(); esito.data_estrazione = dataIso(doc[3]); }
  else esito.errori.push("Numero del documento e data di estrazione non trovati: non sembra una visura del Registro Imprese.");
  const t1 = R.filter(r => r.p === 1).map(r => r.tutto);
  esito.tipo = (t1.find(t => /VISURA|EVASIONE/.test(t)) || "").trim() || null;
  const cf = testo.match(/Codice fiscale e n\.?\s*iscr\. al\s+(\d{11})/) || testo.match(/Codice fiscale e numero d'?\s*iscrizione:\s*(\d{11})/i);
  esito.cf_societa = cf ? cf[1] : null;
  const sott = R.find(r => /^Sottoscritto:/.test(r.dx));
  if (sott) esito.capitale = centesimi(sott.dx.replace(/^Sottoscritto:\s*/, ""));
  const nsoci = R.find(r => r.p === 1 && /Soci e titolari di diritti su/.test(r.tutto));
  if (nsoci) { const m = nsoci.tutto.match(/Soci e titolari di diritti su\s+(\d+)/); if (m) esito.soci_dichiarati = Number(m[1]); }

  // ── soci: dall'«Elenco dei soci» fino alla sezione degli amministratori
  const iSoci = R.findIndex(r => /^Elenco dei soci/.test(r.sx));
  const iAmm = R.findIndex((r, i) => i > iSoci && /^\d+\s*Amministratori$/.test(r.tutto.replace(/\s+/g, " ")));
  if (iSoci < 0) esito.errori.push("Elenco dei soci non trovato nella visura.");
  else {
    const blocco = R.slice(iSoci, iAmm > 0 ? iAmm : undefined);
    const al = blocco.slice(0, 4).map(r => r.sx).join(" ").match(/quote sociali al (\d{2}\/\d{2}\/\d{4})/);
    esito.elenco_soci_al = al ? dataIso(al[1]) : null;
    const iCap = blocco.findIndex(r => /Capitale sociale dichiarato/.test(r.dx));
    if (iCap >= 0) { const m = (blocco[iCap].dx + " " + (blocco[iCap + 1]?.dx || "")).match(/(\d{1,3}(?:\.\d{3})*,\d{2}) Euro/); if (m) esito.capitale_dichiarato = centesimi(m[1]); }
    const inizi = blocco.map((r, i) => /^Quota di nominali:/.test(r.dx) ? i : -1).filter(i => i >= 0);
    inizi.forEach((ini, k) => {
      const parte = blocco.slice(ini, k + 1 < inizi.length ? inizi[k + 1] : undefined);
      const q = parte[0].dx.match(/Quota di nominali:\s*([\d.,]+)/);
      const ver = parte.find(r => /^Di cui versati:/.test(r.dx));
      const icf = parte.findIndex(r => /^Codice fiscale:/.test(r.dx));
      const dir = parte.find(r => /^Tipo di diritto:/.test(r.dx));
      const nome = [];
      if (icf >= 0) for (const r of parte.slice(icf)) {
        if (!r.sx) continue; if (FINE_SOCI.test(r.sx)) break; if (DIRITTO.test(r.sx)) continue;
        nome.push(r.sx);
      }
      esito.soci.push({
        nome: nome.join(" ").replace(/\s+/g, " ").trim() || null,
        codice_fiscale: icf >= 0 ? parte[icf].dx.replace(/^Codice fiscale:\s*/, "").trim().toUpperCase() : null,
        quota: q ? centesimi(q[1]) : null, versato: ver ? centesimi(ver.dx.replace(/^Di cui versati:\s*/, "")) : null,
        diritto: dir ? dir.dx.replace(/^Tipo di diritto:\s*/, "").trim() : null,
      });
    });
  }

  // ── amministratori: dall'«Elenco amministratori» alla sezione successiva
  const iEl = R.findIndex(r => /^Elenco amministratori$/.test(r.sx));
  if (iEl < 0) esito.errori.push("Elenco degli amministratori non trovato nella visura.");
  else {
    let fine = R.findIndex((r, i) => i > iEl && /^\d+\s+(Attivit|Sindaci|Titolari|Sede|Partecipazioni|Trasferimenti|Aggiornamento)/.test(r.tutto));
    if (fine < 0) fine = R.length;
    const el = R.slice(iEl + 1, fine).filter(r => !r.vuota);
    let cur = null, poteri = false;
    const chiudi = () => { if (cur) { cur.poteri = cur.poteri.join(" ").replace(/\s+/g, " ").trim() || null; esito.cariche.push(cur); } cur = null; poteri = false; };
    for (let i = 0; i < el.length; i++) {
      const r = el[i];
      if (/^Nat[oa] a /.test(r.dx)) {
        chiudi();
        const rigaNome = el[i - 1] || {}, rigaTitolo = el[i - 2] || {};
        cur = { titolo: rigaTitolo.sx || null, persona: rigaNome.sx || null, rappresentante: /Rappresentante dell'impresa/i.test(rigaNome.dx || ""),
          codice_fiscale: null, carica: null, data_nomina: null, data_iscrizione: null, durata: null, data_presentazione: null, poteri: [] };
        continue;
      }
      if (!cur) continue;
      if (poteri) { if (r.sx) poteri = false; else { cur.poteri.push(r.dx); continue; } }
      if (/^Codice fiscale:/.test(r.dx)) cur.codice_fiscale = r.dx.replace(/^Codice fiscale:\s*/, "").trim().toUpperCase();
      else if (r.sx === "carica") cur.carica = r.dx || null;
      else if (/^(Nominat[oa] con atto del|Data atto di nomina)/.test(r.dx)) cur.data_nomina = dataIso(r.dx);
      else if (/^Data iscrizione:/.test(r.dx)) cur.data_iscrizione = dataIso(r.dx);
      else if (/^Durata in carica:/.test(r.dx)) cur.durata = r.dx.replace(/^Durata in carica:\s*/, "").trim();
      else if (/^Data presentazione carica:/.test(r.dx)) cur.data_presentazione = dataIso(r.dx);
      else if (r.sx === "poteri") { poteri = true; if (r.dx) cur.poteri.push(r.dx); }
    }
    chiudi();
  }

  // ── controlli del giro
  const c = (nome, esitoC, dettaglio) => esito.controlli.push({ nome, esito: esitoC, dettaglio });
  c("Visura della società", esito.cf_societa === CF_SOCIETA ? "ok" : "ko",
    esito.cf_societa === CF_SOCIETA ? `codice fiscale ${CF_SOCIETA}` : `codice fiscale ${esito.cf_societa || "non trovato"}: non è Podere Verde`);
  const somma = esito.soci.reduce((s, x) => s + (x.quota || 0), 0);
  c("Somma delle quote = capitale sociale", esito.capitale != null && esito.soci.length && esito.soci.every(x => x.quota != null) && somma === esito.capitale ? "ok" : "ko",
    `quote ${euro(somma)} €, capitale sottoscritto ${euro(esito.capitale)} €`);
  if (esito.soci_dichiarati == null) c("Numero dei soci = riquadro «Soci e titolari»", "non_disponibile", `il riquadro non c'è in questa visura; soci letti ${esito.soci.length}`);
  else c("Numero dei soci = riquadro «Soci e titolari»", esito.soci_dichiarati === esito.soci.length ? "ok" : "ko", `riquadro ${esito.soci_dichiarati}, soci letti ${esito.soci.length}`);
  const cattivi = [...esito.soci.map(s => s.codice_fiscale), ...esito.cariche.map(x => x.codice_fiscale)].filter(x => !codiceFiscaleValido(x));
  c("Codici fiscali validi", cattivi.length ? "ko" : "ok", cattivi.length ? `non validi: ${cattivi.map(x => x || "mancante").join(", ")}` : `${esito.soci.length + esito.cariche.length} controllati`);
  const senzaNome = esito.soci.filter(s => !s.nome).length + esito.cariche.filter(x => !x.persona).length;
  c("Nomi letti", senzaNome ? "ko" : "ok", senzaNome ? `${senzaNome} nomi non letti` : "tutti");
  c("Amministratori letti", esito.cariche.length ? "ok" : "ko", `${esito.cariche.length}`);
  esito.controlli_ok = esito.errori.length === 0 && esito.controlli.every(x => x.esito !== "ko");
  return esito;
}
