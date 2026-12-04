// Versione 424 (chat PEC) – cornice della sezione «Analisi dei costi e dei ricavi».
// Giro approvato dal Dott. Bizzarri il 02/12/2026 ore 16:17 (claude/pec_giro_cornice_analisi_costi_02_12.md):
// banda in alto con «← Home», percorso e «Vai a un'altra sezione ▾»; menu fisso a sinistra con tre gruppi;
// a destra la pagina scelta (le pagine di oggi, non cambiate). Niente strisce in cima (decisione del 02/12 ore 16:38, «A»).
// Ordine del 03/12/2026 ore 21:03 («ok ora crea la pagina di Analisi dei costi e dei ricavi»).
// Decisioni del 03/12: 20:27–20:28 «Fotografie e controllo» resta nel Break Even (confronto dei periodi);
// 20:32 cartella «Analisi delle Criticità dell'allevamento» (Strutture necessarie, Nati o comprati, Anomalie e interventi),
// 21:12 «dopo break eve(n)»: subito dopo il Break Even; 20:19 il Libro Cespiti entra nella sezione (posto non ancora deciso:
// qui in fondo, provvisorio). 02/12 16:41 «A»: nel Break Even il tasto «Leggi il report del Break Even →».
// 03/12 ore 21:26 («la voglio a pulsanti, tipo home» 21:25; «dammi la pagina» 21:26): la prima pagina della sezione
// mostra le sottosezioni come pulsanti grandi, uguali a quelli della Home; dentro ogni sottosezione resta la cornice.
// Le pagine le disegna App.jsx con la funzione «pagina(id, naviga)»: questo file decide solo menu, linguette e cornice.
// Versione 427 (chat PEC): ordine del 04/12/2026 ore 11:55, scelta «A» delle 12:08, giro approvato alle 12:30 («OK»;
// claude/pec_giro_427_pulsanti_break_even_criticita_04_12.md): «Break Even» e «Analisi delle Criticità» si aprono con una
// pagina di pulsanti come la Home; dentro ogni report «← voce» e le linguette delle altre pagine della voce.
// Nuovo ordine del Break Even: Prezzo di pareggio, Break Even, Fotografia dei dati, Fotografie e controllo.
import React, { useState } from "react";
import { S, PulsanteSecretary } from "./stileSecretary";

const BANDA = "linear-gradient(90deg, #0D253E 0%, #00625F 100%)";

