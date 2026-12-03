// Versione 417 (03/12/2026): nella pagina «Modelli 4 → Elenco dei Modelli 4»
// - l'ultimo giro del postino di Google (ora, PDF mandati, PDF rifiutati);
// - «☁️ Copia nel cloud (N)»: copia i PDF del programma in «MODELLI 4\<anno di uscita>\» con il nome del LEGGIMI;
// - «📥 Carica da MODELLI 4 DA SMISTARE»: carica i modelli 4 arrivati fuori dal postino.
// Giro della persona e casi brutti approvati dal Dott. Bizzarri il 03/12/2026 alle 13:13 (claude/modelli4_giro_417_03_12.md).
import { useState, useEffect } from "react";
import { C } from "./style";
import { supabase } from "./supabase";
import { fetchAllPages } from "./parsingUtils";
import { md5 } from "./md5";
import {
  CARTELLA_DA_SMISTARE, scegliCartellaModelli4, scriviNelCloud, scaricaDallArchivio, nomeCloud, annoDi,
  percorsoTroppoLungo, trova, leggiPdf, leggiStatoPostino,
} from "./modelli4Cloud";

const oraIt = iso => (iso ? new Date(iso).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const dataIt = iso => { if (!iso) return "—"; const [a, m, g] = String(iso).slice(0, 10).split("-"); return `${g}/${m}/${a}`; };
const btn = (colore, disabled) => ({ background: disabled ? "#bbb" : colore, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: disabled ? "default" : "pointer" });
const riquadro = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 14 };
const errTesto = e => e?.message || String(e);


// la regola vera è nel database; qui si chiede prima di scrivere nel cloud, così chi non ha il permesso non scrive file a metà
async function controllaPermesso() {
  const { data, error } = await supabase.rpc("modelli4_puo_scrivere");
  if (error) throw new Error(`permesso non controllabile: ${error.message}`);
  if (!data) throw new Error("Non ha il permesso di scrivere i Modelli 4 (serve la cartella «Modelli 4» del programma): non ho scritto niente.");
}

// ── Ultimo giro del postino ──────────────────────────────────────────────────────────────────────────
export function UltimoGiroPostino() {
  const [s, setS] = useState(null);
  useEffect(() => { leggiStatoPostino().then(setS); }, []);
  if (!s) return null;
  const stile = { fontSize: 12.5, padding: "8px 12px", borderRadius: 8, marginBottom: 12, border: "1px solid" };
  if (s.errore) return <div style={{ ...stile, background: "#FFF4D6", borderColor: "#D4A017", color: "#6B5200" }}>⚠️ Non riesco a controllare il postino dei modelli 4: {s.errore}</div>;
  if (s.maiArrivato) return <div style={{ ...stile, background: "#FFF4D6", borderColor: "#D4A017", color: "#6B5200" }}>📮 Il postino dei modelli 4 non ha ancora lasciato il segno.</div>;
  const g = s.ultimoGiro;
  return (
    <div style={{ ...stile, background: s.fermo ? "#FBE1DE" : "#EEF6EE", borderColor: s.fermo ? "#C0392B" : "#7FB77E", color: s.fermo ? "#8B1E14" : "#2F5E2E" }}>
      📮 Ultimo giro del postino: <b>{oraIt(g.ricevuto_il)}</b> · PDF mandati {g.pdf_mandati} · PDF rifiutati {g.pdf_rifiutati}
      {s.fermo ? ` · ⚠️ nessun giro da più di 2 ore` : ""}
    </div>
  );
}

