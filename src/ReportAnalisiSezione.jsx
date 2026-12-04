// Versione 425 (Recluta, chat dei Report di analisi) – cornice Secretary della sezione «Report di analisi».
// Giro approvato dal Dott. Bizzarri il 04/12/2026 ore 10:58 (claude/recluta_giro_secretary_report_analisi_04_12.md).
// Decisioni: 04/12 ore 09:30 «A» (pagina «Parametri dei calcoli» in sola lettura); 09:35 «ok» (icone nuove);
// 03/12 ore 13:01 «A» (icone verdi a tratto e una riga di descrizione); 25/11 ore 15:43 (menu in due gruppi).
// Stessa cornice della 424 (src/AnalisiCostiRicavi.jsx): banda in alto con «← Home», percorso e «Vai a un'altra sezione ▾»;
// prima pagina a pulsanti come la Home; dentro, menu fisso a sinistra e la pagina di oggi (non cambiata) a destra.
// Le pagine le disegna App.jsx con la funzione «pagina(id, naviga)»: questo file decide solo menu e cornice. Legge soltanto.
import React, { useState } from "react";
import { S, PulsanteSecretary } from "./stileSecretary";

const BANDA = "linear-gradient(90deg, #0D253E 0%, #00625F 100%)";
export const ID_SEZIONE_REPORT = "report-analisi";

// «frase»: la frase che la pagina ha già (sottotitolo), mostrata sotto il pulsante. Istruzioni e Glossario non hanno una frase
// propria: le loro due frasi le ha scritte la Recluta (da approvare dal Dottore); quella dei Parametri è la prima della pagina.
export const VOCI_SEZIONE_REPORT = [
  { gruppo: "Per capire i report", voci: [
    { id: "istr-report-analisi", label: "Istruzioni", icona: "📖", ic: "libro", frase: "Che cosa sono i report, da dove vengono i numeri, come si leggono parte per parte." },
    { id: "glossario-report", label: "Glossario dei report", icona: "🔤", ic: "libro", frase: "Le parole dei report spiegate con esempi: anno completo, anno mobile, UBA, segnale, pareggio e le altre." },
    { id: "parametri-report", label: "Parametri dei calcoli", icona: "⚙️", ic: "ingranaggio", frase: "I valori che usano i report, con la loro fonte. Sola lettura: qui non si cambia niente." },
  ]},
  { gruppo: "Scegli il report", voci: [
    { id: "analisi-bovini", label: "Bovini", icona: "🐄", ic: "capo", frase: "Cosa va, cosa non va, perché e cosa si può fare." },
    { id: "analisi-suini", label: "Suini", icona: "🐖", ic: "maiale", frase: "Cosa va, cosa non va, perché e cosa si può fare." },
    { id: "analisi-ovini", label: "Ovini", icona: "🐑", ic: "pecora", frase: "Cosa va, cosa non va, perché e cosa si può fare." },
    { id: "analisi-coltivazioni", label: "Coltivazioni", icona: "🌾", ic: "spiga", frase: "Quanto costa produrre in azienda contro il prezzo di mercato: cosa conviene, cosa no, perché e cosa fare." },
    { id: "analisi-break-even", label: "Break Even", icona: "⚖️", ic: "bilancia", frase: "Dove siamo rispetto al pareggio, perché, quali leve contano e quanto, e — dove il pareggio non si raggiunge — quali alternative ci sono, con i numeri." },
  ]},
];

// tutte le pagine che si aprono dentro la sezione
export const PAGINE_SEZIONE_REPORT = new Set(VOCI_SEZIONE_REPORT.flatMap(g => g.voci.map(v => v.id)));

