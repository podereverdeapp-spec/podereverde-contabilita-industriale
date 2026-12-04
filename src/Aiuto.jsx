// Versione 431 (ordine del Dott. Bizzarri del 04/12/2026 ore 14:10; scelta «1 E 2» delle 14:20): piccolo «?» accanto
// ai punti difficili. Si apre con un clic (anche dal telefono) e si chiude con un altro clic o con «Chiudi».
// Il testo viene dallo stesso documento delle istruzioni (istruzioniAccessiRegistro.js), non è scritto due volte.
import { useState } from "react";
import { C } from "./style";

export default function Aiuto({ testo, titolo = "Che cosa vuol dire" }) {
  const [aperto, setAperto] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block", marginLeft: 6, verticalAlign: "middle" }}>
      <button type="button" onClick={() => setAperto(a => !a)} aria-label={titolo} aria-expanded={aperto} data-aiuto
        style={{ width: 20, height: 20, borderRadius: "50%", border: `1px solid ${C.primary}`, background: aperto ? C.primary : "#fff",
          color: aperto ? "#fff" : C.primary, fontWeight: 800, fontSize: 12, lineHeight: "18px", padding: 0, cursor: "pointer" }}>?</button>
      {aperto && (
        <span role="note" style={{ position: "absolute", zIndex: 30, top: 24, left: 0, width: 300, maxWidth: "80vw", background: "#FFFDF5",
          border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 4px 14px rgba(0,0,0,.15)", padding: "10px 12px",
          fontSize: 12.5, fontWeight: 400, color: C.text, whiteSpace: "normal", textAlign: "left" }}>
          <b style={{ display: "block", marginBottom: 4 }}>{titolo}</b>
          {testo}
          <button type="button" onClick={() => setAperto(false)} style={{ display: "block", marginTop: 8, border: "none", background: "none", color: C.primary, fontWeight: 700, cursor: "pointer", padding: 0 }}>Chiudi</button>
        </span>
      )}
    </span>
  );
}
