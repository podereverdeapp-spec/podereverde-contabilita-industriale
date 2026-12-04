// Versione 412 (01/12/2026): stile comune delle pagine «Secretary» (testata, fascia, pulsanti grandi, icone).
// Disegno approvato dal Dott. Bizzarri: IMMAGINI SECRETARY/2_PROPOSTE/Home_Secretary.png («bene», 25/11/2026 ore 16:17).
// Lo usano la Home (412) e le sezioni nuove (Archivio 413, Posta 414): chi lo cambia, cambia tutte le pagine nuove.

export const S = {
  sfondo: "#E8EEF4",
  carta: "#FFFFFF",
  bordo: "#D9E1E8",
  testo: "#14243A",
  tenue: "#5B6B7D",
  verde: "#0B655C",       // icone e frecce
  verdeChiaro: "#DDF1EC", // fondo delle icone
  rosso: "#CD3C3A",       // solo per gli stati: scaduto, da gestire, da aggiornare
  rossoChiaro: "#FDF0F0",
  arancio: "#D08602",     // solo per lo stato «da verificare»
  arancioChiaro: "#FFF6E6",
  grigio: "#8A96A3",
  grigioChiaro: "#F1F3F5",
  font: "'Segoe UI', 'Century Gothic', system-ui, sans-serif",
};

// percorsi delle icone (viewBox 0 0 24 24, tratto senza riempimento), presi dal disegno home.html
export const ICONE = {
  persona: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
  monete: <><ellipse cx="9" cy="7" rx="6" ry="2.5" /><path d="M3 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7" /><path d="M3 11v4c0 1.4 2.7 2.5 6 2.5" /><ellipse cx="16" cy="15" rx="5" ry="2.2" /><path d="M11 15v3c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3" /></>,
  busta: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  barre: <path d="M5 20v-6M10 20V10M15 20V6M20 20V3" />,
  etichetta: <><path d="M3 12V3h9l9 9-9 9z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  calendario: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4M7 13h2M11 13h2M15 13h2M7 17h2M11 17h2" /></>,
  palazzo: <path d="M4 21V9l6-3v15M10 21V3l10 4v14M3 21h18M13 9h2M13 13h2M13 17h2" />,
  scudo: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  archivio: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" /></>,
  foglio: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h6" /></>,
  lente: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5" /><path d="M14 3v6h6v3" /><circle cx="16.5" cy="16.5" r="3" /><path d="M18.7 18.7L21 21" /></>,
  triangolo: <><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></>,
  strati: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
  capo: <><path d="M4 5c1 3 3 4 5 4h6c2 0 4-1 5-4" /><path d="M8 9c0 6 1.5 11 4 11s4-5 4-11" /></>,
  persone: <><circle cx="9" cy="8" r="3.5" /><path d="M2 21c0-3.5 3-5.5 7-5.5s7 2 7 5.5" /><circle cx="17" cy="7" r="2.5" /><path d="M17 13c2.5 0 5 1.3 5 4" /></>,
  orologio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>,
  ciotola: <><path d="M3 11h18a9 9 0 0 1-18 0z" /><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" /></>,
  pecora: <><circle cx="12" cy="12" r="6" /><path d="M6 12H3M21 12h-3M9 18v3M15 18v3M10 11h.5M13.5 11h.5" /></>,
  pec: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /><circle cx="18" cy="17" r="4" fill="#fff" /><path d="M18 15v2.2M18 19v.1" /></>,
  // versione 425: icone della sezione «Report di analisi» (approvate dal Dott. Bizzarri il 04/12/2026 ore 09:35, immagine icone_report_analisi.png)
  maiale: <><ellipse cx="12" cy="13" rx="8" ry="6" /><ellipse cx="12" cy="14.5" rx="3" ry="2" /><path d="M10.8 14.5h.1M13.1 14.5h.1M6 8.5L5 5l3.5 2M18 8.5L19 5l-3.5 2M8.5 11h.1M15.5 11h.1" /></>,
  spiga: <><path d="M12 21V6" /><path d="M12 6c-2-1-2-3 0-4 2 1 2 3 0 4z" /><path d="M12 10c-3 0-4-2-4-4 2 0 4 1 4 4zM12 10c3 0 4-2 4-4-2 0-4 1-4 4z" /><path d="M12 14c-3 0-4-2-4-4 2 0 4 1 4 4zM12 14c3 0 4-2 4-4-2 0-4 1-4 4z" /><path d="M12 18c-3 0-4-2-4-4 2 0 4 1 4 4zM12 18c3 0 4-2 4-4-2 0-4 1-4 4z" /></>,
  bilancia: <><path d="M12 3v18M7 21h10M4 7h16M12 5v2" /><path d="M6 7l-3 7c0 1.7 1.3 3 3 3s3-1.3 3-3z" /><path d="M18 7l-3 7c0 1.7 1.3 3 3 3s3-1.3 3-3z" /></>,
  libro: <><path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z" /><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z" /></>,
  ingranaggio: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /><circle cx="12" cy="12" r="6.5" /></>,
};

