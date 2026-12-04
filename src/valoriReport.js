// Versione 426 (decisioni del Dott. Bizzarri del 04/12/2026: 09:53 «B», 10:39 «a», 11:56 «ok» al giro):
// i cinque valori scelti dall'azienda per i Report di analisi e per il Break Even non sono più scritti nel programma:
// si leggono dalla pagina «Parametri» (tabella ci_parametri). Li cambia solo chi ha l'autorizzazione «Può cambiare i parametri».
// Se una riga manca o non è un numero maggiore di zero, si usa il valore di partenza (quello di prima) e la pagina
// «Parametri dei calcoli» lo scrive in rosso.
import { supabase } from "./supabase";
import { PARAMETRI_PARTENZA } from "./struttureBreakEven";

export const VALORI_REPORT_PARTENZA = {
  report_soglia_segnale_percento: 10, // % di aumento del costo per UBA oltre cui un'area è un segnale
  report_segnale_minimo_euro: 200, // € nell'anno sotto cui l'aumento non è un segnale
  fieno_kg_uba_giorno: 10.3, // kg di fieno al giorno per UBA (vacca asciutta, razione del 16/10/2026)
  peso_ballone_kg: 340, // kg di un ballone di fieno
  peso_svezzamento_vitelli_kg: 200, // kg di un vitello allo svezzamento
};

// Valori in uso (si aggiornano con caricaValoriReport); «mancanti» = chiavi lette male o assenti; «letti» = lettura fatta
export const VALORI_REPORT = { ...VALORI_REPORT_PARTENZA, mancanti: [], letti: false, errore: null, lettura: 0 };
// «lettura» cresce a ogni lettura: le pagine la mettono nel loro stato, così si ridisegnano anche alla riapertura (ricontrollo del 04/12)

// Numero scritto all'italiana senza arrotondare (fino a 20 decimali): 10 → «10», 10.25 → «10,25», 0.00000001 → «0,00000001»
export const numeroIt = v => Number(v).toLocaleString("it-IT", { maximumFractionDigits: 20 });

let inCorso = null;
export function caricaValoriReport() {
  if (!inCorso) inCorso = leggi().catch(e => { VALORI_REPORT.errore = e.message; VALORI_REPORT.lettura += 1; return VALORI_REPORT; }).finally(() => { inCorso = null; });
  return inCorso;
}

async function leggi() {
  const chiavi = Object.keys(VALORI_REPORT_PARTENZA);
  const { data, error } = await supabase.from("ci_parametri").select("chiave, valore").in("chiave", chiavi);
  const mancanti = [];
  for (const k of chiavi) {
    const riga = (data || []).find(r => r.chiave === k);
    const n = riga ? Number(String(riga.valore).trim().replace(",", ".")) : NaN;
    const buono = Number.isFinite(n) && n > 0 && (k !== "report_soglia_segnale_percento" || n <= 100);
    VALORI_REPORT[k] = buono ? n : VALORI_REPORT_PARTENZA[k];
    if (!buono) mancanti.push(k);
  }
  VALORI_REPORT.mancanti = mancanti;
  VALORI_REPORT.errore = error ? error.message : null;
  VALORI_REPORT.letti = true;
  VALORI_REPORT.lettura += 1;
  // Strutture necessarie e Report del Break Even leggono questi tre da PARAMETRI_PARTENZA
  PARAMETRI_PARTENZA.fienoPerUbaGiorno = VALORI_REPORT.fieno_kg_uba_giorno;
  PARAMETRI_PARTENZA.pesoBallone = VALORI_REPORT.peso_ballone_kg;
  PARAMETRI_PARTENZA.bovino.pesoSvezzamento = VALORI_REPORT.peso_svezzamento_vitelli_kg;
  return VALORI_REPORT;
}