// ── Copia nel cloud ──────────────────────────────────────────────────────────────────────────────────
export function CopiaNelCloud({ onChiudi, onFatto, onOccupato }) {
  const [radice, setRadice] = useState(null);
  const [piano, setPiano] = useState(null);       // { righe: [...], perAnno }
  const [stato, setStato] = useState("scelta");    // scelta | piano | copia | fine
  const [msg, setMsg] = useState(null);
  const [avanz, setAvanz] = useState({ fatti: 0, tot: 0 });
  const [esiti, setEsiti] = useState([]);

  async function scegli() {
    setMsg(null);
    try {
      await controllaPermesso();
      const h = await scegliCartellaModelli4(); if (!h) return;
      setRadice(h);
      const { data: docs, error } = await fetchAllPages((da, a) => supabase.from("modelli4_documenti")
        .select("id, numero_documento, codice_controllo, data_uscita, specie, file_percorso").not("file_percorso", "is", null).order("id").range(da, a));
      if (error) throw new Error(error.message);
      const { data: copie, error: e2 } = await fetchAllPages((da, a) => supabase.from("modelli4_copie_cloud").select("documento_id").range(da, a));
      if (e2) throw new Error(e2.message);
      const copiati = new Set((copie || []).map(c => c.documento_id));
      const righe = [];
      for (const d of docs || []) {
        if (copiati.has(d.id)) continue;
        const nome = nomeCloud(d), anno = annoDi(d);
        let problema = null;
        if (!nome || !anno) problema = "senza data di uscita: non ha la cartella dell'anno";
        else if (percorsoTroppoLungo(anno, nome)) problema = "percorso oltre i 260 caratteri";
        let gia = false;
        if (!problema) {
          try { const dir = await h.getDirectoryHandle(anno); gia = !!(await trova(dir, nome)); } catch { gia = false; }
        }
        righe.push({ d, nome, anno, problema, gia });
      }
      const perAnno = {};
      for (const r of righe.filter(x => !x.problema)) {
        perAnno[r.anno] = perAnno[r.anno] || { n: 0, cartella: false, gia: 0 };
        perAnno[r.anno].n++; if (r.gia) perAnno[r.anno].gia++;
      }
      for (const a of Object.keys(perAnno)) { try { await h.getDirectoryHandle(a); perAnno[a].cartella = true; } catch { perAnno[a].cartella = false; } }
      setPiano({ righe, perAnno }); setStato("piano");
    } catch (e) { setMsg(errTesto(e)); }
  }

  async function copia() {
    const daFare = piano.righe.filter(r => !r.problema);
    setStato("copia"); setAvanz({ fatti: 0, tot: daFare.length }); onOccupato && onOccupato(true);
    const out = [];
    for (const r of daFare) {
      try {
        // ricontrollo indipendente (difetto 9): un'altra persona può averlo copiato dopo il piano
        const { data: giaSegnata, error: eG } = await supabase.from("modelli4_copie_cloud").select("documento_id").eq("documento_id", r.d.id).maybeSingle();
        if (eG) throw new Error(`controllo delle copie non riuscito: ${eG.message}`);
        if (giaSegnata) { out.push({ r, esito: "già presente" }); setAvanz(a => ({ ...a, fatti: a.fatti + 1 })); continue; }
        const byte = await scaricaDallArchivio(r.d.file_percorso);
        const w = await scriviNelCloud(radice, r.anno, r.nome, byte, r.d.id);
        const { error } = await supabase.rpc("modelli4_segna_copia_cloud", { p_documento_id: r.d.id, p_impronta: w.md5, p_nome_file: r.nome });
        if (error) throw new Error(`file scritto ma non segnato nel database: ${error.message}`);
        out.push({ r, esito: w.esito === "scritto" ? "copiato" : "già presente" });
      } catch (e) { out.push({ r, esito: "non riuscito", motivo: errTesto(e) }); }
      setAvanz(a => ({ ...a, fatti: a.fatti + 1 }));
    }
    for (const r of piano.righe.filter(x => x.problema)) out.push({ r, esito: "non riuscito", motivo: r.problema });
    setEsiti(out); setStato("fine"); onOccupato && onOccupato(false); onFatto && onFatto();
  }

  const conta = k => esiti.filter(e => e.esito === k).length;
  const daFare = piano ? piano.righe.filter(r => !r.problema).length : 0;
  return (
    <div style={riquadro}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b style={{ color: C.primary }}>☁️ Copia nel cloud dei PDF dei modelli 4</b>
        {stato !== "copia" && <button onClick={onChiudi} style={{ ...btn("#777"), padding: "4px 10px" }}>Chiudi</button>}
      </div>
      {stato === "scelta" && <>
        <p style={{ fontSize: 13, margin: "8px 0" }}>Scelga la cartella <b>MODELLI 4</b> dentro <b>00.DATI PROGRAMMA CONTABILITA' INDUSTRIALE</b>. Il browser chiederà il permesso di modificarla: «Consenti». Prima di scrivere il programma mostra il piano.</p>
        <button onClick={scegli} style={btn(C.primary)}>Scegli la cartella MODELLI 4</button>
      </>}
      {stato === "piano" && <>
        <ul style={{ fontSize: 13, margin: "8px 0" }}>
          {Object.entries(piano.perAnno).sort().map(([a, x]) => <li key={a}>{a}: {x.n} file{x.cartella ? "" : " (cartella da creare)"}{x.gia ? ` · ${x.gia} già nel cloud con lo stesso nome: si controlla l'impronta, non si riscrivono` : ""}</li>)}
          {piano.righe.filter(r => r.problema).map(r => <li key={r.d.id} style={{ color: C.red }}>{r.d.numero_documento}: non si copia, {r.problema}</li>)}
          {!piano.righe.length && <li>Niente da copiare: tutti i PDF sono già nel cloud.</li>}
        </ul>
        <button onClick={copia} disabled={!daFare} style={btn(C.green, !daFare)}>Copia {daFare} file</button>
      </>}
      {stato === "copia" && <p style={{ fontSize: 13 }}>Copia in corso: <b>{avanz.fatti} di {avanz.tot}</b>. Non chiuda la pagina.</p>}
      {stato === "fine" && <>
        <p style={{ fontSize: 13, fontWeight: 700 }}>{conta("copiato")} copiati, {conta("già presente")} già presenti, {conta("non riuscito")} non riusciti.</p>
        {esiti.filter(e => e.esito === "non riuscito").map(e => <div key={e.r.d.id} style={{ fontSize: 12, color: C.red }}>{e.r.d.numero_documento} ({e.r.nome || "senza nome"}): {e.motivo}</div>)}
      </>}
      {msg && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>⚠️ {msg}</div>}
    </div>
  );
}

