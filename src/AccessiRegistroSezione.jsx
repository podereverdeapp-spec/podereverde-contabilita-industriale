// Versione 431 (Recluta, Analisi Costi) – cornice Secretary della sezione «Accessi e registro modifiche».
// Ordine del Dott. Bizzarri del 04/12/2026 ore 14:10; giro approvato alle 14:17 («OK»): claude/recluta_giro_accessi_registro_04_12.md.
// Stessa cornice della 424 e della 425: banda con «← Home», «← Indietro», percorso cliccabile, «Vai a un'altra sezione ▾»;
// prima pagina a pulsanti come la Home; dentro una pagina, menu fisso a sinistra e la pagina di oggi (non cambiata) a destra.
// Le pagine le disegna App.jsx con «pagina(id, naviga)». Ogni cambio di pagina passa da vaiA di App.jsx, quindi l'avviso
// «Resto e salvo / Esco senza salvare» della 373 (schede non salvate in «Chi entra nel programma») vale per tutti i tasti.
// «← Indietro»: la memoria delle pagine consultate sta in App.jsx (decisione del Dottore del 04/12 ore 14:16, punto C della PEC);
// qui arrivano solo onIndietro (null quando non c'è una pagina prima) e il nome della pagina precedente,
// che si scrive sul tasto («← Indietro (Home)»), come dicono le istruzioni approvate alle 14:47.
import React, { useState } from "react";
import { S, PulsanteSecretary } from "./stileSecretary";

const BANDA = "linear-gradient(90deg, #0D253E 0%, #00625F 100%)";
export const ID_SEZIONE_ACCESSI = "accessi-registro";
export const TITOLO_SEZIONE_ACCESSI = "Accessi e registro modifiche";

// Le istruzioni sono una sola pagina con due linguette: si apre con l'id della parte che la persona può vedere.
export const ID_ISTRUZIONI_ACCESSI = "istr-accessi";
export const ID_ISTRUZIONI_REGISTRO = "istr-registro-modifiche";

export const VOCI_SEZIONE_ACCESSI = [
  { gruppo: "Per capire", voci: [
    { id: "istruzioni", label: "Istruzioni", icona: "📖", ic: "libro",
      frase: "Come si danno gli accessi e come si legge il registro, passo per passo, con le fotografie delle pagine." },
  ]},
  { gruppo: "Lavorare", voci: [
    { id: "accessi", label: "Chi entra nel programma", icona: "🛡️", ic: "scudo",
      frase: "Richieste di accesso da decidere, parti del programma e autorizzazioni di ogni persona." },
    { id: "registro-modifiche", label: "Registro delle modifiche", icona: "🕑", ic: "orologio",
      frase: "Chi ha cambiato che cosa e quando: ogni inserimento, modifica o cancellazione, in sola lettura." },
  ]},
];

// Le pagine che si aprono dentro la sezione (le due istruzioni sono la stessa pagina con due linguette)
export const PAGINE_SEZIONE_ACCESSI = new Set(["accessi", "registro-modifiche", ID_ISTRUZIONI_ACCESSI, ID_ISTRUZIONI_REGISTRO]);

// quale pagina apre la voce, secondo quello che la persona può vedere (null = la voce non si mostra)
function destinazione(idVoce, puo) {
  if (idVoce === "istruzioni") {
    if (puo(ID_ISTRUZIONI_ACCESSI)) return ID_ISTRUZIONI_ACCESSI;
    if (puo(ID_ISTRUZIONI_REGISTRO)) return ID_ISTRUZIONI_REGISTRO;
    return null;
  }
  return puo(idVoce) ? idVoce : null;
}

const ETICHETTA_PAGINA = {
  "accessi": "Chi entra nel programma",
  "registro-modifiche": "Registro delle modifiche",
  [ID_ISTRUZIONI_ACCESSI]: "Istruzioni",
  [ID_ISTRUZIONI_REGISTRO]: "Istruzioni",
};

