// Versione 424 – Grafico Costi e Ricavi (disegno approvato dal Dott. Bizzarri il 26/11/2026 ore 18:40;
// decisione del 02/12/2026 ore 14:55: i costi si calcolano ogni volta con le stesse regole del Report Costi).
//
// COSTI del mese (senza IVA), le stesse righe che somma il Report Costi (ReportCosti.jsx):
//  - righe Fisso/Variabile delle fatture che entrano nei costi (acquisti non regolarizzati, da ricevere, da emettere),
//    nel mese della fattura;
//  - righe delle fatture «da ricevere» (spese pagate da Muratella) nel mese della fattura vera, letto dal
//    riferimento «del gg/mm/aaaa» nella descrizione (decisione del 26/11 ore 18:36); senza riferimento, mese della fattura;
//  - la fattura «da emettere» (orzo conferito a Ceri) è in meno nel suo mese;
//  - costi diretti (lavoro) nel mese della loro data;
//  - quote di ammortamento dei cespiti con la specie indicata (come il Report Costi), divise in 12;
//    i centesimi che avanzano vanno in dicembre, così la somma dei mesi è uguale al totale dell'anno.
// RICAVI del mese: le righe del Report Ricavi (calcoloReportRicavi.js) dell'anno; vendite nel mese del periodo
// scritto nella riga o della fattura; contributi nel mese dell'accredito (a dicembre se accreditati l'anno dopo).
import { supabase } from "./supabase";
import { numerizzaCampi, fetchAllPages, leggiInBlocchi } from "./parsingUtils";
import { leggiFattureNeiCosti, TIPO_DA_RICEVERE, TIPO_DA_EMETTERE } from "./documentiCompetenza";
import { caricaReportRicavi, periodoDi } from "./calcoloReportRicavi";

export const MESI = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const meseDi = d => Number(String(d).slice(5, 7));
const annoDi = d => Number(String(d).slice(0, 4));
const RE_DEL = /\bdel\s+\d{1,2}\/(\d{1,2})\/(\d{4})/i;

// mese (1..12) dentro l'anno: se la data è di un altro anno va a dicembre (anno dopo) o a gennaio (anno prima)
function meseNellAnno(data, anno) {
  if (!data) return 12;
  const a = annoDi(data);
  if (a === anno) return meseDi(data);
  return a > anno ? 12 : 1;
}

export function meseCosto(riga, anno) {
  if (riga.tipo === TIPO_DA_RICEVERE) {
    const m = String(riga.descrizione || "").match(RE_DEL);
    if (m && Number(m[2]) === anno && Number(m[1]) >= 1 && Number(m[1]) <= 12) return Number(m[1]);
  }
  return meseNellAnno(riga.data, anno);
}

export function meseRicavo(x, anno) {
  if (x.origine === "fattura") {
    const p = periodoDi(x.descrizione);
    if (p && p.anno === anno) return p.mese;
  }
  return meseNellAnno(x.data, anno);
}

function vuoti() { return MESI.map((nome, i) => ({ mese: i + 1, nome, costi: 0, ricavi: 0, vociCosti: new Map(), vociRicavi: new Map() })); }
function aggiungi(mappa, voce, importo) { mappa.set(voce, r2((mappa.get(voce) || 0) + importo)); }

