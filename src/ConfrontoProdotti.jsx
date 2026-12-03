// Versione 422 (Tenente, 03/12/2026) – analisi «Confronto tra prodotti» del Controllo prezzi.
// Decisioni del Dott. Bizzarri del 03/12/2026: 14:49 «a», 15:03 «a» (tipi nel database), 15:07 giro approvato
// (claude/tenente_giro_confronto_prodotti_03_12.md), 15:19 «b» e 15:23 «c» (prezzo con l'ultima fattura più vecchia di 12 mesi,
// soglia nei Parametri della ricerca: fuori dalla differenza, «chiedere un preventivo aggiornato»), 15:35 «A» (un tipo solo per i bovini
// all'ingrasso, scritta «a che cosa serve» dalle caratteristiche della famiglia, nota fissa sui prodotti per fasi diverse).
// Sola lettura: nessuna scrittura nel database. Si ricalcola a ogni apertura con le fatture caricate.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { C, FONT } from "./style";
import { fetchAllPages } from "./parsingUtils";
import { caricaDatiPrezzi, analisiPrezzi, it, data } from "./calcoloVariazionePrezzi";
import { confrontoProdotti, mesiValidita, righeEscluse } from "./calcoloConfrontoProdotti";
import { Intestazione, Sezione, SALE, SCENDE, stileTabella as T } from "./ReportAnalisiParti";
import { leggiPdfDi, apriPdf } from "./pdfFatture";
import { oggiRoma } from "./dateRoma";

const ora = () => new Date().toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const NOTA_FISSA = "Prodotti per fasi diverse: la differenza è un'indicazione; prima di cambiare chiedere la scheda tecnica.";

async function tutte(tabella, colonne, ordine = "id") {
  const { data: righe, error } = await fetchAllPages((da, a) => supabase.from(tabella).select(colonne).order(ordine).range(da, a));
  if (error) throw new Error(`${tabella}: ${error.message}`);
  return righe || [];
}

async function caricaTutto() {
  let tipiFam, tipi;
  try {
    [tipiFam, tipi] = await Promise.all([tutte("ci_famiglie_prodotto", "id, tipo_id"), tutte("ci_tipi_prodotto", "id, nome", "nome")]);
  } catch (e) {
    throw new Error(`I tipi di prodotto non si leggono (${e.message}): va lanciato una volta l'SQL della versione 422.`);
  }
  const dati = await caricaDatiPrezzi();
  return { dati, tipi, tipoDi: new Map(tipiFam.filter(f => f.tipo_id).map(f => [f.id, f.tipo_id])) };
}