export default function AccessiRegistroSezione({ onHome, vaiA, sezioni = [], puo = () => true, paginaAperta, pagina,
  richieste = 0, onIndietro = null, nomeIndietro = "" }) {
  const gruppi = VOCI_SEZIONE_ACCESSI
    .map(g => ({ ...g, voci: g.voci.map(v => ({ ...v, verso: destinazione(v.id, puo) })).filter(v => v.verso) }))
    .filter(g => g.voci.length);
  const aperta = (paginaAperta && PAGINE_SEZIONE_ACCESSI.has(paginaAperta) && puo(paginaAperta)) ? paginaAperta : null;
  const [menuSezioni, setMenuSezioni] = useState(false);

  const naviga = (id) => {
    if (window.scrollTo) window.scrollTo(0, 0);
    vaiA && vaiA(id);
  };

  const pezzo = { background: "transparent", border: "none", padding: 0, color: "#fff", cursor: "pointer", fontSize: 11.5, textDecoration: "underline", opacity: 0.9 };
  const tasto = { background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 };

  return (
    <div style={{ background: S.sfondo, color: S.testo, minHeight: "100vh", padding: 20, fontFamily: S.font }}>
      {/* Banda */}
      <div style={{ background: BANDA, color: "#fff", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => onHome && onHome()} style={tasto} data-tasto="home">← Home</button>
        {/* Senza una pagina prima porta alla Home e lo scrive (giro della PEC approvato dal Dottore alle 14:37 del 04/12). */}
        <button onClick={() => (onIndietro ? onIndietro() : onHome && onHome())} data-tasto="indietro"
          title={onIndietro ? `Torna a «${nomeIndietro}»` : "Non c'è una pagina prima (programma appena aperto o pagina ricaricata): porta alla Home."}
          style={tasto}>{onIndietro ? `← Indietro (${nomeIndietro})` : "← Indietro (Home)"}</button>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 11.5, opacity: 0.85, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }} data-percorso>
            <button style={pezzo} onClick={() => onHome && onHome()}>Home</button>
            <span>›</span>
            {aperta
              ? <button style={pezzo} onClick={() => naviga(ID_SEZIONE_ACCESSI)}>{TITOLO_SEZIONE_ACCESSI}</button>
              : <span>{TITOLO_SEZIONE_ACCESSI}</span>}
            {aperta && <><span>›</span><span>{ETICHETTA_PAGINA[aperta]}</span></>}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>🛡️ {aperta ? ETICHETTA_PAGINA[aperta] : TITOLO_SEZIONE_ACCESSI}</div>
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
                {g.voci.map(v => {
                  const conRichieste = v.id === "accessi" && richieste > 0;
                  return (
                    <div key={v.id} data-voce={v.id}>
                      <PulsanteSecretary icona={v.ic} righe={[v.label]} rosso={conRichieste}
                        sotto={conRichieste ? `${richieste} ${richieste === 1 ? "richiesta" : "richieste"} di accesso da decidere` : undefined}
                        onClick={() => naviga(v.verso)} />
                      <div style={{ fontSize: 12.5, color: S.tenue, lineHeight: 1.35, margin: "6px 4px 0" }}>{v.frase}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {gruppi.length === 0 && <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: 18, color: S.tenue }}>Nessuna pagina di questa sezione fa parte delle parti del programma che Le sono state date.</div>}
        </div>
      ) : (
      <div style={{ display: "flex", gap: 16, marginTop: 16, alignItems: "flex-start" }}>
        <nav aria-label="Menu della sezione" style={{ width: 250, minWidth: 250, position: "sticky", top: 12, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "10px 8px" }}>
          <button onClick={() => naviga(ID_SEZIONE_ACCESSI)} data-voce="torna-pulsanti"
            style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 8px", marginBottom: 8, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>← {TITOLO_SEZIONE_ACCESSI}</button>
          {gruppi.map(g => (
            <div key={g.gruppo} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.4, color: S.tenue, padding: "4px 8px" }}>{g.gruppo}</div>
              {g.voci.map(v => {
                const scelta = aperta === v.verso || (v.id === "istruzioni" && (aperta === ID_ISTRUZIONI_ACCESSI || aperta === ID_ISTRUZIONI_REGISTRO));
                return (
                  <button key={v.id} onClick={() => naviga(v.verso)} data-voce={v.id}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "8px 8px", marginTop: 2, borderRadius: 8, cursor: "pointer", fontSize: 13,
                      border: `1px solid ${scelta ? S.verde : "transparent"}`, background: scelta ? S.verdeChiaro : "transparent", color: S.testo, fontWeight: scelta ? 700 : 500 }}>
                    <span style={{ width: 20, textAlign: "center" }}>{v.icona}</span>
                    <span style={{ flex: 1 }}>{v.label}</span>
                    {v.id === "accessi" && richieste > 0 && <span style={{ background: S.rosso, color: "#fff", borderRadius: 10, padding: "0 7px", fontSize: 11.5, fontWeight: 700 }}>{richieste}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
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
