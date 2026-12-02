// Versione 415 (Tenente, 02/12/2026) — 05 BILANCI: schede per esercizio, termini dello statuto, avvisi. Solo calcolo.
// Decisione del Dott. Bizzarri del 01/12/2026 ore 16:47 («c»): una scheda per esercizio con tre caselle (bilancio, verbale di
// approvazione, ricevuta di deposito), verdi se il documento c'è, rosse se manca; scadenze con avvisi nella pagina Archivio e nella Home.
// Termini: statuto di Podere Verde, art. 21 (dato dal Dottore il 01/12 alle 21:43, letto nello statuto lo stesso giorno):
//   deposito del bilancio nella sede entro 120 giorni dal 31/12 (180 se l'amministratore ne scrive le ragioni);
//   assemblea entro 15 giorni da quel deposito in prima riunione, entro 30 in seconda;
//   deposito al Registro Imprese entro 30 giorni dall'approvazione.
// Le proroghe di legge (per esempio negli anni del Covid) il programma non le conosce: decide il gestore (giro, punto B).
export const PRIMO_ESERCIZIO = 2019;   // la società è stata costituita nel 2019 (cartella 05 BILANCI\ANNO 2019)
export const CASELLE = [
  { id: "bilancio", nome: "Bilancio" },
  { id: "verbale", nome: "Verbale di approvazione" },
  { id: "ricevuta", nome: "Ricevuta di deposito al Registro Imprese" },
];

// date in giorni interi, senza ore (niente salti dell'ora legale)
const giorno = s => { const [a, m, g] = String(s).slice(0, 10).split("-").map(Number); return Date.UTC(a, m - 1, g); };
const iso = ms => new Date(ms).toISOString().slice(0, 10);
export const piuGiorni = (data, n) => iso(giorno(data) + n * 86400000);
export const giorniFra = (da, a) => Math.round((giorno(a) - giorno(da)) / 86400000);
export const dataIt = d => { const s = String(d || "").slice(0, 10); const [a, m, g] = s.split("-"); return g ? `${g}/${m}/${a}` : "—"; };

// gli esercizi chiusi: dal primo all'anno prima di oggi
export function eserciziChiusi(oggi) {
  const ultimo = Number(String(oggi).slice(0, 4)) - 1;
  const out = []; for (let e = PRIMO_ESERCIZIO; e <= ultimo; e++) out.push(e); return out;
}

export function terminiEsercizio(esercizio, ragioni180) {
  const chiusura = `${esercizio}-12-31`;
  const depositoSede = piuGiorni(chiusura, ragioni180 ? 180 : 120);
  return { chiusura, depositoSede, assembleaPrima: piuGiorni(depositoSede, 15), assembleaSeconda: piuGiorni(depositoSede, 30) };
}

