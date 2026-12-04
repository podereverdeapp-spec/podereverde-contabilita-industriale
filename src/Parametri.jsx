import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { C } from "./style";
import RipartizioneLavoroParametri from "./RipartizioneLavoroParametri";
import { REGOLE_PULIZIA } from "./calcoloVariazionePrezzi"; // versione 409

// Versione 426 (decisioni del Dott. Bizzarri del 04/12/2026: 09:53 «B», 10:39 «a», 10:46, 10:49 «a», 11:56 «ok»):
// i valori di questa pagina li cambia solo chi ha l'autorizzazione «Può cambiare i parametri» (o l'amministratore).
// Il blocco vero è nel database (trigger ci_parametri_solo_autorizzati); qui la pagina mostra le caselle grigie e lo dice.
// I cinque valori dei Report di analisi e del Break Even sono letti dai report da qui (prima erano scritti nel programma).
export const CHIAVI_REPORT = ["report_soglia_segnale_percento", "report_segnale_minimo_euro", "fieno_kg_uba_giorno", "peso_ballone_kg", "peso_svezzamento_vitelli_kg"];
export const AVVISO_SENZA_AUTORIZZAZIONE = "Può vederli ma non cambiarli: serve l'autorizzazione «Può cambiare i parametri», che danno il Dott. Bizzarri o i gestori degli accessi, dalla pagina Accessi.";

// Versione 426: un valore è numerico se è uno dei cinque dei report o se oggi nel database è un numero
// (prima la pagina usava caselle numeriche per tutti tranne ricerca_zona_consegna)
export function eNumerico(p) {
  return CHIAVI_REPORT.includes(p.chiave) || /^-?[0-9]+(\.[0-9]+)?$/.test(String(p.valore ?? "").trim());
}

// Versione 426 (secondo ricontrollo del 04/12): un numero scritto all'italiana (virgola per i decimali,
// niente punto delle migliaia) diventa il testo con il punto che si salva (10,3 → 10.3); se è sbagliato si ferma con il motivo.
// Per i cinque valori dei report la pagina controlla anche quello che controlla il database (maggiore di zero, soglia da 1 a 100),
// così un valore sbagliato non lascia gli altri salvati a metà.
export function numeroDaSalvare(chiave, nome, scritto) {
  const t = String(scritto ?? "").trim();
  if (t.includes(".")) throw new Error(`"${nome}": usi la virgola per i decimali e non metta il punto delle migliaia (per esempio 1000 oppure 10,3). Non ho salvato niente.`);
  if (!/^-?[0-9]+(,[0-9]+)?$/.test(t)) throw new Error(`"${nome}": «${t}» non è un numero. Non ho salvato niente.`);
  const v = t.replace(",", ".");
  // le stesse regole della voce «Parametri della ricerca» del Controllo prezzi, così un valore ha le stesse regole da tutte e due le pagine
  if ((chiave.startsWith("prezzi_") || chiave === "ricerca_raggio_km") && !(Number(v) > 0)) throw new Error(`"${nome}": va scritto un numero maggiore di zero (con zero il calcolo non usa il parametro). Non ho salvato niente.`);
  if (chiave === "prezzi_confronto_mesi_validita" && !/^[0-9]+$/.test(v)) throw new Error(`"${nome}": va scritto un numero intero di mesi. Non ho salvato niente.`);
  if (CHIAVI_REPORT.includes(chiave)) {
    if (!(Number(v) > 0)) throw new Error(`"${nome}": deve essere un numero maggiore di zero. Non ho salvato niente.`);
    if (chiave === "report_soglia_segnale_percento" && (Number(v) < 1 || Number(v) > 100)) throw new Error(`"${nome}": la soglia va da 1 a 100 (per cento). Non ho salvato niente.`);
  }
  return v;
}

// true / false; null se la funzione del database non risponde (rete assente o SQL della 426 non lanciato)
export async function puoCambiareParametri() {
  const { data, error } = await supabase.rpc("ci_puo_cambiare_parametri");
  if (error) return null;
  return data === true;
}

const NASCOSTE = ["codice_cartella_fatture_passive", "fatture_passive_in_lavorazione", "fattura_elettronica_cedente", "codice_cartella_fatture_attive"];

