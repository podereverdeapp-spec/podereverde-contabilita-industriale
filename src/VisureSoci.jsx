// Versione 416 (Tenente, 03/12/2026) — Visura camerale: soci, quote, cariche e storia delle visure.
// Giro approvato: claude/tenente_giro_01_societa_01_12.md, parte 2. Le regole sono BLOCCATE nel database
// (ci_visura_carica, ci_visura_conferma, ci_cariche_revoca, trigger ci_soci_blocco_visura): qui si legge il PDF,
// si mostra che cosa è stato letto e si passa al database, che rifà i controlli.
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { preparaApertura } from "./archivioSocieta";
import { pagineDalPdf, leggiVisura, euro as euroC } from "./lettoreVisura";
import { dataIt } from "./calcoloBilanci";

const S = { bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C", azione: "#0B655C", verde: "#1E7B4F", verdeChiaro: "#E6F4EC", rosso: "#B3261E", rossoChiaro: "#FCEBEA", giallo: "#FFF8E1" };
const pulsante = (pieno) => ({ background: pieno ? S.azione : "#fff", color: pieno ? "#fff" : S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "5px 10px", fontSize: 13, fontWeight: 700, cursor: "pointer" });
const th = { textAlign: "left", padding: "5px 8px", fontSize: 12, color: S.grigio, borderBottom: `1px solid ${S.bordo}` };
const td = { padding: "5px 8px", fontSize: 12.5, borderBottom: `1px solid ${S.bordo}`, verticalAlign: "top" };
const ESITI = { applicata: ["✅ applicata", S.verde], confermata: ["✅ confermata da un gestore", S.verde], solo_storia: ["📜 solo storia (più vecchia dell'ultima)", S.grigio], da_confermare: ["⚠️ da confermare: un controllo non è andato", S.rosso] };
const euroN = n => { if (n == null || Number.isNaN(Number(n))) return "—"; const c = Math.round(Math.abs(Number(n)) * 100); return (Number(n) < 0 ? "-" : "") + Math.floor(c / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + String(c % 100).padStart(2, "0"); };

async function leggiPdf(byte) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return leggiVisura(await pagineDalPdf(new Uint8Array(byte), pdfjs));
}

// parte: "06" (tutto), "02" (soci), "04" (cariche)
export default function VisureSoci({ parte, gestore, file, radice, onCambiato }) {
  const [visure, setVisure] = useState([]);
  const [cariche, setCariche] = useState([]);
  const [soci, setSoci] = useState(null);
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState("");
  const [lettura, setLettura] = useState(null);   // { f, v, motivo, vale, inCorso, messaggio }
  const [conferma, setConferma] = useState(null); // { id, motivo }
  const [revoca, setRevoca] = useState(null);     // { id, data, motivo }
  const [lavoro, setLavoro] = useState(false);

  async function rileggi() {
    const [v, c, s] = await Promise.all([
      supabase.from("ci_visure").select("id, numero, data_estrazione, elenco_soci_al, esito, controlli, controlli_ok, cambiamenti, percorso, motivo, caricata_il, soci, capitale_centesimi").order("data_estrazione").order("id"),
      supabase.from("ci_cariche").select("*").order("data_nomina"),
      gestore ? supabase.rpc("ci_soci_elenco") : Promise.resolve({ data: null }),
    ]);
    if (v.error) setErrore("Visure non lette: " + v.error.message); else setVisure(v.data || []);
    if (!c.error) setCariche(c.data || []);
    if (!s.error) setSoci(s.data);
  }
  useEffect(() => { rileggi(); }, [gestore]);

  const caricate = new Set(visure.map(v => v.percorso));
  const PREFISSO_VISURE = "06 CAMERA DI COMMERCIO E PARTITA IVA\\VISURE CAMERALI\\";
  const nonCaricate = (file || []).filter(f => /\.pdf$/i.test(f.nome) && String(f.percorso || "").toUpperCase().startsWith(PREFISSO_VISURE) && !caricate.has(f.percorso))
    .sort((a, b) => String(a.data || "").localeCompare(String(b.data || "")) || a.nome.localeCompare(b.nome));

  async function leggi(f) {
    setErrore(""); setEsito(""); setLavoro(true);
    try {
      const { byte } = await preparaApertura({ doc: f.doc, file: f, radice });
      const v = await leggiPdf(byte);
      setLettura({ f, v, motivo: "", vale: false, messaggio: "" });
    } catch (e) { setErrore(`«${f.nome}»: ${e.message}`); }
    setLavoro(false);
  }
  async function carica() {
    const { f, v } = lettura;
    setLettura(l => ({ ...l, inCorso: true, messaggio: "" }));
    const p = { ...v, file: f.doc?.file || null, percorso: f.percorso, ...(lettura.vale ? { vale: "questa", motivo: lettura.motivo.trim() } : {}) };
    delete p.errori; delete p.pagine_pdf; delete p.controlli_ok;
    const r = await supabase.rpc("ci_visura_carica", { p });
    if (r.error) {
      const stessoGiorno = /stesso giorno/.test(r.error.message);
      return setLettura(l => ({ ...l, inCorso: false, stessoGiorno: stessoGiorno || l.stessoGiorno, messaggio: r.error.message }));
    }
    const x = r.data;
    setLettura(null);
    setEsito(x.esito === "applicata" ? `Visura del ${dataIt(v.data_estrazione)} caricata e applicata. ${x.cambiamenti.length ? "Cambiamenti: " + x.cambiamenti.join("; ") : "Nessun cambiamento rispetto a prima."}`
      : x.esito === "solo_storia" ? `Visura del ${dataIt(v.data_estrazione)} caricata nella storia: è più vecchia dell'ultima applicata, soci e cariche non cambiano.`
      : `Visura del ${dataIt(v.data_estrazione)} caricata ma NON applicata: un controllo non è andato. Un gestore la guarda e, se vale, preme «Conferma» con il motivo.`);
    await rileggi(); onCambiato && onCambiato();
  }
  async function confermaVisura() {
    setLavoro(true); setErrore("");
    const r = await supabase.rpc("ci_visura_conferma", { p_id: conferma.id, p_motivo: conferma.motivo.trim() });
    setLavoro(false);
    if (r.error) return setErrore("Non confermata: " + r.error.message);
    setConferma(null); setEsito(`Visura confermata e applicata. ${r.data.cambiamenti.length ? "Cambiamenti: " + r.data.cambiamenti.join("; ") : ""}`);
    await rileggi(); onCambiato && onCambiato();
  }
  async function scriviRevoca() {
    setLavoro(true); setErrore("");
    const r = await supabase.rpc("ci_cariche_revoca", { p_id: revoca.id, p_data: revoca.data || null, p_motivo: revoca.motivo.trim() });
    setLavoro(false);
    if (r.error) return setErrore("Data di revoca non scritta: " + r.error.message);
    setRevoca(null); setEsito("Data di revoca scritta."); await rileggi();
  }

  const visura = id => visure.find(v => v.id === id);
  const mostraSoci = parte === "06" || parte === "02";
  const mostraCariche = parte === "06" || parte === "04";

  return (
    <div style={{ marginBottom: 12 }}>
      {errore && <div role="alert" style={{ background: S.rossoChiaro, color: S.rosso, borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 8 }}>{errore}</div>}
      {esito && <div role="status" style={{ background: S.verdeChiaro, color: S.verde, borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 8 }}>{esito}</div>}

      {parte === "06" && gestore && (
        <div style={{ border: `1px solid ${S.bordo}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>Visure non ancora caricate nel programma ({nonCaricate.length})</b>
          <div style={{ fontSize: 12, color: S.grigio, margin: "4px 0 6px" }}>«Leggi la visura» legge il PDF e mostra soci, quote e amministratori. Caricare dalla più vecchia alla più recente: così il programma costruisce la storia delle cariche. La visura più recente con tutti i controlli a posto aggiorna da sola soci e cariche.</div>
          {nonCaricate.map(f => <div key={f.percorso} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4, fontSize: 12.5 }}>
            <span style={{ flex: 1 }}>{f.data ? dataIt(f.data) : "senza data"} — {f.nome}</span>
            <button disabled={lavoro} style={pulsante(false)} onClick={() => leggi(f)}>Leggi la visura</button></div>)}
          {!nonCaricate.length && <div style={{ fontSize: 12.5, color: S.grigio }}>Tutte le visure della cartella sono nel programma{!radice ? " (per vedere quelle solo nel cloud scegliere la cartella in alto)" : ""}.</div>}
        </div>
      )}

      {lettura && (
        <div style={{ border: `2px solid ${S.azione}`, borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 12.5 }}>
          <b style={{ fontSize: 13.5 }}>Letto da «{lettura.f.nome}»</b>
          {lettura.v.errori?.length > 0 && <div role="alert" style={{ color: S.rosso, fontWeight: 700, marginTop: 6 }}>Non si può caricare: {lettura.v.errori.join("; ")}</div>}
          <div style={{ marginTop: 6 }}>Documento {lettura.v.numero || "—"} · estratta il {lettura.v.data_estrazione ? dataIt(lettura.v.data_estrazione) : "—"} · capitale {euroC(lettura.v.capitale)} € · elenco soci al {lettura.v.elenco_soci_al ? dataIt(lettura.v.elenco_soci_al) : "—"}</div>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Controllo", "Esito", "Dettaglio"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{(lettura.v.controlli || []).map(c => <tr key={c.nome}><td style={td}>{c.nome}</td><td style={{ ...td, color: c.esito === "ok" ? S.verde : c.esito === "ko" ? S.rosso : S.grigio, fontWeight: 700 }}>{c.esito === "ok" ? "a posto" : c.esito === "ko" ? "NON va" : "non nella visura"}</td><td style={td}>{c.dettaglio}</td></tr>)}</tbody></table>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Socio", "Codice fiscale", "Quota", "Versato"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{(lettura.v.soci || []).map(s => <tr key={s.codice_fiscale}><td style={td}>{s.nome}</td><td style={td}>{s.codice_fiscale}</td><td style={td}>{euroC(s.quota)} €</td><td style={td}>{s.versato != null ? euroC(s.versato) + " €" : "—"}</td></tr>)}</tbody></table>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Carica", "Persona", "Codice fiscale", "Nominato il"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{(lettura.v.cariche || []).map((c, i) => <tr key={i}><td style={td}>{c.carica}</td><td style={td}>{c.persona}</td><td style={td}>{c.codice_fiscale}</td><td style={td}>{c.data_nomina ? dataIt(c.data_nomina) : "—"}</td></tr>)}</tbody></table>
          {lettura.stessoGiorno && <div style={{ background: S.giallo, borderRadius: 8, padding: 8, marginTop: 6 }}>
            <label><input type="checkbox" checked={lettura.vale} onChange={e => setLettura(l => ({ ...l, vale: e.target.checked }))} /> Vale questa visura</label>
            <input aria-label="Motivo" style={{ width: "100%", marginTop: 4, padding: 4 }} placeholder="perché vale questa (es. estratta dopo la correzione della Camera di Commercio)" value={lettura.motivo} onChange={e => setLettura(l => ({ ...l, motivo: e.target.value }))} /></div>}
          {lettura.messaggio && <div role="alert" style={{ color: S.rosso, fontWeight: 700, marginTop: 6 }}>{lettura.messaggio}</div>}
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button style={pulsante(true)} disabled={lettura.inCorso || lettura.v.errori?.length > 0 || (lettura.vale && !lettura.motivo.trim())} onClick={carica}>{lettura.inCorso ? "Carico…" : "Carica nel programma"}</button>
            <button style={pulsante(false)} onClick={() => setLettura(null)}>Lascia stare</button></div>
        </div>
      )}

      {mostraSoci && soci && (
        <div style={{ border: `1px solid ${S.bordo}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>Soci secondo l'ultima visura applicata</b>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Socio", "Codice fiscale", "Quota", "%", "Dalla visura del", "Stato"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{soci.map(s => <tr key={s.id} style={{ opacity: s.attivo ? 1 : 0.6 }}><td style={{ ...td, fontWeight: 700 }}>{s.nome}</td><td style={td}>{s.codice_fiscale}</td><td style={td}>{euroN(s.quota_euro)} €</td>
              <td style={td}>{s.quota_percentuale != null ? String(Number(s.quota_percentuale)).replace(".", ",") + "%" : "—"}</td>
              <td style={td}>{s.dalla_visura && visura(s.dalla_visura) ? dataIt(visura(s.dalla_visura).data_estrazione) : "—"}</td>
              <td style={{ ...td, color: s.attivo ? S.verde : S.rosso }}>{s.attivo ? "socio" : `non più socio dal ${s.non_socio_dal ? dataIt(s.non_socio_dal) : "—"}`}</td></tr>)}
              {!soci.length && <tr><td colSpan={6} style={{ ...td, color: S.grigio }}>Nessun socio: caricare le visure dalla cartella «06 CAMERA DI COMMERCIO E PARTITA IVA».</td></tr>}</tbody></table>
        </div>
      )}

      {mostraSoci && (
        <div style={{ border: `1px solid ${S.bordo}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>Storia delle quote (com'erano a ogni visura)</b>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Visura del", "Elenco soci al", "Esito", "Soci e quote"].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{[...visure].reverse().map(v => <tr key={v.id}><td style={td}>{dataIt(v.data_estrazione)}</td><td style={td}>{v.elenco_soci_al ? dataIt(v.elenco_soci_al) : "—"}</td>
              <td style={{ ...td, color: ESITI[v.esito][1] }}>{ESITI[v.esito][0]}</td>
              <td style={td}>{(v.soci || []).map(x => `${x.nome} ${euroN(Number(x.quota) / 100)} €${v.capitale_centesimi ? ` (${String(Math.round(Number(x.quota) * 10000 / v.capitale_centesimi) / 100).replace(".", ",")}%)` : ""}`).join(" · ")}</td></tr>)}
              {!visure.length && <tr><td colSpan={4} style={{ ...td, color: S.grigio }}>Nessuna visura nel programma.</td></tr>}</tbody></table>
        </div>
      )}

      {mostraCariche && (
        <div style={{ border: `1px solid ${S.bordo}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>Amministratori e cariche (dalle visure)</b>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Carica", "Persona", "Nominato il", "Iscritto il", "Durata", "Stato", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{cariche.map(c => { const ch = c.chiusa_dalla_visura ? visura(c.chiusa_dalla_visura) : null; return <tr key={c.id}>
              <td style={td}>{c.carica}{c.rappresentante ? " (rappresentante)" : ""}{c.poteri ? <div style={{ color: S.grigio, fontSize: 11.5, maxWidth: 360 }}>poteri: {c.poteri}</div> : null}</td><td style={{ ...td, fontWeight: 700 }}>{c.persona}<div style={{ fontWeight: 400, color: S.grigio }}>{c.codice_fiscale}</div></td>
              <td style={td}>{c.data_nomina ? dataIt(c.data_nomina) : "—"}</td><td style={td}>{c.data_iscrizione ? dataIt(c.data_iscrizione) : "—"}</td><td style={td}>{c.durata || "—"}</td>
              <td style={{ ...td, color: ch ? S.rosso : S.verde }}>{!ch ? "in carica" : c.data_revoca ? `revocato il ${dataIt(c.data_revoca)} (${c.revoca_motivo})${(c.revoche_precedenti || []).length ? ` · prima scritto: ${c.revoche_precedenti.map(x => dataIt(x.data_revoca)).join(", ")}` : ""}` : `non più in carica dalla visura del ${dataIt(ch.data_estrazione)}`}</td>
              <td style={td}>{gestore && ch && !c.data_revoca && <button style={pulsante(false)} onClick={() => setRevoca({ id: c.id, data: "", motivo: "" })}>Scrivi la data di revoca</button>}</td></tr>; })}
              {!cariche.length && <tr><td colSpan={7} style={{ ...td, color: S.grigio }}>Nessuna carica: caricare le visure.</td></tr>}</tbody></table>
          {revoca && <div style={{ background: S.giallo, borderRadius: 8, padding: 8, marginTop: 6, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 12.5 }}>
            <label>Data vera di revoca <input type="date" value={revoca.data} onChange={e => setRevoca(r => ({ ...r, data: e.target.value }))} /></label>
            <input aria-label="Da quale documento" style={{ flex: 1, minWidth: 200, padding: 4 }} placeholder="da quale documento (verbale di assemblea, dimissioni…)" value={revoca.motivo} onChange={e => setRevoca(r => ({ ...r, motivo: e.target.value }))} />
            <button style={pulsante(true)} disabled={lavoro || !revoca.data || !revoca.motivo.trim()} onClick={scriviRevoca}>Scrivi</button><button style={pulsante(false)} onClick={() => setRevoca(null)}>Lascia stare</button></div>}
        </div>
      )}

      {parte === "06" && (
        <div style={{ border: `1px solid ${S.bordo}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>Storia delle visure ({visure.length})</b>
          <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 6 }}><thead><tr>{["Estratta il", "Documento", "Esito", "Che cosa è cambiato", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{[...visure].reverse().map(v => <tr key={v.id}><td style={td}>{dataIt(v.data_estrazione)}</td><td style={td}>{v.numero}</td>
              <td style={{ ...td, color: ESITI[v.esito][1], fontWeight: 700 }}>{ESITI[v.esito][0]}{v.motivo ? <div style={{ fontWeight: 400, color: S.grigio }}>motivo: {v.motivo}</div> : null}
                {v.esito === "da_confermare" && <div style={{ fontWeight: 400, color: S.rosso }}>{(v.controlli || []).filter(c => c.esito === "ko").map(c => `${c.nome}: ${c.dettaglio}`).join("; ")}</div>}</td>
              <td style={td}>{(v.cambiamenti || []).length ? v.cambiamenti.join("; ") : v.esito === "applicata" || v.esito === "confermata" ? "nessun cambiamento" : "—"}</td>
              <td style={td}>{gestore && v.esito === "da_confermare" && <button style={pulsante(false)} onClick={() => setConferma({ id: v.id, motivo: "" })}>Conferma</button>}</td></tr>)}
              {!visure.length && <tr><td colSpan={5} style={{ ...td, color: S.grigio }}>Nessuna visura nel programma.</td></tr>}</tbody></table>
          {conferma && <div style={{ background: S.giallo, borderRadius: 8, padding: 8, marginTop: 6, display: "flex", gap: 8, alignItems: "center", fontSize: 12.5 }}>
            <input aria-label="Perché vale" style={{ flex: 1, padding: 4 }} placeholder="perché la visura vale anche se un controllo non è andato" value={conferma.motivo} onChange={e => setConferma(c => ({ ...c, motivo: e.target.value }))} />
            <button style={pulsante(true)} disabled={lavoro || !conferma.motivo.trim()} onClick={confermaVisura}>Conferma e applica</button><button style={pulsante(false)} onClick={() => setConferma(null)}>Lascia stare</button></div>}
        </div>
      )}
    </div>
  );
}
