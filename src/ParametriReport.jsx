// Versione 425 (Recluta, chat dei Report di analisi) – pagina «Parametri dei calcoli» della sezione «Report di analisi».
// Decisione del Dott. Bizzarri del 04/12/2026 ore 09:30 («A»): sola lettura, la vedono tutti quelli che aprono i report.
// Fatto letto il 04/12: i report della sezione non leggono nessun valore della pagina «Parametri» (ci_parametri);
// i valori che usano sono scritti nel codice. Questa pagina li mostra leggendoli dalle stesse costanti del codice,
// così non possono essere diversi da quelli usati. Eccezioni, scritte dentro i calcoli e qui ripetute:
// il minimo di 200 € del segnale (calcoloReportAnalisi.js riga 484) e il 10% delle Coltivazioni (riga 589).
import { C } from "./style";
import { SOGLIA_SEGNALE } from "./calcoloReportAnalisi";
import { PARAMETRI_PARTENZA, UBA_CAPO, FONTI } from "./struttureBreakEven";
import { UBA_FASCE_EXP } from "./motoreUba";

export const MINIMO_SEGNALE_EURO = 200;    // uguale al numero scritto in calcoloReportAnalisi.js riga 484
export const SOGLIA_COLTIVAZIONI = 0.10;   // uguale a «* 1.1» scritto in calcoloReportAnalisi.js riga 589