// Voci del menu. «linguette»: pagine aperte come linguette in alto, nell'ordine scritto.
export const VOCI_SEZIONE_COSTI = [
  { gruppo: "Da fare per primo", voci: [
    { id: "v-aggiornamento", label: "Aggiornamento dei costi", icona: "🔄", ic: "orologio", linguette: [{ id: "aggiornamento-costi", label: "Aggiornamento dei costi" }] },
  ]},
  { gruppo: "Per capire", voci: [
    { id: "v-istruzioni", label: "Istruzioni", icona: "📖", ic: "foglio", linguette: [
      { id: "istr-aggiornamento-costi", label: "Parte 1 – Aggiornamento dei costi" },
      { id: "istr-costi", label: "Istruzioni generali" },
      { id: "istr-grafico-costi-ricavi", label: "Grafico Costi e Ricavi" },
      { id: "istr-report-costi", label: "Report Costi" },
      { id: "istr-break-even", label: "Break Even" },
      { id: "istr-quando-macellare", label: "Quando macellare" },
      { id: "istr-cespiti", label: "Libro Cespiti" },
    ]},
  ]},
  { gruppo: "Scegli l'analisi", voci: [
    { id: "v-grafico", n: 1, label: "Grafico Costi e Ricavi", icona: "📉", ic: "barre", linguette: [{ id: "grafico-costi-ricavi", label: "Grafico Costi e Ricavi" }] }, // 21:29: costruito
    { id: "v-report-costi", n: 2, label: "Report Costi", icona: "📊", ic: "monete", linguette: [{ id: "costi", label: "Report Costi" }] },
    { id: "v-report-ricavi", n: 3, label: "Report Ricavi", icona: "💶", ic: "etichetta", linguette: [{ id: "vendite-per-anno", label: "Report Ricavi" }] },
    { id: "v-break-even", n: 4, label: "Break Even", icona: "⚖️", ic: "strati", reportBreakEven: true, pulsanti: true,
      /* 04/12 ore 12:54, scelta «B» del Dottore: nessuna riga sotto il titolo né sotto i pulsanti del Break Even */
      linguette: [
      { id: "prezzo-pareggio", label: "Prezzo di Pareggio", ic: "monete" },
      { id: "break-even", label: "Break Even", ic: "bilancia" },
      { id: "be-fotografia-dati", label: "Fotografia dei dati", ic: "foglio" },
      { id: "be-fotografie", label: "Fotografie e controllo", ic: "calendario" },
    ]},
    { id: "v-criticita", n: 5, label: "Analisi delle Criticità dell'allevamento", icona: "🚩", ic: "triangolo", pulsanti: true, torna: "Analisi delle Criticità",
      /* 04/12 ore 13:44, scelta «B» del Dottore: nessuna riga sotto il titolo, come nel Break Even */
      linguette: [
      { id: "be-strutture", label: "Strutture necessarie", ic: "palazzo", frase: "Al cambiare del prezzo nella pagina Break Even cambiano i capi di pareggio: qui si vede quanto spazio coperto e aperto, quante rastrelliere, abbeveratoi e quanto fieno servono a quei capi, rispetto a quello che l'azienda ha. Dove non basta, i costi fissi salgono a gradino." },
      { id: "be-nati-comprati", label: "Nati o comprati", ic: "capo", frase: "Lo stato attuale dell'allevamento a confronto con le ipotesi: tutti i capi nati in azienda, tutti comprati, o una via di mezzo. Conviene comprare solo se il prezzo d'acquisto sta sotto il prezzo di indifferenza." },
      { id: "be-anomalie", label: "Anomalie e interventi", ic: "triangolo", frase: "I problemi che spostano il pareggio, con quanto costano e quanto rende risolverli. Le cifre si leggono sul periodo e con i prezzi scritti nella pagina Break Even." },
    ]},
    { id: "v-macellare", n: 6, label: "Quando macellare", icona: "📈", ic: "capo", linguette: [{ id: "grafico-macellazioni", label: "Quando macellare" }] },
    { id: "v-cespiti", n: 7, label: "Libro Cespiti", icona: "🏗️", ic: "palazzo", linguette: [{ id: "cespiti", label: "Libro Cespiti" }] },
  ]},
];

// tutte le pagine che si aprono dentro la sezione
export const PAGINE_SEZIONE_COSTI = new Set(VOCI_SEZIONE_COSTI.flatMap(g => g.voci.flatMap(v => v.linguette.map(l => l.id))));

function voceDellaPagina(idPagina) {
  for (const g of VOCI_SEZIONE_COSTI) for (const v of g.voci) if (v.linguette.some(l => l.id === idPagina)) return v;
  return null;
}

