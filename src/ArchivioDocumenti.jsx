// Versione 413 (ordini del Dott. Bizzarri del 01/12/2026: 13:39 voce nel menu di oggi; 13:43 grafica di Secretary;
// 14:16 pagina di apertura; 14:27 «Ricerca intelligente» e «Carica un documento» in cima, colore e forma diversi;
// 14:37 disegno approvato; 14:48 «parti con la progettazione e poi il lancio»).
// Pagina di apertura della sezione «Archivio documenti e consultazione».
// In questa versione: nessuna lettura né scrittura nel database o nel cloud. I pulsanti grandi sono «in costruzione».
// Le classi 01 e 02 mostrano le sottocartelle che esistono oggi nel cloud (lette il 01/12/2026 dopo le 14:49:20):
// Z:\SOCIETA\SOCIETA' AGRICOLA PODERE VERDE A R.L\00.ARCHIVIO DOCUMENTI AZIENDALI.
// Stile tutto dentro questo file: non dipende dal foglio di stile della versione 412.
// Versione 415 (Tenente, 02/12/2026): la classe 01 SOCIETA' è operativa (ArchivioSocieta.jsx; giro approvato il 01/12 alle 18:10);
// in fondo il riquadro «Avvisi operativi» come nella Home (decisione delle 15:58), al posto delle strisce in alto (tolte in App.jsx).
// Versione 418 (Tenente, 02/12/2026): le classi si leggono dal database (ci_archivio_titolario); «➕ Nuova classe» per chi ha
// «Può cambiare il titolario» (scelte 1–6 del 02/12, giro approvato alle 16:31). Le classi nuove nascono spente (scelta 4 C):
// PROMEMORIA della seconda versione (pagina di caricamento comune) scritto accanto a ogni classe spenta creata con la 418.
// Versione 428 (Tenente, 04/12/2026): riquadro «Copiare i documenti dal cloud nel programma» (CopiaDalCloud.jsx) per chi gestisce i conti.
// Versione 430 (Tenente, 04/12/2026): la classe 02 TERRENI E IMMOBILI è operativa (ArchivioTerreni.jsx; giro approvato alle 13:46 e 14:01);
// descrizione della classe 02 (decisione 13:03), cartella «01 COMPRAVENDITE» (12:48), frase dell'esempio (13:07).
import React, { useEffect, useMemo, useState } from "react";
import ArchivioSocieta from "./ArchivioSocieta";
import ArchivioTerreni from "./ArchivioTerreni"; // versione 430
import CopiaDalCloud from "./CopiaDalCloud"; // versione 428
import { RigaAvviso, ALTEZZA_RIGA } from "./Home";
import { leggiTitolario, classiDi, puoCambiareTitolario, creaClasse, rinominaNelDatabase, togliNelDatabase, nomeCartellaPulito, prossimoNumero, cartellaSimile, browserAdatto, creaNelCloud, vuotaNelCloud, rinominaNelCloud, togliDalCloud } from "./archivioSocieta";

const S = {
  fondo: "#E9F1F7", bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C",
  azione: "#0B655C", icona: "#DFF6EE", banda: "linear-gradient(90deg, #0D253E 0%, #00625F 100%)",
};

const CARTELLA_CLOUD = "Z:\\SOCIETA\\SOCIETA' AGRICOLA PODERE VERDE A R.L\\00.ARCHIVIO DOCUMENTI AZIENDALI";

