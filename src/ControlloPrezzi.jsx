// Versione 420 (Tenente, 03/12/2026) – sezione «Controllo prezzi» in grafica Secretary.
// Decisioni del Dott. Bizzarri del 03/12/2026: 12:02 «A» (sezione nuova con le pagine che ci sono, le analisi che mancano «in costruzione»);
// 12:17 «VERSIONE 26/11» (menu «Scegli l'analisi»); 12:25 «C» (parametri della ricerca modificabili dalla sezione, come oggi, nessun SQL);
// 12:31 «OK» al giro (claude/tenente_giro_controllo_prezzi_03_12.md); 12:36 «OK» al Glossario della sezione; 12:50 «SI» (la voce
// «Parametri della ricerca» la vede solo chi ha già la pagina Parametri); 12:53 «A» (si costruisce subito sopra la 416).
// Le pagine aperte da qui sono quelle di oggi, senza cambiamenti nel calcolo. La sezione non dà permessi nuovi.
// Versione 422 (Tenente, 03/12/2026; decisioni del 03/12 ore 14:49 «a», 15:03 «a», 15:19 «b», 15:23 «c», 15:35 «A»): la voce «Confronto tra prodotti»
// non è più «in costruzione»; la vede chi può aprire «Variazione prezzi» o «Prodotti, famiglie e tipi». Nei Parametri della ricerca
// entrano i mesi oltre i quali un prezzo non conta nella differenza di costo annua.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import VariazionePrezzi from "./VariazionePrezzi";
import ArticoliPrezzi from "./ArticoliPrezzi";
import FamiglieProdotto from "./FamiglieProdotto";
import DaSistemare from "./DaSistemare";
import IstruzioniPrezziAcquisto from "./IstruzioniPrezziAcquisto";
import Glossario from "./Glossario";
import ConfrontoProdotti from "./ConfrontoProdotti";
import { RegolePulizia, puoCambiareParametri, AVVISO_SENZA_AUTORIZZAZIONE, numeroDaSalvare } from "./Parametri"; // versione 426: autorizzazione dei parametri

const S = {
  fondo: "#E9F1F7", bordo: "#D9E3EC", testo: "#0D1F33", grigio: "#5B6B7C",
  azione: "#0B655C", icona: "#DFF6EE", banda: "linear-gradient(90deg, #0D253E 0%, #00625F 100%)",
  verde: "#2E7D32", rosso: "#CD3C3A",
};

// Glossario della sezione: testo approvato dal Dott. Bizzarri il 03/12/2026 alle 12:36 (claude/tenente_glossario_controllo_prezzi_03_12.md)
export const GLOSSARIO_PREZZI = [
  { termine: "Famiglia di prodotto", testo: "Gruppo di descrizioni di fattura, anche di fornitori diversi, che sono lo stesso prodotto. Ha una sola unità di misura per il confronto: € a tonnellata, a quintale, al kg, al litro, al pezzo, a fattura o al mese. Le famiglie si decidono nella pagina «Prodotti, famiglie e tipi». Una descrizione senza famiglia non entra nel confronto dei prezzi." },
  { termine: "Gravità", testo: "Quanto pesa un rincaro, in euro in un anno. Alta: da 1.000 € l'anno, oppure un rincaro di almeno il 10% su un prodotto per cui si sono spesi almeno 5.000 € negli ultimi 12 mesi. Media: da 200 € l'anno. Bassa: sotto i 200 €. I 1.000 € e i 200 € si cambiano nei Parametri; il 10% e i 5.000 € sono scritti nel programma. I ribassi non hanno gravità." },
  { termine: "Opportunità di risparmio", testo: "Quanto si risparmierebbe in un anno, con le quantità comprate negli ultimi 12 mesi, in uno di due casi: un altro fornitore ha fatturato la stessa famiglia ad almeno il 3% in meno, oppure il prezzo pagato supera di oltre il 15% il prezzo di mercato. Il prodotto compare fra le opportunità se il risparmio supera 50 € l'anno. Contano solo i prodotti comprati dal 1° gennaio dell'anno passato in poi." },
  { termine: "Prezzo di mercato", testo: "Prezzo di riferimento esterno collegato a una famiglia. Viene da una di due fonti. La prima sono i riferimenti scritti nel programma, con minimo, massimo, fonte e data. La seconda è l'ultima campagna della tabella dei prezzi di mercato delle Coltivazioni: il prezzo è al quintale, si converte nell'unità della famiglia e si colloca al 15 luglio del secondo anno della campagna. Se la fonte dice «provvisorio», il prezzo è segnato come provvisorio." },
  { termine: "Regola «comincia con»", testo: "Regola scritta per un solo fornitore: ogni sua descrizione che comincia con un certo testo va in una certa famiglia. Serve per le descrizioni che cambiano da una fattura all'altra (accisa del gasolio, codici, date): scritta una volta, riconosce anche le fatture future. Vale solo se la descrizione non è già assegnata, o esclusa, una per una. Se valgono più regole, vince quella con il testo più lungo." },
  { termine: "Incremento dell'anno passato", testo: "Si ha quando l'ultima fattura di un prodotto è più vecchia di 12 mesi e c'è una fattura precedente con cui confrontarla. Il rincaro mostrato è quello dell'anno passato. Resta finché non arriva la fattura nuova. Dal 1° gennaio del secondo anno dopo quello dell'ultima fattura, il prodotto non si considera più. Se il prezzo è sceso, si chiama «ribasso dell'anno passato»." },
];

