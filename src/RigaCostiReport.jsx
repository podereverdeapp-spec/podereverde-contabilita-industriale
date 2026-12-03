// Versione 423 (03/12/2026): la riga «Costi da ricalcolare» in cima ai Report di analisi, con la stessa grafica della Home (RigaAvviso).
import { RigaAvviso } from "./Home";
import { rigaCostiReport } from "./calcoloRigaCostiReport";

export default function RigaCostiReport({ costi, guardati }) {
  if (!costi) return null;
  const a = rigaCostiReport(costi.stato, costi.errore, guardati, costi.puoCosti);
  if (!a) return null;
  return <div style={{ margin: "0 0 12px" }}><RigaAvviso a={a} vaiA={costi.vaiA || (() => {})} /></div>;
}
