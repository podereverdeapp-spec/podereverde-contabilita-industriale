// Versione 425 (Recluta, chat dei Report di analisi) – pagina «Parametri dei calcoli» della sezione «Report di analisi».
// Decisione del Dott. Bizzarri del 04/12/2026 ore 09:30 («A»): sola lettura, la vedono tutti quelli che aprono i report.
// Versione 426 (decisioni del 04/12/2026 09:53 «B», 10:39 «a», 11:56 «ok»): le cinque scelte dell'azienda (soglia e minimo
// dei segnali, fieno per UBA, peso del ballone, peso allo svezzamento) si leggono dalla pagina «Parametri» (valoriReport.js)
// e si cambiano lì, con l'autorizzazione «Può cambiare i parametri». Se una riga manca o è scritta male, il report usa
// il valore di partenza e qui la riga è in rosso. Resta scritta nel programma la soglia delle Coltivazioni (10%).
import { useEffect, useState } from "react";
import { C } from "./style";
import { PARAMETRI_PARTENZA, UBA_CAPO, FONTI } from "./struttureBreakEven";
import { UBA_FASCE_EXP } from "./motoreUba";
import { caricaValoriReport, VALORI_REPORT, numeroIt } from "./valoriReport";

export const SOGLIA_COLTIVAZIONI = 0.10;   // uguale a «* 1.1» scritto in calcoloReportAnalisi.js riga 596