export default function ConfrontoProdotti({ puoFamiglie, apriFamiglie }) {
  const [carico, setCarico] = useState(null);
  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore] = useState(null);
  const [calcolatoIl, setCalcolatoIl] = useState(null);
  const oggi = oggiRoma();
  const [anno, setAnno] = useState(Number(oggi.slice(0, 4)));
  const [tipoScelto, setTipoScelto] = useState("");

  async function carica() {
    setCaricando(true); setErrore(null);
    try { setCarico(await caricaTutto()); setCalcolatoIl(ora()); } catch (e) { setErrore(e.message || String(e)); }
    setCaricando(false);
  }
  useEffect(() => { carica(); }, []);

  const analisi = useMemo(() => { if (!carico) return null; try { return analisiPrezzi(carico.dati, oggi); } catch (e) { return { errore: e.message || String(e) }; } }, [carico]); // eslint-disable-line react-hooks/exhaustive-deps
  const r = useMemo(() => {
    if (!analisi || analisi.errore) return null;
    try { return confrontoProdotti({ analisi, tipoDi: carico.tipoDi, tipi: carico.tipi, anno, oggi, mesi: mesiValidita(carico.dati.parametri.prezzi_confronto_mesi_validita) }); }
    catch (e) { return { errore: e.message || String(e) }; }
  }, [analisi, anno]); // eslint-disable-line react-hooks/exhaustive-deps

  const nelMenu = r && !r.errore ? r.tipi.filter(t => t.nelMenu) : [];
  const t = nelMenu.find(x => String(x.tipo.id) === String(tipoScelto)) || nelMenu[0] || null;

  const selettore = r && !r.errore && nelMenu.length > 0 && <>
    <label style={{ fontSize: 13 }}>Tipo{" "}
      <select aria-label="Tipo di prodotto" value={t ? String(t.tipo.id) : ""} onChange={e => setTipoScelto(e.target.value)} style={{ padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, maxWidth: 280 }}>
        {nelMenu.map(x => <option key={x.tipo.id} value={String(x.tipo.id)}>{x.tipo.nome} ({x.famiglie} prodotti)</option>)}
      </select></label>
    <label style={{ fontSize: 13 }}>Anno{" "}
      <select aria-label="Anno" value={anno} onChange={e => setAnno(Number(e.target.value))} style={{ padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13 }}>
        {r.anni.map(a => <option key={a} value={a}>{a}</option>)}
      </select></label>
  </>;

  return (
    <div style={{ fontFamily: FONT, color: C.text, maxWidth: 1150 }}>
      <Intestazione titolo="⚖️ Confronto tra prodotti" sottotitolo="Prodotti diversi dello stesso tipo (per esempio mangimi di fornitori diversi) messi a confronto: ultimo prezzo pagato, quantità e spesa dell'anno, e quanto si sarebbe speso comprando tutta la quantità dell'anno al prezzo di ciascuno."
        selettore={selettore} aggiorna={carica} calcolatoIl={calcolatoIl} caricando={caricando} />
      {errore && <div role="alert" style={{ background: "#F8E1DE", color: "#9B2C20", padding: 10, borderRadius: 8, marginTop: 10 }}>{errore}</div>}
      {!carico && !errore && <p style={{ color: C.muted }}>Calcolo in corso…</p>}
      {analisi && analisi.errore && <div role="alert" style={{ background: "#F8E1DE", color: "#9B2C20", padding: 10, borderRadius: 8, marginTop: 10 }}>Errore nel calcolo: {analisi.errore}</div>}
      {r && r.errore && <div role="alert" style={{ background: "#F8E1DE", color: "#9B2C20", padding: 10, borderRadius: 8, marginTop: 10 }}>Errore nel calcolo: {r.errore}</div>}
      {r && !r.errore && carico && String(carico.dati.parametri.prezzi_confronto_mesi_validita ?? "").trim() !== String(r.mesi) && <div role="status" style={{ background: "#FFF4E0", color: "#8A5A00", padding: 8, borderRadius: 8, marginTop: 10, fontSize: 13 }}>Il parametro dei mesi del Confronto tra prodotti vale «{String(carico.dati.parametri.prezzi_confronto_mesi_validita ?? "") || "vuoto"}», che non è un numero intero di mesi maggiore di zero: si usano 12 mesi. Si corregge in «Parametri della ricerca».</div>}
      {r && !r.errore && <Contenuto r={r} t={t} analisi={analisi} puoFamiglie={puoFamiglie} apriFamiglie={apriFamiglie} />}
    </div>
  );
}

function LinkFamiglie({ apriFamiglie, children }) {
  return apriFamiglie ? <a href="#" onClick={e => { e.preventDefault(); apriFamiglie(); }} style={{ color: C.primary, fontWeight: 700 }}>{children}</a> : <b>{children}</b>;
}

