// Versione 424 – Grafico Costi e Ricavi (disegno approvato il 26/11/2026 ore 18:40; ordine del 03/12/2026 ore 21:29).
// Sola lettura: nessuna scrittura nel database.
import { useState, useEffect } from "react";
import { C, FONT } from "./style";
import { formattaEuro } from "./parsingUtils";
import { esportaExcel, numeroExcel } from "./esportaExcel";
import { caricaGrafico, MESI } from "./calcoloGraficoCostiRicavi";
import { COLONNE_RICAVI } from "./calcoloReportRicavi";
import { statoCalcoli } from "./statoCalcoli";

const ROSSO = "#C0392B", VERDE = "#0B8A5A";
const nomeColonna = c => (COLONNE_RICAVI.find(x => x.chiave === c) || {}).nome || c || "Altro";
const oggiRoma = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());

function Riquadro({ titolo, valore, colore }) {
  return (
    <div style={{ flex: 1, background: "#fff", border: `1px solid ${C.border || "#D9E3EC"}`, borderRadius: 10, padding: "12px 16px" }}>
      <div style={{ fontSize: 12.5, color: C.muted }}>{titolo}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: colore || C.text }}>{formattaEuro(valore)}</div>
    </div>
  );
}

function Barre({ mesi, scelta, onScegli }) {
  const W = 960, H = 300, PX = 64, PT = 16, PB = 30;
  const max = Math.max(1, ...mesi.flatMap(m => [m.costi, m.ricavi]));
  const min = Math.min(0, ...mesi.flatMap(m => [m.costi, m.ricavi]));
  const y = v => PT + (max - v) / (max - min) * (H - PT - PB);
  const banda = (W - PX - 10) / 12, lb = banda * 0.32;
  const passo = Math.pow(10, Math.floor(Math.log10(max))) / (max / Math.pow(10, Math.floor(Math.log10(max))) > 5 ? 0.5 : 1) / 2;
  const tacche = []; for (let v = 0; v <= max; v += passo) tacche.push(v);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", fontFamily: FONT }} data-grafico="barre">
      {tacche.map(v => <g key={v}><line x1={PX} x2={W - 10} y1={y(v)} y2={y(v)} stroke="#E6ECF2" /><text x={PX - 6} y={y(v) + 4} fontSize="11" textAnchor="end" fill={C.muted}>{v.toLocaleString("it-IT")}</text></g>)}
      <line x1={PX} x2={W - 10} y1={y(0)} y2={y(0)} stroke="#9AA8B5" />
      {mesi.map((m, i) => {
        const x0 = PX + banda * i + banda / 2;
        const barra = (v, x, colore, tipo) => {
          const sel = scelta && scelta.mese === m.mese && scelta.tipo === tipo;
          return <rect key={tipo} data-barra={`${tipo}-${m.mese}`} x={x} y={Math.min(y(v), y(0))} width={lb} height={Math.max(1, Math.abs(y(v) - y(0)))} fill={colore}
            opacity={scelta && !sel ? 0.45 : 1} stroke={sel ? C.text : "none"} strokeWidth={sel ? 2 : 0} style={{ cursor: "pointer" }}
            onClick={() => onScegli(sel ? null : { mese: m.mese, tipo })}><title>{`${m.nome} – ${tipo === "costi" ? "Costi" : "Ricavi"}: ${formattaEuro(v)}`}</title></rect>;
        };
        return <g key={m.mese}>{barra(m.costi, x0 - lb - 1, ROSSO, "costi")}{barra(m.ricavi, x0 + 1, VERDE, "ricavi")}
          <text x={x0} y={H - 10} fontSize="12" textAnchor="middle" fill={C.text}>{m.nome}</text></g>;
      })}
    </svg>
  );
}