// Il menu della sezione (giro approvato alle 12:31; menu «Scegli l'analisi» del 26/11, decisione delle 12:17)
export const GRUPPI = [
  { titolo: "Da sistemare", voci: [{ id: "da-sistemare", titolo: "Da sistemare", icona: "🧹", pagina: "da-sistemare-prezzi" }] },
  { titolo: "Per capire", voci: [
    { id: "istruzioni", titolo: "Istruzioni", icona: "📖", pagina: "istr-prezzi-acquisto" },
    { id: "glossario", titolo: "Glossario", icona: "📚" },
    { id: "parametri", titolo: "Parametri della ricerca", icona: "⚙️", parte: "parametri" },
  ]},
  { titolo: "Scegli l'analisi", voci: [
    { id: "variazione", titolo: "Variazione prezzi", icona: "⚠️", pagina: "variazione-prezzi" },
    { id: "confronto", titolo: "Confronto tra prodotti", icona: "⚖️", pagine: ["variazione-prezzi", "famiglie-prodotto"] },
    { id: "incrementi", titolo: "Incrementi prezzi degli articoli", icona: "🏷️", pagina: "articoliprezzi" },
    { id: "famiglie", titolo: "Prodotti, famiglie e tipi", icona: "🗂️", pagina: "famiglie-prodotto" },
  ]},
];

// Quali voci vede questa persona: le pagine della cartella «Controllo Prezzi di Acquisto» che può aprire,
// il Glossario della sezione (testo della sezione) e i Parametri solo se ha la pagina Parametri (decisione delle 12:50)
export function vociVisibili(puo) {
  const p = typeof puo === "function" ? puo : () => false;
  return GRUPPI.map(g => ({ ...g, voci: g.voci.filter(v => v.inCostruzione || (v.parte ? p(v.parte) : v.pagina ? p(v.pagina) : v.pagine ? v.pagine.some(x => p(x)) : true)) })).filter(g => g.voci.length);
}

function Scheda({ children, style }) {
  return <div style={{ background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 12, ...style }}>{children}</div>;
}

