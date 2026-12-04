// Versione 430 (Tenente, 04/12/2026) — Archivio documenti, classe 02 TERRENI E IMMOBILI operativa.
// Giro approvato dal Dott. Bizzarri il 04/12/2026 alle 13:46 e alle 14:01 (claude/tenente_giro_classe_02_04_12.md):
// A. consultazione: cartelle della classe → «01 COMPRAVENDITE» → pratiche → le 10 fasi (vuote in grigio) → documenti, «Apri» o «Scarica»,
//    «Cerca» su tutta la classe; B. copia dal cloud (CopiaDalCloud.jsx, già della 428); C. «Aggiungi documento» scegliendo da elenchi;
// D. «Nuova pratica» con le 10 fasi; E. cartelle del cloud non registrate; F. «Segna non conclusa» / «Riapri» con motivo.
// Casi brutti 1–17. Carica, copia, crea e segna solo chi gestisce i conti (regole bloccate nel database).
import React, { useEffect, useMemo, useState } from "react";
import { md5 } from "./md5";
import {
  preparaApertura, siApreNellaFinestra, nomeProposto, contenutoGiaPresente, dataDalNome, documentiNelProgramma,
  leggiTitolario, sottocartelleDi, creaSottocartella, nomeCartellaPulito, prossimoNumero, browserAdatto,
} from "./archivioSocieta";
import {
  CLASSE, NOME_CLASSE, COMPRAVENDITE, PREFISSO_WINDOWS, nonLetto, FASI, TIPI, BENI, FUORI_DALLE_FASI, FUORI_DALLE_PRATICHE, SPIEGA_SCELTA,
  cartellaRicordata, scegliCartella, leggiClasse, documentiDellaClasse, alberoPratiche, doveSta,
  nomePratica, creaPratica, leggiSegni, segniPerPratica, segnaPratica, controllaPrimaDiScrivere, aggiungiDocumento, copiaNelProgramma,
} from "./archivioTerreni";
import { dataIt } from "./calcoloBilanci";
import { oggiRoma } from "./dateRoma";

