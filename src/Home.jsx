// Versione 412 (01/12/2026): pagina «Home» del programma, dal disegno approvato Home_Secretary.png (25/11/2026 ore 16:17).
// Decisioni del Dott. Bizzarri del 01/12: 13:41 e 13:50 voce nuova del menu (il programma si apre come prima);
// 13:57 ogni pulsante si collega quando la nuova versione della sua sezione è pronta; 14:02 i pulsanti non pronti si mostrano
// «in costruzione», c'è anche «Archivio documenti e consultazione», gli avvisi entrano subito e funzionano;
// 14:13, 14:23, 14:30 ordine degli avvisi (prima «PEC urgenti», poi «Costi da ricalcolare», poi gli altri per urgenza).
import { S, TestataSecretary, FasciaSecretary, PulsanteSecretary, Icona, EtichettaStato } from "./stileSecretary";
import { righeAvvisi, pallini } from "./calcoloHome";

// i nove pulsanti, nell'ordine approvato (25/11 16:17) più il nono deciso il 30/11 alle 13:39 (altra chat) e il 01/12 alle 14:02
const FUNZIONI = [
  { chiave: "chi-sono", icona: "persona", righe: ["Chi sono.", "Cosa faccio."] },
  { chiave: "costi", icona: "monete", righe: ["Analisi dei costi", "e dei ricavi"], pagina: "analisi-costi-ricavi" }, // versione 424: collegato alla pagina a pulsanti della sezione (scelta «A» del Dott. Bizzarri del 03/12/2026 ore 22:03)
  { chiave: "posta", icona: "busta", righe: ["Posta"], pagina: "posta" }, // versione 414: collegato (Posta con Mail e PEC)
  { chiave: "report", icona: "barre", righe: ["Report di", "analisi"], pagina: "report-analisi" }, // versione 425: collegato alla pagina a pulsanti della sezione (giro approvato il 04/12/2026 ore 10:58)
  { chiave: "prezzi", icona: "etichetta", righe: ["Controllo", "prezzi"], pagina: "controllo-prezzi" }, // versione 420: collegato (decisioni del 03/12/2026)
  { chiave: "contabilita", icona: "calendario", righe: ["Gestione", "contabilità"] },
  { chiave: "aziendale", icona: "palazzo", righe: ["Gestione", "aziendale"] },
  { chiave: "accessi", icona: "scudo", righe: ["Accessi e"], piccola: "registro modifiche", pagina: "accessi-registro" }, // versione 431: collegato alla pagina a pulsanti della sezione (ordine del Dott. Bizzarri del 04/12/2026 ore 14:10)
  { chiave: "archivio", icona: "archivio", righe: ["Archivio documenti"], piccola: "e consultazione", pagina: "archivio-documenti" }, // versione 413: collegato (decisione delle 13:57)
];

export const ALTEZZA_RIGA = 50;   // riquadro degli avvisi: si vedono circa 6 righe, le altre scorrendo