function Contenuto({ r, t, analisi, puoFamiglie, apriFamiglie }) {
  const unSolo = r.tipi.filter(x => !x.nelMenu);
  if (!t) return (
    <Sezione titolo="Nessun tipo da confrontare">
      <p style={{ fontSize: 13.5 }}>Nessun tipo ha ancora almeno due prodotti comprati dal 1° gennaio {r.anni[0]}. I tipi si danno alle famiglie nella pagina <LinkFamiglie apriFamiglie={apriFamiglie}>«Prodotti, famiglie e tipi»</LinkFamiglie>; li assegna chi ha il permesso «Può sistemare i prodotti».</p>
      <TipiNonConfrontabili l={unSolo} anni={r.anni} />
    </Sezione>
  );
  const U = t.U, dec = U.decimali;
  const nomi = t.righe.map(x => x.nome).concat(t.escluse.map(x => x.nome));
  const escluse = righeEscluse(analisi, nomi.concat(nomi.map(n => n.replace(/ – (sacchi|sfuso)$/, ""))));
  const quantitaTipo = t.quantitaAnno;
  return (
    <>
      <div role="note" style={{ background: "#FFF4E0", color: "#8A5A00", border: "1px solid #F2D48A", padding: "8px 12px", borderRadius: 8, marginTop: 12, fontSize: 13.5, fontWeight: 600 }}>⚠️ {NOTA_FISSA}</div>

      <Sezione titolo={`${t.tipo.nome} – ${r.anno}`} sottotitolo={`Quantità del tipo comprata nel ${r.anno}${r.anno === r.anni[2] ? ` (dal 1° gennaio a oggi)` : ""}: ${it(quantitaTipo, U.base === "pezzi" ? 0 : 3)} ${U.breve}, spesa ${it(t.spesaAnno)} € (senza IVA).${r.anno !== r.anni[2] ? ` Attenzione: per il ${r.anno} la differenza usa gli ultimi prezzi di oggi applicati alla quantità del ${r.anno}, non i prezzi di allora.` : ""} Prezzi in ${U.etichetta}. Un prezzo con l'ultima fattura prima del ${data(r.limite)} (più di ${r.mesi} mesi fa) non entra nella differenza: va chiesto un preventivo aggiornato.`}>
        <div style={{ overflowX: "auto" }}><table style={T.tabella}>
          <thead><tr>
            <th style={T.thSx}>Prodotto</th><th style={T.thSx}>Fornitore dell'ultimo acquisto</th><th style={T.th}>Ultimo prezzo pagato</th>
            <th style={T.th}>Prezzo medio {r.anno}</th><th style={T.th}>Quantità {r.anno}</th><th style={T.th}>Spesa {r.anno}</th>
            <th style={T.th}>Differenza di costo annua (all'ultimo prezzo)</th><th style={T.th}></th>
          </tr></thead>
          <tbody>{t.righe.map(x => <RigaProdotto key={x.chiave} x={x} U={U} dec={dec} r={r} quantitaTipo={quantitaTipo} />)}</tbody>
        </table></div>
        <p style={{ fontSize: 12.5, color: C.muted, marginTop: 8 }}>
          Differenza di costo annua = tutta la quantità del tipo comprata nel {r.anno} ({it(quantitaTipo, 3)} {U.breve}) pagata all'ultimo prezzo di quel prodotto, meno quanto si è speso davvero ({it(t.spesaAnno)} €).
          Un numero con il segno meno vuol dire che con quel prezzo si sarebbe speso di meno. Ogni prezzo apre il PDF della fattura da cui viene. Importi senza IVA.
        </p>
      </Sezione>

      {(t.escluse.length > 0 || escluse.length > 0) && <Sezione titolo="Fuori dal confronto" sottotitolo="Famiglie del tipo e righe di fattura che non entrano nei numeri qui sopra.">
        {t.escluse.length > 0 && <ul style={{ fontSize: 13.5, margin: "0 0 10px", paddingLeft: 20 }}>{t.escluse.map((e, i) => <li key={i}><b>{e.nome}</b>: {e.motivo}</li>)}</ul>}
        {escluse.length > 0 && <RigheEscluse l={escluse} />}
      </Sezione>}

      <Sezione titolo="Gli altri tipi" sottotitolo={`Nel menu ci sono solo i tipi con almeno due prodotti comprati dal 1° gennaio ${r.anni[0]}.`}>
        <TipiNonConfrontabili l={unSolo} anni={r.anni} />
        {r.miste.length > 0 && <p style={{ fontSize: 13, color: C.muted }}>Famiglie miste con un tipo (non entrano finché non sono divise): {[...new Set(r.miste.map(m => m.nome.replace(/ – .*$/, "")))].join(", ")}.</p>}
        <p style={{ fontSize: 13, color: C.muted }}>Le famiglie senza tipo non entrano nel confronto: si vedono e si sistemano nella pagina <LinkFamiglie apriFamiglie={apriFamiglie}>«Prodotti, famiglie e tipi»</LinkFamiglie>.</p>
      </Sezione>
    </>
  );
}

function TipiNonConfrontabili({ l, anni }) {
  if (!l.length) return null;
  return <p style={{ fontSize: 13, color: C.muted }}>Tipi con meno di due prodotti comprati dal 1° gennaio {anni[0]}: {l.map(x => `${x.tipo.nome} (${x.famiglie})`).join(", ")}.</p>;
}

function Differenza({ x, quantitaTipo, U }) {
  if (!x.prezzoValido) return <span style={{ color: "#8A5A00", fontWeight: 700, whiteSpace: "normal" }}>chiedere un preventivo aggiornato a {x.fornitore}</span>;
  if (x.differenza === null || !(quantitaTipo > 0)) return <span style={{ color: C.muted }}>nessun acquisto del tipo nell'anno</span>;
  const d = Math.round(x.differenza * 100) / 100;
  return <span style={{ fontWeight: 700, color: d > 0 ? SALE : d < 0 ? SCENDE : C.muted }} title={`${it(quantitaTipo, 3)} ${U.breve} × ${it(x.prezzoUltimo, U.decimali)} ${U.etichetta} − spesa del tipo nell'anno`}>{d > 0 ? "+" : ""}{it(d)} €<div style={{ fontWeight: 400, fontSize: 11.5 }}>{d > 0 ? "si sarebbe speso di più" : d < 0 ? "si sarebbe speso di meno" : "uguale"}</div></span>;
}

function PrezzoConFattura({ f, testo, sotto }) {
  const [lavoro, setLavoro] = useState(false);
  async function apri(e) {
    e.preventDefault();
    if (!f.id) { alert("La fattura di questo prezzo non si trova nel programma."); return; }
    setLavoro(true);
    try {
      const m = await leggiPdfDi([{ id: f.id }]);
      if (m[`F${f.id}`]) await apriPdf(m[`F${f.id}`]);
      else alert(f.muratella ? `Questo prezzo viene dalla fattura ${f.numero}, riaddebitata da Muratella: il documento di Muratella che la riaddebita non ha ancora il PDF nel programma.` : `La fattura ${f.numero} del ${data(f.data)} non ha ancora il PDF nel programma.\n\nSi aggiunge da Fatture Passive con «📎 aggiungi PDF».`);
    } catch (err) { alert("Il PDF non si apre: " + err.message); }
    setLavoro(false);
  }
  return <a href="#" onClick={apri} title={`Apre il PDF della fattura ${f.numero} del ${data(f.data)}${f.muratella ? " (riaddebitata da Muratella)" : ""}`} style={{ color: C.blue, fontWeight: 700 }}>{lavoro ? "…" : testo}{sotto && <div style={{ fontWeight: 400, fontSize: 11.5, color: C.muted }}>{sotto}</div>}</a>;
}

function RigaProdotto({ x, U, dec, r, quantitaTipo }) {
  const [aperta, setAperta] = useState(false);
  return (
    <>
      <tr style={{ background: x.prezzoValido ? undefined : "#FFFBF2" }}>
        <td style={{ ...T.tdSx, minWidth: 200 }}><b>{x.nome}</b>{x.caratteristiche && <div style={{ fontSize: 12, color: C.muted, whiteSpace: "normal" }}>a che cosa serve: {x.caratteristiche}</div>}</td>
        <td style={{ ...T.tdSx, whiteSpace: "normal" }}>{x.fornitore}</td>
        <td style={T.td}><PrezzoConFattura f={x.ultimaFattura} testo={it(x.prezzoUltimo, dec)} sotto={`fattura del ${data(x.dataUltimo)}${x.prezzoValido ? "" : ` · più di ${r.mesi} mesi fa`}`} /></td>
        <td style={T.td}>{x.prezzoMedioAnno === null ? "—" : it(x.prezzoMedioAnno, dec)}{x.fattureAnno > 0 && <div style={{ fontSize: 11.5, color: C.muted }}>{x.fattureAnno} {x.fattureAnno === 1 ? "fattura" : "fatture"}</div>}</td>
        <td style={T.td}>{x.quantitaAnno > 0 ? `${it(x.quantitaAnno, U.base === "pezzi" ? 0 : 3)} ${U.breve}` : "—"}</td>
        <td style={T.td}>{x.spesaAnno ? `${it(x.spesaAnno)} €` : "—"}</td>
        <td style={T.td}><Differenza x={x} quantitaTipo={quantitaTipo} U={U} /></td>
        <td style={T.td}><button onClick={() => setAperta(a => !a)} aria-expanded={aperta} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 6, padding: "3px 8px", fontSize: 12, cursor: "pointer" }}>{aperta ? "▾" : "▸"} Fornitori di questa famiglia ({x.fornitori.length})</button></td>
      </tr>
      {aperta && <tr><td colSpan={8} style={{ ...T.tdSx, background: "#F7F9FB", padding: "8px 14px" }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{x.nome}: i fornitori, dal più recente</div>
        <table style={{ ...T.tabella, background: "transparent" }}>
          <thead><tr><th style={T.thSx}>Fornitore</th><th style={T.th}>Fatture</th><th style={T.th}>Dal – al</th><th style={T.th}>Ultimo prezzo</th><th style={T.th}>Prezzo medio {r.anno}</th><th style={T.th}>Quantità {r.anno}</th><th style={T.th}>Spesa {r.anno}</th></tr></thead>
          <tbody>{x.fornitori.map(f => (
            <tr key={f.fornitore}>
              <td style={T.tdSx}>{f.fornitore}</td><td style={T.td}>{f.fatture}</td><td style={T.td}>{data(f.prima)} – {data(f.ultima)}</td>
              <td style={T.td}><PrezzoConFattura f={f.ultimaFattura} testo={it(f.ultimoPrezzo, dec)} sotto={f.prezzoValido ? "" : `più di ${r.mesi} mesi fa`} /></td>
              <td style={T.td}>{f.prezzoMedioAnno === null ? "—" : it(f.prezzoMedioAnno, dec)}</td>
              <td style={T.td}>{f.quantitaAnno > 0 ? `${it(f.quantitaAnno, U.base === "pezzi" ? 0 : 3)} ${U.breve}` : "—"}</td>
              <td style={T.td}>{f.spesaAnno ? `${it(f.spesaAnno)} €` : "—"}</td>
            </tr>))}</tbody>
        </table>
      </td></tr>}
    </>
  );
}