// Titolario proposto il 30/11/2026 (claude/tenente_titolario_archivio_30_11.md)
export const CLASSI = [
  { n: "00", nome: "DA CLASSIFICARE", cosa: "Documenti arrivati e non ancora messi nella classe giusta.", icona: "📥" },
  { n: "01", nome: "SOCIETA'", cosa: "Atto costitutivo e statuto, soci e quote, assemblee, amministratori e procure, bilanci approvati, Camera di Commercio, marchi.", icona: "🏛️",
    sotto: ["01 ATTO COSTITUTIVO E STATUTO", "02 SOCI E QUOTE", "03 ASSEMBLEE DEI SOCI", "04 AMMINISTRATORI E PROCURE", "05 BILANCI", "06 CAMERA DI COMMERCIO E PARTITA IVA", "07 MARCHI", "08 LIBRI SOCIALI", "09 STATISTICHE E CENSIMENTI", "10 FINANZIAMENTI SOCI", "11 PARTECIPAZIONI IN ALTRE SOCIETA'"] }, // versione 415: la 11 creata il 01/12 (decisioni 17:24 e 17:33)
  { n: "02", nome: "TERRENI E IMMOBILI", cosa: "Compravendite; certificati di destinazione urbanistica; mappe e particelle (affitti, locazioni e comodati: classe 14).", icona: "🏡",
    sotto: ["01 COMPRAVENDITE"] }, // versione 430: descrizione decisa il 04/12 alle 13:03; cartella rinominata alle 13:07
  { n: "03", nome: "AGEA, PAC E CONTRIBUTI", cosa: "Fascicolo aziendale, domanda unica, domande PSR, titoli PAC, comunicazioni ed esiti.", icona: "🌾" },
  { n: "04", nome: "ALLEVAMENTO", cosa: "Anagrafe e modelli 4, libri genealogici, veterinario e ricette, trasporto animali, benessere.", icona: "🐄" },
  { n: "05", nome: "BIOLOGICO E CERTIFICAZIONI", cosa: "Organismo di controllo, notifiche, certificati, disciplinari dei consorzi.", icona: "🍃" },
  { n: "06", nome: "CONTROLLI, VERBALI E SANZIONI", cosa: "ASL, Carabinieri, Agenzia delle Entrate, Camera di Commercio.", icona: "📋" },
  { n: "07", nome: "SICUREZZA E IMPIANTI", cosa: "Nomine per la sicurezza, dichiarazioni di conformità, messa a terra, macchinari.", icona: "🦺" },
  { n: "08", nome: "ASSICURAZIONI E VEICOLI", cosa: "Polizze, comunicazioni delle compagnie, documenti dei veicoli e delle macchine agricole.", icona: "🚜" },
  { n: "09", nome: "PERSONALE", cosa: "Contratti di lavoro, nomine, formazione, IAP e coltivatore diretto (le buste paga restano in contabilità).", icona: "👥" },
  { n: "10", nome: "ASSOCIAZIONI, CONSORZI E COOPERATIVE", cosa: "Coldiretti, Confagricoltura, AACP, Consorzio di bonifica, cooperative, C.C.B.I.", icona: "🤝" },
  { n: "11", nome: "SOCIETA' DEL GRUPPO E PARTI CORRELATE", cosa: "Agriportuense, Alfa Omega, Cerchio Chiuso, Muratella, Seconda, Astroverde Sud.", icona: "🔗" },
  { n: "12", nome: "CONTRATTI CON CLIENTI E FORNITORI", cosa: "Contratti di fornitura e di servizio, accordi commerciali (non le fatture).", icona: "✍️" },
  { n: "13", nome: "STUDI, NORMATIVA E DOCUMENTI TECNICI INTERNI", cosa: "Analisi economiche, quaderni aziendali, razioni, concimazioni, normativa raccolta.", icona: "📚" },
];
const ATTIVE = new Set(["01", "02"]);   // titolario di partenza; dalla 418 vale la colonna «attiva» del database
const ICONE = Object.fromEntries(CLASSI.map(c => [c.n, c.icona]));
const PROMEMORIA = "Classe creata: si può consultare la cartella, ma il caricamento dei documenti arriverà con la versione della pagina comune di caricamento.";
const NOME_RADICE = "00.ARCHIVIO DOCUMENTI AZIENDALI";
// la cartella «00.ARCHIVIO DOCUMENTI AZIENDALI» scelta sul computer (serve solo per creare, correggere o togliere una classe nel cloud)
async function scegliRadiceArchivio() {
  if (!browserAdatto()) throw new Error("questo browser non sa aprire le cartelle del computer: usare Chrome o Edge sul computer");
  const h = await window.showDirectoryPicker({ mode: "readwrite" });
  if (String(h.name || "").trim().toUpperCase() !== NOME_RADICE) throw new Error(`hai scelto «${h.name}»: va scelta la cartella «${NOME_RADICE}» (un clic su di lei, senza entrarci, poi «Seleziona cartella»). Non ho toccato niente.`);
  return h;
}