export default function AnalisiCostiRicavi({ onHome, vaiA, sezioni = [], puo = () => true, daAggiornare = 0, paginaAperta, pagina, riaperture = 0 }) {
  // voci visibili: una voce si vede se la persona può aprire almeno una delle sue pagine
  const gruppi = VOCI_SEZIONE_COSTI.map(g => ({ ...g, voci: g.voci
    .map(v => ({ ...v, linguette: v.linguette.filter(l => puo(l.id)) }))
    .filter(v => v.inCostruzione || v.linguette.length) })).filter(g => g.voci.length);
  const tutte = gruppi.flatMap(g => g.voci);
  // versione 424 (ordine del 03/12 ore 21:16): ogni pagina della sezione, comunque ci si arrivi (menu a tendina, Home,
  // striscia gialla), si apre dentro questa cornice, con «← Home», «Vai a un'altra sezione» e il menu delle sottosezioni.
  // La pagina aperta è quella del programma (tab di App.jsx): cambiare voce o linguetta passa da vaiA.
  // 21:26: senza una sottosezione aperta si vede la pagina dei pulsanti
  const aperta = (paginaAperta && PAGINE_SEZIONE_COSTI.has(paginaAperta) && puo(paginaAperta)) ? paginaAperta : null;
  const [vuota, setVuota] = useState(null);       // voce «in costruzione» scelta
  // versione 427: voce di cui si vede la pagina dei pulsanti. Vale solo finché la pagina del programma resta
  // «analisi-costi-ricavi»: se da fuori (menu del programma, Home, altra sezione) si chiede un'altra pagina, si vede quella.
  const [voceAPulsanti, setVoceAPulsanti] = useState(null);
  const [menuSezioni, setMenuSezioni] = useState(false);
  // ricontrollo indipendente, difetto 1: lasciata la sezione per un'altra pagina, la scelta si dimentica
  if (voceAPulsanti && paginaAperta !== "analisi-costi-ricavi") setVoceAPulsanti(null);
  // versione 427 (Dott. Bizzarri 04/12/2026 ore 13:21, scelta «A»): «Apri la sezione» premuto di nuovo nel menu del
  // programma riporta sempre ai pulsanti della sezione, anche da Break Even, Criticità o da una voce in costruzione
  const [riapertureViste, setRiapertureViste] = useState(riaperture);
  if (riaperture !== riapertureViste) { setRiapertureViste(riaperture); setVuota(null); setVoceAPulsanti(null); }
  const voceConPulsanti = (voceAPulsanti && paginaAperta === "analisi-costi-ricavi") ? tutte.find(v => v.id === voceAPulsanti) || null : null;
  // versione 427: la voce si prende fra quelle visibili, con le sole pagine che la persona può aprire (caso brutto 1)
  const voce = vuota || voceConPulsanti || (aperta ? (tutte.find(v => v.linguette.some(l => l.id === aperta)) || voceDellaPagina(aperta)) : null);
  const paginaPulsanti = !voce;

  // le pagine interne che portano a un'altra pagina della sezione restano dentro la sezione
  const naviga = (id) => {
    setVuota(null);
    setVoceAPulsanti(null);
    if (window.scrollTo) window.scrollTo(0, 0);
    vaiA && vaiA(id);
  };
  const scegliVoce = (v) => {
    if (v.inCostruzione) { setVuota(v); setVoceAPulsanti(null); return; }
    // versione 427: Break Even e Criticità si aprono con la pagina dei loro pulsanti
    if (v.pulsanti) { setVuota(null); setVoceAPulsanti(v.id); if (window.scrollTo) window.scrollTo(0, 0); if (paginaAperta !== "analisi-costi-ricavi") vaiA && vaiA("analisi-costi-ricavi"); return; }
    naviga(v.linguette[0].id);
  };

  // versione 427 (13:35, «breadcrumb»): Home › sezione › voce › pagina
  const tornaSezione = () => { setVuota(null); setVoceAPulsanti(null); if (window.scrollTo) window.scrollTo(0, 0); vaiA && vaiA("analisi-costi-ricavi"); };
  const percorso = [{ label: "Home", vai: () => onHome && onHome() }, { label: "Analisi dei costi e dei ricavi", vai: tornaSezione }];
  if (voce) {
    percorso.push({ label: voce.label, vai: () => scegliVoce(voce) });
    const lig = aperta && !voceConPulsanti && !vuota ? voce.linguette.find(l => l.id === aperta) : null;
    // per Break Even e Criticità la pagina si scrive sempre (es. «Break Even › Break Even»): la voce resta cliccabile e riporta ai suoi pulsanti
    if (lig && (voce.pulsanti || lig.label !== voce.label)) percorso.push({ label: lig.label });
  }

  return (
    <div style={{ background: S.sfondo, color: S.testo, minHeight: "100vh", padding: 20, fontFamily: S.font }}>
      {/* Banda */}
      <div style={{ background: BANDA, color: "#fff", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => onHome && onHome()} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>← Home</button>
        <div style={{ flex: 1, minWidth: 220 }}>
          {/* versione 427 (Dott. Bizzarri 04/12/2026 ore 13:35, «breadcrumb»): percorso di dove si è; ogni pezzo tranne l'ultimo si clicca */}
          <div data-percorso="1" style={{ fontSize: 11.5, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
            {percorso.map((p, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                {i > 0 && <span style={{ opacity: 0.6 }}>›</span>}
                {p.vai && i < percorso.length - 1
                  ? <button onClick={p.vai} data-percorso-pezzo={p.label} style={{ background: "none", border: "none", padding: 0, color: "#fff", opacity: 0.85, cursor: "pointer", fontSize: 11.5, textDecoration: "underline" }}>{p.label}</button>
                  : <span data-percorso-qui={p.label} style={{ fontWeight: 700 }}>{p.label}</span>}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>📊 Analisi dei costi e dei ricavi</div>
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

      {paginaPulsanti ? (
        <div style={{ padding: "18px 14px 34px", maxWidth: 1400 }}>
          {gruppi.map(g => (
            <div key={g.gruppo} style={{ marginBottom: 22 }}>
              <h2 style={{ margin: "4px 0 12px", fontSize: 22, fontWeight: 600 }}>{g.gruppo}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
                {g.voci.map(v => {
                  const rossa = v.id === "v-aggiornamento" && daAggiornare > 0;
                  const righe = v.n ? [`${v.n}. ${v.label}`] : [v.label];
                  return (
                    <div key={v.id} data-voce={v.id}>
                      <PulsanteSecretary icona={v.ic} righe={righe} inCostruzione={!!v.inCostruzione} rosso={rossa} punto={rossa}
                        sotto={rossa ? `${daAggiornare} da aggiornare` : undefined} onClick={v.inCostruzione ? undefined : () => scegliVoce(v)} />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
      <div style={{ display: "flex", gap: 16, marginTop: 16, alignItems: "flex-start" }}>
        {/* Menu fisso a sinistra */}
        <nav aria-label="Menu della sezione" style={{ width: 250, minWidth: 250, position: "sticky", top: 12, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "10px 8px" }}>
          <button onClick={() => { setVuota(null); setVoceAPulsanti(null); vaiA && vaiA("analisi-costi-ricavi"); }} data-voce="torna-pulsanti"
            style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 8px", marginBottom: 8, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>← Analisi dei costi e dei ricavi</button>
          {gruppi.map(g => (
            <div key={g.gruppo} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.4, color: S.tenue, padding: "4px 8px" }}>{g.gruppo}</div>
              {g.voci.map(v => {
                const scelta = voce && voce.id === v.id;
                const rossa = v.id === "v-aggiornamento" && daAggiornare > 0;
                return (
                  <button key={v.id} onClick={() => scegliVoce(v)} data-voce={v.id}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "8px 8px", marginTop: 2, borderRadius: 8, cursor: "pointer", fontSize: 13,
                      border: `1px solid ${rossa ? S.rosso : scelta ? S.verde : "transparent"}`,
                      background: rossa ? (scelta ? S.rosso : S.rossoChiaro) : scelta ? S.verdeChiaro : "transparent",
                      color: rossa && scelta ? "#fff" : rossa ? S.rosso : S.testo, fontWeight: scelta || rossa ? 700 : 500 }}>
                    <span style={{ width: 20, textAlign: "center" }}>{v.icona}</span>
                    <span style={{ flex: 1 }}>{v.n ? `${v.n} ` : ""}{v.label}{v.inCostruzione && <span style={{ display: "block", fontSize: 10.5, color: S.grigio, fontWeight: 400 }}>in costruzione</span>}</span>
                    {rossa && <span title={`${daAggiornare} da aggiornare`} style={{ background: scelta ? "#fff" : S.rosso, color: scelta ? S.rosso : "#fff", borderRadius: 10, padding: "1px 7px", fontSize: 11, fontWeight: 800 }}>{daAggiornare}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Pagina scelta */}
        <section style={{ flex: 1, minWidth: 0 }}>
          {vuota ? (
            <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "22px 24px" }}>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{vuota.icona} {vuota.n ? `${vuota.n} ` : ""}{vuota.label}</div>
              <p style={{ fontSize: 13.5, color: S.tenue, marginTop: 8 }}>🚧 In costruzione: si costruisce dopo le altre pagine della sezione.</p>
            </div>
          ) : voceConPulsanti ? (
            /* versione 427: pagina dei pulsanti della voce, come la Home */
            <div data-pagina-pulsanti={voceConPulsanti.id} style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "20px 22px 26px" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: 21, fontWeight: 700 }}>{voceConPulsanti.n ? `${voceConPulsanti.n}. ` : ""}{voceConPulsanti.label}</h2>
              {voceConPulsanti.frase && <p style={{ margin: "0 0 16px", fontSize: 13.5, color: S.tenue, lineHeight: 1.45, maxWidth: 900 }}>{voceConPulsanti.frase}</p>}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 16 }}>
                {voceConPulsanti.linguette.map(l => (
                  <div key={l.id} data-pulsante={l.id}>
                    <PulsanteSecretary icona={l.ic || voceConPulsanti.ic} righe={[l.label]} onClick={() => naviga(l.id)} />
                    {l.frase && <div style={{ fontSize: 12.5, color: S.tenue, lineHeight: 1.35, margin: "6px 4px 0" }}>{l.frase}</div>}
                  </div>
                ))}
              </div>
              {voceConPulsanti.reportBreakEven && puo("analisi-break-even") && (
                <div style={{ marginTop: 20 }}>
                  <button onClick={() => vaiA && vaiA("analisi-break-even")} style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>Leggi il report del Break Even →</button>
                </div>
              )}
            </div>
          ) : voce && (
            <>
              {(voce.linguette.length > 1 || voce.reportBreakEven || voce.pulsanti) && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
                  {voce.pulsanti && (
                    <button onClick={() => scegliVoce(voce)} data-voce="torna-voce"
                      style={{ padding: "7px 12px", borderRadius: 8, cursor: "pointer", fontSize: 12.5, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>← {voce.torna || voce.label}</button>
                  )}
                  {voce.linguette.length > 1 && voce.linguette.map(l => (
                    <button key={l.id} onClick={() => naviga(l.id)} data-linguetta={l.id}
                      style={{ padding: "7px 12px", borderRadius: 8, cursor: "pointer", fontSize: 12.5, fontWeight: aperta === l.id ? 800 : 600,
                        border: `1px solid ${aperta === l.id ? S.verde : S.bordo}`, background: aperta === l.id ? S.verde : "#fff", color: aperta === l.id ? "#fff" : S.testo }}>{l.label}</button>
                  ))}
                  {voce.reportBreakEven && puo("analisi-break-even") && (
                    <button onClick={() => vaiA && vaiA("analisi-break-even")} style={{ marginLeft: "auto", padding: "7px 12px", borderRadius: 8, cursor: "pointer", fontSize: 12.5, fontWeight: 700, border: `1px solid ${S.verde}`, background: S.verdeChiaro, color: S.verde }}>Leggi il report del Break Even →</button>
                  )}
                </div>
              )}
              <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, overflow: "hidden" }}>
                {aperta ? pagina(aperta, naviga) : null}
              </div>
            </>
          )}
        </section>
      </div>
      )}
    </div>
  );
}
