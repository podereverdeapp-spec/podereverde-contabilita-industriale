// Versione 427 (ordine del Dott. Bizzarri del 04/12/2026 ore 10:57, scelta «A» delle 11:02: «DOVE RICALCOLA E REGISTRA»):
// il pulsante «Ricalcola e registra tutti gli anni» di «Aggiornamento dei costi».
// Usa gli stessi calcoli e le stesse registrazioni delle pagine (Report Costi e Report Riproduttori), spostati fuori dalle
// pagine senza cambiare i conti. Ogni anno si registra tutto insieme o niente (funzione del database ci_salva_costi_anno);
// i Riproduttori allo stesso modo (ci_salva_riproduttori), e solo dopo tutti gli anni.
// Al primo errore si ferma: gli anni già registrati restano registrati, gli altri restano come prima, i Riproduttori non partono.
import { calcolaCostiAnno, registraCostiAnno } from "./ReportCosti";
import { elaboraRiproduttori, elaborazioneRiproduttori } from "./ReportRiproduttori";

// passo(chiave, stato, testo): chiave = anno oppure "riproduttori"; stato = "lavoro" | "fatto" | "saltato" | "errore" | "avviso" | "escluso"
export async function ricalcolaERegistraTutto({ anni, conRiproduttori, annoRiproduttori, passo = () => {} }) {
  const ordinati = [...new Set(anni)].sort((a, b) => a - b);
  const registrati = [], saltati = [];
  for (const anno of ordinati) {
    passo(anno, "lavoro", "calcolo in corso…");
    let risultato;
    try {
      risultato = await calcolaCostiAnno(anno);
    } catch (e) {
      passo(anno, "errore", `calcolo non riuscito: ${e.message}`);
      return { esito: "fermato", registrati, saltati, anno, motivo: e.message };
    }
    if (!risultato) {
      saltati.push(anno);
      passo(anno, "saltato", "nessun animale presente nell'anno: non calcolato");
      continue;
    }
    passo(anno, "lavoro", `registrazione di ${risultato.costoPerAnimale.length} capi…`);
    try {
      const n = await registraCostiAnno(risultato);
      registrati.push(anno);
      passo(anno, "fatto", `registrato: ${n} capi`);
    } catch (e) {
      passo(anno, "errore", `registrazione non riuscita: ${e.message}`);
      return { esito: "fermato", registrati, saltati, anno, motivo: e.message };
    }
  }
  if (!conRiproduttori) {
    passo("riproduttori", "escluso", "non rifatti: spettano a chi ha la pagina «Riproduttori» della cartella Animali");
    return { esito: "anni", registrati, saltati };
  }
  passo("riproduttori", "lavoro", "elaborazione in corso…");
  try {
    const r = await elaboraRiproduttori(annoRiproduttori, { avanzamento: t => { if (t) passo("riproduttori", "lavoro", `${t}…`); } });
    if (r.tipo !== "ok") {
      passo("riproduttori", "avviso", r.testo);
      return { esito: "riproduttori_non_fatti", registrati, saltati, motivo: r.testo };
    }
    passo("riproduttori", "fatto", r.testo);
    return { esito: "tutto", registrati, saltati };
  } catch (e) {
    passo("riproduttori", "errore", `non registrati: ${e.message}`);
    return { esito: "fermato", registrati, saltati, anno: "riproduttori", motivo: e.message };
  }
}

// Un solo giro per volta in tutto il browser, anche se si cambia pagina e si torna: lo stato del giro vive qui,
// fuori dalla pagina, e la pagina lo rilegge quando si riapre (difetto 3 della revisione del 04/12/2026).
let giroAttuale = null; // { passi: [{ chiave, stato, testo }], finito, esito }
const ascoltatori = new Set();
const avvisa = () => ascoltatori.forEach(f => { try { f(giroAttuale); } catch { /* pagina chiusa */ } });
export function giroCorrente() { return giroAttuale; }
export function ascoltaGiro(f) { ascoltatori.add(f); return () => ascoltatori.delete(f); }
export function giroInCorso() { return !!giroAttuale && !giroAttuale.finito; }
const nonChiudere = e => { e.preventDefault(); e.returnValue = ""; };
// Versione 427 (Dott. Bizzarri 04/12/2026 ore 15:18, scelta «A» sull'uscita): «Esci» chiede nella pagina se c'è un lavoro
// in corso; dopo il sì (o quando l'accesso finisce) la pagina si ricarica senza la seconda domanda del browser.
export function lavoroInCorso() { return giroInCorso() || elaborazioneRiproduttori.inCorso; }
export function lasciaChiudere() { window.removeEventListener("beforeunload", nonChiudere); }
export async function avviaGiro(argomenti) {
  if (giroInCorso()) return null;
  const passi = [];
  giroAttuale = { passi: [], finito: false }; avvisa();
  window.addEventListener("beforeunload", nonChiudere);
  let esito;
  try {
    esito = await ricalcolaERegistraTutto({ ...argomenti, passo: (chiave, st, testo) => {
      const i = passi.findIndex(x => x.chiave === chiave);
      if (i >= 0) passi[i] = { chiave, stato: st, testo }; else passi.push({ chiave, stato: st, testo });
      giroAttuale = { passi: [...passi], finito: false }; avvisa();
    } });
  } catch (e) {
    esito = { esito: "fermato", registrati: [], saltati: [], motivo: e.message || String(e) };
  } finally {
    window.removeEventListener("beforeunload", nonChiudere);
  }
  giroAttuale = { passi: [...passi], finito: true, esito }; avvisa();
  return esito;
}