export default function GraficoCostiRicavi({ vaiA }) {
  const annoCorrente = Number(oggiRoma().slice(0, 4));
  const [anno, setAnno] = useState(annoCorrente - 1);
  const [dati, setDati] = useState(null);
  const [errore, setErrore] = useState("");
  const [caricando, setCaricando] = useState(false);
  const [scelta, setScelta] = useState(null);
  const [daAggiornare, setDaAggiornare] = useState(false);

  useEffect(() => {
    let vivo = true;
    setCaricando(true); setErrore(""); setDati(null); setScelta(null);
    caricaGrafico(anno, oggiRoma(), nomeColonna)
      .then(d => { if (vivo) setDati(d); })
      .catch(e => { if (vivo) setErrore(e.message || String(e)); })
      .finally(() => { if (vivo) setCaricando(false); });
    statoCalcoli().then(st => { if (vivo) setDaAggiornare((st?.anni || []).some(a => a.anno === anno && a.stato !== "aggiornato")); }).catch(() => {});
    return () => { vivo = false; };
  }, [anno]);

  const anni = []; for (let a = annoCorrente; a >= 2019; a--) anni.push(a);
  const meseScelto = dati && scelta ? dati.mesi[scelta.mese - 1] : null;

  function esporta() {
    if (!dati) return;
    const righe = dati.mesi.map(m => ({ "Mese": m.nome, "Costi": numeroExcel(m.costi), "Ricavi": numeroExcel(m.ricavi), "Differenza": numeroExcel(m.differenza) }));
    righe.push({ "Mese": "Anno", "Costi": numeroExcel(dati.costi), "Ricavi": numeroExcel(dati.ricavi), "Differenza": numeroExcel(dati.differenza) });
    esportaExcel(`Grafico_Costi_Ricavi_${anno}.xlsx`, [{ nome: `Anno ${anno}`, righe }]);
  }

  return (
    <div style={{ fontFamily: FONT }} data-pagina="grafico-costi-ricavi">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
        <label style={{ fontSize: 14 }}>Anno{" "}
          <select value={anno} onChange={e => setAnno(Number(e.target.value))} data-campo="anno" style={{ fontSize: 14, padding: "4px 8px", borderRadius: 6 }}>
            {anni.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <button onClick={esporta} disabled={!dati} style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.primary}`, background: "#fff", color: C.primary, cursor: dati ? "pointer" : "default" }}>Esporta Excel</button>
        {vaiA && <button onClick={() => vaiA("istr-grafico-costi-ricavi")} style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.primary}`, background: "#fff", color: C.primary, cursor: "pointer" }}>Istruzioni</button>}
      </div>

      {daAggiornare && <div data-avviso="costi-da-aggiornare" style={{ background: "#fff", border: "1px solid #D9E3EC", borderLeft: "5px solid #D08602", borderRadius: 10, padding: "10px 14px", marginBottom: 12, fontSize: 13.5 }}>
        Costi dell'anno {anno} da aggiornare: il Grafico è calcolato adesso, ma il costo salvato dei capi del {anno} è vecchio.
        {vaiA && <button onClick={() => vaiA("aggiornamento-costi")} style={{ marginLeft: 8, background: "none", border: "none", color: "#0B655C", fontWeight: 700, cursor: "pointer" }}>Aggiornamento dei costi →</button>}
      </div>}

      {caricando && <div style={{ padding: 16, color: C.muted }}>Calcolo dei costi e dei ricavi del {anno}…</div>}
      {errore && <div style={{ padding: 12, color: ROSSO, background: "#FDEDEC", borderRadius: 8 }}>Non riesco a calcolare il Grafico: {errore}</div>}

      {dati && <>
        <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
          <Riquadro titolo={`Costi ${anno}`} valore={dati.costi} colore={ROSSO} />
          <Riquadro titolo={`Ricavi ${anno}`} valore={dati.ricavi} colore={VERDE} />
          <Riquadro titolo="Differenza" valore={dati.differenza} colore={dati.differenza < 0 ? ROSSO : VERDE} />
        </div>
        <div style={{ background: "#fff", border: "1px solid #D9E3EC", borderRadius: 10, padding: 12 }}>
          <div style={{ fontSize: 13, marginBottom: 4 }}>
            <span style={{ color: ROSSO, fontWeight: 700 }}>■ Costi</span>&nbsp;&nbsp;<span style={{ color: VERDE, fontWeight: 700 }}>■ Ricavi</span>
            <span style={{ color: C.muted }}>&nbsp;&nbsp;mese per mese, senza IVA – cliccare una barra per vedere di che cosa è fatta</span>
          </div>
          <Barre mesi={dati.mesi} scelta={scelta} onScegli={setScelta} />
        </div>

        {meseScelto && <div data-dettaglio="mese" style={{ background: "#fff", border: "1px solid #D9E3EC", borderLeft: `5px solid ${scelta.tipo === "costi" ? ROSSO : VERDE}`, borderRadius: 10, padding: "10px 14px", margin: "12px 0" }}>
          <button onClick={() => setScelta(null)} style={{ float: "right", background: "none", border: "none", color: "#0B655C", cursor: "pointer" }}>Chiudi</button>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Di che cosa è fatto: {scelta.tipo === "costi" ? "costi" : "ricavi"} di {meseScelto.nome} {anno} – {formattaEuro(scelta.tipo === "costi" ? meseScelto.costi : meseScelto.ricavi)}</div>
          {(scelta.tipo === "costi" ? meseScelto.vociCosti : meseScelto.vociRicavi).length === 0 ? <div style={{ color: C.muted }}>Nessuna voce in questo mese.</div> :
            <table style={{ borderCollapse: "collapse", fontSize: 13 }}><tbody>
              {(scelta.tipo === "costi" ? meseScelto.vociCosti : meseScelto.vociRicavi).map(v => <tr key={v.voce}><td style={{ padding: "3px 14px 3px 0" }}>{v.voce}</td><td style={{ textAlign: "right" }}>{formattaEuro(v.importo)}</td></tr>)}
            </tbody></table>}
        </div>}

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, marginTop: 12, background: "#fff" }} data-tabella="mesi">
          <thead><tr style={{ background: "#F2F6F9" }}>{["Mese", "Costi", "Ricavi", "Differenza"].map((h, i) => <th key={h} style={{ textAlign: i ? "right" : "left", padding: "6px 10px" }}>{h}</th>)}</tr></thead>
          <tbody>
            {dati.mesi.map(m => <tr key={m.mese} style={{ borderTop: "1px solid #EEF2F6" }}>
              <td style={{ padding: "5px 10px" }}>{m.nome}</td>
              <td style={{ textAlign: "right", padding: "5px 10px" }}>{formattaEuro(m.costi)}</td>
              <td style={{ textAlign: "right", padding: "5px 10px" }}>{formattaEuro(m.ricavi)}</td>
              <td style={{ textAlign: "right", padding: "5px 10px", color: m.differenza < 0 ? ROSSO : VERDE }}>{formattaEuro(m.differenza)}</td>
            </tr>)}
            <tr style={{ borderTop: "2px solid #9AA8B5", fontWeight: 700 }}>
              <td style={{ padding: "6px 10px" }}>Anno</td>
              <td style={{ textAlign: "right", padding: "6px 10px" }}>{formattaEuro(dati.costi)}</td>
              <td style={{ textAlign: "right", padding: "6px 10px" }}>{formattaEuro(dati.ricavi)}</td>
              <td style={{ textAlign: "right", padding: "6px 10px", color: dati.differenza < 0 ? ROSSO : VERDE }}>{formattaEuro(dati.differenza)}</td>
            </tr>
          </tbody>
        </table>
        <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>
          Costi = gli stessi del Report Costi, mese per mese: fatture d'acquisto nel mese della fattura, spese pagate da Muratella nel mese della fattura vera, orzo conferito a Ceri in meno, lavoro e costi diretti nel loro mese, ammortamenti divisi in 12.
          Ricavi = gli stessi del Report Ricavi: vendite nel mese del periodo scritto in fattura o della fattura; contributi nel mese dell'accredito (a dicembre se accreditati l'anno dopo).
        </div>
      </>}
    </div>
  );
}