const S = { fondo: "#E9F1F7", bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C", azione: "#0B655C", verde: "#1E7B4F", verdeChiaro: "#E6F4EC", rosso: "#B3261E", rossoChiaro: "#FCEBEA", giallo: "#FFF8E1" };
const pulsante = (pieno, spento) => ({ background: pieno ? S.azione : "#fff", color: pieno ? "#fff" : S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 700, cursor: spento ? "not-allowed" : "pointer", opacity: spento ? 0.5 : 1 });
const dimensione = n => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const quando = t => t ? new Date(t).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const campo = { width: "100%", padding: "7px 9px", border: `1px solid ${S.bordo}`, borderRadius: 7, fontSize: 13, boxSizing: "border-box" };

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

export default function ArchivioTerreni({ gestore, onTorna, onCambiato }) {
  const [radice, setRadice] = useState(null);
  const [cloud, setCloud] = useState({ cartelle: [], file: [], illeggibili: [], sciolti: [] });
  const [documenti, setDocumenti] = useState([]);           // classe 02
  const [documentiTutti, setDocumentiTutti] = useState([]); // tutte le classi: niente doppioni (regola del 04/12 alle 11:14)
  const [titolario, setTitolario] = useState(null);
  const [segni, setSegni] = useState([]);
  const [lettura, setLettura] = useState(false);
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState("");
  const [aperta, setAperta] = useState(COMPRAVENDITE);     // cartella della classe aperta
  const [pratica, setPratica] = useState(null);             // pratica aperta
  const [fase, setFase] = useState(null);                   // fase aperta
  const [cerca, setCerca] = useState("");
  const [vista, setVista] = useState(null);
  const [aggiungi, setAggiungi] = useState(null);
  const [nuova, setNuova] = useState(null);
  const [segno, setSegno] = useState(null);
  const [registra, setRegistra] = useState(null);
  const [copiando, setCopiando] = useState(false);

  async function rileggi(h = radice) {
    setLettura(true); setErrore("");
    const [docs, tutti, tit, seg, cl] = await Promise.allSettled([documentiDellaClasse(), documentiNelProgramma(), leggiTitolario(), leggiSegni(), h ? leggiClasse(h) : Promise.resolve({ cartelle: [], file: [], illeggibili: [], sciolti: [] })]);
    const err = [];
    if (docs.status === "fulfilled") setDocumenti(docs.value); else err.push(docs.reason?.message);
    if (tutti.status === "fulfilled") setDocumentiTutti(tutti.value); else err.push(tutti.reason?.message);
    if (tit.status === "fulfilled") setTitolario(tit.value); else err.push(`Titolario: ${tit.reason?.message}`);
    if (seg.status === "fulfilled") setSegni(seg.value); else err.push(`${seg.reason?.message} (il segno «non conclusa» non si vede: forse manca lo SQL della versione 430)`);
    if (cl.status === "fulfilled") setCloud(cl.value); else { setCloud({ cartelle: [], file: [], illeggibili: [], sciolti: [] }); err.push(`Cartella del cloud non letta (${cl.reason?.message}): si vedono solo i documenti copiati nel programma. Controllare che il disco del cloud sia collegato e premere «Aggiorna».`); }
    if (err.length) setErrore(err.join(" · "));
    setLettura(false);
  }
  useEffect(() => { (async () => { const h = await cartellaRicordata(); if (h) setRadice(h); await rileggi(h); })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function scegli() {
    setErrore(""); setEsito("");
    try { const h = await scegliCartella(); setRadice(h); await rileggi(h); return h; }
    catch (e) { if (e?.name !== "AbortError") setErrore(e.message); return null; }
  }

  const righeSotto = useMemo(() => sottocartelleDi(titolario || [], CLASSE), [titolario]);
  const sotto = useMemo(() => righeSotto.map(r => r.nome_cartella), [righeSotto]);
  const cartelleRadice = useMemo(() => cloud.cartelle.filter(c => !c.includes("\\")), [cloud]);
  const nonRegistrate = useMemo(() => radice ? cartelleRadice.filter(n => !sotto.some(x => x.toUpperCase() === n.toUpperCase())) : [], [radice, cartelleRadice, sotto]);
  const mancaNelCloud = n => radice && !cartelleRadice.some(x => x.toUpperCase() === n.toUpperCase());

  // unione: file del cloud + documenti del programma (per percorso)
  const tutti = useMemo(() => {
    const m = new Map();
    for (const f of cloud.file) m.set(f.percorso.toUpperCase(), { ...f, doc: null });
    for (const d of documenti) {
      const k = d.percorso.toUpperCase(); const x = m.get(k);
      if (x) x.doc = d;
      else m.set(k, { percorso: d.percorso, sottocartella: d.sottocartella, interna: d.percorso.split("\\").slice(1, -1).join("\\"), nome: d.nome, data: d.data_documento || dataDalNome(d.nome), byte: d.byte, handle: null, doc: d, soloProgramma: !nonLetto(d.percorso, cloud.illeggibili), nonLettoDalBrowser: nonLetto(d.percorso, cloud.illeggibili) });
    }
    return [...m.values()];
  }, [cloud, documenti]);
  const albero = useMemo(() => alberoPratiche(cloud.cartelle, tutti, COMPRAVENDITE, radice ? cloud.illeggibili : []), [cloud, tutti, radice]);
  const statoSegni = useMemo(() => segniPerPratica(segni), [segni]);
  const ordina = l => [...l].sort((a, b) => (a.data ? 0 : 1) - (b.data ? 0 : 1) || String(b.data || "").localeCompare(String(a.data || "")) || a.percorso.localeCompare(b.percorso));
  const trovati = cerca.trim() ? ordina(tutti.filter(f => sotto.includes(f.sottocartella) && f.nome.toUpperCase().includes(cerca.trim().toUpperCase()))) : null;
  const praticaAperta = albero.pratiche.find(p => p.nome === pratica) || null;
  const faseAperta = praticaAperta?.fasi.find(f => f.nome === fase) || null;

  async function apri(f) {
    setErrore("");
    try {
      const { byte, tipo, nome, avviso } = await preparaApertura({ doc: f.doc, file: f, radice });
      const url = URL.createObjectURL(new Blob([byte], { type: tipo }));
      setVista({ titolo: f.percorso, url, tipo, avviso: avviso || (radice && f.nonLettoDalBrowser ? "Il file è nel cloud, ma il browser non riesce a leggerlo (vedere l'elenco in giallo): mostro la copia del programma." : "") || (radice && f.soloProgramma ? "Il file non è più in questo posto nel cloud (forse la pratica o la fase sono state rinominate): mostro la copia del programma." : ""), nome, siApre: siApreNellaFinestra(nome) });
    } catch (e) { setErrore(`«${f.nome}»: ${String(e.message).replace(/«01 SOCIETA'»/g, `«${NOME_CLASSE}»`)}`); }
  }
  function chiudiVista() { if (vista?.url) setTimeout(() => URL.revokeObjectURL(vista.url), 1000); setVista(null); }
  async function copia(f) {
    if (copiando) return;
    setErrore(""); setEsito(""); setCopiando(true);
    try {
      const impronta = md5(new Uint8Array(await (await f.handle.getFile()).arrayBuffer()));
      const gia = documentiTutti.find(d => d.impronta === impronta);   // caso brutto 3: lo stesso documento in due posti entra una volta sola
      if (gia) throw new Error(`già nel programma: stesso contenuto di ${gia.classe || "01"} › ${gia.percorso}. Non copio una seconda volta`);
      await copiaNelProgramma(f, sotto); await rileggi(); await onCambiato?.();
      setEsito(`«${f.nome}» copiato nel programma e registrato. Il file nel cloud non è stato toccato.`);
    } catch (e) { setErrore(`«${f.nome}»: ${e.message}`); }
    setCopiando(false);
  }

  const Riga = ({ f, dove }) => (
    <tr style={{ borderTop: `1px solid ${S.bordo}` }}>
      <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: f.data ? S.testo : S.grigio }}>{f.data ? dataIt(f.data) : "senza data"}</td>
      <td style={{ padding: "6px 8px", wordBreak: "break-word" }}>{f.nome}
        {f.doc && <span title="Copia identica nel programma" style={{ marginLeft: 6, fontSize: 11, color: S.verde, fontWeight: 700 }}>✔ nel programma</span>}
        {radice && f.soloProgramma && <span style={{ marginLeft: 6, fontSize: 11, color: S.rosso, fontWeight: 700 }}>non più nel cloud</span>}
        {radice && f.nonLettoDalBrowser && <span title="Il file è nel cloud ma il browser non riesce a leggerlo: si apre la copia del programma" style={{ marginLeft: 6, fontSize: 11, color: S.grigio, fontWeight: 700 }}>nel cloud, non letto dal browser</span>}
        {!f.doc && f.handle && <span style={{ marginLeft: 6, fontSize: 11, color: S.grigio }}>solo nel cloud</span>}</td>
      {dove && <td style={{ padding: "6px 8px", color: S.grigio, fontSize: 12 }}>{doveSta(f.percorso)}</td>}
      <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: S.grigio, fontSize: 12 }}>{f.byte ? dimensione(f.byte) : ""}</td>
      <td style={{ padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
        {gestore && !f.doc && f.handle && sotto.includes(f.sottocartella) && <button disabled={copiando} style={{ ...pulsante(false), marginRight: 6 }} title="Il file è solo nel cloud: il programma ne fa una copia identica e lo registra" onClick={() => copia(f)}>Copia nel programma</button>}
        <button style={pulsante(false)} onClick={() => apri(f)}>{siApreNellaFinestra(f.nome) ? "Apri" : "Scarica"}</button></td>
    </tr>
  );
  const NonLetti = ({ n }) => n > 0 ? <div style={{ fontSize: 12.5, color: "#8A5A00", background: S.giallo, borderRadius: 6, padding: "3px 8px", margin: "4px 0" }}>⚠️ più {n} {n === 1 ? "elemento" : "elementi"} nel cloud che il browser non ha letto (elenco in giallo in alto)</div> : null;
  const Tabella = ({ righe, dove, nonLetti = 0 }) => righe.length === 0 ? (nonLetti > 0 ? <NonLetti n={nonLetti} /> : <div style={{ fontSize: 13, color: S.grigio, padding: "6px 0" }}>Nessun documento{radice ? "" : " nel programma (scegliere la cartella del cloud per vedere anche quelli solo nel cloud)"}.</div>) : (<>
    <NonLetti n={nonLetti} />
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
      <thead><tr style={{ textAlign: "left", color: S.grigio, fontSize: 12 }}><th style={{ padding: "4px 8px" }}>Data</th><th style={{ padding: "4px 8px" }}>Documento</th>{dove && <th style={{ padding: "4px 8px" }}>Dove</th>}<th style={{ padding: "4px 8px" }}>Dimensione</th><th /></tr></thead>
      <tbody>{righe.map(f => <Riga key={f.percorso} f={f} dove={dove} />)}</tbody>
    </table></>
  );
  const Segno = ({ nome, piccolo }) => {
    const s = statoSegni.get(nome.toUpperCase());
    if (!s?.nonConclusa) return null;
    return <span style={{ display: "inline-block", background: S.rossoChiaro, color: S.rosso, border: `1px solid ${S.rosso}`, borderRadius: 6, padding: piccolo ? "1px 6px" : "3px 8px", fontSize: piccolo ? 11 : 12, fontWeight: 800, marginLeft: 6 }}>NON CONCLUSA dal {quando(s.ultima.fatto_il)} — {s.ultima.motivo}</span>;
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <button style={pulsante(false)} onClick={onTorna}>← Torna all'Archivio</button>
        <b style={{ fontSize: 16, flex: 1 }}>🏡 {NOME_CLASSE}</b>
        {gestore && <button style={pulsante(true)} onClick={() => { setEsito(""); setErrore(""); if (!radice) { setErrore(`Per aggiungere un documento scegliere prima la cartella «${NOME_CLASSE}».`); return; } setAggiungi({ sottocartella: aperta || COMPRAVENDITE, pratica: pratica || "", fase: fase && fase !== FUORI_DALLE_FASI ? fase : "", interna: "", file: null, data: "", titolo: "", inCorso: false, messaggio: "" }); }}>⬆️ Aggiungi documento</button>}
      </div>

      <div style={{ background: radice ? S.verdeChiaro : S.giallo, border: `1px solid ${radice ? "#B9DEC8" : "#F2D48A"}`, borderRadius: 10, padding: "8px 12px", fontSize: 13, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ flex: 1 }}>Cartella del cloud: {radice ? <b style={{ color: S.verde }}>✔ {NOME_CLASSE}</b> : <b>non scelta su questo computer</b>} {!radice && "— i documenti già copiati nel programma si aprono lo stesso."}</span>
        {browserAdatto() ? <button style={pulsante(false)} onClick={scegli}>{radice ? "Scegli di nuovo" : `Scegli «${NOME_CLASSE}»`}</button> : <span style={{ color: S.rosso }}>Questo browser non apre le cartelle del computer: usare Chrome o Edge sul computer.</span>}
        <button style={pulsante(false)} onClick={() => rileggi()} disabled={lettura}>{lettura ? "Lettura…" : "Aggiorna"}</button>
      </div>
      {!radice && browserAdatto() && <div style={{ fontSize: 12, color: S.grigio, marginTop: 4 }}>Si sceglie la cartella «{NOME_CLASSE}»: {SPIEGA_SCELTA}. Per copiare nel programma tutti i documenti che sono già nel cloud c'è «Copiare i documenti dal cloud nel programma» nella pagina dell'Archivio.</div>}
      {errore && <div role="alert" style={{ marginTop: 8, background: S.rossoChiaro, border: `1px solid ${S.rosso}`, borderRadius: 8, padding: "8px 12px", fontSize: 13, color: S.rosso }}>⚠️ {errore}</div>}
      {esito && <div role="status" style={{ marginTop: 8, background: S.verdeChiaro, border: `1px solid ${S.verde}`, borderRadius: 8, padding: "8px 12px", fontSize: 13, color: S.verde }}>✔ {esito}</div>}

      <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
        <input aria-label="Cerca" placeholder="🔍 Cerca nel nome dei documenti della classe 02" value={cerca} onChange={e => setCerca(e.target.value)} style={{ flex: 1, padding: "8px 10px", border: `1px solid ${S.bordo}`, borderRadius: 8, fontSize: 13 }} />
        {cerca && <button style={pulsante(false)} onClick={() => setCerca("")}>Pulisci</button>}
      </div>
      {trovati && <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 10, padding: "8px 12px", marginTop: 8 }}><div style={{ fontSize: 12.5, marginBottom: 4 }}>Trovati: {trovati.length}</div><Tabella righe={trovati} dove /></div>}

      {/* cartelle della classe */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10, marginTop: 12 }}>
        {sotto.map(s => {
          const l = tutti.filter(f => f.sottocartella === s); const ultima = l.map(f => f.data).filter(Boolean).sort().pop(); const sel = aperta === s;
          return (
            <button key={s} onClick={() => { setAperta(sel ? null : s); setPratica(null); setFase(null); }} style={{ textAlign: "left", padding: "10px 12px", background: sel ? "#F2FBF8" : "#fff", border: `1px solid ${sel ? S.azione : S.bordo}`, borderRadius: 10, cursor: "pointer", color: S.testo }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>📁 {s}</div>
              {mancaNelCloud(s) && <div style={{ fontSize: 12, color: S.rosso, marginTop: 2 }}>manca nel cloud</div>}
              <div style={{ fontSize: 12, color: S.grigio, marginTop: 3 }}>{s === COMPRAVENDITE ? `${albero.pratiche.length} ${albero.pratiche.length === 1 ? "pratica" : "pratiche"} · ` : ""}{l.length} {l.length === 1 ? "documento" : "documenti"}{ultima ? ` · ultimo del ${dataIt(ultima)}` : ""}</div>
            </button>
          );
        })}
        {!sotto.length && titolario && <div style={{ fontSize: 13, color: S.rosso }}>Nella classe 02 non c'è nessuna cartella registrata: va lanciato lo SQL della versione 430.</div>}
      </div>

      {radice && (cloud.illeggibili.length > 0 || cloud.sciolti.length > 0) && (
        <div style={{ background: S.giallo, border: "1px solid #F2D48A", borderRadius: 10, padding: "8px 12px", marginTop: 10, fontSize: 13 }}>
          {cloud.illeggibili.length > 0 && <><b>Il browser non ha potuto leggere {cloud.illeggibili.length} {cloud.illeggibili.length === 1 ? "elemento" : "elementi"} del cloud.</b> Non sono spariti dal cloud: qui non si vedono e non si copiano. Se il motivo è il percorso troppo lungo, accorciare sul computer il nome del file o delle cartelle e premere «Aggiorna».
            <details style={{ marginTop: 4 }}><summary style={{ cursor: "pointer" }}>Vedi l'elenco</summary>
              {cloud.illeggibili.map(x => <div key={x.percorso} style={{ marginTop: 3, wordBreak: "break-word" }}>{x.cartella ? "📁" : "📄"} {x.percorso} <span style={{ color: S.grigio }}>({(PREFISSO_WINDOWS + x.percorso).length} caratteri) — {x.motivo}</span></div>)}
            </details></>}
          {cloud.sciolti.length > 0 && <div style={{ marginTop: cloud.illeggibili.length ? 6 : 0 }}><b>File sciolti in «{NOME_CLASSE}», fuori da ogni cartella:</b> {cloud.sciolti.join(", ")}. Non si vedono qui e non si copiano: spostarli sul computer nella cartella giusta.</div>}
        </div>
      )}

      {nonRegistrate.length > 0 && (
        <div style={{ background: S.giallo, border: "1px solid #F2D48A", borderRadius: 10, padding: "8px 12px", marginTop: 10, fontSize: 13 }}>
          <b>Nel cloud ci sono cartelle non registrate nel programma</b> (create a mano su Z:): i loro file non si vedono qui e non si copiano finché non si registrano.
          {nonRegistrate.map(n => {
            const m = n.match(/^(\d{2}) (.+)$/); const atteso = prossimoNumero(sottocartelleDi(titolario, CLASSE, true));
            const pul = m ? nomeCartellaPulito(m[2]) : {}; const registrabile = gestore && m && m[1] === atteso && !pul.errore && n === `${m[1]} ${pul.nome}`;
            return <div key={n} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>📁 {n}
              {registrabile ? <button style={{ ...pulsante(false), padding: "2px 8px" }} onClick={() => setRegistra({ nome: pul.nome, nomeCloud: n, inCorso: false, messaggio: "" })}>Registra nel programma</button>
                : <span style={{ color: S.grigio }}>— {gestore ? `si registra solo se si chiama «${atteso} NOME», tutto in maiuscolo (il numero lo dà il programma): rinominarla sul computer o avvisare il Dott. Bizzarri` : "la registra chi gestisce i conti"}</span>}</div>;
          })}
        </div>
      )}

      {/* «01 COMPRAVENDITE»: pratiche → fasi → documenti */}
      {aperta === COMPRAVENDITE && (
        <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "12px 14px", marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
            <b style={{ flex: 1, fontSize: 14 }}>📂 {COMPRAVENDITE}</b>
            {gestore && <button style={pulsante(false)} onClick={() => { setEsito(""); setErrore(""); setNuova({ data: oggiRoma(), tipo: "", bene: "", controparte: "", inCorso: false, messaggio: "" }); }}>➕ Nuova pratica</button>}
            <button style={pulsante(false)} onClick={() => { setAperta(null); setPratica(null); setFase(null); }}>✕</button>
          </div>
          {albero.tuttaNonLetta && <NonLetti n={1} />}
          {albero.pratiche.length === 0 && !albero.tuttaNonLetta && <div style={{ fontSize: 13, color: S.grigio }}>Nessuna pratica{radice ? " nel cloud" : " nel programma: scegliere la cartella del cloud per vedere le pratiche"}.</div>}
          <div style={{ display: "grid", gap: 6 }}>
            {albero.pratiche.map(p => {
              const sel = pratica === p.nome;
              return (
                <button key={p.nome} onClick={() => { setPratica(sel ? null : p.nome); setFase(null); }} style={{ textAlign: "left", padding: "9px 12px", background: sel ? "#F2FBF8" : "#fff", border: `1px solid ${sel ? S.azione : S.bordo}`, borderRadius: 10, cursor: "pointer", color: S.testo, fontSize: 13 }}>
                  <b>📁 {p.nome}</b><Segno nome={p.nome} piccolo />
                  <div style={{ fontSize: 12, color: S.grigio, marginTop: 3 }}>{p.quanti} {p.quanti === 1 ? "documento" : "documenti"}{p.ultima ? ` · ultimo del ${dataIt(p.ultima)}` : ""}{p.nonLetti ? <span style={{ color: "#8A5A00", fontWeight: 700 }}> · ⚠️ più {p.nonLetti} non {p.nonLetti === 1 ? "letto" : "letti"} dal browser</span> : null}</div>
                </button>
              );
            })}
          </div>
          {albero.fuoriNonLetti > 0 && <div style={{ marginTop: 10 }}><b style={{ fontSize: 13, color: S.rosso }}>📄 {FUORI_DALLE_PRATICHE}</b><NonLetti n={albero.fuoriNonLetti} /></div>}
          {albero.fuori.length > 0 && <div style={{ marginTop: 10 }}><b style={{ fontSize: 13, color: S.rosso }}>📄 {FUORI_DALLE_PRATICHE} ({albero.fuori.length}): da spostare sul cloud dentro la pratica giusta</b><Tabella righe={ordina(albero.fuori)} /></div>}
        </div>
      )}

      {aperta === COMPRAVENDITE && praticaAperta && (() => {
        const s = statoSegni.get(praticaAperta.nome.toUpperCase());
        return (
          <div style={{ background: "#fff", border: `1px solid ${S.azione}`, borderRadius: 12, padding: "12px 14px", marginTop: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <b style={{ flex: 1, fontSize: 14, wordBreak: "break-word" }}>📂 {praticaAperta.nome}</b>
              {gestore && !s?.nonConclusa && <button style={pulsante(false)} onClick={() => setSegno({ azione: "non conclusa", pratica: praticaAperta.nome, motivo: "", inCorso: false, messaggio: "" })}>Segna non conclusa</button>}
              {gestore && s?.nonConclusa && <button style={pulsante(false)} onClick={() => setSegno({ azione: "riaperta", pratica: praticaAperta.nome, motivo: "", inCorso: false, messaggio: "" })}>Riapri</button>}
              <button style={pulsante(false)} onClick={() => { setPratica(null); setFase(null); }}>✕</button>
            </div>
            {s?.nonConclusa && <div style={{ marginTop: 6, background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px", fontSize: 13 }}><b>NON CONCLUSA</b> dal {quando(s.ultima.fatto_il)}{s.ultima.fatto_da_nome ? `, segnata da ${s.ultima.fatto_da_nome}` : ""}. Motivo: {s.ultima.motivo}</div>}
            {s && s.storia.length > (s.nonConclusa ? 1 : 0) && <div style={{ marginTop: 6, fontSize: 12, color: S.grigio }}>Storia dei segni: {s.storia.map(x => `${quando(x.fatto_il)} ${x.azione === "non conclusa" ? "segnata non conclusa" : "riaperta"}${x.fatto_da_nome ? ` da ${x.fatto_da_nome}` : ""} («${x.motivo}»)`).join(" · ")}</div>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8, marginTop: 10 }}>
              {praticaAperta.fasi.map(f => {
                const vuota = f.righe.length === 0 && !f.nonLetti; const sel = fase === f.nome; const fuori = f.nome === FUORI_DALLE_FASI;
                const ultima = f.righe.map(r => r.data).filter(Boolean).sort().pop();
                return (
                  <button key={f.nome} onClick={() => setFase(sel ? null : f.nome)} style={{ textAlign: "left", padding: "8px 10px", background: sel ? "#F2FBF8" : vuota ? "#F4F6F8" : "#fff", border: `1px solid ${sel ? S.azione : fuori ? S.rosso : S.bordo}`, borderRadius: 10, cursor: "pointer", color: vuota ? S.grigio : S.testo, fontSize: 12.5 }}>
                    <div style={{ fontWeight: 700 }}>{fuori ? "📄" : "📁"} {f.nome}{!f.standard && !fuori ? " (cartella diversa dalle 10 fasi)" : ""}</div>
                    <div style={{ marginTop: 2 }}>{vuota ? "nessun documento" : `${f.righe.length} ${f.righe.length === 1 ? "documento" : "documenti"}${ultima ? ` · ultimo del ${dataIt(ultima)}` : ""}`}</div>
                    {f.nonLetti > 0 && <div style={{ marginTop: 2, color: "#8A5A00", fontWeight: 700 }}>⚠️ più {f.nonLetti} non {f.nonLetti === 1 ? "letto" : "letti"} dal browser</div>}
                    {fuori && <div style={{ color: S.rosso, marginTop: 2 }}>file messi nella pratica fuori dalle fasi: da spostare sul cloud nella fase giusta</div>}
                  </button>
                );
              })}
            </div>
            {faseAperta && (
              <div style={{ marginTop: 10, borderTop: `1px solid ${S.bordo}`, paddingTop: 8 }}>
                <b style={{ fontSize: 13.5 }}>📂 {faseAperta.nome}</b>
                <Tabella righe={ordina(faseAperta.righe.filter(r => !posizioneInterna(r)))} nonLetti={faseAperta.nonLettiFuoriGruppi} />
                {faseAperta.gruppiElenco.map(g => (
                  <div key={g.nome} style={{ marginTop: 8, paddingLeft: 10, borderLeft: `3px solid ${S.bordo}` }}>
                    <b style={{ fontSize: 13 }}>📁 {g.nome}</b>
                    <Tabella righe={ordina(g.righe)} nonLetti={g.nonLetti} />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* le altre cartelle della classe 02 (registrate dopo «01 COMPRAVENDITE»): elenco dei documenti */}
      {aperta && aperta !== COMPRAVENDITE && (
        <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, padding: "12px 14px", marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}><b style={{ flex: 1, fontSize: 14 }}>📂 {aperta}</b><button style={pulsante(false)} onClick={() => setAperta(null)}>✕</button></div>
          <Tabella righe={ordina(tutti.filter(f => f.sottocartella === aperta))} dove />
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

      {segno && <FinestraSegno stato={segno} setStato={setSegno} onFatto={async msg => { setSegno(null); await rileggi(); setEsito(msg); }} />}
      {nuova && <FinestraNuovaPratica stato={nuova} setStato={setNuova} radice={radice} scegli={scegli}
        onFatto={async (msg, nome) => { setNuova(null); await rileggi(); setEsito(msg); setAperta(COMPRAVENDITE); setPratica(nome); setFase(null); }} />}
      {registra && <FinestraRegistra stato={registra} setStato={setRegistra} onFatto={async (msg, attenzione) => { setRegistra(null); await rileggi(); if (attenzione) setErrore(msg); else setEsito(msg); onCambiato?.(); }} />}
      {aggiungi && <ModuloAggiungi stato={aggiungi} setStato={setAggiungi} albero={albero} cartelle={cloud.cartelle} elenco={tutti} documenti={documentiTutti} radice={radice} sotto={sotto} onRileggi={() => rileggi()}
        onFatto={async (percorso) => { setAggiungi(null); setEsito(`Documento scritto nel cloud, copiato nel programma e registrato: ${percorso}`); await rileggi(); onCambiato?.(); }} />}
    </div>
  );
}

const posizioneInterna = r => String(r.percorso).split("\\").length > 4;   // sotto, pratica, fase, nome = 4 parti; con una cartella interna sono di più

// «Segna non conclusa» / «Riapri» (giro F): motivo obbligatorio, «Conferma» spento senza motivo; il resto lo controlla il database
function FinestraSegno({ stato, setStato, onFatto }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const pulito = String(s.motivo || "").replace(/[\u00A0\u00AD\u2007\u202F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g, " ").replace(/\s+/g, " ").trim();
  const vuoto = !pulito;
  async function conferma() {
    if (vuoto || s.inCorso) return;
    set({ inCorso: true, messaggio: "" });
    try {
      await segnaPratica(s.pratica, s.azione, pulito);
      await onFatto(s.azione === "non conclusa" ? `Pratica «${s.pratica}» segnata NON CONCLUSA. Il nome della cartella nel cloud non cambia.` : `Pratica «${s.pratica}» riaperta. Nel programma restano scritti il segno e la riapertura.`);
    } catch (e) { set({ inCorso: false, messaggio: e.message }); }
  }
  return (
    <Finestra titolo={s.azione === "non conclusa" ? `Segna non conclusa «${s.pratica}»` : `Riapri «${s.pratica}»`} onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        <div>{s.azione === "non conclusa" ? "La pratica porterà la scritta rossa «NON CONCLUSA» con la data, il motivo e chi l'ha segnata. Il nome della cartella nel cloud non cambia; tutti i documenti si aprono come prima." : "La scritta rossa sparisce. Nel programma restano scritti le due date e i due motivi: non si cancella niente."}</div>
        <label>Motivo (obbligatorio)<textarea aria-label="Motivo" rows={3} maxLength={500} style={campo} value={s.motivo} placeholder={s.azione === "non conclusa" ? "es. preliminare non eseguito, contenzioso con ONCR" : "es. la trattativa è ripresa"} onChange={e => set({ motivo: e.target.value, messaggio: "" })} /></label>
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true, vuoto)} disabled={vuoto || s.inCorso} onClick={conferma}>{s.inCorso ? "In corso…" : "Conferma"}</button>
        </div>
      </div>
    </Finestra>
  );
}

// «Nuova pratica» (giro D): data di apertura, acquisto o vendita, bene da elenco, controparte; il nome si vede mentre si scrive
function FinestraNuovaPratica({ stato, setStato, radice, scegli, onFatto }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const r = nomePratica(s);
  const pronto = s.tipo && s.bene && s.controparte.trim() && s.data;
  async function crea() {
    if (!pronto || s.inCorso) return;
    if (r.errore) return set({ messaggio: r.errore });
    set({ inCorso: true, messaggio: "" });
    try {
      const h = radice || await scegli();
      if (!h) return set({ inCorso: false, messaggio: "Cartella del cloud non scelta: non ho creato niente." });
      const x = await creaPratica(h, r.nome);
      await onFatto(x.completata ? `La pratica «${r.nome}» c'era già ma era incompleta: ho creato le ${x.create} fasi che mancavano. Ora ha tutte le 10 fasi.` : `Pratica creata: «${r.nome}», con 10 fasi.`, r.nome);
    } catch (e) { if (e?.name === "AbortError") return set({ inCorso: false }); set({ inCorso: false, messaggio: e.message }); }
  }
  const scelta = (v, valore, testo) => <button key={valore} type="button" onClick={() => set({ [v]: valore, messaggio: "" })} style={{ ...pulsante(s[v] === valore), marginRight: 6 }}>{testo}</button>;
  return (
    <Finestra titolo="➕ Nuova pratica in 01 COMPRAVENDITE" onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        <label>Data di apertura<input aria-label="Data di apertura" type="date" style={campo} value={s.data} max={oggiRoma()} onChange={e => set({ data: e.target.value, messaggio: "" })} /></label>
        <div>Acquisto o vendita<div style={{ marginTop: 4 }}>{TIPI.map(t => scelta("tipo", t, t === "ACQUISTO" ? "Acquisto" : "Vendita"))}</div></div>
        <label>Bene<select aria-label="Bene" style={campo} value={s.bene} onChange={e => set({ bene: e.target.value, messaggio: "" })}><option value="">— scegliere —</option>{BENI.map(b => <option key={b} value={b}>{b}</option>)}</select></label>
        <label>Controparte<input aria-label="Controparte" style={campo} value={s.controparte} placeholder="es. ROSSI" onChange={e => set({ controparte: e.target.value, messaggio: "" })} /></label>
        <div>Nome della cartella: <b>{pronto && !r.errore ? r.nome : "—"}</b></div>
        {pronto && r.errore && <div style={{ color: S.rosso }}>{r.errore}</div>}
        <div style={{ background: S.giallo, borderRadius: 8, padding: "6px 10px" }}>⚠️ Il nome non si potrà più cambiare. Il programma crea nel cloud la cartella della pratica con le 10 fasi ({FASI[0]} … {FASI[9]}).</div>
        {!radice && <div style={{ fontSize: 12, color: S.grigio }}>Il programma chiederà di scegliere la cartella «{NOME_CLASSE}» (oppure «00.ARCHIVIO DOCUMENTI AZIENDALI»): {SPIEGA_SCELTA}.</div>}
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true, !pronto || !!r.errore)} disabled={!pronto || !!r.errore || s.inCorso} onClick={crea}>{s.inCorso ? "Creazione in corso…" : "Crea la pratica"}</button>
        </div>
      </div>
    </Finestra>
  );
}

// giro E: una cartella creata a mano nel cloud, con il nome giusto, si registra nella classe 02
function FinestraRegistra({ stato, setStato, onFatto }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  async function esegui() {
    set({ inCorso: true, messaggio: "" });
    try {
      const r = await creaSottocartella(CLASSE, s.nome);
      if (r.nome_cartella.toUpperCase() !== s.nomeCloud.toUpperCase()) return onFatto(`Registrata come «${r.nome_cartella}», ma nel cloud si chiama «${s.nomeCloud}»: va rinominata sul computer, oppure avvisare il Dott. Bizzarri.`, true);
      await onFatto(`Cartella «${r.nome_cartella}» registrata nella classe 02. I suoi file si copiano con «Copia nel programma» o con «Copiare i documenti dal cloud».`, false);
    } catch (e) { set({ inCorso: false, messaggio: e.message }); }
  }
  return (
    <Finestra titolo="Registra nel programma una cartella del cloud" onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        <div>Cartella del cloud: <b>{s.nomeCloud}</b>. Si registra nella classe {NOME_CLASSE}.</div>
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true)} disabled={s.inCorso} onClick={esegui}>{s.inCorso ? "In corso…" : "Registra"}</button>
        </div>
      </div>
    </Finestra>
  );
}

// giro C: «Aggiungi documento». Si sceglie da elenchi (cartella, pratica, fase, cartella interna): niente scritto a mano tranne data e titolo.
function ModuloAggiungi({ stato, setStato, albero, cartelle, elenco, documenti, radice, sotto, onFatto, onRileggi }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const comp = s.sottocartella === COMPRAVENDITE;
  const pratiche = albero.pratiche.map(p => p.nome);
  // cartelle interne che esistono davvero nel cloud dentro la fase scelta (anche vuote)
  const interne = useMemo(() => {
    const base = comp ? [COMPRAVENDITE, s.pratica, s.fase].join("\\") + "\\" : s.sottocartella + "\\";
    if ((comp && (!s.pratica || !s.fase)) || !s.sottocartella) return [];
    return cartelle.filter(c => c.startsWith(base)).map(c => c.slice(base.length)).sort();
  }, [cartelle, comp, s.sottocartella, s.pratica, s.fase]);
  const nome = s.file && s.titolo.trim() ? nomeProposto(s.data, s.titolo, s.file.name) : "";
  const cartelleDi = () => [...(comp ? [s.pratica, s.fase] : []), ...String(s.interna || "").split("\\").filter(Boolean)];
  async function scrivi() {
    set({ messaggio: "" });
    if (!s.sottocartella) return set({ messaggio: "Scegliere la cartella." });
    if (comp && !s.pratica) return set({ messaggio: "Scegliere la pratica." });
    if (comp && !s.fase) return set({ messaggio: "Scegliere la fase." });
    if (!s.file) return set({ messaggio: "Scegliere il file." });
    if (!s.titolo.trim()) return set({ messaggio: "Scrivere il titolo." });
    if (!nome) return set({ messaggio: "Il titolo ha solo caratteri che Windows non accetta nei nomi dei file: scriverlo con lettere e numeri." });
    if (s.data && s.data > oggiRoma()) return set({ messaggio: "La data del documento è nel futuro." });
    set({ inCorso: true });
    try {
      const byte = new Uint8Array(await s.file.arrayBuffer());
      const no = controllaPrimaDiScrivere({ sottocartella: s.sottocartella, cartelle: cartelleDi(), nome, byte, elenco, sottocartelle: sotto });
      if (no) throw new Error(no);
      const gia = await contenutoGiaPresente(md5(byte), byte.length, elenco, documenti);
      if (gia) throw new Error(`c'è già: ${gia}. Non scrivo niente.`);
      const r = await aggiungiDocumento(radice, { sottocartella: s.sottocartella, cartelle: cartelleDi(), nome, titolo: s.titolo.trim(), data: s.data || null, byte });
      await onFatto(r.percorso);
    } catch (e) {
      set({ inCorso: false, messaggio: e.message });
      if (/^scritto nel cloud/.test(e.message)) await onRileggi();
    }
  }
  return (
    <Finestra titolo={`⬆️ Aggiungi documento alla classe ${NOME_CLASSE}`} onChiudi={() => !s.inCorso && setStato(null)}>
      <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
        {sotto.length > 1 && <label>Cartella<select aria-label="Cartella" style={campo} value={s.sottocartella} onChange={e => set({ sottocartella: e.target.value, pratica: "", fase: "", interna: "" })}><option value="">— scegliere —</option>{sotto.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}
        {comp && <label>Pratica<select aria-label="Pratica" style={campo} value={s.pratica} onChange={e => set({ pratica: e.target.value, interna: "" })}><option value="">— scegliere —</option>{pratiche.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}
        {comp && <label>Fase<select aria-label="Fase" style={campo} value={s.fase} onChange={e => set({ fase: e.target.value, interna: "" })}><option value="">— scegliere —</option>{FASI.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}
        {interne.length > 0 && <label>Cartella interna<select aria-label="Cartella interna" style={campo} value={s.interna} onChange={e => set({ interna: e.target.value })}><option value="">nessuna</option>{interne.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}
        <label>File<input aria-label="File" type="file" style={campo} onChange={e => { const f = e.target.files?.[0] || null; set({ file: f, data: s.data || (f && dataDalNome(f.name)) || "" }); }} /></label>
        <label>Data del documento<input aria-label="Data del documento" type="date" style={campo} value={s.data} max={oggiRoma()} onChange={e => set({ data: e.target.value })} /></label>
        <label>Titolo<input aria-label="Titolo" style={campo} value={s.titolo} placeholder="es. NOTA DI TRASCRIZIONE" onChange={e => set({ titolo: e.target.value })} /></label>
        <div style={{ wordBreak: "break-word" }}>Percorso nel cloud: <b>{nome ? [s.sottocartella, ...cartelleDi(), nome].join("\\") : "—"}</b></div>
        {s.messaggio && <div role="alert" style={{ background: S.rossoChiaro, border: `1px solid ${S.rosso}`, color: S.rosso, borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ fontSize: 12, color: S.grigio }}>Il programma scrive il file nel cloud, lo rilegge e controlla che sia identico; poi salva la copia nel programma e la registra. Non sovrascrive mai un file che c'è già e non crea cartelle.</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={pulsante(false)} disabled={s.inCorso} onClick={() => setStato(null)}>Annulla</button>
          <button style={pulsante(true)} disabled={s.inCorso} onClick={scrivi}>{s.inCorso ? "Scrittura in corso…" : "Scrivi"}</button>
        </div>
      </div>
    </Finestra>
  );
}
