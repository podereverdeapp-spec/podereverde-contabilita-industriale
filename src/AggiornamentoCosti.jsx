// Versione 424 (ordine del Dott. Bizzarri del 03/12/2026 ore 20:44): sottosezione «Aggiornamento dei costi»
// della sezione «Analisi dei costi e dei ricavi». Giro approvato il 02/12/2026 ore 16:17
// (claude/pec_giro_cornice_analisi_costi_02_12.md, passo 3): prima gli anni da ricalcolare, poi i Riproduttori.
// La pagina NON calcola e NON salva da sola: apre al suo interno le pagine di sempre (Report Costi per l'anno
// scelto e Report Riproduttori), con i loro tasti, così i conti restano quelli di oggi.
// Lo stato si legge con statoCalcoli() (src/statoCalcoli.js), lo stesso della striscia gialla e della Home.
// Il database rifiuta comunque i Riproduttori se un anno è da ricalcolare (funzione ci_salva_riproduttori, versione 419).
import { useEffect, useState } from "react";
import { statoCalcoli } from "./statoCalcoli";
import ReportCosti from "./ReportCosti";
import ReportRiproduttori from "./ReportRiproduttori";
import { S, Icona } from "./stileSecretary";

// L'anno in corso, se non è mai stato salvato, è da calcolare (statoCalcoli guarda solo gli anni salvati)
export function annoMaiSalvato(stato) {
  if (!stato) return null;
  const oggi = new Date().getFullYear();
  return stato.anni.some(a => a.anno === oggi) ? null : oggi;
}
// Quante cose sono da aggiornare (serve anche al menu, che diventa rosso)
export function contaDaAggiornare(stato) {
  if (!stato) return 0;
  const anni = stato.anni.filter(a => a.stato !== "aggiornato").length + (annoMaiSalvato(stato) ? 1 : 0);
  return anni + (stato.riproduttori?.daRifare ? 1 : 0);
}