export default function ReportAnalisiSezione({ onHome, vaiA, sezioni = [], puo = () => true, paginaAperta, pagina }) {
  // una voce si vede solo se la persona può aprire la sua pagina (caso brutto 2: nessun tasto verso pagine che non può aprire)
  const gruppi = VOCI_SEZIONE_REPORT.map(g => ({ ...g, voci: g.voci.filter(v => puo(v.id)) })).filter(g => g.voci.length);
  const aperta = (paginaAperta && PAGINE_SEZIONE_REPORT.has(paginaAperta) && puo(paginaAperta)) ? paginaAperta : null;
  const [menuSezioni, setMenuSezioni] = useState(false);

  const naviga = (id) => {
    if (window.scrollTo) window.scrollTo(0, 0);
    vaiA && vaiA(id);
  };

  return (
    <div style={{ background: S.sfondo, color: S.testo, minHeight: "100vh", padding: 20, fontFamily: S.font }}>
      {/* Banda */}
      <div style={{ background: BANDA, color: "#fff", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => onHome && onHome()} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>← Home</button>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 11.5, opacity: 0.8 }}>Home › Report di analisi</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>🧭 Report di analisi</div>
        </div>
        <div style={{ position: "relative" }}>
          <button onClick={() => setMenuSezioni(v => !v)} style={{ background: "#fff", color: S.testo, border: "none", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontWeight: 700 }}>Vai a un'altra sezione ▾</button>
          {menuSezioni && (
            <div style={{ position: "absolute", right: 0, top: "110%", zIndex: 30, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 10, boxShadow: "0 6px 20px rgba(0,0,0,0.15)", minWidth: 260, maxHeight: 360, overflowY: "auto" }}>
              {sezioni.length === 0 && <div style={{ padding: 12, color: S.grigio, fontSize: 13 }}>Nessuna sezione</div>}
              {sezioni.map(s => (
                <button key={s.id} onClick={() => { setMenuSezioni(false); vaiA && vaiA(s.id); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", background: "transparent", border: "none", borderBottom: `1px solid ${S.bordo}`, cursor: "pointer", color: S.testo, fontSize: 13 }}>{s.label}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!aperta ? (
        <div style={{ padding: "18px 14px 34px", maxWidth: 1400 }}>
          {gruppi.map(g => (
            <div key={g.gruppo} style={{ marginBottom: 22 }}>
              <h2 style={{ margin: "4px 0 12px", fontSize: 22, fontWeight: 600 }}>{g.gruppo}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                {g.voci.map(v => (
                  <div key={v.id} data-voce={v.id}>
                    <PulsanteSecretary icona={v.ic} righe={[v.label]} onClick={() => naviga(v.id)} />
                    <div style={{ fontSize: 12.5, color: S.tenue, lineHeight: 1.35, margin: "6px 4px 0" }}>{v.frase}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {gruppi.length === 0 && <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: 18, color: S.tenue }}>Nessun report fa parte delle parti del programma che Le sono state date.</div>}
        </div>
      ) : (
      <div style={{ display: "flex", gap: 16, marginTop: 16, alignItems: "flex-start" }}>
        {/* Menu fisso a sinistra */}
        <nav aria-label="Menu della sezione" style={{ width: 250, minWidth: 250, position: "sticky", top: 12, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "10px 8px" }}>
          <button onClick={() => naviga(ID_SEZIONE_REPORT)} data-voce="torna-pulsanti"
            style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 8px", marginBottom: 8, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>← Report di analisi</button>
          {gruppi.map(g => (
            <div key={g.gruppo} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.4, color: S.tenue, padding: "4px 8px" }}>{g.gruppo}</div>
              {g.voci.map(v => {
                const scelta = aperta === v.id;
                return (
                  <button key={v.id} onClick={() => naviga(v.id)} data-voce={v.id}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "8px 8px", marginTop: 2, borderRadius: 8, cursor: "pointer", fontSize: 13,
                      border: `1px solid ${scelta ? S.verde : "transparent"}`, background: scelta ? S.verdeChiaro : "transparent", color: S.testo, fontWeight: scelta ? 700 : 500 }}>
                    <span style={{ width: 20, textAlign: "center" }}>{v.icona}</span>
                    <span style={{ flex: 1 }}>{v.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Pagina scelta */}
        <section style={{ flex: 1, minWidth: 0 }}>
          <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, overflow: "hidden" }}>
            {pagina(aperta, naviga)}
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