function VoceMenu({ v, scelta, numero, onClick }) {
  const sel = scelta === v.id;
  return (
    <button onClick={onClick} aria-current={sel ? "page" : undefined} style={{
      display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 10px", cursor: "pointer",
      background: sel ? "#F2FBF8" : "#fff", border: `1px solid ${sel ? S.azione : S.bordo}`, borderRadius: 10, color: S.testo, fontFamily: "inherit",
    }}>
      <span style={{ width: 32, height: 32, borderRadius: 8, background: S.icona, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{v.icona}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{v.titolo}</span>
        {v.inCostruzione && <span style={{ display: "block", fontSize: 11, color: S.grigio, marginTop: 2 }}>in costruzione</span>}
      </span>
      {numero !== undefined && (
        <span aria-label={`${numero} da sistemare`} style={{ minWidth: 26, textAlign: "center", borderRadius: 13, padding: "2px 8px", fontSize: 12, fontWeight: 800, color: "#fff", background: numero > 0 ? S.rosso : S.verde }}>{numero}</span>
      )}
      <span style={{ color: S.azione, fontSize: 14 }}>→</span>
    </button>
  );
}

// «Parametri della ricerca»: zona di consegna, raggio e le 5 soglie del Controllo prezzi (tabella ci_parametri, stesso salvataggio
// della pagina Parametri); sotto, le regole di pulizia dei nomi (si vedono; le cambia solo il Dott. Bizzarri, bloccato nel database).
export const CHIAVI_PARAMETRI = ["ricerca_zona_consegna", "ricerca_raggio_km", "prezzi_soglia_spesa", "prezzi_soglia_fattura", "prezzi_soglia_aumento", "prezzi_gravita_media_euro", "prezzi_gravita_alta_euro", "prezzi_confronto_mesi_validita"];

export function ParametriRicerca() {
  const [righe, setRighe] = useState(null);
  const [modifiche, setModifiche] = useState({});
  const [messaggio, setMessaggio] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [puo, setPuo] = useState(undefined); // versione 426: autorizzazione «Può cambiare i parametri» (blocco vero nel database)
  async function carica() {
    puoCambiareParametri().then(setPuo);
    const { data, error } = await supabase.from("ci_parametri").select("chiave, valore, descrizione").in("chiave", CHIAVI_PARAMETRI);
    if (error) { setMessaggio({ errore: true, testo: `I parametri non si leggono: ${error.message}` }); setRighe([]); return; }
    setRighe(CHIAVI_PARAMETRI.map(k => (data || []).find(r => r.chiave === k)).filter(Boolean));
  }
  useEffect(() => { carica(); }, []);
  async function salva() {
    const daSalvare = Object.entries(modifiche);
    if (!daSalvare.length) return;
    // versione 426 (secondo ricontrollo del 04/12): i numeri si scrivono all'italiana, come nella pagina Parametri
    // (virgola per i decimali, niente punto delle migliaia: prima «1.000» si salvava e il programma lo leggeva come 1)
    const pronti = {};
    for (const [chiave, valore] of daSalvare) {
      const nome = (righe.find(r => r.chiave === chiave) || {}).descrizione || chiave;
      if (chiave === "ricerca_zona_consegna") { if (!String(valore).trim()) return setMessaggio({ errore: true, testo: "La zona di consegna non può restare vuota." }); pronti[chiave] = String(valore).trim(); continue; }
      let v;
      try { v = numeroDaSalvare(chiave, nome, valore); } catch (e) { return setMessaggio({ errore: true, testo: `«${e.message.replace(/^"([^"]*)"/, "$1»")}` }); }
      if (chiave === "prezzi_confronto_mesi_validita") { if (!(/^\d+$/.test(v) && Number(v) > 0)) return setMessaggio({ errore: true, testo: `«${nome}»: va scritto un numero intero di mesi maggiore di zero.` }); }
      else if (!(Number(v) > 0)) return setMessaggio({ errore: true, testo: `«${nome}»: va scritto un numero maggiore di zero (con zero il calcolo non usa il parametro).` });
      pronti[chiave] = v;
    }
    // Versione 420: la gravità alta deve restare sopra la media, contando anche il valore già salvato
    const valoreDi = k => (k in pronti ? pronti[k] : ((righe || []).find(r => r.chiave === k) || {}).valore);
    if (Number(valoreDi("prezzi_gravita_alta_euro")) <= Number(valoreDi("prezzi_gravita_media_euro"))) return setMessaggio({ errore: true, testo: "La soglia di gravità alta deve essere maggiore della soglia di gravità media." });
    setSalvando(true); setMessaggio(null);
    try {
      for (const [chiave, valore] of Object.entries(pronti)) {
        const { data, error } = await supabase.from("ci_parametri").update({ valore, updated_at: new Date().toISOString() }).eq("chiave", chiave).select("chiave");
        if (error) throw new Error(`errore su «${chiave}»: ${error.message}`);
        if (!data || !data.length) throw new Error(`«${chiave}» non è stato salvato (il database non ha cambiato la riga)`);
      }
      setModifiche({});
      setMessaggio({ errore: false, testo: `✓ ${daSalvare.length === 1 ? "Parametro salvato" : `${daSalvare.length} parametri salvati`}. Le pagine dell'analisi li usano dalla prossima apertura.` });
      await carica();
    } catch (e) { setMessaggio({ errore: true, testo: `⚠️ ${e.message}` }); }
    setSalvando(false);
  }
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Scheda style={{ padding: "14px 18px" }}>
        <b style={{ fontSize: 15 }}>⚙️ Parametri della ricerca</b>
        <p style={{ fontSize: 12.5, color: S.grigio, margin: "6px 0 10px" }}>Zona e raggio servono al testo di ricerca dei fornitori alternativi (Variazione prezzi); le soglie decidono quali prodotti entrano nei rincari e la loro gravità; i mesi del Confronto tra prodotti dicono quando un prezzo è troppo vecchio per la differenza di costo annua. Sono gli stessi valori della pagina «Parametri»: cambiarli qui li cambia anche lì.</p>
        {puo !== undefined && !puo && <div style={{ background: "#FFF4E0", border: "1px solid #E0B050", borderRadius: 8, padding: "8px 10px", marginBottom: 8, fontSize: 13, fontWeight: 600 }}>🔒 {AVVISO_SENZA_AUTORIZZAZIONE}{puo === null ? " (Il controllo dell'autorizzazione non risponde: manca la rete, oppure non è stato lanciato il file 1_contabilita_strutture_v426_puo_cambiare_parametri.sql. Ricarichi la pagina.)" : ""}</div>}
        {righe === null ? <div style={{ fontSize: 13, color: S.grigio }}>Lettura in corso…</div> : righe.map(p => {
          const testo = p.chiave === "ricerca_zona_consegna";
          const val = modifiche[p.chiave] !== undefined ? modifiche[p.chiave] : (testo ? p.valore : String(p.valore ?? "").replace(".", ","));
          return (
            <label key={p.chiave} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "8px 0", borderTop: `1px solid ${S.bordo}`, fontSize: 13 }}>
              <span style={{ flex: 1, fontWeight: 600 }}>{p.descrizione}</span>
              <input aria-label={p.descrizione} type="text" inputMode={testo ? "text" : "decimal"} value={val ?? ""} onChange={e => { setMessaggio(null); setModifiche(m => ({ ...m, [p.chiave]: e.target.value })); }}
                readOnly={!puo} disabled={!puo} title={puo ? "" : AVVISO_SENZA_AUTORIZZAZIONE}
                style={{ background: puo ? "#fff" : "#EEE", width: testo ? 280 : 100, padding: "6px 10px", borderRadius: 7, border: `1.5px solid ${modifiche[p.chiave] !== undefined ? S.azione : S.bordo}`, fontSize: 14, textAlign: testo ? "left" : "right", boxSizing: "border-box" }} />
            </label>
          );
        })}
        {messaggio && <div role={messaggio.errore ? "alert" : "status"} style={{ marginTop: 8, borderRadius: 8, padding: "8px 10px", fontSize: 13, background: messaggio.errore ? "#FCEBEA" : "#E8F5E9", color: messaggio.errore ? "#B3261E" : "#1B5E20", border: `1px solid ${messaggio.errore ? "#B3261E" : "#2E7D32"}` }}>{messaggio.testo}</div>}
        {puo && Object.keys(modifiche).length > 0 && (
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
            <button disabled={salvando} onClick={() => { setModifiche({}); setMessaggio(null); }} style={{ background: "#fff", color: S.azione, border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "7px 14px", fontWeight: 700, cursor: "pointer" }}>Annulla</button>
            <button disabled={salvando} onClick={salva} style={{ background: S.azione, color: "#fff", border: `1.5px solid ${S.azione}`, borderRadius: 8, padding: "7px 14px", fontWeight: 700, cursor: "pointer" }}>{salvando ? "Salvataggio…" : `Salva ${Object.keys(modifiche).length === 1 ? "1 modifica" : `${Object.keys(modifiche).length} modifiche`}`}</button>
          </div>
        )}
      </Scheda>
      <RegolePulizia />
    </div>
  );
}