const num = (v, dec = 0) => Number(v).toLocaleString("it-IT", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const dec = v => numeroIt(v);

const P = PARAMETRI_PARTENZA;
const IN_PARAMETRI = "si cambia in Parametri";
// Le righe si costruiscono dopo la lettura dei valori (VALORI_REPORT); «chiave» serve a segnare in rosso quelle mancanti
export function righeScelte(V = VALORI_REPORT) {
  return [
    { chiave: "report_soglia_segnale_percento", valore: "Soglia dei segnali", quanto: `${dec(V.report_soglia_segnale_percento)}%`, cosa: "Un'area compare tra i segnali se il suo costo per UBA cresce più di questa percentuale rispetto all'anno prima.", usato: "Report Bovini, Suini, Ovini", dove: IN_PARAMETRI },
    { chiave: "report_segnale_minimo_euro", valore: "Minimo del segnale", quanto: `${dec(V.report_segnale_minimo_euro)} € nell'anno`, cosa: "Oltre alla soglia, l'aumento dell'area deve valere almeno questa cifra nell'anno.", usato: "Report Bovini, Suini, Ovini", dove: IN_PARAMETRI },
    { valore: "Soglia dei segnali delle Coltivazioni", quanto: `${num(SOGLIA_COLTIVAZIONI * 100)}%`, cosa: "Concime, seme, lavorazioni o fitosanitari compaiono tra i segnali se il costo per ettaro cresce più di questa percentuale rispetto alla campagna prima.", usato: "Report Coltivazioni", dove: "calcoloReportAnalisi.js, riga 596" },
    { chiave: "peso_svezzamento_vitelli_kg", valore: "Peso dei vitelli allo svezzamento", quanto: `${dec(V.peso_svezzamento_vitelli_kg)} kg`, cosa: "Peso di partenza per il peso medio dei bovini all'ingrasso e per lo spazio che serve loro.", usato: "Report Break Even; Strutture necessarie", dove: IN_PARAMETRI },
    { chiave: "fieno_kg_uba_giorno", valore: "Fieno per UBA al giorno", quanto: `${dec(V.fieno_kg_uba_giorno)} kg`, cosa: "Fieno misto al giorno della vacca asciutta (razione del 16/10/2026): serve a contare i balloni necessari.", usato: "Strutture necessarie", dove: IN_PARAMETRI },
    { chiave: "peso_ballone_kg", valore: "Peso di un ballone", quanto: `${dec(V.peso_ballone_kg)} kg`, cosa: "Serve a trasformare i chili di fieno in balloni.", usato: "Strutture necessarie", dove: IN_PARAMETRI },
  ];
}

const fasce = sp => UBA_FASCE_EXP[sp].map(f => `${f.label.replace(/ \(.*\)$/, "").toLowerCase()} ${dec(f.coeff)}`).join("; ");
const eta = sp => UBA_FASCE_EXP[sp].map(f => f.label.match(/\((.*)\)/)?.[1]).join(", ");
const m2 = v => `${dec(v)} m²`;
export const RIGHE_FISSE = [
  { valore: "UBA per capo secondo l'età – bovini", quanto: fasce("bovino"), fonte: `coefficienti del programma, per età (${eta("bovino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 7" },
  { valore: "UBA per capo secondo l'età – suini", quanto: fasce("suino"), fonte: `coefficienti del programma, per età (${eta("suino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 8" },
  { valore: "UBA per capo secondo l'età – ovini", quanto: fasce("ovino"), fonte: `coefficienti del programma, per età (${eta("ovino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 9" },
  { valore: "UBA per capo nelle Strutture necessarie – bovini", quanto: `vacca ${dec(UBA_CAPO.bovino.madri)}; toro ${dec(UBA_CAPO.bovino.tori)}; all'ingrasso ${dec(UBA_CAPO.bovino.ingrasso)}`, fonte: "coefficienti del programma (servono a contare il fieno)", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 45" },
  { valore: "UBA per capo nelle Strutture necessarie – ovini", quanto: `pecora ${dec(UBA_CAPO.ovino.madri)}; ariete ${dec(UBA_CAPO.ovino.tori)}; agnello ${dec(UBA_CAPO.ovino.ingrasso)}`, fonte: "coefficienti del programma (servono a contare il fieno)", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 45" },
  { valore: "Superficie coperta per capo – bovini", quanto: `vacche ${m2(P.bovino.madri)}; tori ${m2(P.bovino.tori)}`, fonte: FONTI.ricovero, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 38" },
  { valore: "Superficie coperta per capo – suini", quanto: `scrofe ${m2(P.suino.madri)}; verri ${m2(P.suino.tori)}`, fonte: `${FONTI.suini} (scrofe); ${FONTI.ricovero} (verri)`, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 39" },
  { valore: "Superficie coperta per capo – ovini", quanto: `pecore ${m2(P.ovino.madri)}; arieti ${m2(P.ovino.tori)}; agnelli ${m2(P.ovino.agnelli)}`, fonte: FONTI.ricovero, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 40" },
];

const th = { textAlign: "left", padding: "8px 10px", fontSize: 12.5, color: C.muted, borderBottom: `2px solid ${C.border}`, background: "#F6F8FA" };
const td = { padding: "9px 10px", fontSize: 13.5, borderBottom: `1px solid ${C.border}`, verticalAlign: "top", lineHeight: 1.4 };

function Tabella({ righe, colonnaFonte, mancanti = [] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>
          <th style={th}>Valore</th><th style={th}>Quanto vale</th><th style={th}>{colonnaFonte ? "Fonte" : "Che cosa fa"}</th><th style={th}>Usato da</th><th style={th}>Dove è scritto</th>
        </tr></thead>
        <tbody>
          {righe.map(r => { const manca = r.chiave && mancanti.includes(r.chiave); return (
            <tr key={r.valore} data-parametro={r.valore} data-manca={manca ? "si" : undefined} style={manca ? { background: "#FCEBEA" } : undefined}>
              <td style={{ ...td, fontWeight: 700 }}>{r.valore}</td>
              <td style={{ ...td, fontWeight: 700, color: manca ? "#B3261E" : undefined }}>{r.quanto}{manca && <div style={{ fontSize: 12, fontWeight: 600 }}>Manca nella pagina «Parametri» o è scritto male: si usa il valore di partenza.</div>}</td>
              <td style={td}>{colonnaFonte ? r.fonte : r.cosa}</td>
              <td style={td}>{r.usato}</td>
              <td style={{ ...td, color: r.dove === IN_PARAMETRI ? C.primary : C.muted, fontWeight: r.dove === IN_PARAMETRI ? 700 : 400, fontSize: 12.5, whiteSpace: "nowrap" }}>{r.dove}</td>
            </tr>
          ); })}
        </tbody>
      </table>
    </div>
  );
}

export default function ParametriReport() {
  const [, setLettura] = useState(VALORI_REPORT.lettura);
  useEffect(() => { caricaValoriReport().finally(() => setLettura(VALORI_REPORT.lettura)); }, []);
  return (
    <div style={{ padding: 20, maxWidth: 1100, margin: "0 auto" }}>
      <h1 style={{ color: C.primary, fontSize: 24, margin: "0 0 4px" }}>⚙️ Parametri dei calcoli</h1>
      <p style={{ color: C.muted, margin: "0 0 14px", fontSize: 13.5, lineHeight: 1.5 }}>
        I valori che usano i report, con la loro fonte. Sola lettura: qui non si cambia niente.
        Le scelte dell'azienda con la scritta «si cambia in Parametri» si cambiano nella pagina «Parametri», gruppo «Report di analisi e Break Even», da chi ha l'autorizzazione «Può cambiare i parametri» (la danno il Dott. Bizzarri o i gestori degli accessi, dalla pagina Accessi). Gli altri valori sono scritti nel programma: per cambiarli serve una nuova versione.
      </p>
      <h2 style={{ fontSize: 17, color: C.primary, margin: "18px 0 8px" }}>Scelte dell'azienda</h2>
      {!VALORI_REPORT.letti ? <p style={{ color: C.muted, fontSize: 13 }}>Lettura dei valori in corso…</p> : <Tabella righe={righeScelte()} mancanti={VALORI_REPORT.mancanti} />}
      {VALORI_REPORT.errore && <p style={{ color: "#B3261E", fontSize: 13, fontWeight: 700 }}>I valori della pagina «Parametri» non si leggono ({VALORI_REPORT.errore}): si usano quelli di partenza.</p>}
      <h2 style={{ fontSize: 17, color: C.primary, margin: "22px 0 8px" }}>Valori fissi, dalle norme e dai coefficienti del programma</h2>
      <Tabella righe={RIGHE_FISSE} colonnaFonte />
      <div style={{ color: C.muted, fontSize: 12.5, marginTop: 14, lineHeight: 1.5 }}>
        <p style={{ margin: "0 0 6px" }}>Le soglie che fanno comparire ogni criticità (per esempio «macellati troppo tardi» o «stesso mangime, prezzi diversi») sono scritte nelle Istruzioni, parte 5 «Le criticità: quando compaiono e che cosa fare».</p>
        <p style={{ margin: "0 0 6px" }}>«Strutture necessarie» è nella sezione «Analisi dei costi e dei ricavi», sottosezione «Analisi delle Criticità dell'allevamento». Lì fieno per UBA, peso del ballone e peso medio si possono provare con altri numeri: valgono solo finché il programma resta aperto e non cambiano questa pagina.</p>
        <p style={{ margin: 0 }}>I prezzi di riforma che compaiono nel Glossario dei report si leggono dalla pagina «Parametri».</p>
      </div>
    </div>
  );
}