const num = (v, dec = 0) => Number(v).toLocaleString("it-IT", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const dec = v => num(v, Number.isInteger(v) ? 0 : String(v).split(".")[1].length);

const P = PARAMETRI_PARTENZA;
export const RIGHE_SCELTE = [
  { valore: "Soglia dei segnali", quanto: `${num(SOGLIA_SEGNALE * 100)}%`, cosa: "Un'area compare tra i segnali se il suo costo per UBA cresce più di questa percentuale rispetto all'anno prima.", usato: "Report Bovini, Suini, Ovini", dove: "calcoloReportAnalisi.js, riga 21" },
  { valore: "Minimo del segnale", quanto: `${num(MINIMO_SEGNALE_EURO)} € nell'anno`, cosa: "Oltre alla soglia, l'aumento dell'area deve valere almeno questa cifra nell'anno.", usato: "Report Bovini, Suini, Ovini", dove: "calcoloReportAnalisi.js, riga 484" },
  { valore: "Soglia dei segnali delle Coltivazioni", quanto: `${num(SOGLIA_COLTIVAZIONI * 100)}%`, cosa: "Concime, seme, lavorazioni o fitosanitari compaiono tra i segnali se il costo per ettaro cresce più di questa percentuale rispetto alla campagna prima.", usato: "Report Coltivazioni", dove: "calcoloReportAnalisi.js, riga 589" },
  { valore: "Peso dei vitelli allo svezzamento", quanto: `${num(P.bovino.pesoSvezzamento)} kg`, cosa: "Peso di partenza per il peso medio dei bovini all'ingrasso e per lo spazio che serve loro.", usato: "Report Break Even; Strutture necessarie", dove: "struttureBreakEven.js, riga 36" },
  { valore: "Fieno per UBA al giorno", quanto: `${dec(P.fienoPerUbaGiorno)} kg`, cosa: "Fieno misto al giorno della vacca asciutta (razione del 16/10/2026): serve a contare i balloni necessari.", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 39" },
  { valore: "Peso di un ballone", quanto: `${num(P.pesoBallone)} kg`, cosa: "Serve a trasformare i chili di fieno in balloni.", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 40" },
];

const fasce = sp => UBA_FASCE_EXP[sp].map(f => `${f.label.replace(/ \(.*\)$/, "").toLowerCase()} ${dec(f.coeff)}`).join("; ");
const eta = sp => UBA_FASCE_EXP[sp].map(f => f.label.match(/\((.*)\)/)?.[1]).join(", ");
const m2 = v => `${dec(v)} m²`;
export const RIGHE_FISSE = [
  { valore: "UBA per capo secondo l'età – bovini", quanto: fasce("bovino"), fonte: `coefficienti del programma, per età (${eta("bovino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 7" },
  { valore: "UBA per capo secondo l'età – suini", quanto: fasce("suino"), fonte: `coefficienti del programma, per età (${eta("suino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 8" },
  { valore: "UBA per capo secondo l'età – ovini", quanto: fasce("ovino"), fonte: `coefficienti del programma, per età (${eta("ovino")}); gli stessi dell'app Podere Verde`, usato: "Report Costi (al salvataggio): da lì il costo per UBA di tutti i report", dove: "motoreUba.js, riga 9" },
  { valore: "UBA per capo nelle Strutture necessarie – bovini", quanto: `vacca ${dec(UBA_CAPO.bovino.madri)}; toro ${dec(UBA_CAPO.bovino.tori)}; all'ingrasso ${dec(UBA_CAPO.bovino.ingrasso)}`, fonte: "coefficienti del programma (servono a contare il fieno)", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 43" },
  { valore: "UBA per capo nelle Strutture necessarie – ovini", quanto: `pecora ${dec(UBA_CAPO.ovino.madri)}; ariete ${dec(UBA_CAPO.ovino.tori)}; agnello ${dec(UBA_CAPO.ovino.ingrasso)}`, fonte: "coefficienti del programma (servono a contare il fieno)", usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 43" },
  { valore: "Superficie coperta per capo – bovini", quanto: `vacche ${m2(P.bovino.madri)}; tori ${m2(P.bovino.tori)}`, fonte: FONTI.ricovero, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 36" },
  { valore: "Superficie coperta per capo – suini", quanto: `scrofe ${m2(P.suino.madri)}; verri ${m2(P.suino.tori)}`, fonte: `${FONTI.suini} (scrofe); ${FONTI.ricovero} (verri)`, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 37" },
  { valore: "Superficie coperta per capo – ovini", quanto: `pecore ${m2(P.ovino.madri)}; arieti ${m2(P.ovino.tori)}; agnelli ${m2(P.ovino.agnelli)}`, fonte: FONTI.ricovero, usato: "Strutture necessarie", dove: "struttureBreakEven.js, riga 38" },
];

const th = { textAlign: "left", padding: "8px 10px", fontSize: 12.5, color: C.muted, borderBottom: `2px solid ${C.border}`, background: "#F6F8FA" };
const td = { padding: "9px 10px", fontSize: 13.5, borderBottom: `1px solid ${C.border}`, verticalAlign: "top", lineHeight: 1.4 };

function Tabella({ righe, colonnaFonte }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>
          <th style={th}>Valore</th><th style={th}>Quanto vale</th><th style={th}>{colonnaFonte ? "Fonte" : "Che cosa fa"}</th><th style={th}>Usato da</th><th style={th}>Dove è scritto</th>
        </tr></thead>
        <tbody>
          {righe.map(r => (
            <tr key={r.valore} data-parametro={r.valore}>
              <td style={{ ...td, fontWeight: 700 }}>{r.valore}</td>
              <td style={{ ...td, fontWeight: 700 }}>{r.quanto}</td>
              <td style={td}>{colonnaFonte ? r.fonte : r.cosa}</td>
              <td style={td}>{r.usato}</td>
              <td style={{ ...td, color: C.muted, fontSize: 12.5, whiteSpace: "nowrap" }}>{r.dove}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ParametriReport() {
  return (
    <div style={{ padding: 20, maxWidth: 1100, margin: "0 auto" }}>
      <h1 style={{ color: C.primary, fontSize: 24, margin: "0 0 4px" }}>⚙️ Parametri dei calcoli</h1>
      <p style={{ color: C.muted, margin: "0 0 14px", fontSize: 13.5, lineHeight: 1.5 }}>
        I valori che usano i report, con la loro fonte. Sola lettura: qui non si cambia niente.
        Oggi questi valori sono scritti nel programma, non nella pagina «Parametri»: per cambiarli serve una nuova versione del programma.
      </p>
      <h2 style={{ fontSize: 17, color: C.primary, margin: "18px 0 8px" }}>Scelte dell'azienda</h2>
      <Tabella righe={RIGHE_SCELTE} />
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
