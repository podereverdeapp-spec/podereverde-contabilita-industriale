// Versione 431 (Recluta, Analisi Costi): pagina «Istruzioni» della sezione «Accessi e registro modifiche».
// Due linguette, «Accessi» e «Registro delle modifiche»; ognuno vede solo quella della pagina che gli è stata data.
// Il testo viene da istruzioniAccessiRegistro.js, generato dallo stesso testo del Word della 431.
import { useState } from "react";
import DocumentoIstruzioni from "./DocumentoIstruzioni";
import { ISTRUZIONI_ACCESSI_SEZIONE, ISTRUZIONI_REGISTRO_SEZIONE } from "./istruzioniAccessiRegistro";

export const ID_ISTRUZIONI_ACCESSI = "istr-accessi";
export const ID_ISTRUZIONI_REGISTRO = "istr-registro-modifiche";

export default function IstruzioniAccessiRegistro({ puo = () => true, iniziale }) {
  const linguette = [
    { id: ID_ISTRUZIONI_ACCESSI, nome: "🛡️ Accessi", doc: ISTRUZIONI_ACCESSI_SEZIONE },
    { id: ID_ISTRUZIONI_REGISTRO, nome: "🕓 Registro delle modifiche", doc: ISTRUZIONI_REGISTRO_SEZIONE },
  ].filter(l => puo(l.id));
  const [scelta, setScelta] = useState(linguette.some(l => l.id === iniziale) ? iniziale : linguette[0]?.id);
  if (!linguette.length) return <p style={{ padding: 20 }}>Nessuna istruzione di questa sezione fa parte delle parti del programma che Le sono state date.</p>;
  const attiva = linguette.find(l => l.id === scelta) || linguette[0];
  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "8px 20px 20px" }}>
      {linguette.length > 1 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }} data-linguette>
          {linguette.map(l => (
            <button key={l.id} onClick={() => setScelta(l.id)} data-linguetta={l.id}
              style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 700,
                border: "1.5px solid #0B655C", background: l.id === attiva.id ? "#0B655C" : "#fff", color: l.id === attiva.id ? "#fff" : "#0B655C" }}>
              {l.nome}
            </button>
          ))}
        </div>
      )}
      <h1 style={{ color: "#0B655C", fontSize: 22, margin: "4px 0 12px" }}>📖 {attiva.doc.titolo}</h1>
      <DocumentoIstruzioni doc={attiva.doc} incorporato />
    </div>
  );
}