const PER_CAPIRE = [
  { id: "istruzioni", titolo: "Istruzioni generali", icona: "📖", testo: [
    "Qui si conservano e si consultano i documenti che provano un diritto, un obbligo o un fatto di Podere Verde: atti, contratti, verbali, certificati, comunicazioni degli enti.",
    "I documenti sono divisi in classi (il titolario: 14 di partenza, se ne aggiungono con «➕ Nuova classe»). Si apre una classe e si vedono le sue cartelle.",
    "«Ricerca intelligente» e «Carica un documento» si costruiscono alla fine, quando tutte le classi saranno pronte.",
    "Le classi 01 SOCIETA' e 02 TERRENI E IMMOBILI sono operative: si consultano e si aprono i documenti, chi gestisce i conti li aggiunge. Nella 02 ogni compravendita è una pratica con le sue 10 fasi. Le altre classi sono da costruire.",
  ]},
  { id: "titolario", titolo: "Il titolario", icona: "🗂️", titolario: true },
  { id: "archivio-contabilita", titolo: "Archivio o contabilità", icona: "⚖️", testo: [
    "Va in CONTABILITÀ il documento che genera un costo, un ricavo o un movimento di denaro: fatture, ricevute di pagamento, F24, estratti conto, buste paga, quote pagate.",
    "Va in ARCHIVIO il documento che prova un diritto, un obbligo o un fatto: atto, contratto, verbale, certificato, comunicazione.",
    "Esempio: il rogito di un terreno va in archivio (02 TERRENI E IMMOBILI); l'assegno o il bonifico che lo paga va in contabilità; nella pratica di compravendita ne resta una copia, come prova del pagamento.",
  ]},
];

function Scheda({ children, style }) {
  return <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, ...style }}>{children}</div>;
}

function PulsanteGrande({ icona, titolo, sotto, onClick }) {
  return (
    <button onClick={onClick} style={{
      flex: "1 1 280px", minHeight: 92, display: "flex", alignItems: "center", gap: 14, padding: "16px 20px",
      background: S.banda, color: "#fff", border: "none", borderRadius: 14, cursor: "pointer", textAlign: "left",
      boxShadow: "0 2px 8px rgba(13,37,62,0.18)",
    }}>
      <span style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0 }}>{icona}</span>
      <span style={{ flex: 1 }}>
        <span style={{ display: "block", fontSize: 17, fontWeight: 800 }}>{titolo}</span>
        <span style={{ display: "block", fontSize: 12.5, opacity: 0.85, marginTop: 3 }}>{sotto}</span>
      </span>
      <span style={{ fontSize: 20, opacity: 0.9 }}>→</span>
    </button>
  );
}

function PulsanteNormale({ icona, titolo, sotto, onClick, spento, selezionato }) {
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 12px", textAlign: "left", cursor: "pointer",
      background: selezionato ? "#F2FBF8" : "#fff", border: `1px solid ${selezionato ? S.azione : S.bordo}`, borderRadius: 12,
      color: S.testo, opacity: spento ? 0.72 : 1, minHeight: 74,
    }}>
      <span style={{ width: 36, height: 36, borderRadius: 9, background: S.icona, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{icona}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{titolo}</span>
        {sotto && <span style={{ display: "block", fontSize: 11.5, color: spento ? S.grigio : S.azione, marginTop: 3, fontWeight: spento ? 400 : 600 }}>{sotto}</span>}
      </span>
      <span style={{ color: S.azione, fontSize: 14 }}>→</span>
    </button>
  );
}

const griglia = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(max(200px, calc((100% - 30px) / 4)), 1fr))" /* al massimo 4 per riga, come nel disegno approvato */, gap: 10 };

// versione 415: dalla Home (riga «Bilanci») si arriva con la sottocartella da aprire
function daAprire() { try { const v = sessionStorage.getItem("archivio-apri"); sessionStorage.removeItem("archivio-apri"); return v || null; } catch { return null; } }