const dataOra = t => {
  if (!t) return "mai";
  const d = new Date(t);
  const p = n => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ore ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const carta = { background: S.carta, border: `1px solid ${S.bordo}`, borderRadius: 14, padding: "18px 22px", marginBottom: 16 };
const tasto = (attivo, colore = S.verde) => ({
  background: attivo ? colore : S.grigioChiaro, color: attivo ? "#fff" : S.grigio, border: "none", borderRadius: 10,
  padding: "9px 16px", fontSize: 14, fontWeight: 700, cursor: attivo ? "pointer" : "default", fontFamily: S.font, whiteSpace: "nowrap",
});

function Etichetta({ stato }) {
  const t = {
    aggiornato: ["Aggiornato", S.verde, S.verdeChiaro],
    da_rifare: ["Da ricalcolare", S.rosso, S.rossoChiaro],
    sconosciuto: ["Calcolo vecchio: da ricalcolare", S.rosso, S.rossoChiaro],
    da_rifare_ripro: ["Da rifare", S.rosso, S.rossoChiaro],
    mai_salvato: ["Mai calcolato: da calcolare", S.rosso, S.rossoChiaro],
  }[stato] || ["Da ricalcolare", S.rosso, S.rossoChiaro];
  return <span style={{ background: t[2], color: t[1], borderRadius: 20, padding: "3px 12px", fontSize: 13, fontWeight: 700, whiteSpace: "nowrap" }}>{t[0]}</span>;
}

export default function AggiornamentoCosti({ onStato, puoRiproduttori = false }) { // versione 424: i Riproduttori solo per chi ha la pagina «Riproduttori» (ricontrollo indipendente, difetto D1)
  const [stato, setStato] = useState(null);
  const [errore, setErrore] = useState("");
  const [leggendo, setLeggendo] = useState(true);
  const [aperto, setAperto] = useState(null); // anno aperto nel Report Costi, oppure "riproduttori"

  const rileggi = async () => {
    setLeggendo(true); setErrore("");
    try { const st = await statoCalcoli(); setStato(st); if (onStato) onStato(st); }
    catch (e) { setStato(null); setErrore(e.message || String(e)); }
    setLeggendo(false);
  };
  useEffect(() => { rileggi(); }, []);

  const mai = annoMaiSalvato(stato);
  const anni = stato ? [...stato.anni, ...(mai ? [{ anno: mai, salvatoAt: null, stato: "mai_salvato", dettaglio: [] }] : [])].sort((a, b) => b.anno - a.anno) : [];
  const anniDaFare = anni.filter(a => a.stato !== "aggiornato");
  const ripro = stato?.riproduttori;
  const daFare = contaDaAggiornare(stato);
  const riproAccendibile = !!stato && anniDaFare.length === 0 && puoRiproduttori;

  return (
    <div style={{ background: S.sfondo, minHeight: "100%", padding: "22px 28px", fontFamily: S.font, color: S.testo }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 6 }}>
          <div style={{ background: S.verdeChiaro, borderRadius: 12, padding: 8, display: "flex" }}><Icona nome="orologio" misura={34} /></div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>Aggiornamento dei costi</div>
            <div style={{ fontSize: 14, color: S.tenue }}>Da fare per primo: finché i costi non sono aggiornati, i report e le analisi di questa sezione mostrano numeri vecchi.</div>
          </div>
          <button onClick={rileggi} disabled={leggendo} style={{ ...tasto(!leggendo, S.testo), marginLeft: "auto" }}>{leggendo ? "Controllo..." : "↻ Controlla di nuovo"}</button>
        </div>

        {/* Riquadro dello stato */}
        {errore && (
          <div style={{ ...carta, borderColor: S.arancio, background: S.arancioChiaro, marginTop: 14 }}>
            <b style={{ color: S.arancio }}>Da verificare – non riesco a leggere lo stato dei costi.</b>
            <div style={{ fontSize: 13, marginTop: 4 }}>{errore}</div>
          </div>
        )}
        {stato && (daFare > 0 ? (
          <div style={{ ...carta, borderLeft: `6px solid ${S.rosso}`, background: S.rossoChiaro, marginTop: 14 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: S.rosso }}>Da aggiornare</div>
            <div style={{ fontSize: 14, marginTop: 4 }}>
              Dopo l'ultimo calcolo sono cambiati dati che entrano nei costi. Finché non si aggiorna,
              {anniDaFare.length === 1 && <> l'anno <b>{anniDaFare[0].anno}</b> mostra costi vecchi</>}
              {anniDaFare.length > 1 && <> gli anni <b>{anniDaFare.map(a => a.anno).sort().join(", ")}</b> mostrano costi vecchi</>}
              {anniDaFare.length > 0 && ripro?.daRifare && " e"}
              {ripro?.daRifare && <> i nati restano senza il loro <b>costo di nascita</b> (Riproduttori da rifare)</>}.
              Segua i due passi qui sotto, nell'ordine.
            </div>
          </div>
        ) : (
          <div style={{ ...carta, borderLeft: `6px solid ${S.verde}`, background: S.verdeChiaro, marginTop: 14 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: S.verde }}>✓ Tutti i costi sono aggiornati</div>
            <div style={{ fontSize: 14, marginTop: 4 }}>Ogni anno è stato ricalcolato dopo l'ultima modifica e i Riproduttori sono stati rifatti dopo l'ultimo anno salvato. I report di questa sezione mostrano i costi giusti.</div>
          </div>
        ))}

        {/* Passo 1: gli anni */}
        {stato && (
          <div style={carta}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>Passo 1 – Ricalcolare gli anni</div>
            <div style={{ fontSize: 13.5, color: S.tenue, margin: "4px 0 12px" }}>
              Per ogni anno in rosso: «Ricalcola», poi nella pagina che si apre sotto «Calcola» e «Salva». Un anno alla volta, finché nessuno resta in rosso.
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead><tr style={{ color: S.tenue, fontSize: 12.5, textAlign: "left" }}>
                <th style={{ padding: "6px 8px" }}>Anno</th><th style={{ padding: "6px 8px" }}>Ultimo calcolo salvato</th>
                <th style={{ padding: "6px 8px" }}>Stato</th><th style={{ padding: "6px 8px" }}>Che cosa è cambiato dopo</th><th />
              </tr></thead>
              <tbody>
                {anni.map(a => (
                  <tr key={a.anno} style={{ borderTop: `1px solid ${S.bordo}`, background: aperto === a.anno ? S.grigioChiaro : undefined }}>
                    <td style={{ padding: "9px 8px", fontWeight: 700, fontSize: 15 }}>{a.anno}</td>
                    <td style={{ padding: "9px 8px" }}>{dataOra(a.salvatoAt)}</td>
                    <td style={{ padding: "9px 8px" }}><Etichetta stato={a.stato} /></td>
                    <td style={{ padding: "9px 8px", color: S.tenue, fontSize: 13 }}>
                      {a.stato === "da_rifare" ? a.dettaglio.join(", ") : a.stato === "sconosciuto" ? "salvato prima del 07/10/2026: non si sa che cosa è cambiato" : a.stato === "mai_salvato" ? "l'anno non è mai stato calcolato e salvato" : "—"}
                    </td>
                    <td style={{ padding: "9px 8px", textAlign: "right" }}>
                      <button onClick={() => setAperto(aperto === a.anno ? null : a.anno)}
                        style={tasto(true, a.stato === "aggiornato" ? S.grigio : S.rosso)}>
                        {aperto === a.anno ? "Chiudi" : `Ricalcola il ${a.anno}`}
                      </button>
                    </td>
                  </tr>
                ))}
                {anni.length === 0 && <tr><td colSpan={5} style={{ padding: 10, color: S.tenue }}>Nessun anno è mai stato salvato.</td></tr>}
              </tbody>
            </table>
            {typeof aperto === "number" && (
              <div style={{ marginTop: 14, border: `2px solid ${S.verde}`, borderRadius: 12, background: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: S.verdeChiaro, borderRadius: "10px 10px 0 0" }}>
                  <b>Ricalcolo del {aperto}</b>
                  <span style={{ fontSize: 13, color: S.tenue }}>1) «Calcola il {aperto}» – 2) controlli i numeri – 3) «Salva il calcolo del {aperto}» – 4) qui a destra «Ho salvato»</span>
                  <button onClick={() => { setAperto(null); rileggi(); }} style={{ ...tasto(true), marginLeft: "auto" }}>Ho salvato: controlla di nuovo</button>
                </div>
                <ReportCosti anno={aperto} />
              </div>
            )}
          </div>
        )}

        {/* Passo 2: i Riproduttori */}
        {stato && (
          <div style={carta}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Passo 2 – Rifare i Riproduttori</div>
              <Etichetta stato={ripro?.daRifare ? "da_rifare_ripro" : "aggiornato"} />
              <button disabled={!riproAccendibile} onClick={() => setAperto(aperto === "riproduttori" ? null : "riproduttori")}
                style={{ ...tasto(riproAccendibile, ripro?.daRifare ? S.rosso : S.grigio), marginLeft: "auto" }}>
                {aperto === "riproduttori" ? "Chiudi" : "Rifai i riproduttori"}
              </button>
            </div>
            <div style={{ fontSize: 13.5, color: S.tenue, marginTop: 6 }}>
              Ultima elaborazione: {dataOra(ripro?.elaboratoAt)}.
              {ripro?.daRifare && ripro.motivi.length > 0 && <> Da rifare perché: {ripro.motivi.join("; ")}.</>}
              {" "}I Riproduttori danno ai nati il loro costo di nascita e chiudono il costo delle madri e dei padri.
            </div>
            {!puoRiproduttori && ripro?.daRifare && (
              <div style={{ marginTop: 10, fontSize: 13.5, color: S.rosso, fontWeight: 700 }}>
                Il tasto è spento: rifare i Riproduttori spetta a chi ha la pagina «Riproduttori» della cartella Animali.
              </div>
            )}
            {puoRiproduttori && !riproAccendibile && (
              <div style={{ marginTop: 10, fontSize: 13.5, color: S.rosso, fontWeight: 700 }}>
                Il tasto è spento: prima vanno ricalcolati gli anni in rosso del Passo 1 ({anniDaFare.map(a => a.anno).sort().join(", ")}).
              </div>
            )}
            {aperto === "riproduttori" && puoRiproduttori && (
              <div style={{ marginTop: 14, border: `2px solid ${S.verde}`, borderRadius: 12, background: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: S.verdeChiaro, borderRadius: "10px 10px 0 0" }}>
                  <b>Riproduttori</b>
                  <span style={{ fontSize: 13, color: S.tenue }}>Nel campo «Fino all'anno (incluso)» lasci l'anno proposto ({new Date().getFullYear()}), prema «Calcola e scarica sui figli» e aspetti il messaggio finale</span>
                  <button onClick={() => { setAperto(null); rileggi(); }} style={{ ...tasto(true), marginLeft: "auto" }}>Ho finito: controlla di nuovo</button>
                </div>
                <ReportRiproduttori />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