function GlossarioSezione({ conGlossarioGenerale }) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Scheda style={{ padding: "14px 18px" }}>
        <b style={{ fontSize: 15 }}>📚 Glossario del Controllo prezzi</b>
        {GLOSSARIO_PREZZI.map(g => (
          <div key={g.termine} style={{ borderTop: `1px solid ${S.bordo}`, padding: "10px 0" }}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{g.termine}</div>
            <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>{g.testo}</div>
          </div>
        ))}
      </Scheda>
      {conGlossarioGenerale && (
        <Scheda style={{ padding: "6px 6px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, padding: "8px 12px 0" }}>Gli altri termini del programma</div>
          <Glossario />
        </Scheda>
      )}
    </div>
  );
}

export default function ControlloPrezzi({ onHome, vaiA, sezioni = [], puo, numeroDaSistemare = 0, onCambiaVoce }) {
  const gruppi = vociVisibili(puo);
  const tutte = gruppi.flatMap(g => g.voci);
  const [scelta, setScelta] = useState(() => (tutte.some(v => v.id === "variazione") ? "variazione" : (tutte.find(v => !v.inCostruzione) || {}).id || null));
  const [avviso, setAvviso] = useState("");
  const [menuSezioni, setMenuSezioni] = useState(false);
  const voce = tutte.find(v => v.id === scelta);
  function apri(v) {
    if (v.inCostruzione) { setAvviso(`«${v.titolo}» è in costruzione: arriverà con una prossima versione.`); return; }
    setAvviso(""); setScelta(v.id); onCambiaVoce && onCambiaVoce(v.id); window.scrollTo && window.scrollTo(0, 0);
  }
  return (
    <div style={{ background: S.fondo, color: S.testo, minHeight: "100%", padding: 20, fontFamily: "inherit" }}>
      {/* Banda */}
      <div style={{ background: S.banda, color: "#fff", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={() => onHome && onHome()} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>← Home</button>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 11.5, opacity: 0.8 }}>Home › Controllo prezzi{voce ? ` › ${voce.titolo}` : ""}</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>💶 Controllo prezzi</div>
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

      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", marginTop: 16 }}>
        {/* Menu fisso a sinistra */}
        <nav aria-label="Menu del Controllo prezzi" style={{ width: 250, flexShrink: 0, position: "sticky", top: 12, display: "grid", gap: 14 }}>
          {gruppi.map(g => (
            <div key={g.titolo}>
              <div style={{ fontSize: 12, fontWeight: 800, color: S.grigio, textTransform: "uppercase", letterSpacing: 0.4, margin: "0 0 6px 2px" }}>{g.titolo}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {g.voci.map(v => <VoceMenu key={v.id} v={v} scelta={scelta} numero={v.id === "da-sistemare" ? numeroDaSistemare : undefined} onClick={() => apri(v)} />)}
              </div>
            </div>
          ))}
        </nav>

        {/* Contenuto */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {avviso && (
            <div role="status" style={{ marginBottom: 12, background: "#FFF8E1", border: "1px solid #F2D48A", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", gap: 10, alignItems: "center" }}>
              <span>🚧</span><span style={{ flex: 1 }}>{avviso}</span>
              <button onClick={() => setAvviso("")} aria-label="Chiudi" style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 15, color: S.grigio }}>✕</button>
            </div>
          )}
          {!voce && <Scheda style={{ padding: "14px 18px", fontSize: 13, color: S.grigio }}>Nessuna pagina del Controllo prezzi è stata data a questo utente.</Scheda>}
          {voce && voce.id === "da-sistemare" && <Scheda style={{ padding: 4 }}><DaSistemare /></Scheda>}
          {voce && voce.id === "istruzioni" && <Scheda style={{ padding: 4 }}><IstruzioniPrezziAcquisto /></Scheda>}
          {voce && voce.id === "glossario" && <GlossarioSezione conGlossarioGenerale={typeof puo === "function" && puo("glossario")} />}
          {voce && voce.id === "parametri" && <ParametriRicerca />}
          {voce && voce.id === "variazione" && <Scheda style={{ padding: 4 }}><VariazionePrezzi onNavigate={vaiA} /></Scheda>}
          {voce && voce.id === "incrementi" && <Scheda style={{ padding: 4 }}><ArticoliPrezzi /></Scheda>}
          {voce && voce.id === "famiglie" && <Scheda style={{ padding: 4 }}><FamiglieProdotto /></Scheda>}
          {voce && voce.id === "confronto" && <Scheda style={{ padding: 4 }}><ConfrontoProdotti puoFamiglie={typeof puo === "function" && puo("famiglie-prodotto")} apriFamiglie={tutte.some(v => v.id === "famiglie") ? () => apri(tutte.find(v => v.id === "famiglie")) : null} /></Scheda>}
        </div>
      </div>
      <div style={{ height: 24 }} />
    </div>
  );
}