// Calcolo puro (provabile senza database)
export function costruisciGrafico({ anno, articoli = [], costiDiretti = [], quoteAmmortamento = 0, righeRicavi = [], etichettaColonna = c => c }) {
  const mesi = vuoti();
  for (const a of articoli) {
    const m = mesi[meseCosto(a, anno) - 1];
    m.costi += a.totale_riga || 0;
    const voce = a.tipo === TIPO_DA_EMETTERE ? "Orzo conferito a Ceri (in meno)" : a.tipo === TIPO_DA_RICEVERE ? "Spese pagate da Muratella" : (a.area || "Senza area");
    aggiungi(m.vociCosti, voce, a.totale_riga || 0);
  }
  for (const c of costiDiretti) {
    const m = mesi[meseNellAnno(c.data, anno) - 1];
    m.costi += c.importo || 0;
    aggiungi(m.vociCosti, "Costi diretti (" + (c.area || "lavoro") + ")", c.importo || 0);
  }
  const quotaMese = Math.floor((quoteAmmortamento / 12) * 100) / 100;
  mesi.forEach((m, i) => {
    const q = i === 11 ? r2(quoteAmmortamento - quotaMese * 11) : quotaMese;
    if (q) { m.costi += q; aggiungi(m.vociCosti, "Ammortamenti (quota del mese)", q); }
  });
  for (const x of righeRicavi.filter(x => x.anno === anno)) {
    const m = mesi[meseRicavo(x, anno) - 1];
    m.ricavi += x.importo || 0;
    aggiungi(m.vociRicavi, etichettaColonna(x.colonna), x.importo || 0);
  }
  const elenco = mesi.map(m => ({
    mese: m.mese, nome: m.nome, costi: r2(m.costi), ricavi: r2(m.ricavi), differenza: r2(m.ricavi - m.costi),
    vociCosti: [...m.vociCosti.entries()].map(([voce, importo]) => ({ voce, importo })).sort((p, q) => q.importo - p.importo),
    vociRicavi: [...m.vociRicavi.entries()].map(([voce, importo]) => ({ voce, importo })).sort((p, q) => q.importo - p.importo),
  }));
  const costi = r2(elenco.reduce((s, m) => s + m.costi, 0));
  const ricavi = r2(elenco.reduce((s, m) => s + m.ricavi, 0));
  return { anno, mesi: elenco, costi, ricavi, differenza: r2(ricavi - costi) };
}

// Lettura dal database (sola lettura) e calcolo
export async function caricaGrafico(anno, oggi, etichettaColonna) {
  const { data: fatture, error: eF } = await leggiFattureNeiCosti(supabase, fetchAllPages, `${anno}-01-01`, `${anno}-12-31`);
  if (eF) throw new Error(eF.message);
  const info = new Map((fatture || []).map(f => [f.id, f]));
  let articoli = [];
  if (info.size) {
    const { data, error } = await leggiInBlocchi([...info.keys()], (blocco, da, a) => supabase
      .from("ci_articoli_fattura").select("fattura_id, totale_riga, area, descrizione")
      .in("fattura_id", blocco).in("tipo_costo", ["Fisso", "Variabile"]).order("id").range(da, a));
    if (error) throw new Error(error.message);
    articoli = numerizzaCampi(data || [], ["totale_riga"]).map(r => ({ ...r, tipo: info.get(r.fattura_id)?.tipo, data: info.get(r.fattura_id)?.data }));
  }
  const { data: diretti, error: eD } = await fetchAllPages((da, a) => supabase.from("ci_costi_diretti")
    .select("importo, data, area").gte("data", `${anno}-01-01`).lte("data", `${anno}-12-31`).order("id").range(da, a));
  if (eD) throw new Error(eD.message);
  const { data: cespiti, error: eC } = await fetchAllPages((da, a) => supabase.from("ci_cespiti").select("id, specie").order("id").range(da, a));
  if (eC) throw new Error(eC.message);
  const validi = new Set((cespiti || []).filter(c => c.specie && c.specie.length > 0).map(c => c.id));
  const { data: quote, error: eQ } = await fetchAllPages((da, a) => supabase.from("ci_cespiti_ammortamento")
    .select("quota, cespite_id").eq("anno", anno).order("id").range(da, a));
  if (eQ) throw new Error(eQ.message);
  const quoteAmmortamento = r2(numerizzaCampi((quote || []).filter(q => validi.has(q.cespite_id)), ["quota"]).reduce((s, q) => s + (q.quota || 0), 0));
  const report = await caricaReportRicavi(oggi);
  return costruisciGrafico({ anno, articoli, costiDiretti: numerizzaCampi(diretti || [], ["importo"]), quoteAmmortamento, righeRicavi: report.righe, etichettaColonna });
}
