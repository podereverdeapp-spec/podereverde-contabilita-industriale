// Versione 414 (chat PEC, 01/12/2026) — Posta con due schede: «✉️ Mail» (la Posta della 371, invariata) e «📨 PEC».
// Ordini del Dott. Bizzarri del 30/11 e del 01/12 (13:02–16:24); giro approvato alle 16:34 (claude/pec_giro_414_01_12.md).
// - Le PEC le porta e le fa leggere a Claude la funzione del server «pec-leggi» (ogni ora dalle 7 alle 21). Questa pagina
//   le mostra e registra il lavoro delle persone: non scrive mai nella PEC (regole bloccate nel database, versione 414).
// - Ricevute raggruppate per ente, inviate per destinatario; in cima le rosse: urgenti, truffe, non lette da Claude,
//   scadute e non chiuse, mancate consegne.
// - Lavorazione (tabella ci_pec_azioni; nome e ora li scrive il database): «Giudizio giusto», «Correggo» (motivo obbligatorio),
//   «Termine giusto», «Correggo il termine» (motivo obbligatorio), «Prendo in carico», «Chiusa» (nota obbligatoria),
//   «È una truffa», «Riapri» (motivo obbligatorio).
// - Chi ha aperto la PEC e quando: funzione ci_pec_segna_aperta.
// - Avviso di malfunzionamento in cima (funzione ci_pec_stato_servizio).
// - Versione 429 (04/12/2026): riquadro della posta normale (podereverdeapp) con il segno del giro del postino e «Controlla».
// - Versione 429 (04/12/2026, ordine delle 14:06, giro approvato alle 14:37): nella fascia «← Home», «← Indietro», percorso
//   cliccabile e «Vai a un'altra sezione ▾»; tasto «📖 Istruzioni» e piccoli «?» che aprono il pezzo giusto delle istruzioni.
// La vedono le persone con il permesso «Può spedire mail dal programma» (come la Posta).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import Posta from "./Posta";
import { puoSpedireMail } from "./anagrafiche";
import { S, TestataSecretary } from "./stileSecretary";
import DocumentoIstruzioni from "./DocumentoIstruzioni";
import { ISTRUZIONI_POSTA, pezzoIstruzioni } from "./istruzioniPosta";
import { LIVELLI, NON_LETTA, ARCHIVIO, WEBMAIL_PEC, oggiRoma, inRosso, motivoRosso, raggruppa, filtra, vociMenu,
  conteggi, malfunzionamenti, quandoIt, dataBreve, giornoIt, scaduta, righeConRicevute, entiPerIndirizzo,
  statoPostaNormale, testoControllo, A_CHI_RIVOLGERSI } from "./calcoloPec";

const COLORE_LIVELLO = { "TRUFFA SOSPETTA": "#7B1FA2", URGENTE: S.rosso, IMPORTANTE: S.arancio, "DA ARCHIVIARE": S.verde, "POCO IMPORTANTE": S.grigio };
const PAGINA = 1000;   // il database dà al massimo 1000 righe per lettura: si legge a pagine
const CAMPI = "id, cartella, direzione, tipo_pec, riferimento_message_id, message_id, data_pec, mittente, destinatari, oggetto, testo, allegati, numero_allegati, percorso_eml, dimensione, troppo_grande, ente, tipo_ente, rete_mittenti, stato_lettura, tentativi, livello_claude, riassunto, cosa_fare, scadenza_claude, scadenza_testo, importi, frasi, possibile_termine, letto_in_parte, motivo_livello, letta_da_claude_il, costo_usd, livello, motivo_correzione, giudizio_confermato, scadenza, motivo_correzione_termine, termine_confermato, stato, nota_stato, stato_il, stato_da_nome, letta_da, consegnata, mancata_consegna, avviso_esito";

const pulsante = (pieno, colore = S.verde) => ({ height: 34, padding: "0 14px", borderRadius: 4, border: `1.5px solid ${colore}`, background: pieno ? colore : "#fff", color: pieno ? "#fff" : colore, fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: S.font });
const campo = { height: 34, padding: "0 8px", borderRadius: 4, border: `1.5px solid ${S.bordo}`, fontSize: 13.5, background: "#fff", color: S.testo, fontFamily: S.font, boxSizing: "border-box" };
const riquadro = { background: S.carta, border: `1.5px solid ${S.bordo}`, borderRadius: 4, padding: "12px 16px", marginBottom: 12 };