// versione 415: la riga si usa anche nella pagina dell'Archivio (decisione del Dott. Bizzarri del 01/12/2026 ore 15:58: «gli allert devono comparire come nella schermata home»)
export function RigaAvviso({ a, vaiA }) {
  const grigia = !!a.grigia;
  const rossa = a.stato === "Da aggiornare" && !grigia; // versione 423: una riga grigia (che informa) non ha il bordo rosso
  const coloreIcona = grigia ? S.grigio : a.stato === "Da verificare" ? S.arancio : S.rosso;
  const fondoIcona = grigia ? S.grigioChiaro : a.stato === "Da verificare" ? S.arancioChiaro : S.rossoChiaro;
  return (
    <div title={a.aiuto || undefined} style={{
      display: "grid", gridTemplateColumns: "44px 150px 14px minmax(180px, 1.1fr) minmax(120px, 1fr) 250px", alignItems: "center", gap: 10,
      minHeight: ALTEZZA_RIGA - 4, padding: "2px 10px 2px 6px", background: grigia ? S.grigioChiaro : rossa ? S.rossoChiaro : S.carta,
      border: `1.5px solid ${rossa ? S.rosso : S.bordo}`, borderRadius: 4, color: grigia ? S.grigio : S.testo, fontFamily: S.font,
    }}>
      <span style={{ width: 38, height: 38, borderRadius: 4, background: fondoIcona, display: "flex", alignItems: "center", justifyContent: "center" }}><Icona nome={a.icona} colore={coloreIcona} misura={26} tratto={1.7} /></span>
      <span><EtichettaStato stato={a.stato} /></span>
      <span style={{ width: 1.5, height: 26, background: S.testo, opacity: 0.6, justifySelf: "center" }} />
      <span style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.15 }}>{a.titolo}</span>
      <span style={{ fontSize: 13.5, color: grigia ? S.grigio : "#3B4A5C", lineHeight: 1.25, padding: "3px 0" }} title={a.dettaglio || undefined}>{a.dettaglio}</span>
      {a.tasto && a.pagina
        ? <button onClick={() => { if (a.scheda) { try { sessionStorage.setItem("posta-scheda", a.scheda); } catch { /* niente */ } } if (a.archivio) { try { sessionStorage.setItem("archivio-apri", a.archivio); } catch { /* niente */ } } vaiA(a.pagina); }} style={{ justifySelf: "stretch", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "#fff", color: S.verde, border: `1.5px solid ${S.verde}`, borderRadius: 4, padding: "5px 12px", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: S.font }}>
            <span>{a.tasto}</span><svg width="22" height="16" viewBox="0 0 30 22" fill="none" stroke={S.verde} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11h23M18 3l8 8-8 8" /></svg>
          </button>
        : <span />}
    </div>
  );
}

export default function Home({ versione, vaiA, dati }) {
  const avvisi = righeAvvisi(dati);
  const punti = pallini(dati);
  const veri = avvisi.filter(a => !a.grigia).length;
  return (
    <div style={{ background: S.sfondo, minHeight: "100vh", fontFamily: S.font, color: S.testo }}>
      <TestataSecretary versione={versione} />
      <FasciaSecretary titolo="Home" />
      <div style={{ padding: "18px 34px 34px", maxWidth: 1400 }}>
        <h2 style={{ margin: "4px 0 14px", fontSize: 26, fontWeight: 600 }}>Funzioni</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
          {FUNZIONI.map(p => (
            <PulsanteSecretary key={p.chiave} icona={p.icona} righe={p.righe} piccola={p.piccola} inCostruzione={!(p.pagina && dati.puo && dati.puo(p.pagina))} onClick={p.pagina ? () => vaiA(p.pagina) : undefined}
              rosso={p.chiave === "costi" && punti.costi} sotto={p.chiave === "costi" && punti.costi ? "Costi da aggiornare" : undefined}
              punto={(p.chiave === "costi" && punti.costi) || (p.chiave === "posta" && punti.posta) || (p.chiave === "prezzi" && punti.prezzi)} />
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: S.tenue, marginTop: 8 }}>I pulsanti si collegano uno alla volta, quando è pronta la nuova versione della sezione. Fino ad allora le sezioni si aprono dal menu a sinistra.</div>

        <h2 style={{ margin: "26px 0 12px", fontSize: 26, fontWeight: 600 }}>Avvisi operativi {veri > 0 ? `(${veri})` : ""}</h2>
        {dati.caricamento && <div style={{ fontSize: 13, color: S.tenue, marginBottom: 6 }}>⏳ Lettura degli avvisi in corso…</div>}
        <div style={{ maxHeight: ALTEZZA_RIGA * 6 + 16, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, paddingRight: 4 }}>
          {avvisi.map(a => <RigaAvviso key={a.chiave} a={a} vaiA={vaiA} />)}
          {veri === 0 && !dati.caricamento && <div style={{ background: S.carta, border: `1.5px solid ${S.bordo}`, borderRadius: 4, padding: "12px 16px", fontSize: 15, color: S.tenue }}>Nessun avviso da gestire nelle parti del programma che Le sono state date.</div>}
        </div>
      </div>
    </div>
  );
}