// una scheda: { esercizio, caselle: {bilancio, verbale, ricevuta}, termini, approvazione: {data, esito}, deposito: {data, termine, esito}, avvisi: [...] }
// e = riga di ci_bilanci_esercizi (o undefined); docs = righe di ci_bilanci_documenti di quell'esercizio
export function schedaEsercizio(esercizio, e, docs, oggi) {
  const caselle = {}; for (const c of CASELLE) caselle[c.id] = (docs || []).find(d => d.casella === c.id) || null;
  const t = terminiEsercizio(esercizio, !!e?.ragioni_180);
  const approvazione = e?.data_approvazione || null, deposito = e?.data_deposito_ri || null;
  const termineDeposito = approvazione ? piuGiorni(approvazione, 30) : null;
  const esitoApprov = !approvazione ? null : approvazione <= t.assembleaSeconda ? "nei termini" : "oltre il termine dello statuto";
  const esitoDeposito = !deposito || !termineDeposito ? null : deposito <= termineDeposito ? "nei termini" : "oltre il termine dello statuto";
  const mancanti = CASELLE.filter(c => !caselle[c.id]).map(c => c.nome.toLowerCase());
  const avvisi = [];
  // termine dell'assemblea
  if (!approvazione) {
    const g = giorniFra(oggi, t.assembleaSeconda);
    if (g < 0) avvisi.push({ tipo: "scaduto", testo: `${esercizio}: approvazione non registrata, termine dello statuto passato il ${dataIt(t.assembleaSeconda)}` });
    else if (g <= 30) avvisi.push({ tipo: "in scadenza", testo: `${esercizio}: assemblea entro il ${dataIt(t.assembleaSeconda)} (tra ${g} giorni)` });
  }
  // termine del deposito al Registro Imprese
  if (approvazione && !deposito) {
    const g = giorniFra(oggi, termineDeposito);
    if (g < 0) avvisi.push({ tipo: "scaduto", testo: `${esercizio}: deposito al Registro Imprese non registrato, termine passato il ${dataIt(termineDeposito)}` });
    else if (g <= 30) avvisi.push({ tipo: "in scadenza", testo: `${esercizio}: deposito al Registro Imprese entro il ${dataIt(termineDeposito)} (tra ${g} giorni)` });
  }
  if (approvazione && !caselle.verbale) avvisi.push({ tipo: "incompleta", testo: `${esercizio}: data dell'approvazione scritta, manca il verbale` });
  return { esercizio, caselle, mancanti, completa: mancanti.length === 0, termini: t, approvazione: { data: approvazione, esito: esitoApprov }, deposito: { data: deposito, termine: termineDeposito, esito: esitoDeposito }, ragioni180: !!e?.ragioni_180, note: e?.note || "", avvisi };
}

export function schedeBilanci(esercizi, documenti, oggi) {
  const tutti = new Set(eserciziChiusi(oggi));
  for (const e of esercizi || []) if (e.esercizio < Number(String(oggi).slice(0, 4))) tutti.add(e.esercizio);
  return [...tutti].sort((a, b) => b - a).map(n => schedaEsercizio(n, (esercizi || []).find(e => e.esercizio === n), (documenti || []).filter(d => d.esercizio === n), oggi));
}

// le righe del riquadro «Avvisi operativi» (stessa forma di calcoloHome.js)
export function righeAvvisiBilanci(schede) {
  if (!schede) return [];
  const r = [];
  const scaduti = schede.flatMap(s => s.avvisi.filter(a => a.tipo === "scaduto"));
  const inScadenza = schede.flatMap(s => s.avvisi.filter(a => a.tipo === "in scadenza"));
  const incomplete = schede.filter(s => !s.completa);
  if (scaduti.length) r.push({ chiave: "bilanci-scaduti", stato: "Scaduto", icona: "calendario", titolo: scaduti.length === 1 ? "1 termine dei bilanci passato" : `${scaduti.length} termini dei bilanci passati`, dettaglio: scaduti.map(a => a.testo).join(" · "), tasto: "Bilanci", pagina: "archivio-documenti", archivio: "05 BILANCI" });
  if (inScadenza.length) r.push({ chiave: "bilanci-in-scadenza", stato: "Da gestire", icona: "calendario", titolo: inScadenza.length === 1 ? "1 termine dei bilanci in scadenza" : `${inScadenza.length} termini dei bilanci in scadenza`, dettaglio: inScadenza.map(a => a.testo).join(" · "), tasto: "Bilanci", pagina: "archivio-documenti", archivio: "05 BILANCI" });
  if (incomplete.length) r.push({ chiave: "bilanci-incompleti", stato: "Da verificare", icona: "foglio", titolo: incomplete.length === 1 ? "1 bilancio con documenti mancanti" : `${incomplete.length} bilanci con documenti mancanti`, dettaglio: incomplete.map(s => `${s.esercizio}: ${s.mancanti.join(", ")}`).join(" · "), tasto: "Bilanci", pagina: "archivio-documenti", archivio: "05 BILANCI" });
  return r;
}
export const numeroAvvisiBilanci = schede => righeAvvisiBilanci(schede).length;
