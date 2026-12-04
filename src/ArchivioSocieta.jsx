// Versione 415 (Tenente, 02/12/2026) — Archivio documenti, classe 01 SOCIETA' operativa.
// Giro approvato dal Dott. Bizzarri il 01/12/2026 alle 18:10 (claude/tenente_giro_01_societa_01_12.md, parte 1):
// A. consultazione delle 11 sottocartelle (conteggio, data dell'ultimo, elenco, «Cerca», «Apri» in una finestra sopra la pagina,
//    «Aggiungi documento» con scrittura verificata nel cloud e copia identica nel programma, «Torna all'Archivio»);
// B. 05 BILANCI: una scheda per esercizio con tre caselle e i termini dello statuto (art. 21); 06: data dell'ultima visura;
//    10 FINANZIAMENTI SOCI: passaggio alla pagina «Rapporti con i soci»; 11: consultazione.
// D. casi brutti 1–15. Carica e assegna solo chi gestisce i conti (regole bloccate nel database: SQL della versione 415).
// Versione 418 (02/12/2026): sottocartelle lette dal titolario del database; «➕ Nuova sottocartella», «Correggi il nome», «Togli»
// (giro approvato alle 16:31, claude/tenente_giro_cartelle_aggiungibili_02_12.md; scelte 1–6). Le 11 di partenza non si rinominano né si tolgono.
// Versione 416 (03/12/2026): in 06, 02 e 04 la parte «visura camerale» (VisureSoci.jsx): leggi la visura, soci e quote, cariche, storia.
// Versione 428 (04/12/2026): istruzione con il percorso intero (ordine delle 11:14); la pagina mostra i documenti della classe 01,
// ma il controllo «contenuto già presente» di «Aggiungi documento» guarda i documenti di tutte le classi (ricontrollo indipendente, difetto 5).
import React, { useEffect, useMemo, useState } from "react";
import { md5 } from "./md5";
import {
  NOME_CARTELLA, SOTTOCARTELLE, browserAdatto, cartellaRicordata, scegliCartella, leggiCartella, documentiNelProgramma,
  preparaApertura, siApreNellaFinestra, sottocartellaSospetta, nomeProposto, controllaPrimaDiScrivere, contenutoGiaPresente,
  aggiungiDocumento, copiaNelProgramma, leggiBilanci, assegnaCasella, salvaDate, dataDalNome,
  leggiTitolario, sottocartelleDi, titolarioDiRiserva, puoCambiareTitolario, creaSottocartella, rinominaNelDatabase, togliNelDatabase,
  nomeCartellaPulito, prossimoNumero, cartellaSimile, creaNelCloud, vuotaNelCloud, rinominaNelCloud, togliDalCloud, cartelleNelCloudElenco,
} from "./archivioSocieta";
import { schedeBilanci, CASELLE, dataIt, giorniFra } from "./calcoloBilanci";
import { oggiRoma } from "./dateRoma";
import VisureSoci from "./VisureSoci";