function RigheEscluse({ l }) {
  const [aperte, setAperte] = useState(false);
  return (
    <div>
      <button onClick={() => setAperte(a => !a)} aria-expanded={aperte} style={{ border: `1px solid ${C.border}`, background: "#fff", borderRadius: 6, padding: "4px 10px", fontSize: 13, cursor: "pointer" }}>{aperte ? "▾" : "▸"} {l.length} {l.length === 1 ? "riga di fattura esclusa" : "righe di fattura escluse"} negli ultimi 24 mesi (unità che non si converte o prezzo che non torna)</button>
      {aperte && <div style={{ overflowX: "auto", marginTop: 6 }}><table style={T.tabella}>
        <thead><tr><th style={T.thSx}>Prodotto</th><th style={T.thSx}>Fattura</th><th style={T.thSx}>Descrizione</th><th style={T.th}>Totale</th><th style={T.thSx}>Perché</th></tr></thead>
        <tbody>{l.map((a, i) => <tr key={i}><td style={T.tdSx}>{a.famiglia}</td><td style={T.tdSx}>{a.numero} del {data(a.data)} · {a.fornitore}</td><td style={{ ...T.tdSx, whiteSpace: "normal" }}>{a.descrizione}</td><td style={T.td}>{it(a.totale)} €</td><td style={{ ...T.tdSx, whiteSpace: "normal" }}>{a.motivo}</td></tr>)}</tbody>
      </table></div>}
    </div>
  );
}
