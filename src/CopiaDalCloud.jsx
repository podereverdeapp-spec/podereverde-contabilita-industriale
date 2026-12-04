// Versione 428 (Tenente, 04/12/2026) — «Copiare i documenti dal cloud nel programma».
// Decisioni del Dott. Bizzarri del 04/12/2026: 11:14 (percorso intero nelle istruzioni, «Copia tutti i documenti», niente doppioni),
// 11:16 (vale per tutte le cartelle), 11:21 (tutto l'archivio oppure cartella per cartella, con le brevi istruzioni nel pannello),
// 11:25 «ok» al testo e al giro, 11:31 scelta «B» (si copia solo nelle cartelle registrate nel programma; il resto si elenca con il motivo).
// Il cloud si legge soltanto: nessun file viene scritto, spostato o cancellato. Le regole sono nel database (ci_archivio_registra, SQL 428).
// Seconda stesura dopo il ricontrollo indipendente: resoconto che torna con il numero dei file nel cloud (difetti 2 e 3), avviso sul percorso (4), testo sulle cartelle non registrate (14).
// Versione 430 (Tenente, 04/12/2026): le cartelle che il browser non legge si contano a parte (riquadro giallo), non come file del cloud.
import React, { useState } from "react";
import { browserAdatto, leggiTitolario, documentiNelProgramma, riconosciScelta, leggiPerCopia, riepilogoPerCartella, copiaTutti, NOME_ARCHIVIO } from "./archivioSocieta";