// ── Carica da «MODELLI 4 DA SMISTARE» ────────────────────────────────────────────────────────────────
async function documentoPerNumero(numero, codice) {
  const { data, error } = await supabase.from("modelli4_documenti").select("id, numero_documento, codice_controllo, data_uscita, specie, file_percorso")
    .eq("numero_documento", numero).eq("codice_controllo", codice || "").maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// il PDF va alla funzione del server «modelli4-ricevi» (la stessa del postino) con il gettone di chi è entrato
function inBase64(byte) {
  let s = ""; const pezzo = 0x8000;
  for (let i = 0; i < byte.length; i += pezzo) s += String.fromCharCode.apply(null, byte.subarray(i, i + pezzo));
  return btoa(s);
}
async function caricaSulServer(nome, byte) {
  const { data, error } = await supabase.functions.invoke("modelli4-ricevi", { body: { tipo: "a_mano", file_nome: nome, pdf_base64: inBase64(byte) } });
  if (error) {
    let testo = error.message;
    try { const j = await error.context.json(); if (j?.errore) testo = j.errore; } catch { /* resta il messaggio */ }
    throw new Error(`carico non riuscito sul server: ${testo}`);
  }
  if (!data?.esito) throw new Error("carico non riuscito: nessuna risposta dal server");
  return data;
}

export function CaricaDaSmistare({ onChiudi, onFatto, onOccupato }) {
  const [radice, setRadice] = useState(null);
  const [righe, setRighe] = useState(null);
  const [stato, setStato] = useState("scelta");   // scelta | lettura | elenco | carico | fine
  const [msg, setMsg] = useState(null);

  async function scegli() {
    setMsg(null);
    try {
      await controllaPermesso();
      const h = await scegliCartellaModelli4(); if (!h) return;
      setRadice(h); setStato("lettura");
      const dir = (await trova(h, CARTELLA_DA_SMISTARE)).handle;
      const out = [];
      for await (const [nome, fh] of dir.entries()) {
        if (fh.kind !== "file" || !/\.pdf$/i.test(nome) || /^PROVV M4 /i.test(nome)) continue;
        // ricontrollo indipendente (difetto 7): un file bloccato o non ancora scaricato dal cloud non ferma gli altri
        let byte;
        try { byte = new Uint8Array(await (await fh.getFile()).arrayBuffer()); }
        catch (e) { out.push({ nome, esito: "non letto", motivo: `file aperto, bloccato o in sincronizzazione (${errTesto(e)}): resta qui, riprovare più tardi` }); continue; }
        // versione 417: oltre 10 MB il server non lo accetta (un modello 4 vero pesa circa 130 KB): resta qui
        if (byte.length > 10 * 1024 * 1024) { out.push({ nome, esito: "non letto", motivo: "file troppo grande (oltre 10 MB): non è un modello 4 normale, resta qui" }); continue; }
        const imp = md5(byte);
        const letto = await leggiPdf(byte);
        const r = { nome, byte, imp, letto, esito: null, motivo: null };
        try {
        if (!letto) { r.esito = "non letto"; r.motivo = "non letto come modello 4 (forse una scansione senza testo o un altro documento): resta qui"; }
        else if (letto.nonIntero) { r.esito = "non letto"; r.motivo = `${letto.nonIntero}: resta qui`; }
        else if (!letto.documento.data_uscita) { r.esito = "non letto"; r.motivo = "data di uscita mancante nel PDF: senza anno non si carica, resta qui"; }
        else {
          const d = letto.documento;
          const gia = await documentoPerNumero(d.numero_documento, d.codice_controllo);
          if (gia) {
            let uguale = false;
            if (gia.file_percorso) { try { uguale = md5(await scaricaDallArchivio(gia.file_percorso)) === imp; } catch { uguale = false; } }
            r.gia = gia;
            r.esito = uguale ? "doppione" : "altro file";
            r.motivo = uguale ? `già nel programma, stesso file (documento ${gia.numero_documento})` : "già nel programma con un altro file: confrontarli a mano, resta qui";
          } else r.esito = "nuovo";
        }
        } catch (e) { r.esito = "non letto"; r.motivo = `controllo non riuscito (${errTesto(e)}): resta qui`; }
        out.push(r);
      }
      out.sort((a, b) => a.nome.localeCompare(b.nome));
      setRighe(out); setStato("elenco");
    } catch (e) { setMsg(errTesto(e)); setStato("scelta"); }
  }

  // toglie il file da DA SMISTARE solo se è ancora quello letto (stessa impronta)
  async function togli(nome, imp) {
    const dir = (await trova(radice, CARTELLA_DA_SMISTARE)).handle;
    const f = await trova(dir, nome); if (!f) return;
    const ora = md5(new Uint8Array(await (await f.handle.getFile()).arrayBuffer()));
    if (ora !== imp) throw new Error("il file è cambiato dopo la lettura: non l'ho tolto");
    await dir.removeEntry(f.nome);
  }

  // copia nel cloud un documento già nel programma (se non è già segnato) e restituisce l'esito
  async function assicuraCopia(doc, byte) {
    const nome = nomeCloud(doc), anno = annoDi(doc);
    const w = await scriviNelCloud(radice, anno, nome, byte, doc.id);
    const { error } = await supabase.rpc("modelli4_segna_copia_cloud", { p_documento_id: doc.id, p_impronta: w.md5, p_nome_file: nome });
    if (error) throw new Error(`file scritto in ${anno} ma non segnato nel database: ${error.message}`);
    return `${anno}\\${nome}`;
  }

  async function carica() {
    setStato("carico"); onOccupato && onOccupato(true);
    const nuove = [...righe];
    for (const r of nuove) {
      if (r.esito !== "nuovo" && r.esito !== "doppione") continue;
      try {
        const d = r.letto.documento;
        // se nel frattempo è entrato (altra persona, postino): si ricontrolla prima di caricare
        let doc = await documentoPerNumero(d.numero_documento, d.codice_controllo);
        if (r.esito === "nuovo" && !doc) {
          // ricontrollo indipendente (difetti 1, 2, 3): il carico lo fa la funzione del server, come il postino. Il server
          // controlla chi è e il suo permesso, rilegge il PDF con la stessa lettura del postino, lo salva nell'archivio e
          // scrive documento e capi presi dal PDF, non dal browser.
          const ris = await caricaSulServer(r.nome, r.byte);
          if (ris.esito === "non letto") { r.esito = "non letto"; r.motivo = `il server non lo carica: ${ris.motivo || "non letto come modello 4"}; resta qui`; continue; }
          if (ris.esito === "altro file") { r.esito = "altro file"; r.motivo = "già nel programma con un altro file: confrontarli a mano, resta qui"; continue; }
          if (ris.impronta !== r.imp) throw new Error("il server ha ricevuto un file diverso da quello della cartella");
          r.caricato = ris.esito === "caricato";
          doc = await documentoPerNumero(ris.numero_documento, ris.codice_controllo);
        }
        if (!doc?.file_percorso) throw new Error("il documento è nel programma senza PDF: confrontarlo a mano");
        const archivio = await scaricaDallArchivio(doc.file_percorso);
        if (md5(archivio) !== r.imp) { r.esito = "altro file"; r.motivo = "già nel programma con un altro file: confrontarli a mano, resta qui"; continue; }
        const dove = await assicuraCopia(doc, archivio);
        await togli(r.nome, r.imp);
        r.esito = r.caricato ? "caricato" : "doppione tolto";
        r.motivo = r.caricato ? `caricato e copiato in ${dove}` : `era già nel programma: copia in ${dove} controllata, tolto da DA SMISTARE`;
      } catch (e) {
        r.esito = "errore";
        r.motivo = r.caricato
          ? `il documento è entrato nel programma, ma la copia nel cloud non è riuscita (${errTesto(e)}): resta in DA SMISTARE, ripremere il tasto per finire`
          : `resta in DA SMISTARE: ${errTesto(e)}`;
      }
      setRighe([...nuove]);
    }
    setRighe([...nuove]); setStato("fine"); onOccupato && onOccupato(false); onFatto && onFatto();
  }

  const nNuovi = righe ? righe.filter(r => r.esito === "nuovo").length : 0;
  const nDoppioni = righe ? righe.filter(r => r.esito === "doppione").length : 0;
  const colore = e => ({ nuovo: C.green, caricato: C.green, "doppione tolto": C.green, doppione: C.primary }[e] || C.red);
  return (
    <div style={riquadro}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b style={{ color: C.primary }}>📥 Carica i modelli 4 da «MODELLI 4 DA SMISTARE»</b>
        {stato !== "carico" && stato !== "lettura" && <button onClick={onChiudi} style={{ ...btn("#777"), padding: "4px 10px" }}>Chiudi</button>}
      </div>
      {stato === "scelta" && <>
        <p style={{ fontSize: 13, margin: "8px 0" }}>Per un modello 4 che non è arrivato con il postino: lo si salva in <b>MODELLI 4\MODELLI 4 DA SMISTARE</b> sul cloud, con qualunque nome. Poi scelga la cartella <b>MODELLI 4</b> (non «MODELLI 4 DA SMISTARE»): il programma legge i PDF con la stessa lettura del postino e mostra che cosa ha trovato prima di caricare.</p>
        <button onClick={scegli} style={btn(C.primary)}>Scegli la cartella MODELLI 4</button>
      </>}
      {stato === "lettura" && <p style={{ fontSize: 13 }}>Lettura dei PDF in corso…</p>}
      {righe && stato !== "scelta" && stato !== "lettura" && <>
        {!righe.length && <p style={{ fontSize: 13 }}>«MODELLI 4 DA SMISTARE» è vuota: niente da caricare.</p>}
        {!!righe.length && <table style={{ fontSize: 12.5, width: "100%", margin: "8px 0" }}>
          <thead><tr style={{ textAlign: "left", color: C.muted }}><th>File</th><th>Data di uscita</th><th>Specie</th><th>Numero del documento</th><th>Capi</th><th>Destinatario</th><th>Esito</th></tr></thead>
          <tbody>{righe.map(r => { const d = r.letto?.documento || {}; return (
            <tr key={r.nome} style={{ borderTop: `1px solid ${C.border}` }}>
              <td>{r.nome}</td><td>{dataIt(d.data_uscita)}</td><td>{d.specie || "—"}</td>
              <td>{d.numero_documento || "—"}{d.codice_controllo ? <div style={{ fontSize: 11, color: C.muted }}>codice {d.codice_controllo}</div> : null}</td>
              <td>{d.numero_capi ?? "—"}</td><td>{d.destinatario || "—"}</td>
              <td style={{ color: colore(r.esito), fontWeight: 700 }}>{r.esito === "nuovo" ? "nuovo: si può caricare" : r.motivo}</td>
            </tr>); })}</tbody>
        </table>}
        {stato === "elenco" && (nNuovi + nDoppioni > 0) && <button onClick={carica} style={btn(C.green)}>Carica i nuovi ({nNuovi}){nDoppioni ? ` e togli i doppioni (${nDoppioni})` : ""}</button>}
        {stato === "carico" && <p style={{ fontSize: 13 }}>Carico in corso. Non chiuda la pagina.</p>}
        {stato === "fine" && <p style={{ fontSize: 13, fontWeight: 700 }}>{righe.filter(r => r.esito === "caricato").length} caricati, {righe.filter(r => r.esito === "doppione tolto").length} doppioni tolti, {righe.filter(r => !["caricato", "doppione tolto"].includes(r.esito)).length} rimasti in DA SMISTARE con il motivo.</p>}
      </>}
      {msg && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>⚠️ {msg}</div>}
    </div>
  );
}