// versione 418: «➕ Nuova classe», «Crea nel cloud», «Correggi il nome», «Togli» (solo chi ha «Può cambiare il titolario»; regole nel database)
function FinestraClasse({ stato, setStato, classi, tutte, onFatto }) {
  const s = stato; const set = x => setStato(v => ({ ...v, ...x }));
  const pulito = nomeCartellaPulito(s.nome);
  const numero = s.tipo === "nuova" ? String(Math.max(-1, ...tutte.map(r => r.numero)) + 1).padStart(2, "0") : s.riga && s.riga.n;
  const anteprima = pulito.nome ? `${numero} ${pulito.nome}` : "";
  const simile = (s.tipo === "nuova" || s.tipo === "rinomina") && pulito.nome ? cartellaSimile(pulito.nome, classi.filter(c => !s.riga || c.n !== s.riga.n).map(c => ({ nome: c.nome, nome_cartella: `${c.n} ${c.nome}` }))) : null;
  async function esegui() {
    set({ messaggio: "" });
    try {
      if (s.tipo === "nuova") {
        if (pulito.errore) return set({ messaggio: pulito.errore });
        if (!String(s.cosa || "").trim()) return set({ messaggio: "Scrivere che cosa contiene la classe." });
        if (simile && !s.conferma) return set({ messaggio: `C'è già «${simile}», che sembra la stessa cosa. Se è proprio un'altra classe, spunta la casella e premi di nuovo.` });
        set({ inCorso: true });
        const r = await creaClasse(pulito.nome, s.cosa);
        return onFatto(`Classe «${r.nome_cartella}» creata, spenta. Per crearla anche nel cloud: «Crea nel cloud» accanto al suo nome. ${PROMEMORIA}`);
      }
      const nomeVecchio = `${s.riga.n} ${s.riga.nome}`;
      set({ inCorso: true });
      const radice = await scegliRadiceArchivio();
      if (s.tipo === "cloud") { await creaNelCloud(radice, nomeVecchio); return onFatto(`Cartella «${nomeVecchio}» presente nel cloud.`); }
      const vuota = await vuotaNelCloud(radice, nomeVecchio);
      if (s.tipo === "togli") {
        if (!vuota) throw new Error("nel cloud la cartella contiene file: non si toglie");
        await togliNelDatabase(s.riga.id, vuota);
        try { await togliDalCloud(radice, nomeVecchio); } catch (e) { return onFatto(`⚠️ Tolta dal programma; nel cloud è rimasta (${e.message}).`); }
        return onFatto(`Classe «${nomeVecchio}» tolta. Il numero ${s.riga.n} non si riusa.`);
      }
      if (pulito.errore) throw new Error(pulito.errore);
      if (simile && !s.conferma) { set({ inCorso: false }); return set({ messaggio: `C'è già «${simile}». Se è proprio un'altra classe, spunta la casella e premi di nuovo.` }); }
      const c = await rinominaNelCloud(radice, nomeVecchio, anteprima);
      try { await rinominaNelDatabase(s.riga.id, pulito.nome, vuota); }
      catch (e) { if (c.esito === "rinominata") { try { await rinominaNelCloud(radice, anteprima, nomeVecchio); } catch (e2) { throw new Error(`${e.message}. ATTENZIONE: nel cloud la cartella è rimasta «${anteprima}» (${e2.message})`); } } throw e; }
      return onFatto(c.esito === "manca nel cloud" ? `⚠️ Nome corretto nel programma: «${nomeVecchio}» → «${anteprima}»; nel cloud la cartella non c'era: si crea con «Crea nel cloud».` : `Nome corretto: «${nomeVecchio}» → «${anteprima}», nel programma e nel cloud.`);
    } catch (e) { if (e?.name === "AbortError") return set({ inCorso: false }); set({ inCorso: false, messaggio: e.message }); }
  }
  const campo = { width: "100%", padding: "7px 9px", border: `1px solid ${S.bordo}`, borderRadius: 7, fontSize: 13, boxSizing: "border-box" };
  const titolo = { nuova: "➕ Nuova classe", cloud: `Crea nel cloud «${s.riga?.n} ${s.riga?.nome}»`, rinomina: `✏️ Correggi il nome di «${s.riga?.n} ${s.riga?.nome}»`, togli: `🗑 Togli «${s.riga?.n} ${s.riga?.nome}»` }[s.tipo];
  return (
    <div role="dialog" aria-label={titolo} style={{ position: "fixed", inset: 0, background: "rgba(13,31,51,0.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => !s.inCorso && setStato(null)}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: "min(600px, 96vw)", padding: 16, display: "grid", gap: 10, fontSize: 13 }}>
        <b style={{ fontSize: 14 }}>{titolo}</b>
        {(s.tipo === "nuova" || s.tipo === "rinomina") && <label>Nome (solo il nome: il numero lo dà il programma)<input aria-label="Nome della classe" style={campo} value={s.nome} onChange={e => set({ nome: e.target.value, conferma: false, messaggio: "" })} /></label>}
        {s.tipo === "nuova" && <label>Che cosa contiene<input aria-label="Che cosa contiene" style={campo} value={s.cosa} onChange={e => set({ cosa: e.target.value })} /></label>}
        {(s.tipo === "nuova" || s.tipo === "rinomina") && <div>Si chiamerà: <b>{anteprima || "—"}</b></div>}
        {s.tipo === "nuova" && <div style={{ fontSize: 12, color: S.grigio }}>{PROMEMORIA}</div>}
        {s.tipo !== "nuova" && <div style={{ fontSize: 12, color: S.grigio }}>Il programma chiede di scegliere la cartella «{NOME_RADICE}» per lavorare nel cloud. Si toglie solo se è vuota; il numero non si riusa.</div>}
        {simile && <label style={{ background: "#FFF8E1", padding: 8, borderRadius: 8 }}><input type="checkbox" checked={!!s.conferma} onChange={e => set({ conferma: e.target.checked })} /> C'è già «{simile}»: confermo che è un'altra classe</label>}
        {s.messaggio && <div role="alert" style={{ background: "#FCEBEA", border: "1px solid #B3261E", color: "#B3261E", borderRadius: 8, padding: "8px 10px" }}>{s.messaggio}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button disabled={s.inCorso} onClick={() => setStato(null)} style={{ background: "#fff", color: S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>Annulla</button>
          <button disabled={s.inCorso} onClick={esegui} style={{ background: S.azione, color: "#fff", border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>{s.inCorso ? "In corso…" : { nuova: "Crea", cloud: "Scegli la cartella e crea", rinomina: "Correggi", togli: "Togli" }[s.tipo]}</button>
        </div>
      </div>
    </div>
  );
}

export default function ArchivioDocumenti({ onHome, sezioni = [], vaiA, gestore = false, puoSoci = false, avvisi = [], onCambiato }) {
  const [avviso, setAvviso] = useState("");
  const [aperto, setAperto] = useState(null);        // pannello «Per capire»
  const [sottoDaAprire, setSottoDaAprire] = useState(daAprire);
  const [classe, setClasse] = useState(() => (sottoDaAprire ? CLASSI.find(c => c.n === "01") : null)); // classe aperta
  const [giro, setGiro] = useState(0);              // per riaprire la classe 01 su una sottocartella
  const [menuSezioni, setMenuSezioni] = useState(false);
  // versione 418: classi dal database (se non si leggono: quelle di partenza scritte qui)
  const [titolario, setTitolario] = useState(null);
  const [puoTitolario, setPuoTitolario] = useState(false);
  const [classeMod, setClasseMod] = useState(null);
  async function rileggiTitolario() { try { setTitolario(await leggiTitolario()); } catch (e) { setTitolario(null); } }
  useEffect(() => { rileggiTitolario(); puoCambiareTitolario().then(setPuoTitolario); }, []);
  const classi = useMemo(() => {
    const t = titolario ? classiDi(titolario) : [];
    if (!t.length) return CLASSI.map(c => ({ ...c, attiva: ATTIVE.has(c.n), di_partenza: true }));
    const vecchie = Object.fromEntries(CLASSI.map(c => [c.n, c]));
    return t.map(r => ({ ...(vecchie[r.classe] || {}), n: r.classe, nome: r.nome, cosa: r.cosa, icona: ICONE[r.classe] || "📁", attiva: r.attiva, di_partenza: r.di_partenza, id: r.id, numero: r.numero }));
  }, [titolario]);

  const inCostruzione = (cosa) => { setAvviso(`«${cosa}» è in costruzione: si costruisce alla fine, quando tutte le classi saranno pronte.`); };
  const apriClasse = (c) => {
    setAvviso("");
    if (!c.attiva) { setClasse(null); setAvviso(c.di_partenza ? `La classe ${c.n} ${c.nome} è da costruire.` : `${c.n} ${c.nome}: ${PROMEMORIA}`); return; }
    setClasse(classe && classe.n === c.n ? null : c);
  };
  const pannello = PER_CAPIRE.find(p => p.id === aperto);

  return (
    <div style={{ background: S.fondo, color: S.testo, minHeight: "100%", padding: 20, fontFamily: "inherit" }}>
      {/* Banda */}
      <div style={{ background: S.banda, color: "#fff", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => onHome && onHome()} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>← Home</button>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 11.5, opacity: 0.8 }}>Home › Archivio documenti e consultazione</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>🗄️ Archivio documenti e consultazione</div>
        </div>
        <div style={{ position: "relative" }}>
          <button onClick={() => setMenuSezioni(v => !v)} style={{ background: "#fff", color: S.testo, border: "none", borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontWeight: 700 }}>Vai a un'altra sezione ▾</button>
          {menuSezioni && (
            <div style={{ position: "absolute", right: 0, top: "110%", zIndex: 20, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 10, boxShadow: "0 6px 20px rgba(0,0,0,0.15)", minWidth: 260, maxHeight: 360, overflowY: "auto" }}>
              {sezioni.length === 0 && <div style={{ padding: 12, color: S.grigio, fontSize: 13 }}>Nessuna sezione</div>}
              {sezioni.map(s => (
                <button key={s.id} onClick={() => { setMenuSezioni(false); vaiA && vaiA(s.id); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", background: "transparent", border: "none", borderBottom: `1px solid ${S.bordo}`, cursor: "pointer", color: S.testo, fontSize: 13 }}>{s.label}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pulsanti grandi */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 16 }}>
        <PulsanteGrande icona="🔍" titolo="Ricerca intelligente" sotto="Cerca un documento in tutto l'archivio" onClick={() => inCostruzione("Ricerca intelligente")} />
        <PulsanteGrande icona="⬆️" titolo="Carica un documento" sotto="Metti un documento nuovo nella classe giusta" onClick={() => inCostruzione("Carica un documento")} />
      </div>
      <div style={{ fontSize: 12, color: S.grigio, marginTop: 6 }}>Si costruiscono alla fine, quando tutte le classi saranno pronte.</div>

      {avviso && (
        <div role="status" style={{ marginTop: 12, background: "#FFF8E1", border: "1px solid #F2D48A", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", gap: 10, alignItems: "center" }}>
          <span>🚧</span><span style={{ flex: 1 }}>{avviso}</span>
          <button onClick={() => setAvviso("")} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 15, color: S.grigio }}>✕</button>
        </div>
      )}

      {/* Per capire */}
      <h3 style={{ margin: "22px 0 10px", fontSize: 15 }}>Per capire</h3>
      <div style={griglia}>
        {PER_CAPIRE.map(p => (
          <PulsanteNormale key={p.id} icona={p.icona} titolo={p.titolo} selezionato={aperto === p.id} onClick={() => setAperto(aperto === p.id ? null : p.id)} />
        ))}
      </div>
      {pannello && (
        <Scheda style={{ marginTop: 10, padding: "14px 18px" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <b style={{ flex: 1, fontSize: 14 }}>{pannello.icona} {pannello.titolo}</b>
            <button onClick={() => setAperto(null)} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 15, color: S.grigio }}>✕</button>
          </div>
          {pannello.testo && pannello.testo.map((t, i) => <p key={i} style={{ fontSize: 13, lineHeight: 1.5, margin: "8px 0" }}>{t}</p>)}
          {pannello.titolario && (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, marginTop: 8 }}>
              <tbody>
                {classi.map(c => (
                  <tr key={c.n} style={{ borderTop: `1px solid ${S.bordo}` }}>
                    <td style={{ padding: "6px 8px", fontWeight: 700, whiteSpace: "nowrap" }}>{c.n}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 700 }}>{c.nome}</td>
                    <td style={{ padding: "6px 8px", color: S.grigio }}>{c.cosa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Scheda>
      )}

      {/* Classi */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "22px 0 10px" }}>
        <h3 style={{ margin: 0, fontSize: 15, flex: 1 }}>Le classi dell'archivio</h3>
        {puoTitolario && <button onClick={() => { setAvviso(""); setClasseMod({ tipo: "nuova", nome: "", cosa: "", messaggio: "", inCorso: false, conferma: false }); }} style={{ background: "#fff", color: S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>➕ Nuova classe</button>}
      </div>
      <div style={griglia}>
        {classi.map(c => (
          <PulsanteNormale key={c.n} icona={c.icona} titolo={`${c.n} ${c.nome}`} sotto={c.attiva ? "Apri" : c.di_partenza ? "da costruire" : "creata: caricamento con la prossima versione"} spento={!c.attiva} selezionato={classe && classe.n === c.n} onClick={() => apriClasse(c)} />
        ))}
      </div>
      {classi.some(c => !c.di_partenza) && <div style={{ fontSize: 12, color: S.grigio, marginTop: 6 }}>{PROMEMORIA}</div>}
      {puoTitolario && classi.some(c => !c.di_partenza) && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
          {classi.filter(c => !c.di_partenza).map(c => <span key={c.n} style={{ fontSize: 12 }}>{c.n} {c.nome}:{" "}
            <button style={{ fontSize: 12, cursor: "pointer" }} onClick={() => { setAvviso(""); setClasseMod({ tipo: "cloud", riga: c, messaggio: "", inCorso: false }); }}>Crea nel cloud</button>{" "}
            <button style={{ fontSize: 12, cursor: "pointer" }} onClick={() => { setAvviso(""); setClasseMod({ tipo: "rinomina", riga: c, nome: c.nome, cosa: c.cosa, messaggio: "", inCorso: false, conferma: false }); }}>✏️ Correggi il nome</button>{" "}
            <button style={{ fontSize: 12, cursor: "pointer" }} onClick={() => { setAvviso(""); setClasseMod({ tipo: "togli", riga: c, messaggio: "", inCorso: false }); }}>🗑 Togli</button></span>)}
        </div>
      )}
      {classeMod && <FinestraClasse stato={classeMod} setStato={setClasseMod} classi={classi} tutte={titolario ? classiDi(titolario, true) : []}
        onFatto={async msg => { setClasseMod(null); setAvviso(msg); await rileggiTitolario(); }} />}
      {classe && classe.n === "01" && (
        <Scheda style={{ marginTop: 10, padding: "14px 18px" }}>
          <ArchivioSocieta key={giro} gestore={gestore} puoSoci={puoSoci} vaiA={vaiA} apriSubito={sottoDaAprire} onTorna={() => { setClasse(null); setSottoDaAprire(null); }} onCambiato={onCambiato} />
        </Scheda>
      )}
      {classe && classe.n === "02" && (
        <Scheda style={{ marginTop: 10, padding: "14px 18px" }}>
          <ArchivioTerreni key={giro} gestore={gestore} onTorna={() => setClasse(null)} onCambiato={onCambiato} />
        </Scheda>
      )}
      {classe && classe.n !== "01" && classe.n !== "02" && (
        <Scheda style={{ marginTop: 10, padding: "14px 18px" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <b style={{ flex: 1, fontSize: 14 }}>{classe.icona} {classe.n} {classe.nome}</b>
            <button onClick={() => setClasse(null)} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 15, color: S.grigio }}>✕</button>
          </div>
          <p style={{ fontSize: 12.5, color: S.grigio, margin: "6px 0 10px" }}>{classe.cosa}</p>
          <div style={{ fontSize: 12.5, marginBottom: 8 }}>Cartelle nel cloud ({(classe.sotto || []).length}):</div>
          <div style={griglia}>
            {(classe.sotto || []).map(s => (
              <div key={s} style={{ display: "flex", gap: 8, alignItems: "center", padding: "9px 11px", border: `1px solid ${S.bordo}`, borderRadius: 10, fontSize: 12.5 }}>📁 {s}</div>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: S.grigio, marginTop: 10 }}>Si trovano in {CARTELLA_CLOUD}\{classe.n} {classe.nome}. L'apertura dei documenti dal programma arriva con le prossime versioni.</div>
        </Scheda>
      )}

      {/* versione 428: copia dal cloud di tutto l'archivio o di una cartella */}
      <CopiaDalCloud gestore={gestore} onCambiato={async () => { setGiro(g => g + 1); await onCambiato?.(); }} />

      {/* Avvisi */}
      {/* versione 415: «Avvisi operativi» come nella Home; una riga dei bilanci apre la sottocartella 05 BILANCI */}
      <h3 style={{ margin: "22px 0 10px", fontSize: 15 }}>Avvisi operativi {avvisi.length ? `(${avvisi.length})` : ""}</h3>
      {avvisi.length === 0
        ? <Scheda style={{ padding: "12px 16px", fontSize: 13, color: S.grigio }}>Nessun avviso.</Scheda>
        : <div style={{ maxHeight: ALTEZZA_RIGA * 6 + 16, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, paddingRight: 4 }}>
            {avvisi.map(a => <RigaAvviso key={a.chiave} a={{ ...a, archivio: undefined }} vaiA={(pagina) => {
              if (pagina === "archivio-documenti" && a.archivio) { setSottoDaAprire(a.archivio); setClasse(CLASSI.find(c => c.n === "01")); setGiro(g => g + 1); window.scrollTo && window.scrollTo(0, 0); }
              else vaiA && vaiA(pagina);
            }} />)}
          </div>}
      <div style={{ height: 24 }} />
    </div>
  );
}