const S = { bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C", azione: "#0B655C", verde: "#1E7B4F", verdeChiaro: "#E6F4EC", rosso: "#B3261E", rossoChiaro: "#FCEBEA", giallo: "#FFF8E1" };
const pulsante = (pieno) => ({ background: pieno ? S.azione : "#fff", color: pieno ? "#fff" : S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer" });
const cella = { padding: "5px 8px", borderTop: `1px solid ${S.bordo}` };

export default function CopiaDalCloud({ gestore, onCambiato }) {
  const [aperto, setAperto] = useState(false);
  const [stato, setStato] = useState(null);   // { scelta, file, documenti }
  const [errore, setErrore] = useState("");
  const [lettura, setLettura] = useState(false);
  const [copia, setCopia] = useState(null);   // { fatti, totale, esiti, fine }
  const [ferma, setFerma] = useState(false);
  const fermaRef = React.useRef(false);

  async function scegli() {
    setErrore(""); setStato(null); setCopia(null);
    if (!browserAdatto()) { setErrore("Questo browser non sa aprire le cartelle del computer: usare Chrome o Edge sul computer."); return; }
    let h;
    try { h = await window.showDirectoryPicker({ mode: "read" }); }
    catch (e) { if (e?.name !== "AbortError") setErrore(e.message); return; }
    setLettura(true);
    try {
      const titolario = await leggiTitolario();
      const scelta = await riconosciScelta(h, titolario);
      if (scelta.errore) { setErrore(scelta.errore); setLettura(false); return; }
      const documenti = await documentiNelProgramma();
      const file = await leggiPerCopia(h, scelta, titolario, documenti);
      setStato({ scelta, file, documenti });
    } catch (e) { setErrore(`Lettura della cartella non riuscita: ${e.message}. Non ho copiato niente.`); }
    setLettura(false);
  }

  async function copiaOra() {
    if (!stato || copia) return;
    fermaRef.current = false; setFerma(false);
    const daFare = stato.file.filter(f => f.stato === "da copiare").length;
    setCopia({ fatti: 0, totale: daFare, esiti: [], fine: false });
    let esiti = [];
    try {
      esiti = await copiaTutti(stato.file, stato.documenti, (esito, fatti, totale) => setCopia(c => ({ ...c, fatti, totale, esiti: [...(c?.esiti || []), esito] })), () => fermaRef.current);
    } catch (e) { setErrore(`La copia non è partita: ${e.message}`); setCopia(null); return; } // secondo giro, difetto D: niente resoconto se non è partita
    setCopia(c => ({ ...c, fine: true, fermata: fermaRef.current && esiti.length < daFare }));
    await onCambiato?.();
  }

  if (!gestore) return null;
  const tabella = stato ? riepilogoPerCartella(stato.file) : [];
  const tot = tabella.reduce((t, r) => ({ nelCloud: t.nelCloud + r.nelCloud, gia: t.gia + r.gia, daCopiare: t.daCopiare + r.daCopiare, scartati: t.scartati + r.scartati }), { nelCloud: 0, gia: 0, daCopiare: 0, scartati: 0 });
  const scartatiLettura = stato ? stato.file.filter(f => f.stato === "scartato" && !f.cartellaNonLetta) : [];
  const cartelleNonLette = stato ? stato.file.filter(f => f.cartellaNonLetta) : [];   // versione 430: cartelle che il browser non legge, contate a parte
  const esiti = copia?.esiti || [];
  const copiati = esiti.filter(e => e.esito === "copiato"), giaPresenti = esiti.filter(e => e.esito === "già presente"), scartatiCopia = esiti.filter(e => e.esito === "scartato");
  const giaPrima = stato ? stato.file.filter(f => f.stato === "già nel programma") : [];
  const nonFatti = copia ? Math.max(0, tot.daCopiare - esiti.length) : 0; // fermati con «Ferma» o per un errore
  const etichetta = stato?.scelta.livello === "archivio" ? "Copia tutti i documenti" : "Copia tutti i documenti di questa cartella";

  return (
    <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "12px 16px", marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <b style={{ flex: 1, fontSize: 14 }}>📥 Copiare i documenti dal cloud nel programma</b>
        <button style={pulsante(false)} onClick={() => setAperto(v => !v)}>{aperto ? "Chiudi" : "Apri"}</button>
      </div>
      {aperto && (
        <div style={{ fontSize: 13, color: S.testo, marginTop: 8 }}>
          <div style={{ background: S.giallo, border: "1px solid #F2D48A", borderRadius: 10, padding: "10px 12px", lineHeight: 1.5 }}>
            <div>Si può fare in due modi.</div>
            <div style={{ marginTop: 6 }}><b>Tutto l'archivio:</b> premere «Scegli la cartella». Nella finestra di Windows aprire <b>Z:</b> → <b>SOCIETA</b> → <b>SOCIETA' AGRICOLA PODERE VERDE A R.L</b>, cliccare una volta su <b>{NOME_ARCHIVIO}</b> senza aprirla e premere <b>Seleziona cartella</b>. Poi premere «Copia tutti i documenti».</div>
            <div style={{ marginTop: 6 }}><b>Una cartella alla volta:</b> stesso percorso, ma si entra in {NOME_ARCHIVIO} e si clicca una volta sulla classe (per esempio <b>01 SOCIETA'</b>), oppure si entra nella classe e si clicca su una sua cartella (per esempio <b>02 SOCI E QUOTE</b>). Poi «Seleziona cartella» e «Copia tutti i documenti di questa cartella».</div>
            <div style={{ marginTop: 6 }}>Quando Chrome chiede il permesso, premere <b>Visualizza file</b>. Il programma copia soltanto e non cambia niente nel cloud. I documenti già copiati non vengono copiati di nuovo. 10 FINANZIAMENTI SOCI si carica da «Rapporti con i soci».</div>
            <div style={{ marginTop: 6, color: S.grigio }}>Si copiano solo le cartelle già registrate nel programma: le altre compaiono nella tabella con il motivo, e si potranno copiare quando la loro cartella sarà registrata nel programma.</div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
            <button style={pulsante(false)} disabled={lettura || (copia && !copia.fine)} onClick={scegli}>{lettura ? "Lettura dei file… (può durare qualche minuto)" : "Scegli la cartella"}</button>
            {stato && <span>Hai scelto: <b>{stato.scelta.testo}</b> – {tabella.length} {tabella.length === 1 ? "cartella" : "cartelle"}, {tot.nelCloud} file</span>}
          </div>
          {stato && <div style={{ marginTop: 4, fontSize: 12, color: S.grigio }}>Chrome dice al programma solo il nome della cartella, non dove si trova: controlli che sia quella di Podere Verde (Z: → SOCIETA → SOCIETA' AGRICOLA PODERE VERDE A R.L → {NOME_ARCHIVIO}). Se ha scelto una cartella sbagliata, prema di nuovo «Scegli la cartella».</div>}
          {errore && <div role="alert" style={{ marginTop: 8, background: S.rossoChiaro, border: `1px solid ${S.rosso}`, borderRadius: 8, padding: "8px 12px", color: S.rosso }}>⚠️ {errore}</div>}

          {stato && (
            <>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, marginTop: 10 }}>
                <thead><tr style={{ textAlign: "left", color: S.grigio }}><th style={cella}>Cartella</th><th style={cella}>Nel cloud</th><th style={cella}>Già nel programma</th><th style={cella}>Da copiare</th><th style={cella}>Non si copiano</th></tr></thead>
                <tbody>
                  {tabella.map(r => <tr key={r.gruppo}><td style={cella}>{r.gruppo}</td><td style={cella}>{r.nelCloud}</td><td style={cella}>{r.gia}</td><td style={{ ...cella, fontWeight: r.daCopiare ? 700 : 400 }}>{r.daCopiare}</td><td style={{ ...cella, color: r.scartati ? S.rosso : S.grigio }}>{r.scartati}</td></tr>)}
                  <tr style={{ fontWeight: 700 }}><td style={cella}>Totale</td><td style={cella}>{tot.nelCloud}</td><td style={cella}>{tot.gia}</td><td style={cella}>{tot.daCopiare}</td><td style={cella}>{tot.scartati}</td></tr>
                </tbody>
              </table>
              {cartelleNonLette.length > 0 && <div role="alert" style={{ marginTop: 6, background: "#FFF8E1", border: "1px solid #F2D48A", borderRadius: 8, padding: "6px 10px" }}>⚠️ <b>{cartelleNonLette.length} {cartelleNonLette.length === 1 ? "cartella non letta" : "cartelle non lette"} dal browser</b>: i file che contengono non sono nei conteggi e non si copiano. Di solito il percorso supera i 260 caratteri di Windows: accorciare i nomi sul computer e rileggere.<ul style={{ margin: "4px 0", paddingLeft: 18 }}>{cartelleNonLette.map(f => <li key={f.gruppo + f.percorso}>{f.gruppo} › {f.percorso.replace(/\\?\(cartella non letta\)$/, "")}</li>)}</ul></div>}
              {scartatiLettura.length > 0 && (
                <details style={{ marginTop: 6 }}><summary style={{ cursor: "pointer", color: S.grigio }}>Perché {scartatiLettura.length} file non si copiano</summary>
                  <ul style={{ margin: "6px 0", paddingLeft: 18, maxHeight: 220, overflowY: "auto" }}>
                    {[...new Set(scartatiLettura.map(f => `${f.gruppo}: ${f.motivo}`))].map(m => <li key={m}>{m} ({scartatiLettura.filter(f => `${f.gruppo}: ${f.motivo}` === m).length})</li>)}
                  </ul>
                </details>
              )}
              {giaPrima.some(f => f.dove) && (
                <details style={{ marginTop: 6 }}><summary style={{ cursor: "pointer", color: S.grigio }}>{giaPrima.filter(f => f.dove).length} file del cloud sono uguali a documenti già nel programma con un altro nome o in un'altra cartella</summary>
                  <ul style={{ margin: "6px 0", paddingLeft: 18, maxHeight: 220, overflowY: "auto" }}>{giaPrima.filter(f => f.dove).map(f => <li key={f.gruppo + f.percorso}>{f.percorso} → è già nel programma come {f.dove}</li>)}</ul>
                </details>
              )}
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
                <button style={pulsante(true)} disabled={!tot.daCopiare || !!copia} onClick={copiaOra}>{etichetta} ({tot.daCopiare})</button>
                {copia && !copia.fine && <><span>Copiati {copia.fatti} di {copia.totale}…</span><button style={pulsante(false)} disabled={ferma} onClick={() => { fermaRef.current = true; setFerma(true); }}>{ferma ? "Mi fermo dopo il file in corso…" : "Ferma"}</button></>}
              </div>
            </>
          )}

          {copia?.fine && (
            <div style={{ marginTop: 10, background: S.verdeChiaro, border: `1px solid ${S.verde}`, borderRadius: 10, padding: "10px 12px" }}>
              <b>Resoconto{copia.fermata ? " (fermato prima della fine)" : ""}:</b> file nel cloud {tot.nelCloud} = già nel programma prima della copia {giaPrima.length} + copiati ora {copiati.length} + trovati già presenti durante la copia {giaPresenti.length} + non copiati per un errore {scartatiCopia.length} + non si copiano (motivi nella tabella) {scartatiLettura.length}{nonFatti ? ` + non ancora copiati (copia fermata) ${nonFatti}` : ""}. {cartelleNonLette.length ? ` Più ${cartelleNonLette.length} ${cartelleNonLette.length === 1 ? "cartella non letta" : "cartelle non lette"} dal browser, con i file dentro non contati.` : ""} Il cloud non è stato toccato.
              {giaPresenti.length > 0 && <details style={{ marginTop: 6 }}><summary style={{ cursor: "pointer" }}>Già presenti nel programma ({giaPresenti.length})</summary><ul style={{ margin: "6px 0", paddingLeft: 18 }}>{giaPresenti.map(e => <li key={e.gruppo + e.percorso}>{e.percorso} → già nel programma come {e.dove}</li>)}</ul></details>}
              {scartatiCopia.length > 0 && <details open style={{ marginTop: 6 }}><summary style={{ cursor: "pointer", color: S.rosso }}>Scartati ({scartatiCopia.length})</summary><ul style={{ margin: "6px 0", paddingLeft: 18 }}>{scartatiCopia.map(e => <li key={e.gruppo + e.percorso}>{e.percorso}: {e.motivo}</li>)}</ul></details>}
              <div style={{ marginTop: 6 }}><button style={pulsante(false)} onClick={() => { setStato(null); setCopia(null); }}>Fatto</button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