export function Icona({ nome, colore = S.verde, misura = 40, tratto = 1.8 }) {
  return <svg width={misura} height={misura} viewBox="0 0 24 24" fill="none" stroke={colore} strokeWidth={tratto} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONE[nome] || null}</svg>;
}

export function Freccia({ colore = S.verde }) {
  return <svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke={colore} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11h23M18 3l8 8-8 8" /></svg>;
}

// Testata bianca: a sinistra il logo Secretary con il numero di versione piccolo, a destra il logo e il nome della società
export function TestataSecretary({ versione }) {
  return (
    <div style={{ background: "#FAFAFA", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 34px", minHeight: 66, gap: 20 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
        <img src="/secretary/logo_secretary.png" alt="Secretary – Gestione aziendale e contabile" style={{ height: 46, display: "block" }} />
        {versione && <span style={{ fontSize: 11, color: S.tenue, marginBottom: 2 }}>versione {versione}</span>}
      </div>
      <img src="/secretary/logo_podere_verde.png" alt="Società Agricola Podere Verde a r.l." style={{ height: 48, display: "block", maxWidth: "50%", objectFit: "contain" }} />
    </div>
  );
}

// Fascia scura con il titolo della pagina
export function FasciaSecretary({ titolo }) {
  return (
    <div style={{
      background: "#0B233B url(/secretary/fascia.png) right center / auto 100% no-repeat",   // fascia.png del disegno; a sinistra il suo stesso colore
      height: 85, display: "flex", alignItems: "center", padding: "0 48px",
    }}>
      <h1 style={{ margin: 0, color: "#fff", fontFamily: S.font, fontSize: 42, fontWeight: 700, letterSpacing: 0.2 }}>{titolo}</h1>
    </div>
  );
}

const pallino = <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: S.rosso, marginLeft: 8, verticalAlign: "middle" }} aria-label="avviso" />;

// Pulsante grande delle funzioni. «inCostruzione»: si vede ma non porta da nessuna parte (decisione del 01/12/2026 ore 14:02).
export function PulsanteSecretary({ icona, righe, piccola, sotto, rosso = false, punto = false, inCostruzione = false, onClick, titoloAiuto }) {
  const colore = rosso ? S.rosso : S.verde;
  const attivo = !inCostruzione && typeof onClick === "function";
  return (
    <div role={attivo ? "button" : undefined} tabIndex={attivo ? 0 : undefined} title={titoloAiuto || (inCostruzione ? "In costruzione: per ora la sezione si apre dal menu a sinistra" : undefined)}
      onClick={attivo ? onClick : undefined} onKeyDown={attivo ? (e => { if (e.key === "Enter") onClick(); }) : undefined}
      style={{
        position: "relative", background: rosso ? S.rossoChiaro : S.carta, border: `1.5px solid ${rosso ? S.rosso : S.bordo}`, borderRadius: 6,
        minHeight: 88, padding: "20px 12px 10px", display: "flex", alignItems: "center", gap: 12, cursor: attivo ? "pointer" : "default",
        boxShadow: "0 1px 2px rgba(20,36,58,0.06)",
      }}>
      <span style={{ width: 58, height: 56, borderRadius: 6, background: rosso ? "#FBE2E2" : S.verdeChiaro, display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}>
        <Icona nome={icona} colore={colore} />
      </span>
      <span style={{ flex: 1, minWidth: 0, color: S.testo, fontFamily: S.font, fontSize: "clamp(15px, 1.3vw, 20px)", fontWeight: 600, lineHeight: 1.2 }}>
        {righe.map((r, i) => <span key={i} style={{ display: "block" }}>{r}{i === righe.length - 1 && punto ? pallino : null}</span>)}
        {piccola && <span style={{ display: "block", fontSize: 15 }}>{piccola}{punto && !righe.length ? pallino : null}</span>}
        {sotto && <span style={{ display: "block", fontSize: 12.5, fontWeight: 500, color: S.rosso, marginTop: 4 }}>{sotto}</span>}
      </span>
      <span style={{ flex: "0 0 auto", opacity: inCostruzione ? 0.35 : 1 }}><Freccia colore={colore} /></span>
      {inCostruzione && <span style={{ position: "absolute", top: 5, right: 8, fontSize: 10.5, fontWeight: 700, color: S.grigio, background: S.grigioChiaro, borderRadius: 4, padding: "1px 6px", letterSpacing: 0.2 }}>in costruzione</span>}
    </div>
  );
}

// Etichetta colorata dello stato di un avviso
export const STATI = {
  "Da aggiornare": S.rosso,
  "Scaduto": S.rosso,
  "Da gestire": S.rosso,
  "Da verificare": S.arancio,
  "In arrivo": S.grigio,
};

export function EtichettaStato({ stato }) {
  return <span style={{ display: "inline-block", background: STATI[stato] || S.grigio, color: "#fff", borderRadius: 4, padding: "4px 12px", fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap" }}>{stato}</span>;
}