function Etichetta({ testo, colore }) {
  return <span style={{ display: "inline-block", background: colore, color: "#fff", borderRadius: 4, padding: "2px 8px", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>{testo}</span>;
}

function EtichettaLivello({ r }) {
  if (r.solo_ricevute) return <Etichetta testo={r.mancata_consegna ? "MANCATA CONSEGNA · PEC non trovata in Inviata" : "PEC non trovata in Inviata: solo le ricevute"} colore={r.mancata_consegna ? S.rosso : S.grigio} />;
  if (r.direzione === "inviata") return r.mancata_consegna ? <Etichetta testo="MANCATA CONSEGNA" colore={S.rosso} /> : r.consegnata ? <Etichetta testo="consegnata" colore={S.verde} /> : <Etichetta testo="ricevuta di consegna non trovata" colore={S.grigio} />;
  if (r.stato_lettura === NON_LETTA) return <Etichetta testo="NON LETTA DA CLAUDE" colore={S.rosso} />;
  if (r.stato_lettura === ARCHIVIO) return <Etichetta testo="archivio – non letta da Claude" colore={S.grigio} />;
  if (r.stato_lettura === "da leggere") return <Etichetta testo="Claude la legge al prossimo giro" colore={S.grigio} />;
  return r.livello ? <Etichetta testo={r.livello} colore={COLORE_LIVELLO[r.livello] || S.grigio} /> : null;
}

// Versione 429: il «?» accanto ai punti difficili apre solo il pezzo giusto delle istruzioni (scelta «1 E 2» delle 14:20)
const AiutoContesto = createContext(null);
export function Aiuto({ parte, titolo = "Come funziona" }) {
  const apri = useContext(AiutoContesto);
  if (!apri) return null;
  return <button type="button" onClick={e => { e.stopPropagation(); apri(parte); }} title={titolo} aria-label={titolo}
    style={{ width: 24, height: 24, borderRadius: 12, border: `1.5px solid ${S.verde}`, background: "#fff", color: S.verde, fontWeight: 800, fontSize: 13, lineHeight: "20px", padding: 0, cursor: "pointer", flex: "0 0 auto", fontFamily: S.font }}>?</button>;
}
function FinestraAiuto({ parte, onChiudi, onTutte }) {
  // Esc chiude SOLO questo riquadro: lo prende per primo (fase di cattura) e non lo lascia arrivare alla mail aperta sotto
  useEffect(() => { const k = e => { if (e.key === "Escape") { e.stopImmediatePropagation(); onChiudi(); } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); }, [onChiudi]);
  const pezzo = pezzoIstruzioni(parte);
  // sopra tutto, anche sopra la finestra di una mail aperta (che sta a 1000)
  return <div role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) onChiudi(); }}
    style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div style={{ background: "#fff", borderRadius: 8, padding: "6px 6px 14px", width: "min(820px, 96vw)", maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.3)" }}>
      {pezzo ? <DocumentoIstruzioni doc={pezzo} incorporato /> : <div style={{ padding: 14 }}>Questa parte delle istruzioni non si trova: apri le istruzioni intere.</div>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", padding: "0 12px" }}>
        <button onClick={onTutte} style={pulsante(false)}>📖 Leggi tutte le istruzioni</button>
        <button onClick={onChiudi} style={pulsante(true)}>Chiudi</button>
      </div>
    </div>
  </div>;
}

// Fascia scura della Posta: come quella di Secretary, con i rinvii (modello della sezione «Analisi dei costi e dei ricavi», 424)
const ETICHETTE = { mail: "Mail", pec: "PEC", istruzioni: "Istruzioni" };
const tastoFascia = { background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.45)", borderRadius: 6, padding: "7px 12px", cursor: "pointer", fontWeight: 700, fontSize: 14, fontFamily: S.font, whiteSpace: "nowrap" };
const voceSentiero = { background: "none", border: "none", color: "#fff", padding: 0, cursor: "pointer", textDecoration: "underline", fontSize: 13, fontFamily: S.font, opacity: 0.9 };
function FasciaPosta({ vista, onHome, onIndietro, testoIndietro, onPosta, vaiA, sezioni }) {
  const [menu, setMenu] = useState(false);
  const elenco = Array.isArray(sezioni) ? sezioni : [];
  return (
    <div style={{ background: "#0B233B url(/secretary/fascia.png) right center / auto 100% no-repeat", minHeight: 85, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "10px 34px" }}>
      <button onClick={onHome} style={tastoFascia}>← Home</button>
      <button onClick={onIndietro} style={tastoFascia}>{testoIndietro}</button>
      <div style={{ flex: "1 1 260px", minWidth: 200 }}>
        <nav aria-label="Percorso" style={{ color: "#fff", fontSize: 13, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={onHome} style={voceSentiero}>Home</button><span aria-hidden="true">›</span>
          <button onClick={onPosta} style={voceSentiero}>Posta</button><span aria-hidden="true">›</span>
          <span style={{ fontWeight: 700 }}>{ETICHETTE[vista]}</span>
        </nav>
        <h1 style={{ margin: "2px 0 0", color: "#fff", fontFamily: S.font, fontSize: 36, fontWeight: 700 }}>Posta</h1>
      </div>
      {elenco.length > 0 && vaiA && (
        <div style={{ position: "relative" }}>
          <button onClick={() => setMenu(v => !v)} style={{ ...tastoFascia, background: "#fff", color: S.testo, border: "none" }}>Vai a un'altra sezione ▾</button>
          {menu && (
            <div style={{ position: "absolute", right: 0, top: "110%", zIndex: 30, background: "#fff", border: `1px solid ${S.bordo}`, borderRadius: 8, boxShadow: "0 6px 20px rgba(0,0,0,0.15)", minWidth: 260, maxHeight: 360, overflowY: "auto" }}>
              {elenco.map(s => (
                <button key={s.id} onClick={() => { setMenu(false); vaiA(s.id); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", background: "transparent", border: "none", borderBottom: `1px solid ${S.bordo}`, cursor: "pointer", color: S.testo, fontSize: 13.5, fontFamily: S.font }}>{s.label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Scheda «PEC» e scheda «Mail» insieme: è la pagina «Posta in arrivo e inviata» dalla versione 414.
// Versione 429: «onHome», «onIndietro» (pagina da cui si è entrati in Posta), «haProvenienza», «vaiA» e «sezioni» arrivano da App.jsx.
export default function PostaDueSchede({ versione, onHome, onIndietro, haProvenienza = false, vaiA, sezioni }) {
  // si apre sulla «Mail», come prima; sulla «PEC» quando ci si arriva da un avviso della PEC (Home) (ricontrollo, difetto 12)
  const [scheda, setScheda] = useState(() => { try { const x = sessionStorage.getItem("posta-scheda"); sessionStorage.removeItem("posta-scheda"); return x === "pec" ? "pec" : "mail"; } catch { return "mail"; } });
  // versione 429: le viste già viste dentro la Posta, per «← Indietro» (si azzera uscendo dalla pagina o ricaricandola)
  const [storia, setStoria] = useState([]);
  const [aiuto, setAiuto] = useState(null);
  const vai = v => { if (v === scheda) return; setStoria(st => [...st, scheda]); setScheda(v); };
  const indietro = () => {
    if (storia.length) { const s = [...storia]; const v = s.pop(); setStoria(s); setScheda(v); return; }
    if (onIndietro) onIndietro(); else if (onHome) onHome();
  };
  const testoIndietro = storia.length || haProvenienza ? "← Indietro" : "← Indietro (Home)";
  const [servizio, setServizio] = useState(null);
  const leggiServizio = useCallback(() => { supabase.rpc("ci_pec_stato_servizio").then(({ data }) => setServizio(data || null), () => {}); }, []);
  useEffect(() => { leggiServizio(); const t = setInterval(leggiServizio, 5 * 60 * 1000); return () => clearInterval(t); }, [leggiServizio]);
  const guasti = malfunzionamenti(servizio);
  return (
    <AiutoContesto.Provider value={setAiuto}>
    <div style={{ background: S.sfondo, minHeight: "100vh", fontFamily: S.font, color: S.testo }}>
      <TestataSecretary versione={versione} />
      <FasciaPosta vista={scheda} onHome={() => onHome && onHome()} onIndietro={indietro} testoIndietro={testoIndietro} onPosta={() => vai("mail")} vaiA={vaiA} sezioni={sezioni} />
      <div style={{ padding: "14px 34px 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[["mail", "✉️ Mail"], ["pec", "📨 PEC"], ["istruzioni", "📖 Istruzioni"]].map(([k, l]) => (
          <button key={k} onClick={() => vai(k)} style={{ ...pulsante(scheda === k), height: 40, fontSize: 16, padding: "0 22px" }}>{l}</button>
        ))}
      </div>
      <div style={{ padding: "12px 34px 34px" }}>
        {scheda === "istruzioni" ? <DocumentoIstruzioni doc={ISTRUZIONI_POSTA} /> : <>
        {/* avviso di malfunzionamento sopra tutte e due le schede (ricontrollo, difetto 6) */}
        {/* versione 429: posta normale (podereverdeapp) – segno del giro del postino e «Controlla» */}
        <RiquadroPostaNormale servizio={servizio} onAggiorna={leggiServizio} />
        {guasti.length > 0 && (
          <div style={{ ...riquadro, borderLeft: `6px solid ${S.rosso}`, background: S.rossoChiaro }}>
            <div style={{ fontWeight: 700, color: S.rosso, fontSize: 16, marginBottom: 4 }}>⚠️ Malfunzionamento della posta</div>
            {guasti.map((g, i) => <div key={i} style={{ fontSize: 14 }}>{g}</div>)}
          </div>
        )}
        {scheda === "mail" ? <Posta onAiuto={setAiuto} /> : <SchedaPec servizio={servizio} onAggiorna={leggiServizio} />}
        </>}
      </div>
      {aiuto && <FinestraAiuto parte={aiuto} onChiudi={() => setAiuto(null)} onTutte={() => { setAiuto(null); vai("istruzioni"); }} />}
    </div>
    </AiutoContesto.Provider>
  );
}

// ---- Versione 429: riquadro della posta normale (decisioni del Dott. Bizzarri del 04/12/2026: 11:59, 12:06, 12:31 «B»,
// 12:48 «C», 12:52 «OK INIZIA A COSTRUIRLA»). Il messaggio lo vedono tutti quelli che hanno la Posta; il tasto «Controlla»
// solo chi ha «Può spedire mail» (lo controlla anche il server). «Controlla» apre Gmail della casella podereverdeapp in una
// scheda nuova e intanto confronta le mail degli ultimi 7 giorni con il Registro delle Comunicazioni.
export const GMAIL_PODEREVERDE = "https://mail.google.com/mail/u/?authuser=podereverdeapp@gmail.com";
export function RiquadroPostaNormale({ servizio, onAggiorna }) {
  const [lavoro, setLavoro] = useState(null);        // "controlla" | "porta" | null
  const [esito, setEsito] = useState(null);          // controllo appena fatto (o errore)
  const [gmailAperto, setGmailAperto] = useState(false);
  if (!servizio) return null;
  const stato = statoPostaNormale(servizio);
  const puoControllare = servizio.puo_controllare === true;
  const controllo = esito?.controllo || servizio.ultimo_controllo || null;
  const mancanti = controllo?.esito === "mancanti" && Array.isArray(controllo.elenco_mancanti) ? controllo.elenco_mancanti : [];
  // caso brutto 1: le mail ci sono tutte, ma il postino automatico è fermo
  const tutteMaFermo = stato?.livello === "rosso" && controllo?.esito === "tutte presenti" && servizio.ultimo_giro_postino
    && new Date(controllo.fatto_il) > new Date(servizio.ultimo_giro_postino);
  if (!stato && !puoControllare) return null;

  const chiama = async (azione, codici) => {
    setLavoro(azione); setEsito(null);
    try {
      const { data, error } = await supabase.functions.invoke("posta-controlla", { body: { azione, codici } });
      let corpo = data;
      if (error) { try { corpo = await error.context?.json(); } catch { corpo = null; } }
      if (corpo?.controllo) setEsito({ controllo: corpo.controllo, portate: corpo.portate || null, errore: corpo.ok ? null : corpo.errore });
      else setEsito({ errore: corpo?.errore || error?.message || "Controllo non riuscito" });
    } catch (e) {
      // computer senza rete: mai «posta ferma», solo «non riesco a controllare adesso» (caso brutto 11)
      setEsito({ errore: "Non riesco a controllare adesso: " + String(e?.message || e) });
    } finally {
      setLavoro(null);
      onAggiorna && onAggiorna();
    }
  };
  const controlla = () => {
    // la scheda di Gmail si apre subito, dentro il clic (altrimenti il browser la blocca)
    try { window.open(GMAIL_PODEREVERDE, "_blank", "noopener"); setGmailAperto(true); } catch { setGmailAperto(false); }
    chiama("controlla");
  };
  const colore = stato?.livello === "rosso" ? S.rosso : stato?.livello === "arancio" ? S.arancio : stato?.livello === "grigio" ? S.grigio : S.verde;
  const fondo = stato?.livello === "rosso" ? S.rossoChiaro : stato?.livello === "arancio" ? S.arancioChiaro : stato?.livello === "grigio" ? S.grigioChiaro : S.carta;
  return (
    <div style={{ ...riquadro, borderLeft: `6px solid ${colore}`, background: fondo }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 360px" }}>
          <div style={{ fontWeight: 700, color: colore, fontSize: 16, marginBottom: 4 }}>
            {stato ? `⚠️ ${stato.titolo}` : "✉️ Posta normale (podereverdeapp)"}
          </div>
          {stato && <div style={{ fontSize: 14 }}>{stato.testo}</div>}
          {tutteMaFermo && <div style={{ fontSize: 14, marginTop: 4, fontWeight: 700 }}>Le mail ci sono tutte, ma il postino automatico è fermo dalle ore {quandoIt(servizio.ultimo_giro_postino)}: avvisa il Dott. Bizzarri, solo lui può riavviare il postino.</div>}
          {stato && !puoControllare && <div style={{ fontSize: 14, marginTop: 4, fontWeight: 700, display: "flex", gap: 8, alignItems: "center" }}>{A_CHI_RIVOLGERSI}<Aiuto parte="posta-normale" titolo="Che cosa vuol dire «Posta normale ferma»" /></div>}
          {!stato && <div style={{ fontSize: 13.5, color: S.grigio }}>Il postino è passato alle ore {quandoIt(servizio.ultimo_giro_postino)}. Se hai un dubbio, controlla che ci siano tutte le mail.</div>}
        </div>
        {puoControllare && <Aiuto parte="controlla" titolo="Come funziona «Controlla»" />}
        {puoControllare && (
          <button disabled={!!lavoro} onClick={controlla} style={{ ...pulsante(true, stato ? colore : S.verde), height: 40, opacity: lavoro ? 0.6 : 1 }}
            title="Apre la posta di Google della casella podereverdeapp in una scheda nuova e controlla che le mail degli ultimi 7 giorni siano tutte nel programma">
            {lavoro === "controlla" ? "Controllo in corso…" : stato ? "Controlla – accedi alla mail Google da qui" : "Controlla la posta"}
          </button>
        )}
      </div>
      {puoControllare && gmailAperto && lavoro === "controlla" && (
        <div style={{ fontSize: 13.5, marginTop: 8 }}>La posta di Google si apre in una scheda nuova (se non la vedi, il browser l'ha bloccata: permetti le finestre per questo sito): guarda in alto a destra che l'account sia <b>podereverdeapp@gmail.com</b>. Il controllo qui non dipende da chi è collegato a Gmail.</div>
      )}
      {puoControllare && esito?.errore && !esito.controllo && <div style={{ fontSize: 14, marginTop: 8, color: S.rosso }}>{esito.errore}</div>}
      {controllo && (puoControllare || stato) && (
        <div style={{ fontSize: 14, marginTop: 8 }}>{testoControllo(controllo)}</div>
      )}
      {puoControllare && esito?.portate && (
        <div style={{ fontSize: 13.5, marginTop: 4 }}>
          {esito.portate.ok ? `Il postino ha portato ${esito.portate.portate} mail: ${esito.portate.registrate} entrate nel programma, ${esito.portate.gia_presenti} già presenti, ${esito.portate.bloccate} tenute fuori come spam.` : `Il postino non è riuscito a portare le mail: ${esito.portate.errore || "errore sconosciuto"}.`}
        </div>
      )}
      {puoControllare && mancanti.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Mail nella casella ma non nel programma:</div>
          <table style={{ borderCollapse: "collapse", fontSize: 13.5, width: "100%", background: "#fff" }}>
            <thead><tr>{["Ricevuta", "Mittente", "Oggetto"].map(t => <th key={t} style={{ textAlign: "left", borderBottom: `1.5px solid ${S.bordo}`, padding: "4px 8px" }}>{t}</th>)}</tr></thead>
            <tbody>{mancanti.map(m => (
              <tr key={m.codice}><td style={{ padding: "4px 8px", whiteSpace: "nowrap" }}>{quandoIt(m.data)}</td><td style={{ padding: "4px 8px" }}>{m.da}</td><td style={{ padding: "4px 8px" }}>{m.oggetto}</td></tr>
            ))}</tbody>
          </table>
          <div style={{ fontSize: 13.5, marginTop: 6 }}>Che cosa fare: premi «Fai entrare adesso le mail mancanti». Se non entrano, avvisa il Dott. Bizzarri: solo lui può riavviare il postino. Intanto le mail le trovi nella posta di Google.</div>
<div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
          <button disabled={!!lavoro} onClick={() => chiama("porta", mancanti.slice(0, 20).map(m => m.codice))} style={{ ...pulsante(true, S.verde), opacity: lavoro ? 0.6 : 1 }}>
            {lavoro === "porta" ? "Le sto facendo entrare…" : mancanti.length > 20 ? "Fai entrare adesso le prime 20 mail mancanti" : "Fai entrare adesso le mail mancanti"}
          </button>
          <Aiuto parte="fai-entrare" titolo="Come funziona «Fai entrare adesso le mail mancanti»" /></div>
        </div>
      )}
    </div>
  );
}

export function SchedaPec({ servizio, onAggiorna }) {
  const [puo, setPuo] = useState(null);
  const [righe, setRighe] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const VUOTI = { testo: "", livello: "", ente: "", tipoEnte: "", direzione: "", stato: "", lettaDa: "", scadenza: "", allegati: "", anno: "", mese: "", consegna: "" };
  const [f, setF] = useState(VUOTI);
  const [aperta, setAperta] = useState(null);
  const [chiusi, setChiusi] = useState(new Set());   // gruppi chiusi dalla persona
  const [apertaVolte, setApertaVolte] = useState(0);   // fa rileggere chi l'ha aperta dopo la registrazione
  const [erroreApertura, setErroreApertura] = useState("");   // prima del «return» anticipato (secondo ricontrollo, difetto A)
  const testiAllegati = useRef(new Map());   // il testo degli allegati si legge una volta sola per PEC (difetto D)
  const oggi = oggiRoma();

  const carica = useCallback(async () => {
    setErrore("");
    try {
      // a pagine, con un ordine che non cambia fra una pagina e l'altra; si smette solo a pagina vuota (ricontrollo, difetto 8)
      const aPagine = async (tabella, campi) => {
        const tutte = [];
        for (let da = 0; ; da += PAGINA) {
          const { data, error } = await supabase.from(tabella).select(campi).order("data_pec", { ascending: false }).order("id", { ascending: false }).range(da, da + PAGINA - 1);
          if (error) throw error;
          if (!data || data.length === 0) break;
          tutte.push(...data);
        }
        // senza doppioni: una PEC arrivata durante la lettura sposta le pagine (secondo ricontrollo, difetto G)
        const visti = new Set();
        return tutte.filter(x => (visti.has(x.id) ? false : (visti.add(x.id), true)));
      };
      const tutte = await aPagine("ci_v_pec", CAMPI);
      // il testo letto dagli allegati, per la ricerca (la vista non lo porta; ricontrollo, difetto 3)
      try {
        const mancano = tutte.filter(r => !testiAllegati.current.has(r.id)).map(r => r.id);
        for (let k = 0; k < mancano.length; k += 200) {
          const { data, error } = await supabase.from("ci_pec_messaggi").select("id, testo_allegati").in("id", mancano.slice(k, k + 200));
          if (error) throw error;
          // si tiene da parte solo il testo delle PEC già passate da Claude (terzo ricontrollo, difetto N2)
          const pronte = new Set(tutte.filter(r => r.stato_lettura !== "da leggere").map(r => r.id));
          (data || []).forEach(x => { if (pronte.has(x.id)) testiAllegati.current.set(x.id, x.testo_allegati || ""); else tutte.find(r => r.id === x.id).testo_allegati = x.testo_allegati || ""; });
        }
        tutte.forEach(r => { if (testiAllegati.current.has(r.id)) r.testo_allegati = testiAllegati.current.get(r.id); });
      } catch { /* senza il testo degli allegati la ricerca guarda il resto */ }
      setRighe(tutte);
      if (onAggiorna) onAggiorna();
    } catch (e) { setErrore("Le PEC non si leggono: " + (e.message || e)); }
    setCaricamento(false);
  }, [onAggiorna]);

  useEffect(() => {
    puoSpedireMail().then(setPuo);
    carica();
    const t = setInterval(carica, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [carica]);

  const tutte = useMemo(() => righeConRicevute(righe), [righe]);   // ricevute legate alle inviate (ricontrollo, difetti 1 e 2)
  const enti = useMemo(() => entiPerIndirizzo(tutte), [tutte]);
  const voci = useMemo(() => vociMenu(tutte, enti), [tutte, enti]);
  const visibili = useMemo(() => filtra(tutte, f, oggi, enti), [tutte, f, oggi, enti]);
  const gruppi = useMemo(() => raggruppa(visibili, oggi, enti), [visibili, oggi, enti]);
  const numeri = useMemo(() => conteggi(tutte, oggi), [tutte, oggi]);

  if (puo === false) return <div style={{ ...riquadro, borderLeft: `4px solid ${S.rosso}` }}>Le PEC le vedono solo le persone con il permesso «Può spedire mail dal programma» (cartella «Accessi»).</div>;

  const cambia = (k, v) => setF(x => ({ ...x, [k]: v }));
  // l'apertura si registra e poi si rilegge, così il nome compare subito (ricontrollo, difetto 4)
  const apri = r => {
    setAperta(r); setErroreApertura("");
    if (r.solo_ricevute) return;
    supabase.rpc("ci_pec_segna_aperta", { p_pec: r.id }).then(async ({ error }) => {
      if (error) { setErroreApertura("Apertura non registrata: " + error.message); return; }
      // si rilegge solo questa PEC (secondo ricontrollo, difetto D)
      const { data } = await supabase.from("ci_v_pec").select("id, letta_da").eq("id", r.id);
      const ld = data?.[0]?.letta_da;
      setRighe(rr => rr.map(x => (x.id === r.id ? { ...x, letta_da: ld ?? x.letta_da } : x)));
      setApertaVolte(n => n + 1);
    }, e => setErroreApertura("Apertura non registrata: " + (e.message || e)));
  };
  const azzera = () => setF({ ...VUOTI, direzione: f.direzione });

  return (
    <div>
      {errore && <div style={{ ...riquadro, borderLeft: `6px solid ${S.rosso}`, color: S.rosso, fontWeight: 700 }}>{errore}</div>}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        {numeri.urgenti > 0 && <button onClick={() => setF({ ...VUOTI, direzione: "ricevuta", livello: "URGENTI E TRUFFE" })} style={{ border: "none", background: "none", padding: 0, cursor: "pointer" }} title="Mostra le urgenti"><Etichetta testo={`${numeri.urgenti} urgenti o truffe da guardare`} colore={S.rosso} /></button>}
        {numeri.nonLette > 0 && <button onClick={() => setF({ ...VUOTI, direzione: "ricevuta", livello: "NON LETTA" })} style={{ border: "none", background: "none", padding: 0, cursor: "pointer" }} title="Mostra le non lette da Claude"><Etichetta testo={`${numeri.nonLette} non lette da Claude`} colore={S.rosso} /></button>}
        {numeri.scadute > 0 && <button onClick={() => setF({ ...VUOTI, direzione: "ricevuta", scadenza: "scadute" })} style={{ border: "none", background: "none", padding: 0, cursor: "pointer" }} title="Mostra le scadute"><Etichetta testo={`${numeri.scadute} scadute e non chiuse`} colore={S.rosso} /></button>}
        {numeri.mancateConsegne > 0 && <button onClick={() => setF({ ...VUOTI, direzione: "inviata", consegna: "mancata" })} style={{ border: "none", background: "none", padding: 0, cursor: "pointer" }} title="Mostra le inviate"><Etichetta testo={`${numeri.mancateConsegne} mancate consegne`} colore={S.rosso} /></button>}
        {servizio && <span style={{ fontSize: 12.5, color: S.tenue }}>Ultima lettura della casella riuscita: {quandoIt(servizio.ultimo_ritiro_riuscito)} · spesa di Claude nel mese: {Number(servizio.spesa_mese_usd || 0).toFixed(2)} USD</span>}
      </div>

      <div style={{ ...riquadro, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input value={f.testo} onChange={e => cambia("testo", e.target.value)} placeholder="🔎 Cerca: ente o argomento (anche nel testo e nei nomi degli allegati)" style={{ ...campo, flex: "1 1 340px" }} />
        <select value={f.direzione} onChange={e => cambia("direzione", e.target.value)} style={campo}>
          <option value="ricevuta">Ricevute</option><option value="inviata">Inviate</option><option value="">Ricevute e inviate</option>
        </select>
        <select value={f.livello} onChange={e => cambia("livello", e.target.value)} style={campo}>
          <option value="">Livello: tutti</option>{LIVELLI.map(l => <option key={l} value={l}>{l}</option>)}
          <option value="URGENTI E TRUFFE">Urgenti e truffe</option><option value="NON LETTA">NON LETTA DA CLAUDE</option><option value="ARCHIVIO">Archivio – non letta da Claude</option>
        </select>
        <Aiuto parte="livelli" titolo="Che cosa vogliono dire urgente, importante, truffa sospetta…" />
        <select value={f.ente} onChange={e => cambia("ente", e.target.value)} style={{ ...campo, maxWidth: 260 }}>
          <option value="">Ente: tutti</option>{voci.enti.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select value={f.tipoEnte} onChange={e => cambia("tipoEnte", e.target.value)} style={campo}>
          <option value="">Tipo di ente: tutti</option>{voci.tipiEnte.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select value={f.stato} onChange={e => cambia("stato", e.target.value)} style={campo}>
          <option value="">Stato: tutti</option><option>Da guardare</option><option>Presa in carico</option><option>Chiusa</option>
        </select>
        <select value={f.lettaDa} onChange={e => cambia("lettaDa", e.target.value)} style={campo}>
          <option value="">Letta da: tutti</option><option value="nessuno">Non aperta da nessuno</option>{voci.lettori.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select value={f.scadenza} onChange={e => cambia("scadenza", e.target.value)} style={campo}>
          <option value="">Scadenza: tutte</option><option value="scadute">Scadute e non chiuse</option><option value="con">Con un termine</option>
        </select>
        <select value={f.allegati} onChange={e => cambia("allegati", e.target.value)} style={campo}>
          <option value="">Allegati: tutte</option><option value="con">Con allegati</option><option value="senza">Senza allegati</option>
        </select>
        <select value={f.consegna} onChange={e => cambia("consegna", e.target.value)} style={campo}>
          <option value="">Consegna: tutte</option><option value="mancata">Mancata consegna</option>
        </select>
        <select value={f.anno} onChange={e => cambia("anno", e.target.value)} style={campo}>
          <option value="">Anno: tutti</option>{voci.anni.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select value={f.mese} onChange={e => cambia("mese", e.target.value)} style={campo}>
          <option value="">Mese: tutti</option>{["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"].map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}
        </select>
        <button onClick={azzera} style={pulsante(false)}>Togli i filtri</button>
        <a href={WEBMAIL_PEC} target="_blank" rel="noopener noreferrer" style={{ ...pulsante(true), display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Apri la casella PEC ↗</a>
        <button onClick={carica} style={pulsante(false)}>Aggiorna</button>
      </div>

      {caricamento ? <div style={{ ...riquadro, color: S.tenue }}>⏳ Lettura delle PEC…</div> : (
        <div>
          <div style={{ fontSize: 13, color: S.tenue, margin: "0 0 6px" }}>{visibili.length} PEC in {gruppi.length} {f.direzione === "inviata" ? "destinatari" : "gruppi"}. In rosso: urgenti, truffe, non lette da Claude, scadute e non chiuse, mancate consegne.</div>
          {gruppi.length === 0 && <div style={{ ...riquadro, color: S.tenue }}>Nessuna PEC con questi filtri.</div>}
          {gruppi.map(g => {
            const chiuso = chiusi.has(g.nome);
            return (
              <div key={g.nome} style={{ ...riquadro, padding: 0, borderLeft: `5px solid ${g.rosse ? S.rosso : S.bordo}` }}>
                <button onClick={() => setChiusi(s => { const n = new Set(s); n.has(g.nome) ? n.delete(g.nome) : n.add(g.nome); return n; })}
                  style={{ width: "100%", textAlign: "left", background: "none", border: "none", padding: "10px 14px", cursor: "pointer", fontFamily: S.font, display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 13 }}>{chiuso ? "▶" : "▼"}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: S.testo }}>{g.nome}</span>
                  <span style={{ fontSize: 13, color: S.tenue }}>{g.pec.length} PEC · ultima {dataBreve(g.ultima)}</span>
                  {g.rosse > 0 && <Etichetta testo={`${g.rosse} in rosso`} colore={S.rosso} />}
                </button>
                {!chiuso && (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                    <tbody>
                      {g.pec.map(r => {
                        const rossa = inRosso(r, oggi);
                        return (
                          <tr key={r.id} onClick={() => apri(r)} style={{ cursor: "pointer", background: rossa ? S.rossoChiaro : "#fff", borderTop: `1px solid ${S.bordo}` }}>
                            <td style={{ padding: "6px 14px", whiteSpace: "nowrap", width: 95 }}>{dataBreve(r.data_pec)}</td>
                            <td style={{ padding: "6px 8px", width: 200 }}><EtichettaLivello r={r} /></td>
                            <td style={{ padding: "6px 8px", fontWeight: rossa ? 700 : 400 }}>{r.oggetto || "(senza oggetto)"}{r.numero_allegati > 0 && <span style={{ color: S.tenue }}> · 📎 {r.numero_allegati}</span>}
                              {r.direzione === "ricevuta" && r.scadenza && <div style={{ fontSize: 12.5, color: scaduta(r, oggi) ? S.rosso : S.tenue, fontWeight: scaduta(r, oggi) ? 700 : 400 }}>Termine: {giornoIt(r.scadenza)}{r.termine_confermato ? " (confermato)" : " (da verificare)"}</div>}
                              {r.possibile_termine && !r.scadenza && <div style={{ fontSize: 12.5, color: S.arancio, fontWeight: 700 }}>possibile termine – da verificare</div>}</td>
                            <td style={{ padding: "6px 8px", width: 150, fontSize: 12.5, color: S.tenue }}>{r.stato}{r.stato_da_nome && r.stato !== "Da guardare" ? ` · ${r.stato_da_nome}` : ""}</td>
                            <td style={{ padding: "6px 14px", width: 180, fontSize: 12.5, color: S.tenue }}>{r.letta_da ? `aperta da ${r.letta_da}` : "non aperta da nessuno"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      )}
      {erroreApertura && <div style={{ ...riquadro, borderLeft: `6px solid ${S.rosso}`, color: S.rosso, fontWeight: 700 }}>{erroreApertura}</div>}
      {aperta && (() => { const r = tutte.find(x => x.id === aperta.id) || aperta; return <DettaglioPec key={r.id} giro={apertaVolte} r={r} ricevute={r.ricevute || []} oggi={oggi} onChiudi={() => setAperta(null)} onFatto={carica} motivo={motivoRosso(r, oggi)} />; })()}
    </div>
  );
}

async function apriFile(percorso, nome, scarica = false) {
  const { data, error } = await supabase.storage.from("pec").createSignedUrl(percorso, 300, scarica ? { download: nome || true } : undefined);
  if (error) throw new Error(error.message);
  window.open(data.signedUrl, "_blank", "noopener");
}

function Riga({ titolo, children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "190px 1fr", gap: 10, padding: "4px 0", fontSize: 14 }}><div style={{ color: S.tenue }}>{titolo}</div><div style={{ whiteSpace: "pre-wrap" }}>{children}</div></div>;
}

function DettaglioPec({ r, ricevute, oggi, onChiudi, onFatto, motivo, giro }) {
  const [azione, setAzione] = useState(null);   // null | nome dell'azione con modulo
  const [nota, setNota] = useState("");
  const [livello, setLivello] = useState("");
  const [data, setData] = useState("");
  const [lavoro, setLavoro] = useState(false);
  const [msg, setMsg] = useState("");
  const [conferma, setConferma] = useState(null);   // allegato di una truffa: si chiede prima di aprirlo
  const [storia, setStoria] = useState([]);
  const [aperture, setAperture] = useState([]);
  const truffa = r.livello === "TRUFFA SOSPETTA";

  const leggiStoria = useCallback(async () => {
    const { data: a } = await supabase.from("ci_pec_azioni").select("id, azione, livello_nuovo, scadenza_nuova, nota, autore, quando").eq("pec_id", r.id).order("quando");
    const ids = [...new Set((a || []).map(x => x.autore))];
    const nomi = new Map();
    if (ids.length) {
      const { data: p } = await supabase.from("profili").select("id, nome, cognome").in("id", ids);
      (p || []).forEach(x => nomi.set(x.id, [x.nome, x.cognome].filter(Boolean).join(" ") || x.id));
    }
    setStoria((a || []).map(x => ({ ...x, chi: nomi.get(x.autore) || "utente" })));
    // chi l'ha aperta e quando (ricontrollo, difetto 4)
    const { data: ap } = await supabase.from("ci_pec_aperture").select("utente, prima_apertura, ultima_apertura, aperture").eq("pec_id", r.id).order("prima_apertura");
    const idsAp = [...new Set((ap || []).map(x => x.utente))].filter(x => !nomi.has(x));
    if (idsAp.length) {
      const { data: p2 } = await supabase.from("profili").select("id, nome, cognome").in("id", idsAp);
      (p2 || []).forEach(x => nomi.set(x.id, [x.nome, x.cognome].filter(Boolean).join(" ") || x.id));
    }
    setAperture((ap || []).map(x => ({ ...x, chi: nomi.get(x.utente) || "utente" })));
  }, [r.id]);
  useEffect(() => { if (!r.solo_ricevute) leggiStoria(); }, [leggiStoria, r.solo_ricevute, giro]);
  // con un modulo aperto, Esc e il clic sullo sfondo non chiudono (la nota non si perde; ricontrollo, difetto 15.3)
  // la domanda è dentro la pagina, non una finestra del browser (versione 371: nel browser di Claude si chiudevano da sole con «no»)
  const [chiedoChiusura, setChiedoChiusura] = useState(false);
  const chiudi = useCallback(() => { if (azione && (nota.trim() || livello || data)) setChiedoChiusura(true); else onChiudi(); }, [azione, nota, livello, data, onChiudi]);
  useEffect(() => { const k = e => { if (e.key === "Escape") chiudi(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [chiudi]);

  const registra = async (nome, extra = {}) => {
    setLavoro(true); setMsg("");
    const { error } = await supabase.from("ci_pec_azioni").insert({ pec_id: r.id, azione: nome, ...extra });
    setLavoro(false);
    if (error) { setMsg("Non registrato: " + error.message); return; }
    setAzione(null); setNota(""); setLivello(""); setData("");
    setMsg(`Registrato: «${nome}».`);
    await leggiStoria(); onFatto();
  };
  const conMotivo = (nome, extra = {}) => {
    // «È una truffa»: il motivo non è obbligatorio (giro B6; ricontrollo, difetto 15.1)
    if (nome !== "È una truffa" && nota.trim().length < 3) { setMsg("Scriva il motivo (almeno 3 lettere): senza, il database non registra."); return; }
    registra(nome, nota.trim() ? { nota: nota.trim(), ...extra } : extra);
  };
  const apriAllegato = async a => {
    try { await apriFile(a.percorso, a.nome); } catch (e) { setMsg("L'allegato non si apre: " + e.message); }
  };

  const ricevuta = r.direzione === "ricevuta";
  const letta = r.stato_lettura === "letta da Claude";
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(13,31,51,0.45)", zIndex: 50, display: "flex", justifyContent: "center", alignItems: "flex-start", overflowY: "auto", padding: "30px 12px" }} onClick={chiudi}>
      <div style={{ background: S.carta, width: "min(1000px, 100%)", borderRadius: 6, padding: "18px 22px", fontFamily: S.font, color: S.testo }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{r.oggetto || "(senza oggetto)"}</div>
            <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}><EtichettaLivello r={r} />{motivo && motivo.split(" · ").filter(x => x !== r.livello && !(x === "NON LETTA DA CLAUDE" && r.stato_lettura === NON_LETTA) && !(x === "MANCATA CONSEGNA" && r.direzione === "inviata")).map(x => <Etichetta key={x} testo={x} colore={S.rosso} />)}<Etichetta testo={r.stato} colore={r.stato === "Chiusa" ? S.verde : r.stato === "Presa in carico" ? S.arancio : S.grigio} /></div>
          </div>
          <button onClick={chiudi} style={pulsante(false)}>Chiudi ✕</button>
        </div>

        <div style={{ marginTop: 12 }}>
          <Riga titolo={ricevuta ? "Da" : "A"}>{ricevuta ? r.mittente : r.destinatari}</Riga>
          {ricevuta && <Riga titolo="Ente">{r.ente || "—"}{r.tipo_ente ? ` (${r.tipo_ente})` : ""}{r.rete_mittenti ? " · ente della rete dei mittenti (almeno IMPORTANTE)" : ""}</Riga>}
          <Riga titolo="Data della PEC">{quandoIt(r.data_pec)}</Riga>
          {!r.solo_ricevute && <Riga titolo="Aperta nel programma da">{aperture.length ? aperture.map(a => `${a.chi}: prima volta ${quandoIt(a.prima_apertura)}${a.aperture > 1 ? `, ultima ${quandoIt(a.ultima_apertura)} (${a.aperture} volte)` : ""}`).join("\n") : (r.letta_da || "nessuno")}</Riga>}
          {r.solo_ricevute && <Riga titolo="Attenzione"><b>Questa PEC non è nella cartella «Inviata» della casella: nel programma ci sono solo le ricevute del gestore. La PEC spedita va cercata nella casella PEC.</b></Riga>}
          {r.stato !== "Da guardare" && <Riga titolo="Stato">{r.stato}{r.stato_da_nome ? ` · ${r.stato_da_nome}` : ""}{r.stato_il ? ` · ${quandoIt(r.stato_il)}` : ""}{r.nota_stato ? `\nNota: ${r.nota_stato}` : ""}</Riga>}
          {r.troppo_grande && <Riga titolo="Attenzione"><b style={{ color: S.rosso }}>PEC troppo grande: nel programma c'è solo l'intestazione, va guardata a mano nella casella PEC.</b></Riga>}
          {ricevuta && r.avviso_esito && <Riga titolo="Mail di avviso">{r.avviso_esito === "inviata" ? "spedita ai tre indirizzi" : <b style={{ color: S.rosso }}>avviso non spedito ({r.avviso_esito}): il programma riprova</b>}</Riga>}
        </div>

        {ricevuta && (
          <div style={{ ...riquadro, marginTop: 12, background: S.grigioChiaro }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Giudizio di Claude</div>
            {letta ? <>
              <Riga titolo="Livello di Claude">{r.livello_claude}{r.motivo_livello ? ` — ${r.motivo_livello}` : ""}</Riga>
              {r.motivo_correzione && <Riga titolo="Livello corretto">{r.livello} — motivo: {r.motivo_correzione}</Riga>}
              {r.giudizio_confermato && <Riga titolo="Giudizio">confermato giusto</Riga>}
              <Riga titolo="Che cosa dice">{r.riassunto || "—"}</Riga>
              <Riga titolo="Che cosa chiede">{r.cosa_fare || "—"}</Riga>
              <Riga titolo="Termine">{r.scadenza ? `${giornoIt(r.scadenza)}${r.termine_confermato ? " (confermato)" : " (da verificare)"}` : "nessun termine trovato"}{r.scadenza_testo ? `\nParole della PEC: «${r.scadenza_testo}»` : ""}{r.motivo_correzione_termine ? `\nCorretto: ${r.motivo_correzione_termine}` : ""}</Riga>
              {r.possibile_termine && !r.scadenza && <Riga titolo="Attenzione"><b style={{ color: S.arancio }}>possibile termine – da verificare: nel testo ci sono «entro», «giorni» o una data</b></Riga>}
              {r.importi && <Riga titolo="Importi">{r.importi}</Riga>}
              {r.frasi && <Riga titolo="Frasi su cui si basa">{r.frasi}</Riga>}
              {r.letto_in_parte && <Riga titolo="Attenzione">Claude ha letto solo una parte degli allegati: guardarli a mano.</Riga>}
              <Riga titolo="Letta da Claude">{quandoIt(r.letta_da_claude_il)}{r.costo_usd ? ` · costo ${Number(r.costo_usd).toFixed(3)} USD` : ""}</Riga>
            </> : <div style={{ fontSize: 14, color: r.stato_lettura === NON_LETTA ? S.rosso : S.tenue, fontWeight: r.stato_lettura === NON_LETTA ? 700 : 400 }}>
              {r.stato_lettura === NON_LETTA ? `Claude non è riuscito a leggerla (${r.tentativi} tentativi): va guardata a mano.` : r.stato_lettura === ARCHIVIO ? "PEC d'archivio: Claude non la legge (decisione del Dott. Bizzarri del 01/12/2026 ore 16:33)." : "Claude la legge al prossimo giro della casella."}
            </div>}
          </div>
        )}

        {!ricevuta && (
          <div style={{ ...riquadro, marginTop: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Ricevute del gestore</div>
            {ricevute.length === 0 ? <div style={{ fontSize: 14, color: S.tenue }}>Nessuna ricevuta registrata.</div> :
              ricevute.map(x => <div key={x.id} style={{ fontSize: 14, color: /errore|non-accettazione/.test(x.tipo_pec) ? S.rosso : S.testo }}>{quandoIt(x.data_pec)} · {x.tipo_pec}</div>)}
          </div>
        )}

        <div style={{ ...riquadro, marginTop: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Testo</div>
          <div style={{ whiteSpace: "pre-wrap", fontSize: 14, maxHeight: 360, overflowY: "auto" }}>{r.testo || "(nessun testo)"}</div>
        </div>

        <div style={{ ...riquadro }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Allegati ({r.numero_allegati || 0})</div>
          {truffa && <div style={{ color: S.rosso, fontWeight: 700, fontSize: 14, marginBottom: 6 }}>⛔ TRUFFA SOSPETTA: non aprire gli allegati.</div>}
          {(r.allegati || []).map((a, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, padding: "3px 0" }}>
              <span>📎 {a.nome}</span><span style={{ color: S.tenue }}>{a.byte ? `${Math.round(a.byte / 1024)} KB` : ""}</span>
              {a.percorso ? <button onClick={() => truffa ? setConferma(a) : apriAllegato(a)} style={pulsante(false, truffa ? S.rosso : S.verde)}>{truffa ? "non aprire" : "Apri"}</button> : <span style={{ color: S.tenue }}>non salvato nel programma: guardarlo nella casella PEC</span>}
            </div>
          ))}
          {r.percorso_eml && <div style={{ marginTop: 6 }}><button onClick={() => truffa ? setConferma({ nome: `PEC_${r.id}.eml`, percorso: r.percorso_eml, intera: true }) : apriFile(r.percorso_eml, `PEC_${r.id}.eml`, true).catch(e => setMsg("La PEC intera non si scarica: " + e.message))} style={pulsante(false, truffa ? S.rosso : S.verde)}>Scarica la PEC intera (con la firma del gestore)</button></div>}
          {conferma && (
            <div style={{ marginTop: 8, padding: 10, border: `2px solid ${S.rosso}`, borderRadius: 4, background: S.rossoChiaro, fontSize: 14 }}>
              Questa PEC è segnata TRUFFA SOSPETTA. Aprire «{conferma.nome}» può infettare il computer. Lo apre lo stesso?
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button onClick={() => { const a = conferma; setConferma(null); if (a.intera) apriFile(a.percorso, a.nome, true).catch(e => setMsg("La PEC intera non si scarica: " + e.message)); else apriAllegato(a); }} style={pulsante(true, S.rosso)}>Sì, lo apro</button>
                <button onClick={() => setConferma(null)} style={pulsante(false)}>No</button>
              </div>
            </div>
          )}
        </div>

        {!r.solo_ricevute && <div style={{ ...riquadro }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Lavorazione</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {ricevuta && letta && <button disabled={lavoro || r.giudizio_confermato} onClick={() => registra("Giudizio giusto")} style={{ ...pulsante(false), opacity: r.giudizio_confermato ? 0.5 : 1 }}>{r.giudizio_confermato ? "Giudizio già confermato" : "Giudizio giusto"}</button>}
            {ricevuta && <button disabled={lavoro} onClick={() => setAzione("Correzione del livello")} style={pulsante(false)}>Correggo il giudizio</button>}
            {ricevuta && r.scadenza && <button disabled={lavoro || r.termine_confermato} onClick={() => registra("Termine giusto")} style={{ ...pulsante(false), opacity: r.termine_confermato ? 0.5 : 1 }}>{r.termine_confermato ? "Termine già confermato" : "Termine giusto"}</button>}
            {ricevuta && <button disabled={lavoro} onClick={() => setAzione("Correzione del termine")} style={pulsante(false)}>Correggo il termine</button>}
            {r.stato !== "Chiusa" && r.stato !== "Presa in carico" && <button disabled={lavoro} onClick={() => registra("Presa in carico")} style={pulsante(false)}>Prendo in carico</button>}
            {r.stato !== "Chiusa" && <button disabled={lavoro} onClick={() => setAzione("Chiusa")} style={pulsante(true)}>Chiusa</button>}
            {r.stato === "Chiusa" && <button disabled={lavoro} onClick={() => setAzione("Riaperta")} style={pulsante(false)}>Riapri</button>}
            {ricevuta && r.livello !== "TRUFFA SOSPETTA" && <button disabled={lavoro} onClick={() => setAzione("È una truffa")} style={pulsante(false, "#7B1FA2")}>È una truffa</button>}
          </div>
          {azione && (
            <div style={{ marginTop: 10, padding: 10, border: `1.5px solid ${S.bordo}`, borderRadius: 4 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>{azione === "Correzione del livello" ? "Correggo il giudizio" : azione === "Correzione del termine" ? "Correggo il termine" : azione}</div>
              {azione === "Correzione del livello" && <select value={livello} onChange={e => setLivello(e.target.value)} style={{ ...campo, marginBottom: 6 }}><option value="">Livello giusto…</option>{LIVELLI.map(l => <option key={l}>{l}</option>)}</select>}
              {azione === "Correzione del termine" && <div style={{ marginBottom: 6 }}>Termine giusto: <input type="date" value={data} onChange={e => setData(e.target.value)} style={campo} /></div>}
              <textarea value={nota} onChange={e => setNota(e.target.value)} rows={3} placeholder={azione === "Chiusa" ? "Nota di chiusura (obbligatoria): che cosa è stato fatto" : azione === "È una truffa" ? "Nota (facoltativa)" : "Motivo (obbligatorio)"} style={{ ...campo, width: "100%", height: "auto", padding: 8 }} />
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button disabled={lavoro} onClick={() => {
                  if (azione === "Correzione del livello" && !livello) { setMsg("Scelga il livello giusto."); return; }
                  if (azione === "Correzione del termine" && !data) { setMsg("Scriva il termine giusto."); return; }
                  conMotivo(azione, azione === "Correzione del livello" ? { livello_nuovo: livello } : azione === "Correzione del termine" ? { scadenza_nuova: data } : {});
                }} style={pulsante(true)}>Registra</button>
                <button onClick={() => { setAzione(null); setNota(""); setLivello(""); setData(""); setMsg(""); setChiedoChiusura(false); }} style={pulsante(false)}>Annulla</button>
              </div>
              {/* la domanda accanto a «Registra», dove la persona sta scrivendo (secondo ricontrollo, difetto F) */}
              {chiedoChiusura && (
                <div style={{ marginTop: 8, padding: 10, border: `2px solid ${S.arancio}`, borderRadius: 4, background: S.arancioChiaro, fontSize: 14 }}>
                  Ci sono dati scritti e non registrati. Se chiude, si perdono.
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button onClick={() => { setChiedoChiusura(false); onChiudi(); }} style={pulsante(true, S.rosso)}>Chiudo senza registrare</button>
                    <button autoFocus onClick={() => setChiedoChiusura(false)} style={pulsante(false)}>Torno alla PEC</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {msg && <div style={{ marginTop: 8, fontSize: 14, fontWeight: 700, color: msg.startsWith("Registrato") ? S.verde : S.rosso }}>{msg}</div>}
          {storia.length > 0 && (
            <div style={{ marginTop: 10, fontSize: 13.5 }}>
              <div style={{ color: S.tenue, marginBottom: 4 }}>Che cosa è stato fatto</div>
              {storia.map(x => <div key={x.id}>{quandoIt(x.quando)} · {x.chi} · <b>{x.azione}</b>{x.livello_nuovo ? ` → ${x.livello_nuovo}` : ""}{x.scadenza_nuova ? ` → ${giornoIt(x.scadenza_nuova)}` : ""}{x.nota ? ` — ${x.nota}` : ""}</div>)}
            </div>
          )}
        </div>}
      </div>
    </div>
  );
}

// Usata da App.jsx per la Home: PEC urgenti aperte e malfunzionamento
// senza il permesso PEC la funzione risponde «null»: la Home allora non mostra la riga (ricontrollo, difetto 15.8)
export async function statoPec() {
  const { data, error } = await supabase.rpc("ci_pec_stato_servizio");
  if (error) return null;
  return data || { senzaPermesso: true };
}