export default function Parametri() {
  const [parametri, setParametri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modifiche, setModifiche] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [puo, setPuo] = useState(undefined); // versione 426: undefined = controllo in corso (niente avviso finché non risponde)

  useEffect(() => { carica(); puoCambiareParametri().then(setPuo); }, []);

  async function carica() {
    setLoading(true);
    const { data, error } = await supabase.from("ci_parametri").select("*").order("chiave");
    if (error) alert(`⚠️ Errore nel caricamento parametri:\n\n${error.message}`);
    // Versione 355: i due dati di lavoro della pagina «Documenti arrivati» (codice della cartella, fatture in lavorazione)
    // non sono parametri da cambiare a mano: qui non si mostrano.
    // Versione 426 (secondo ricontrollo del 04/12): lo stesso per i dati della fattura elettronica (cedente) e il codice
    // della cartella delle fatture di vendita, che scrive la pagina «Emissione fatture».
    else setParametri((data || []).filter(p => ![...NASCOSTE].includes(p.chiave)));
    setLoading(false);
  }

  function aggiorna(chiave, valore) {
    setModifiche(prev => ({ ...prev, [chiave]: valore }));
  }

  async function salvaTutto() {
    const daSalvare = Object.entries(modifiche);
    if (daSalvare.length === 0) return;
    setSalvando(true);
    try {
      // versione 426: prima si controllano tutti i valori scritti; se uno è sbagliato non si salva niente
      const pronti = daSalvare.map(([chiave, scritto]) => {
        // i valori numerici si scrivono all'italiana (virgola per i decimali, niente punto delle migliaia);
        // si salvano con il punto (10,3 → 10.3); per i cinque valori dei report controlla anche il database
        const p = parametri.find(x => x.chiave === chiave);
        if (!p || !eNumerico(p)) return [chiave, scritto];
        return [chiave, numeroDaSalvare(chiave, p.descrizione || chiave, scritto)];
      });
      // la gravità alta deve restare sopra la media, contando anche il valore già salvato (come nel Controllo prezzi)
      const valoreDi = k => { const t = pronti.find(([c]) => c === k); return t ? t[1] : (parametri.find(x => x.chiave === k) || {}).valore; };
      if (pronti.some(([c]) => c === "prezzi_gravita_alta_euro" || c === "prezzi_gravita_media_euro")
          && Number(valoreDi("prezzi_gravita_alta_euro")) <= Number(valoreDi("prezzi_gravita_media_euro")))
        throw new Error("La soglia di gravità alta deve essere maggiore della soglia di gravità media. Non ho salvato niente.");
      // se il database rifiuta un valore a metà, si dice quali sono già salvati e si rilegge la pagina
      const salvati = [];
      for (const [chiave, valore] of pronti) {
        const nome = (parametri.find(x => x.chiave === chiave) || {}).descrizione || chiave;
        const { data, error } = await supabase.from("ci_parametri").update({ valore, updated_at: new Date().toISOString() }).eq("chiave", chiave).select("chiave");
        let motivo = null;
        if (error) motivo = `"${nome}" non è stato salvato: ${error.message}`;
        // versione 426: se il database non ha cambiato la riga (accesso non attivo), non si scrive «salvato»
        else if (!data || data.length !== 1) motivo = `"${nome}" non è stato salvato: il database non l'ha accettato. ${AVVISO_SENZA_AUTORIZZAZIONE}`;
        if (motivo) {
          const fatti = salvati.length ? `\n\nGià salvati prima dell'errore: ${salvati.map(x => x.nome).join("; ")}.` : "\n\nNon ho salvato niente.";
          setModifiche(m => { const r = { ...m }; for (const x of salvati) delete r[x.chiave]; return r; });
          await carica();
          throw new Error(motivo + fatti);
        }
        salvati.push({ chiave, nome });
      }
      setModifiche({});
      alert("✓ Parametri salvati.");
      carica();
    } catch (err) {
      alert(`⚠️ ${err.message}`);
    }
    setSalvando(false);
  }

  const gruppi = {
    "Consolidamento riproduttrici/riproduttori": parametri.filter(p => p.chiave.startsWith("soglia_")),
    "Vita produttiva attesa — standard per specie (si può correggere caso per caso nella scheda del riproduttore)": parametri.filter(p => p.chiave.includes("vita_produttiva")),
    "Prezzi di riforma per il valore di realizzo dei riproduttori (€ al kg di carcassa)": parametri.filter(p => p.chiave.startsWith("prezzo_riforma_")),
    // Versione 240: dati scritti nel testo di ricerca dei fornitori alternativi (Attenzione Variazione Prezzi)
    "Testo di ricerca dei fornitori alternativi (Attenzione Variazione Prezzi)": parametri.filter(p => p.chiave.startsWith("ricerca_")),
    // Versione 409 (decisione del Dott. Bizzarri del 26/11/2026 ore 12:01): soglie del Controllo Prezzi di Acquisto
    "Controllo Prezzi di Acquisto: soglie (in euro)": parametri.filter(p => p.chiave.startsWith("prezzi_")),
    // Versione 426: valori usati dai Report di analisi e dal Break Even (Strutture necessarie, Report del Break Even)
    "Report di analisi e Break Even": CHIAVI_REPORT.map(k => parametri.find(p => p.chiave === k)).filter(Boolean),
    "Altro": parametri.filter(p => !p.chiave.startsWith("soglia_") && !p.chiave.includes("vita_produttiva") && !p.chiave.startsWith("prezzo_riforma_") && !p.chiave.startsWith("ricerca_") && !p.chiave.startsWith("prezzi_") && !CHIAVI_REPORT.includes(p.chiave)),
  };

  return (
    <div style={{ padding: 20, maxWidth: 800, margin: "0 auto" }}>
      <h1 style={{ color: C.primary, fontSize: 24, marginBottom: 4 }}>Parametri</h1>
      <p style={{ color: C.muted, marginTop: 0, marginBottom: 20 }}>
        Soglie e regole di business configurabili — usate nel calcolo dei costi per animale e nella ripartizione sui figli.
      </p>

      {loading ? <p style={{ color: C.muted }}>Caricamento...</p> : (
        <>
          {puo !== undefined && !puo && (
            <div style={{ background: "#FFF4E0", border: "1px solid #E0B050", borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
              🔒 {AVVISO_SENZA_AUTORIZZAZIONE}{puo === null ? " (Il controllo dell'autorizzazione non risponde: manca la rete, oppure non è stato lanciato il file 1_contabilita_strutture_v426_puo_cambiare_parametri.sql. Ricarichi la pagina.)" : ""}
            </div>
          )}
          {Object.entries(gruppi).map(([titolo, righe]) => righe.length > 0 && (
            <div key={titolo} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 12 }}>{titolo.toUpperCase()}</div>
              {righe.map(p => (
                <div key={p.chiave} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: `1px solid ${C.border}` }}>
                  <div style={{ flex: 1, marginRight: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{p.descrizione}</div>
                    <div style={{ fontSize: 11, color: C.muted }}>{p.chiave}</div>
                  </div>
                  {(() => {
                    // versione 426: i valori che non sono numeri (indirizzi, codici, date) si mostrano come testo
                    const numero = eNumerico(p);
                    return (
                      <input
                        type="text" inputMode={numero ? "decimal" : "text"}
                        value={modifiche[p.chiave] !== undefined ? modifiche[p.chiave] : (numero ? String(p.valore ?? "").replace(".", ",") : p.valore)}
                        onChange={e => aggiorna(p.chiave, e.target.value)}
                        readOnly={!puo} disabled={!puo} title={puo ? "" : AVVISO_SENZA_AUTORIZZAZIONE}
                        style={{ width: numero ? 80 : 280, padding: "6px 10px", borderRadius: 6, border: `1.5px solid ${modifiche[p.chiave] !== undefined ? C.primary : C.border}`, fontSize: 14, textAlign: "center", background: puo ? "#fff" : "#EEE", color: puo ? undefined : "#555" }}
                      />
                    );
                  })()}
                </div>
              ))}
            </div>
          ))}

          <RegolePulizia />
          <RipartizioneLavoroParametri />

          {puo && Object.keys(modifiche).length > 0 && (
            <button onClick={salvaTutto} disabled={salvando}
              style={{ background: C.primary, color: "#fff", border: "none", borderRadius: 10, padding: "12px 24px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
              {salvando ? "Salvataggio..." : `Salva ${Object.keys(modifiche).length} modifiche`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// Versione 409 (decisioni del 26/11/2026 ore 10:23, 11:09, 10:34, 12:07): regole di pulizia dei nomi prima del confronto dei prezzi.
// Il testo delle regole è nel programma; qui si vede quali sono accese. Le accende e le spegne solo il Dott. Bizzarri (bloccato nel database).
// versione 420: esportata per la voce «Parametri della ricerca» della sezione Controllo prezzi (ControlloPrezzi.jsx)
export function RegolePulizia() {
  const [righe, setRighe] = useState(null);
  const [errore, setErrore] = useState(null);
  const [dottore, setDottore] = useState(false);
  async function carica() {
    const r = await supabase.from("ci_prezzi_regole_pulizia").select("ordine, attiva, cambiata_il").order("ordine");
    if (r.error) { setErrore(`Le regole non si leggono (${r.error.message}): va lanciato il file 1_contabilita_strutture_v409_da_sistemare.sql.`); setRighe([]); return; }
    setErrore(null); setRighe(r.data || []);
    const u = await supabase.auth.getUser(); const id = u.data?.user?.id;
    if (id) { const p = await supabase.from("profili").select("ruolo").eq("id", id).maybeSingle(); setDottore(p.data?.ruolo === "admin"); }
  }
  useEffect(() => { carica(); }, []);
  async function cambia(ordine, attiva) {
    const { error } = await supabase.rpc("ci_prezzi_regola_accendi", { p_ordine: ordine, p_attiva: attiva });
    if (error) setErrore(error.message); else carica();
  }
  if (righe === null) return null;
  const accesa = o => { const r = righe.find(x => x.ordine === o); return r ? r.attiva : true; };
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 6 }}>CONTROLLO PREZZI DI ACQUISTO: PULIZIA DEI NOMI PRIMA DEL CONFRONTO</div>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>Il programma toglie dal nome di ogni riga di fattura le parti che cambiano da una fattura all'altra, così lo stesso prodotto si riconosce. {dottore ? "Togliendo la spunta la regola si spegne." : "Le regole le accende o le spegne solo il Dott. Bizzarri."}</div>
      {errore && <div style={{ color: "#9B2C20", fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{errore}</div>}
      {REGOLE_PULIZIA.map(r => (
        <label key={r.ordine} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderTop: `1px solid ${C.border}`, fontSize: 13 }}>
          <input type="checkbox" checked={accesa(r.ordine)} disabled={!dottore || !!errore} onChange={e => cambia(r.ordine, e.target.checked)} />
          <span><b>{r.ordine}.</b> {r.nome}</span>
        </label>
      ))}
    </div>
  );
}