const S = { fondo: "#E9F1F7", bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C", azione: "#0B655C", verde: "#1E7B4F", verdeChiaro: "#E6F4EC", rosso: "#B3261E", rossoChiaro: "#FCEBEA", giallo: "#FFF8E1" };
const pulsante = (pieno) => ({ background: pieno ? S.azione : "#fff", color: pieno ? "#fff" : S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer" });
const dimensione = n => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

function Finestra({ titolo, onChiudi, children, larga }) {
  return (
    <div role="dialog" aria-label={titolo} style={{ position: "fixed", inset: 0, background: "rgba(13,31,51,0.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onChiudi}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: larga ? "min(1100px, 96vw)" : "min(640px, 96vw)", maxHeight: "94vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderBottom: `1px solid ${S.bordo}` }}>
          <b style={{ flex: 1, fontSize: 14, wordBreak: "break-word" }}>{titolo}</b>
          <button onClick={onChiudi} style={{ ...pulsante(false), padding: "4px 10px" }}>✕ Chiudi</button>
        </div>
        <div style={{ overflow: "auto", padding: 14, flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}

export default function ArchivioSocieta({ gestore, puoSoci, vaiA, onTorna, apriSubito, onCambiato }) {
  const [radice, setRadice] = useState(null);
  const [elenco, setElenco] = useState([]);            // file della cartella del cloud
  const [documenti, setDocumenti] = useState([]);      // documenti registrati nel programma (classe 01)
  const [documentiTutti, setDocumentiTutti] = useState([]); // versione 428: tutte le classi, per non fare doppioni
  const [bilanci, setBilanci] = useState({ esercizi: [], documenti: [] });
  const [lettura, setLettura] = useState(false);
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState("");
  const [aperta, setAperta] = useState(apriSubito && SOTTOCARTELLE.includes(apriSubito) ? apriSubito : null);
  const [titolario, setTitolario] = useState(null);     // versione 418: righe di ci_archivio_titolario (anche le tolte)
  const [cartelleCloud, setCartelleCloud] = useState(null); // nomi delle sottocartelle nel cloud (null = cartella non scelta)
  const [puoTitolario, setPuoTitolario] = useState(false);
  const [cartellaMod, setCartellaMod] = useState(null); // finestra «Nuova sottocartella» / «Correggi il nome» / «Togli»
  const [cerca, setCerca] = useState("");
  const [vista, setVista] = useState(null);            // { titolo, url, tipo, avviso, nome }
  const [aggiungi, setAggiungi] = useState(null);      // modulo «Aggiungi documento»
  const oggi = oggiRoma();

  async function rileggi(h = radice) {
    setLettura(true); setErrore("");
    // le tre letture sono indipendenti: se il cloud non risponde (Z: scollegato, cartella spostata), i documenti del programma si vedono lo stesso
    const [docs, bil, el, tit, dirs] = await Promise.allSettled([documentiNelProgramma(), leggiBilanci(), h ? leggiCartella(h) : Promise.resolve([]), leggiTitolario(), h ? cartelleNelCloudElenco(h) : Promise.resolve(null)]);
    const err = [];
    if (tit.status === "fulfilled") setTitolario(tit.value); else { setTitolario(titolarioDiRiserva()); err.push(`Titolario: ${tit.reason?.message} (si vedono le 11 sottocartelle di partenza)`); }
    setCartelleCloud(dirs.status === "fulfilled" ? dirs.value : null);
    if (docs.status === "fulfilled") { setDocumentiTutti(docs.value); setDocumenti(docs.value.filter(d => (d.classe || "01") === "01")); } else err.push(`Documenti del programma: ${docs.reason?.message}`);
    if (bil.status === "fulfilled") setBilanci(bil.value); else err.push(`Bilanci: ${bil.reason?.message}`);
    if (el.status === "fulfilled") setElenco(el.value); else { setElenco([]); err.push(`Cartella del cloud non letta (${el.reason?.message}): si vedono solo i documenti copiati nel programma. Controllare che il disco del cloud sia collegato e premere «Aggiorna».`); }
    if (err.length) setErrore(err.join(" · "));
    setLettura(false);
  }
  useEffect(() => { (async () => { const h = await cartellaRicordata(); if (h) setRadice(h); await rileggi(h); setPuoTitolario(await puoCambiareTitolario()); })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // versione 418: le sottocartelle vere (dal titolario); finché non è letto, le 11 di partenza
  const righeSotto = useMemo(() => sottocartelleDi(titolario || titolarioDiRiserva()), [titolario]);
  const sotto = useMemo(() => righeSotto.map(r => r.nome_cartella), [righeSotto]);
  const nonRegistrate = useMemo(() => (cartelleCloud || []).filter(n => !sotto.some(x => x.toUpperCase() === n.toUpperCase())), [cartelleCloud, sotto]);
  const mancaNelCloud = n => cartelleCloud && !cartelleCloud.some(x => x.toUpperCase() === n.toUpperCase());

  async function scegli() {
    setErrore(""); setEsito("");
    try { const h = await scegliCartella(); setRadice(h); await rileggi(h); }
    catch (e) { if (e?.name !== "AbortError") setErrore(e.message); }
  }

  // unione: file del cloud + documenti del programma (per percorso)
  const tutti = useMemo(() => {
    const m = new Map();
    for (const f of elenco) m.set(f.percorso.toUpperCase(), { ...f, doc: null });
    for (const d of documenti) {
      const k = d.percorso.toUpperCase();
      const x = m.get(k);
      if (x) x.doc = d; else m.set(k, { percorso: d.percorso, sottocartella: d.sottocartella, interna: d.percorso.split("\\").slice(1, -1).join("\\"), nome: d.nome, data: d.data_documento || dataDalNome(d.nome), byte: d.byte, handle: null, doc: d });
    }
    return [...m.values()];
  }, [elenco, documenti]);
  const ordina = l => [...l].sort((a, b) => (a.data ? 0 : 1) - (b.data ? 0 : 1) || String(b.data || "").localeCompare(String(a.data || "")) || a.percorso.localeCompare(b.percorso));
  const perSotto = s => tutti.filter(f => f.sottocartella === s);
  const trovati = cerca.trim() ? ordina(tutti.filter(f => f.nome.toUpperCase().includes(cerca.trim().toUpperCase()))) : null;

  async function apri(f) {
    setErrore("");
    try {
      const { byte, tipo, nome, avviso } = await preparaApertura({ doc: f.doc, file: f, radice });
      const url = URL.createObjectURL(new Blob([byte], { type: tipo }));
      setVista({ titolo: f.percorso, url, tipo, avviso, nome, siApre: siApreNellaFinestra(nome) });
    } catch (e) { setErrore(`«${f.nome}»: ${e.message}`); }
  }
  const [copiando, setCopiando] = useState(false);
  async function copia(f) {
    if (copiando) return;
    setErrore(""); setEsito(""); setCopiando(true);
    try { await copiaNelProgramma(f, null, sotto); await rileggi(); await onCambiato?.(); setEsito(`«${f.nome}» copiato nel programma e registrato. Il file nel cloud non è stato toccato.`); }
    catch (e) { setErrore(`«${f.nome}»: ${e.message}`); }
    setCopiando(false);
  }
  function chiudiVista() { if (vista?.url) setTimeout(() => URL.revokeObjectURL(vista.url), 1000); setVista(null); }

  const schede = useMemo(() => schedeBilanci(bilanci.esercizi, bilanci.documenti, oggi), [bilanci, oggi]);
  const ultimaVisura = useMemo(() => {
    const v = tutti.filter(f => f.sottocartella === "06 CAMERA DI COMMERCIO E PARTITA IVA" && /VISURA/i.test(f.nome) && f.data).map(f => f.data).sort().pop();
    return v || null;
  }, [tutti]);

  const Riga = ({ f, mostraSotto }) => (
    <tr style={{ borderTop: `1px solid ${S.bordo}` }}>
      <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: f.data ? S.testo : S.grigio }}>{f.data ? dataIt(f.data) : "senza data"}</td>
      <td style={{ padding: "6px 8px", wordBreak: "break-word" }}>{f.nome}{f.doc && <span title="Copia identica nel programma" style={{ marginLeft: 6, fontSize: 11, color: S.verde, fontWeight: 700 }}>✔ nel programma</span>}</td>
      <td style={{ padding: "6px 8px", color: S.grigio, fontSize: 12 }}>{mostraSotto ? `${f.sottocartella}${f.interna ? " › " + f.interna : ""}` : (f.interna || "—")}</td>
      <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: S.grigio, fontSize: 12 }}>{f.byte ? dimensione(f.byte) : ""}</td>
      <td style={{ padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>{gestore && !f.doc && f.handle && f.sottocartella !== "10 FINANZIAMENTI SOCI" && sotto.includes(f.sottocartella) && <button disabled={copiando} style={{ ...pulsante(false), marginRight: 6 }} title="Il file è solo nel cloud: il programma ne fa una copia identica e lo registra" onClick={() => copia(f)}>Copia nel programma</button>}<button style={pulsante(false)} onClick={() => apri(f)}>{siApreNellaFinestra(f.nome) ? "Apri" : "Scarica"}</button></td>
    </tr>
  );
  const Tabella = ({ righe, mostraSotto }) => righe.length === 0 ? <div style={{ fontSize: 13, color: S.grigio, padding: "8px 0" }}>Nessun documento{radice ? "" : " nel programma (scegliere la cartella per vedere quelli del cloud)"}.</div> : (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
      <thead><tr style={{ textAlign: "left", color: S.grigio, fontSize: 12 }}><th style={{ padding: "4px 8px" }}>Data</th><th style={{ padding: "4px 8px" }}>Documento</th><th style={{ padding: "4px 8px" }}>{mostraSotto ? "Sottocartella" : "Cartella interna"}</th><th style={{ padding: "4px 8px" }}>Dimensione</th><th /></tr></thead>
      <tbody>{righe.map(f => <Riga key={f.percorso} f={f} mostraSotto={mostraSotto} />)}</tbody>
    </table>
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <button style={pulsante(false)} onClick={onTorna}>← Torna all'Archivio</button>
        <b style={{ fontSize: 16, flex: 1 }}>🏛️ 01 SOCIETA'</b>
        {gestore && <button style={pulsante(false)} onClick={() => { setEsito(""); setErrore(""); setCartellaMod({ tipo: "nuova", nome: "", messaggio: "", inCorso: false, conferma: false }); }}>➕ Nuova sottocartella</button>}
        {gestore && <button style={pulsante(true)} onClick={() => { setEsito(""); setErrore(""); if (!radice) { setErrore(`Per aggiungere un documento scegliere prima la cartella «${NOME_CARTELLA}».`); return; } setAggiungi({ sottocartella: aperta && aperta !== "10 FINANZIAMENTI SOCI" ? aperta : "", interna: "", file: null, data: "", titolo: "", conferma: false, inCorso: false, messaggio: "" }); }}>⬆️ Aggiungi documento</button>}
      </div>

      <div style={{ background: radice ? S.verdeChiaro : S.giallo, border: `1px solid ${radice ? "#B9DEC8" : "#F2D48A"}`, borderRadius: 10, padding: "8px 12px", fontSize: 13, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ flex: 1 }}>Cartella del cloud: {radice ? <b style={{ color: S.verde }}>✔ {NOME_CARTELLA}</b> : <b>non scelta su questo computer</b>} {!radice && "— i documenti già copiati nel programma si aprono lo stesso."}</span>
        {browserAdatto() ? <button style={pulsante(false)} onClick={scegli}>{radice ? "Scegli di nuovo" : `Scegli «${NOME_CARTELLA}»`}</button> : <span style={{ color: S.rosso }}>Questo browser non apre le cartelle del computer: usare Chrome o Edge sul computer.</span>}
        <button style={pulsante(false)} onClick={() => rileggi()} disabled={lettura}>{lettura ? "Lettura…" : "Aggiorna"}</button>
      </div>
      {!radice && browserAdatto() && <div style={{ fontSize: 12, color: S.grigio, marginTop: 4 }}>Si sceglie la cartella «{NOME_CARTELLA}»: nella finestra di Windows aprire Z: → SOCIETA → SOCIETA' AGRICOLA PODERE VERDE A R.L → 00.ARCHIVIO DOCUMENTI AZIENDALI, cliccare una volta su «{NOME_CARTELLA}» senza aprirla e premere «Seleziona cartella». Per copiare tante cartelle insieme c'è «Copiare i documenti dal cloud nel programma» nella pagina dell'Archivio.</div>}
      {errore && <div role="alert" style={{ marginTop: 8, background: S.rossoChiaro, border: `1px solid ${S.rosso}`, borderRadius: 8, padding: "8px 12px", fontSize: 13, color: S.rosso }}>⚠️ {errore}</div>}
      {esito && <div role="status" style={{ marginTop: 8, background: S.verdeChiaro, border: `1px solid ${S.verde}`, borderRadius: 8, padding: "8px 12px", fontSize: 13, color: S.verde }}>✔ {esito}</div>}

      <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
        <input aria-label="Cerca" placeholder="🔍 Cerca nel nome dei documenti della classe 01" value={cerca} onChange={e => setCerca(e.target.value)} style={{ flex: 1, padding: "8px 10px", border: `1px solid ${S.bordo}`, borderRadius: 8, fontSize: 13 }} />
        {cerca && <button style={pulsante(false)} onClick={() => setCerca("")}>Pulisci</button>}
      </div>
      {trovati && <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 10, padding: "8px 12px", marginTop: 8 }}><div style={{ fontSize: 12.5, marginBottom: 4 }}>Trovati: {trovati.length}</div><Tabella righe={trovati} mostraSotto /></div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10, marginTop: 12 }}>
        {sotto.map(s => {
          const l = perSotto(s); const ultima = l.map(f => f.data).filter(Boolean).sort().pop();
          const sel = aperta === s;
          return (
            <button key={s} onClick={() => setAperta(sel ? null : s)} style={{ textAlign: "left", padding: "10px 12px", background: sel ? "#F2FBF8" : "#fff", border: `1px solid ${sel ? S.azione : S.bordo}`, borderRadius: 10, cursor: "pointer", color: S.testo }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>📁 {s}</div>
              {mancaNelCloud(s) && <div style={{ fontSize: 12, color: S.rosso, marginTop: 2 }}>manca nel cloud</div>}
              <div style={{ fontSize: 12, color: S.grigio, marginTop: 3 }}>{l.length} {l.length === 1 ? "documento" : "documenti"}{ultima ? ` · ultimo del ${dataIt(ultima)}` : ""}</div>
              {s === "06 CAMERA DI COMMERCIO E PARTITA IVA" && ultimaVisura && <div style={{ fontSize: 12, color: S.azione, marginTop: 2 }}>Ultima visura: {dataIt(ultimaVisura)} ({giorniFra(ultimaVisura, oggi)} giorni fa)</div>}
              {s === "05 BILANCI" && <div style={{ fontSize: 12, color: schede.some(x => !x.completa || x.avvisi.length) ? S.rosso : S.verde, marginTop: 2 }}>{schede.filter(x => x.completa).length} su {schede.length} esercizi completi</div>}
            </button>
          );
        })}
      </div>

      {nonRegistrate.length > 0 && (
        <div style={{ background: S.giallo, border: "1px solid #F2D48A", borderRadius: 10, padding: "8px 12px", marginTop: 10, fontSize: 13 }}>
          <b>Nel cloud ci sono cartelle non registrate nel programma</b> (create a mano su Z:): i loro file non si vedono qui finché non si registrano.
          {nonRegistrate.map(n => {
            const m = n.match(/^(\d{2}) (.+)$/); const atteso = prossimoNumero(sottocartelleDi(titolario, "01", true));
            const pul = m ? nomeCartellaPulito(m[2]) : {}; const registrabile = gestore && m && m[1] === atteso && !pul.errore && n === `${m[1]} ${pul.nome}`;   // ricontrollo 19:0x: il nome nel cloud deve essere già scritto come lo scrive il programma (maiuscole)
            return <div key={n} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>📁 {n}
              {registrabile ? <button style={{ ...pulsante(false), padding: "2px 8px" }} onClick={() => setCartellaMod({ tipo: "registra", nome: m[2], nomeCloud: n, messaggio: "", inCorso: false, conferma: true })}>Registra nel programma</button>
                : <span style={{ color: S.grigio }}>— {gestore ? `si registra solo se si chiama «${atteso} NOME», tutto in maiuscolo (il numero lo dà il programma): rinominarla sul computer o avvisare il Dott. Bizzarri` : "la registra chi gestisce i conti"}</span>}</div>;
          })}
        </div>
      )}

      {aperta && (
        <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "12px 14px", marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <b style={{ flex: 1, fontSize: 14 }}>📂 {aperta}</b>
            {(() => { const r = righeSotto.find(x => x.nome_cartella === aperta); if (!r) return null; return <>
              {gestore && radice && mancaNelCloud(aperta) && <button style={pulsante(false)} onClick={async () => { setErrore(""); try { await creaNelCloud(radice, aperta); await rileggi(); setEsito(`Cartella «${aperta}» creata nel cloud.`); } catch (e) { setErrore(`«${aperta}»: ${e.message}`); } }}>Crea nel cloud</button>}
              {gestore && !r.di_partenza && <button style={pulsante(false)} onClick={() => { setEsito(""); setErrore(""); setCartellaMod({ tipo: "rinomina", riga: r, nome: r.nome, messaggio: "", inCorso: false, conferma: false }); }}>✏️ Correggi il nome</button>}
              {gestore && !r.di_partenza && <button style={pulsante(false)} onClick={() => { setEsito(""); setErrore(""); setCartellaMod({ tipo: "togli", riga: r, nome: r.nome, messaggio: "", inCorso: false, conferma: false }); }}>🗑 Togli</button>}
            </>; })()}
            {aperta === "10 FINANZIAMENTI SOCI" && puoSoci && <button style={pulsante(true)} onClick={() => vaiA("rapporti-soci")}>Vai a «Rapporti con i soci» →</button>}
            <button style={pulsante(false)} onClick={() => setAperta(null)}>✕</button>
          </div>
          {aperta === "10 FINANZIAMENTI SOCI" && <div style={{ fontSize: 12.5, color: S.grigio, marginBottom: 8 }}>I finanziamenti dei soci si registrano nella pagina «Rapporti con i soci», che legge e scrive in questa cartella (non c'è un secondo registro).{!puoSoci && " La pagina la vedono solo i gestori dei conti."}</div>}
          {aperta === "05 BILANCI" && <Bilanci schede={schede} elenco={tutti.filter(f => f.sottocartella === "05 BILANCI")} documenti={documenti} gestore={gestore} radice={radice} apri={apri} oggi={oggi} onCambiato={async () => { await rileggi(); onCambiato && onCambiato(); }} />}
          {["06 CAMERA DI COMMERCIO E PARTITA IVA", "02 SOCI E QUOTE", "04 AMMINISTRATORI E PROCURE"].includes(aperta) && <VisureSoci key={aperta} parte={aperta.slice(0, 2)} gestore={gestore} file={perSotto("06 CAMERA DI COMMERCIO E PARTITA IVA")} radice={radice} onCambiato={async () => { await rileggi(); onCambiato && onCambiato(); }} />}
          <Tabella righe={ordina(perSotto(aperta))} />
        </div>
      )}

      {vista && (
        <Finestra titolo={vista.titolo} onChiudi={chiudiVista} larga>
          {vista.avviso && <div role="alert" style={{ background: S.giallo, border: "1px solid #F2D48A", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 8 }}>⚠️ {vista.avviso}</div>}
          {vista.siApre && vista.tipo === "application/pdf" && <iframe title={vista.nome} src={vista.url} style={{ width: "100%", height: "78vh", border: "none" }} />}
          {vista.siApre && vista.tipo !== "application/pdf" && <img alt={vista.nome} src={vista.url} style={{ maxWidth: "100%" }} />}
          {!vista.siApre && <div style={{ fontSize: 13 }}>Questo tipo di file ({vista.nome.split(".").pop()}) non si apre nella finestra. <a href={vista.url} download={vista.nome}>Scarica «{vista.nome}»</a></div>}
        </Finestra>
      )}

      {cartellaMod && <FinestraCartella stato={cartellaMod} setStato={setCartellaMod} righe={righeSotto} tutteLeRighe={sottocartelleDi(titolario, "01", true)} radice={radice} documenti={documenti} puoTitolario={puoTitolario}
        onFatto={async (msg, nuovoNome, attenzione) => { setCartellaMod(null); await rileggi(); if (attenzione) setErrore(e => e ? `${msg} — ${e}` : msg); else setEsito(msg); if (nuovoNome !== undefined) setAperta(nuovoNome); onCambiato && onCambiato(); }} />}

      {aggiungi && <ModuloAggiungi stato={aggiungi} setStato={setAggiungi} elenco={tutti} documenti={documentiTutti} radice={radice} sotto={sotto} onRileggi={() => rileggi()}
        onFatto={async (percorso) => { setAggiungi(null); setEsito(`Documento scritto nel cloud, copiato nel programma e registrato: ${percorso}`); await rileggi(); onCambiato && onCambiato(); }} />}
    </div>
  );
}

function ModuloAggiungi({ stato, setStato, elenco, documenti, radice, onFatto, onRileggi, sotto = SOTTOCARTELLE }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const interne = useMemo(() => [...new Set(elenco.filter(f => f.sottocartella === s.sottocartella && f.interna).map(f => f.interna))].sort(), [elenco, s.sottocartella]);
  const nome = s.file && s.titolo.trim() ? nomeProposto(s.data, s.titolo, s.file.name) : "";
  const sospetta = s.titolo ? sottocartellaSospetta(s.titolo, s.sottocartella) : null;

  async function scrivi() {
    set({ messaggio: "" });
    if (!s.sottocartella) return set({ messaggio: "Scegliere la sottocartella." });
    if (!s.file) return set({ messaggio: "Scegliere il file." });
    if (!s.titolo.trim()) return set({ messaggio: "Scrivere il titolo." });
    if (!nome) return set({ messaggio: "Il titolo ha solo caratteri che Windows non accetta nei nomi dei file: scriverlo con lettere e numeri." });
    if (sospetta && !s.conferma) return set({ messaggio: `Stai mettendo «${s.titolo.trim().toUpperCase()}» in «${s.sottocartella}»: di solito va in «${sospetta}». Confermi? Spunta la casella qui sotto e premi di nuovo «Scrivi».` });
    set({ inCorso: true });
    try {
      const byte = new Uint8Array(await s.file.arrayBuffer());
      const no = controllaPrimaDiScrivere({ sottocartella: s.sottocartella, interna: s.interna, nome, byte, elenco, sottocartelle: sotto });
      if (no) throw new Error(no);
      const gia = await contenutoGiaPresente(md5(byte), byte.length, elenco, documenti);
      if (gia) throw new Error(`c'è già: ${gia}. Non scrivo niente.${documenti.some(d => d.percorso === gia) ? "" : " È nel cloud ma non ancora nel programma: chiudere questa finestra e premere «Copia nel programma» sulla sua riga."}`);
      const r = await aggiungiDocumento(radice, { sottocartella: s.sottocartella, interna: s.interna, nome, titolo: s.titolo.trim(), data: s.data || null, byte });
      await onFatto(r.percorso);
    } catch (e) {
      set({ inCorso: false, messaggio: e.message });
      if (/^scritto nel cloud/.test(e.message)) await onRileggi();   // il file è nel cloud: la sua riga, con «Copia nel programma», compare subito nell'elenco
    }
  }

  const campo = { width: "100%", padding: "7px 9px", border: `1px solid ${S.bordo}`, borderRadius: 7, fontSize: 13, boxSizing: "border-box" };
  return (
    <Finestra titolo="⬆️ Aggiungi documento alla classe 01 SOCIETA'" onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        <label>Sottocartella<select aria-label="Sottocartella" style={campo} value={s.sottocartella} onChange={e => set({ sottocartella: e.target.value, interna: "", conferma: false })}><option value="">— scegliere —</option>{sotto.filter(x => x !== "10 FINANZIAMENTI SOCI").map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        <div style={{ fontSize: 12, color: S.grigio, marginTop: -6 }}>I documenti dei finanziamenti dei soci si caricano da «Rapporti con i soci», che scrive in «10 FINANZIAMENTI SOCI».</div>
        {interne.length > 0 && <label>Cartella interna<select aria-label="Cartella interna" style={campo} value={s.interna} onChange={e => set({ interna: e.target.value })}><option value="">(direttamente in {s.sottocartella})</option>{interne.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}
        <label>File<input aria-label="File" type="file" style={campo} onChange={e => { const f = e.target.files?.[0] || null; set({ file: f, data: s.data || (f && dataDalNome(f.name)) || "" }); }} /></label>
        <label>Data del documento<input aria-label="Data del documento" type="date" style={campo} value={s.data} onChange={e => set({ data: e.target.value })} /></label>
        <label>Titolo<input aria-label="Titolo" style={campo} value={s.titolo} placeholder="es. VISURA CAMERALE" onChange={e => set({ titolo: e.target.value, conferma: false })} /></label>
        <div>Nome nel cloud: <b>{nome || "—"}</b>{!s.data && nome && <span style={{ color: S.grigio }}> (senza data: va in fondo all'elenco)</span>}</div>
        {sospetta && <label style={{ background: S.giallo, padding: 8, borderRadius: 8 }}><input type="checkbox" checked={!!s.conferma} onChange={e => set({ conferma: e.target.checked })} /> Confermo: va proprio in «{s.sottocartella}» (di solito andrebbe in «{sospetta}»)</label>}
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ fontSize: 12, color: S.grigio }}>Il programma scrive il file nel cloud, lo rilegge e controlla che sia identico; poi salva la copia nel programma e la registra. Non sovrascrive mai un file che c'è già.</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true)} disabled={s.inCorso} onClick={scrivi}>{s.inCorso ? "Scrittura in corso…" : "Scrivi"}</button>
        </div>
      </div>
    </Finestra>
  );
}

// versione 418: «➕ Nuova sottocartella», «Registra nel programma» (caso 7), «Correggi il nome», «Togli».
// Le regole sono nel database (ci_archivio_*): qui si mostra prima il nome che avrà la cartella e si scrive nel cloud.
// Ordine: per creare, prima il database (il numero lo dà lui) e poi il cloud; per rinominare e togliere, prima il cloud e poi il database,
// e se il database rifiuta si rimette il cloud com'era (giro, punto C.2: «se il cloud non riesce, non cambia niente»).
function FinestraCartella({ stato, setStato, righe, tutteLeRighe, radice, documenti, puoTitolario, onFatto }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const pulito = nomeCartellaPulito(s.nome);
  const numero = s.tipo === "nuova" || s.tipo === "registra" ? prossimoNumero(tutteLeRighe) : s.riga && String(s.riga.numero).padStart(2, "0");
  const anteprima = pulito.nome ? `${numero} ${pulito.nome}` : "";
  const simile = (s.tipo === "nuova" || s.tipo === "rinomina") && pulito.nome ? cartellaSimile(pulito.nome, righe.filter(r => !s.riga || r.id !== s.riga.id)) : null;
  const docsNelProgramma = s.riga ? (documenti || []).filter(d => d.sottocartella === s.riga.nome_cartella).length : 0;
  const titolo = { nuova: "➕ Nuova sottocartella in 01 SOCIETA'", registra: "Registra nel programma una cartella del cloud", rinomina: `✏️ Correggi il nome di «${s.riga?.nome_cartella}»`, togli: `🗑 Togli «${s.riga?.nome_cartella}»` }[s.tipo];

  async function esegui() {
    set({ messaggio: "" });
    if (s.tipo !== "togli" && pulito.errore) return set({ messaggio: pulito.errore });
    if (simile && !s.conferma) return set({ messaggio: `C'è già «${simile}», che sembra la stessa cosa. Se è proprio un'altra cartella, spunta la casella e premi di nuovo.` });
    if ((s.tipo === "rinomina" || s.tipo === "togli") && !radice) return set({ messaggio: "Per correggere o togliere una cartella va scelta prima la cartella del cloud «01 SOCIETA'» (in alto): il programma deve vedere se nel cloud è vuota." });
    set({ inCorso: true });
    try {
      if (s.tipo === "nuova" || s.tipo === "registra") {
        const r = await creaSottocartella("01", pulito.nome);
        if (s.tipo === "registra" && r.nome_cartella.toUpperCase() !== s.nomeCloud.toUpperCase()) {
          return onFatto(`Registrata come «${r.nome_cartella}», ma nel cloud si chiama «${s.nomeCloud}»: va rinominata sul computer, oppure avvisare il Dott. Bizzarri.`, r.nome_cartella, true);
        }
        let nota = "", attenzione = false;
        if (s.tipo === "nuova") {
          if (radice) { try { await creaNelCloud(radice, r.nome_cartella); nota = " e creata nel cloud"; } catch (e) { attenzione = true; nota = `; nel cloud NON è stata creata (${e.message}): resta segnata «manca nel cloud», con il tasto «Crea nel cloud»`; } }
          else { attenzione = true; nota = "; la cartella del cloud non è scelta: resta segnata «manca nel cloud», con il tasto «Crea nel cloud»"; }
        }
        return onFatto(`Sottocartella «${r.nome_cartella}» registrata nel programma${nota}.`, r.nome_cartella, attenzione);
      }
      const vuotaCloud = await vuotaNelCloud(radice, s.riga.nome_cartella);
      if (s.tipo === "togli") {
        if (docsNelProgramma || !vuotaCloud) throw new Error("la cartella contiene documenti: non si toglie (si può solo correggere il nome, con «Può cambiare il titolario»)");
        await togliNelDatabase(s.riga.id, vuotaCloud);
        try { await togliDalCloud(radice, s.riga.nome_cartella); } catch (e) { return onFatto(`Tolta dal programma; nel cloud la cartella vuota è rimasta (${e.message}).`, null, true); }
        return onFatto(`Sottocartella «${s.riga.nome_cartella}» tolta. Il numero ${String(s.riga.numero).padStart(2, "0")} non si riusa.`, null);
      }
      // rinomina
      if ((docsNelProgramma || !vuotaCloud) && !puoTitolario) throw new Error("la cartella contiene documenti: il nome lo corregge solo chi ha «Può cambiare il titolario»");
      const nuovo = anteprima, vecchio = s.riga.nome_cartella;
      const c = await rinominaNelCloud(radice, vecchio, nuovo);
      try { await rinominaNelDatabase(s.riga.id, pulito.nome, vuotaCloud); }
      catch (e) {
        if (c.esito === "rinominata") { try { await rinominaNelCloud(radice, nuovo, vecchio); } catch (e2) { throw new Error(`${e.message}. ATTENZIONE: nel cloud la cartella è rimasta «${nuovo}» (${e2.message}): avvisare il Dott. Bizzarri`); } }
        throw e;
      }
      return onFatto(`Nome corretto: «${vecchio}» → «${nuovo}»${c.esito === "manca nel cloud" ? " nel programma; nel cloud la cartella non c'era: resta segnata «manca nel cloud»" : ", nel programma e nel cloud"}.`, nuovo, c.esito === "manca nel cloud");
    } catch (e) { set({ inCorso: false, messaggio: e.message }); }
  }

  const campo = { width: "100%", padding: "7px 9px", border: `1px solid ${S.bordo}`, borderRadius: 7, fontSize: 13, boxSizing: "border-box" };
  return (
    <Finestra titolo={titolo} onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        {s.tipo !== "togli" && <label>Nome (solo il nome: il numero lo dà il programma)<input aria-label="Nome della cartella" style={campo} value={s.nome} disabled={s.tipo === "registra"} placeholder="es. VERBALI DEL COLLEGIO SINDACALE" onChange={e => set({ nome: e.target.value, conferma: false, messaggio: "" })} /></label>}
        {s.tipo !== "togli" && <div>Si chiamerà: <b>{anteprima || "—"}</b>{s.tipo === "nuova" && <span style={{ color: S.grigio }}> (numero indicativo: lo scrive il database al momento della conferma)</span>}</div>}
        {s.tipo === "nuova" && <div style={{ fontSize: 12, color: S.grigio }}>La sottocartella si usa subito per «Aggiungi documento». Il programma la registra e la crea nel cloud, se la cartella del cloud è scelta. Chi l'ha creata può correggerne il nome o toglierla finché è vuota; poi il nome lo corregge solo chi ha «Può cambiare il titolario».</div>}
        {s.tipo === "togli" && <div>Si toglie solo se è vuota, nel programma ({docsNelProgramma} documenti) e nel cloud. Il numero {String(s.riga.numero).padStart(2, "0")} non si riusa più.</div>}
        {s.tipo === "rinomina" && <div style={{ fontSize: 12, color: S.grigio }}>Documenti nel programma: {docsNelProgramma}. Se la cartella è piena (nel programma o nel cloud) il nome lo corregge solo chi ha «Può cambiare il titolario»; i documenti nel programma seguono la cartella.</div>}
        {simile && <label style={{ background: S.giallo, padding: 8, borderRadius: 8 }}><input type="checkbox" checked={!!s.conferma} onChange={e => set({ conferma: e.target.checked })} /> C'è già «{simile}»: confermo che è un'altra cartella</label>}
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true)} disabled={s.inCorso} onClick={esegui}>{s.inCorso ? "In corso…" : { nuova: "Crea", registra: "Registra", rinomina: "Correggi", togli: "Togli" }[s.tipo]}</button>
        </div>
      </div>
    </Finestra>
  );
}

function Bilanci({ schede, elenco, documenti, gestore, radice, apri, onCambiato }) {
  const [modifica, setModifica] = useState(null);   // { esercizio, ragioni180, approvazione, deposito, note }
  const [msg, setMsg] = useState("");
  const [lavoro, setLavoro] = useState(false);
  const fileDi = e => elenco.filter(f => f.interna === `ANNO ${e}`);   // come il database: «05 BILANCI\ANNO aaaa\», file direttamente lì
  async function assegna(e, casella, percorso, prima) {
    setMsg("");
    if (prima && !window.confirm(percorso ? `${e}: nella casella c'è «${prima}». Sostituirlo con «${percorso.split("\\").pop()}»?` : `${e}: togliere «${prima}» dalla casella? Il file resta nel cloud, non si cancella niente.`)) return;
    setLavoro(true);
    try {
      const f = percorso ? elenco.find(x => x.percorso === percorso) : null;
      if (percorso && !f?.handle) throw new Error("il file non è nella cartella del cloud scelta");
      await assegnaCasella(e, casella, f); await onCambiato();
    } catch (err) { setMsg(`${e}: ${err.message}`); }
    setLavoro(false);
  }
  async function salva() {
    setMsg(""); setLavoro(true);
    try { await salvaDate(modifica.esercizio, modifica); setModifica(null); await onCambiato(); } catch (err) { setMsg(`${modifica.esercizio}: ${err.message}`); }
    setLavoro(false);
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12.5, color: S.grigio, marginBottom: 8 }}>Termini dello statuto (art. 21): bilancio depositato nella sede entro 120 giorni dal 31/12 (180 se l'amministratore ne scrive le ragioni); assemblea entro 15 giorni da quel deposito, 30 in seconda riunione; deposito al Registro Imprese entro 30 giorni dall'approvazione. Le proroghe di legge il programma non le conosce: decide il gestore.</div>
      {msg && <div role="alert" style={{ background: S.rossoChiaro, color: S.rosso, borderRadius: 8, padding: "6px 10px", fontSize: 13, marginBottom: 8 }}>⚠️ {msg}</div>}
      <div style={{ display: "grid", gap: 10 }}>
        {schede.map(sc => {
          const files = fileDi(sc.esercizio);
          const assegnati = new Set(Object.values(sc.caselle).filter(Boolean).map(c => c.percorso));
          const altri = files.filter(f => !assegnati.has(f.percorso));
          return (
            <div key={sc.esercizio} data-esercizio={sc.esercizio} style={{ border: `1.5px solid ${sc.completa && !sc.avvisi.length ? "#B9DEC8" : "#F0B4B0"}`, borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <b style={{ fontSize: 14 }}>Esercizio {sc.esercizio}</b>
                {radice && !files.length && <span style={{ color: S.rosso, fontSize: 12.5 }}>nel cloud non c'è la cartella «05 BILANCI\ANNO {sc.esercizio}»</span>}
                <span style={{ flex: 1 }} />
                {gestore && <button style={pulsante(false)} onClick={() => setModifica({ esercizio: sc.esercizio, ragioni180: sc.ragioni180, approvazione: sc.approvazione.data || dataDalNome(sc.caselle.verbale?.nome) || "", deposito: sc.deposito.data || dataDalNome(sc.caselle.ricevuta?.nome) || "", note: sc.note })}>Date e termini</button>}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 8, marginTop: 8 }}>
                {CASELLE.map(c => {
                  const d = sc.caselle[c.id]; const nelCloud = d && elenco.find(f => f.percorso === d.percorso && f.handle);
                  const copiaDoc = d && (documenti || []).find(x => x.impronta === d.impronta);   // copia nel programma con lo stesso contenuto
                  return (
                    <div key={c.id} data-casella={`${sc.esercizio}-${c.id}`} style={{ background: d ? S.verdeChiaro : S.rossoChiaro, border: `1px solid ${d ? "#B9DEC8" : "#F0B4B0"}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5 }}>
                      <div style={{ fontWeight: 700, color: d ? S.verde : S.rosso }}>{d ? "✔" : "✗"} {c.nome}</div>
                      {d ? <div style={{ marginTop: 3, wordBreak: "break-word" }}>{d.nome} {(nelCloud || copiaDoc || !radice) && <button style={{ ...pulsante(false), padding: "1px 8px", fontSize: 12 }} onClick={() => apri({ ...(nelCloud || { percorso: d.percorso, nome: d.nome, handle: null }), doc: copiaDoc || { percorso: d.percorso, nome: d.nome, impronta: d.impronta } })}>Apri</button>}{radice && !nelCloud && <span style={{ color: S.rosso }}> — non più nel cloud{copiaDoc ? " (si apre la copia del programma)" : ""}</span>}</div> : <div style={{ marginTop: 3, color: S.rosso }}>manca</div>}
                      {gestore && radice && files.length > 0 && (
                        <select aria-label={`${sc.esercizio} ${c.nome}`} disabled={lavoro} value={d?.percorso || ""} onChange={e => assegna(sc.esercizio, c.id, e.target.value || null, d?.nome)} style={{ marginTop: 5, width: "100%", fontSize: 12 }}>
                          <option value="">— nessun file —</option>
                          {d && !files.some(f => f.percorso === d.percorso) && <option value={d.percorso}>{d.nome} (non più nel cloud)</option>}
                          {files.map(f => <option key={f.percorso} value={f.percorso}>{f.nome}</option>)}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
              <div style={{ fontSize: 12.5, marginTop: 8, lineHeight: 1.6 }}>
                <div>Deposito nella sede entro il {dataIt(sc.termini.depositoSede)}{sc.ragioni180 ? " (180 giorni, con le ragioni)" : " (120 giorni)"} · assemblea entro il {dataIt(sc.termini.assembleaPrima)} in prima riunione, entro il {dataIt(sc.termini.assembleaSeconda)} in seconda.</div>
                <div>Approvazione: {sc.approvazione.data ? <><b>{dataIt(sc.approvazione.data)}</b> — <span style={{ color: sc.approvazione.esito === "nei termini" ? S.verde : S.rosso }}>{sc.approvazione.esito}</span></> : <span style={{ color: S.rosso }}>data non scritta{sc.caselle.verbale && !dataDalNome(sc.caselle.verbale.nome) ? " (il nome del verbale non ha la data: la scrive il gestore leggendo il verbale; senza data il controllo dei termini non si fa)" : ""}</span>}</div>
                <div>Deposito al Registro Imprese: {sc.deposito.data ? <><b>{dataIt(sc.deposito.data)}</b> — <span style={{ color: sc.deposito.esito === "nei termini" ? S.verde : S.rosso }}>{sc.deposito.esito}</span> (termine {dataIt(sc.deposito.termine)})</> : sc.deposito.termine ? <span style={{ color: S.rosso }}>data non scritta (termine {dataIt(sc.deposito.termine)})</span> : <span style={{ color: S.grigio }}>il termine si calcola dalla data dell'approvazione</span>}</div>
                {sc.avvisi.map((a, i) => <div key={i} style={{ color: S.rosso, fontWeight: 700 }}>⚠️ {a.testo}</div>)}
                {sc.note && <div style={{ color: S.grigio }}>Note: {sc.note}</div>}
              </div>
              {altri.length > 0 && <div style={{ fontSize: 12.5, marginTop: 6 }}><b>Altri documenti:</b> {altri.map(f => <span key={f.percorso} style={{ marginRight: 10 }}>{f.nome} <button style={{ ...pulsante(false), padding: "1px 6px", fontSize: 11 }} onClick={() => apri(f)}>{siApreNellaFinestra(f.nome) ? "Apri" : "Scarica"}</button></span>)}</div>}
            </div>
          );
        })}
      </div>
      {modifica && (
        <Finestra titolo={`Esercizio ${modifica.esercizio}: date e termini`} onChiudi={() => !lavoro && setModifica(null)}>
          <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
            <label><input type="checkbox" checked={!!modifica.ragioni180} onChange={e => setModifica({ ...modifica, ragioni180: e.target.checked })} /> L'amministratore ha scritto le ragioni: 180 giorni invece di 120</label>
            <label>Data dell'assemblea che ha approvato (dal verbale)<input aria-label="Data dell'approvazione" type="date" value={modifica.approvazione || ""} onChange={e => setModifica({ ...modifica, approvazione: e.target.value })} style={{ display: "block", padding: 6 }} /></label>
            <label>Data della ricevuta di deposito al Registro Imprese<input aria-label="Data del deposito" type="date" value={modifica.deposito || ""} onChange={e => setModifica({ ...modifica, deposito: e.target.value })} style={{ display: "block", padding: 6 }} /></label>
            <label>Note (per esempio una proroga di legge)<input aria-label="Note" value={modifica.note || ""} onChange={e => setModifica({ ...modifica, note: e.target.value })} style={{ display: "block", width: "100%", padding: 6, boxSizing: "border-box" }} /></label>
            {msg && <div role="alert" style={{ color: S.rosso }}>{msg}</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><button style={pulsante(false)} disabled={lavoro} onClick={() => setModifica(null)}>Annulla</button><button style={pulsante(true)} disabled={lavoro} onClick={salva}>{lavoro ? "Salvo…" : "Salva"}</button></div>
          </div>
        </Finestra>
      )}
    </div>
  );
}
