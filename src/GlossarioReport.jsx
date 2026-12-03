// Versione 421 (Recluta, chat dei Report di analisi) — pagina «Glossario dei report» della cartella «Report di Analisi».
// Decisione del Dott. Bizzarri del 03/12/2026 ore 13:30 («B»): pagina propria, in sola lettura.
// Testo approvato dal Dottore il 03/12/2026 ore 15:17 («ora vanno bene»): claude/recluta_decisioni_03_12_1517_glossario_approvato.md.
// Il testo è copiato tale e quale: non si cambia senza un nuovo «ok» del Dottore.
// Decisione del 03/12/2026 ore 15:20 («a»): i prezzi di riforma non sono scritti fissi, si leggono da ci_parametri
// ogni volta che la pagina si apre; la frase resta quella approvata.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { C } from "./style";

export const VOCI_GLOSSARIO = [
  { titolo: "Anno completo", parti: [
    { p: "Nel report «2025» vuol dire dal 1° gennaio al 31 dicembre 2025. È un anno finito e le fatture sono già arrivate tutte. È il numero di cui ci si può fidare di più." },
  ]},
  { titolo: "Anno mobile", parti: [
    { p: "Il 2026 non è ancora finito: mancano, per esempio, le fatture di dicembre. Per non aspettare gennaio, il programma prende gli ultimi dodici mesi già passati, da ottobre 2025 a settembre 2026, e li mette accanto al 2025. Se quei dodici mesi costano di più, quest'anno sta andando peggio." },
    { p: "Fa lo stesso con i dodici mesi che finiscono a giugno e con quelli che finiscono a marzo. Così si vede se la spesa sta salendo o scendendo. La scritta «lavoro in corso» ricorda che qualche fattura di quei mesi può ancora arrivare." },
  ]},
  { titolo: "UBA", parti: [
    { p: "Una vacca e un agnello non costano uguale. Per poterli sommare, ogni animale si conta come una parte di vacca:" },
    { elenco: [
      "vacca e toro valgono 1, un bovino all'ingrasso 0,7;",
      "scrofa e verro valgono 0,5, un maiale all'ingrasso 0,3;",
      "pecora e montone valgono 0,15, un agnello 0,027 (servono circa 37 agnelli per fare una vacca).",
    ]},
    { p: "Per esempio, 10 vacche e 10 bovini all'ingrasso fanno 17 UBA." },
    { p: "Il «costo per UBA» è quanto costa in un anno mantenere l'equivalente di una vacca. Serve a confrontare anni con un numero di animali diverso." },
  ]},
  { titolo: "Segnale", parti: [
    { p: "Il programma confronta ogni voce di spesa con l'anno prima, sempre per UBA. Se una voce è cresciuta più del 10%, la mette in evidenza." },
    { p: "Per esempio, una voce che nel 2024 costava 100 € per UBA e nel 2025 ne costa 112 è cresciuta del 12%, quindi compare il segnale. A 108 € (più 8%) il segnale non compare." },
    { p: "Il segnale non vuol dire che c'è un errore, ma dice dove guardare: un prezzo salito, un consumo maggiore o una fattura messa nell'anno sbagliato." },
  ]},
  { titolo: "Pareggio", parti: [
    { p: "Pareggio vuol dire né guadagno né perdita. Il report risponde a tre domande:" },
    { elenco: ["quanti capi bisogna vendere;", "a che prezzo al kg;", "quanto bisogna fatturare per coprire tutte le spese."] },
    { p: "Poi dà un giudizio. Negli esempi l'azienda produce 40 capi in un anno:" },
    { elenco: [
      "raggiunto: i capi che si producono bastano già;",
      "vicino: ne servirebbero di più, fino a tre volte tanto (per esempio 50 invece di 40);",
      "fuori portata: ne servirebbero più di tre volte tanto (per esempio 130 invece di 40);",
      "irraggiungibile: ogni capo costa più di quanto si vende. Più se ne vendono, più si perde: bisogna cambiare il prezzo o le spese, non il numero dei capi.",
    ]},
  ]},
  { titolo: "Conto prudente e conto con i dati da verificare", parti: [
    { p: "Alcuni dati sono incompleti. Per esempio:" },
    { elenco: [
      "un capo macellato di cui manca il peso della carcassa;",
      "un maiale che dopo più di 15 mesi risulta ancora in allevamento (di solito è uscito e nessuno l'ha registrato).",
    ]},
    { p: "Il report fa il conto due volte: la prima lasciando fuori questi dati dubbi (è il conto principale, quello prudente), la seconda mettendoli dentro. Se i due risultati sono vicini, ci si può fidare. Se sono lontani, prima si sistemano quei capi e poi si decide." },
  ]},
  { titolo: "Anno da ricalcolare", parti: [
    { p: "Il Report Costi di un anno è come una fotografia: si scatta quando si salva e poi resta com'è. Se dopo la fotografia entra o cambia una spesa di quell'anno, la fotografia è vecchia. Per esempio, a dicembre arriva una fattura di fieno del 2025." },
    { p: "In quel caso il programma scrive che l'anno è da ricalcolare, e basta rifare il calcolo di quell'anno. Le fatture di vendita e i parametri dei calcoli non fanno scattare questo avviso." },
    { p: "Per gli anni salvati prima del 7 ottobre 2026 il programma non può saperlo, perché prima di quella data non registrava i cambiamenti. Lì scrive «sconosciuto», e conviene ricalcolarli una volta." },
  ]},
  { titolo: "Report Riproduttori da rifare", parti: [
    { p: "Il costo delle madri (vacche, scrofe, pecore) si calcola a parte, nel Report Riproduttori. Questo calcolo va rifatto se, dopo l'ultima volta, è successa una di queste tre cose:" },
    { numerato: [
      "è stato salvato di nuovo il costo di un anno;",
      "sono cambiate le fatture di vendita;",
      "è cambiato un prezzo di riforma, cioè il prezzo a cui si vende l'animale quando smette di fare figli. {PREZZI_RIFORMA}",
    ]},
  ]},
];

const riquadro = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 14 };
const testo = { fontSize: 14, lineHeight: 1.6, margin: "0 0 8px", color: C.text };

const CHIAVI_RIFORMA = ["prezzo_riforma_kg_carcassa_bovini", "prezzo_riforma_kg_carcassa_suini", "prezzo_riforma_kg_carcassa_ovini"];
// Scelta «B» del Dottore (03/12/2026 ore 15:30): il Glossario mostra lo stesso prezzo che usa il Report Riproduttori.
// Il Report legge parseFloat(valore) e, se viene 0 o non è un numero, usa il prezzo di base scritto nel suo codice
// (src/ReportRiproduttori.jsx riga 14 PREZZO_RIFORMA_PREDEFINITO, nella 419 installata: riga 270 parseFloat, righe 332 e 411 prezzo di base; lette il 03/12/2026).
// Se la 419 o una versione futura cambia quei prezzi di base, vanno cambiati anche qui.
const PREZZO_BASE = { prezzo_riforma_kg_carcassa_bovini: 7, prezzo_riforma_kg_carcassa_suini: 5, prezzo_riforma_kg_carcassa_ovini: 3 };
const euro = v => Number(v).toLocaleString("it-IT", { maximumFractionDigits: 4 });

// Prezzo usato dal Report per una specie, con la nota quando è il prezzo di base.
function prezzoUsato(prezzi, chiave) {
  const grezzo = prezzi[chiave];
  const letto = parseFloat(grezzo);
  if (letto) return { valore: letto, nota: "" };
  const motivo = grezzo === undefined || grezzo === null || String(grezzo).trim() === "" ? "nei Parametri manca" : `nei Parametri c'è «${grezzo}»`;
  return { valore: PREZZO_BASE[chiave], nota: ` (prezzo di base: ${motivo})` };
}

// Frase dei prezzi di riforma: con i valori letti adesso, oppure l'avviso se la lettura non riesce.
function frasePrezzi(prezzi) {
  if (prezzi === null) return "Il prezzo in vigore si sta leggendo dal programma…";
  if (prezzi.errore) return "⚠ In questo momento il programma non riesce a leggere i prezzi di riforma: chiuda e riapra la pagina. Se l'avviso resta, i prezzi vanno controllati.";
  const [b, s, o] = CHIAVI_RIFORMA.map(k => prezzoUsato(prezzi, k));
  return `Oggi è ${euro(b.valore)} € al kg di carcassa per i bovini${b.nota}, ${euro(s.valore)} per i suini${s.nota} e ${euro(o.valore)} per gli ovini${o.nota}.`;
}

export default function GlossarioReport() {
  const [prezzi, setPrezzi] = useState(null);
  useEffect(() => {
    let vivo = true;
    supabase.from("ci_parametri").select("chiave, valore").in("chiave", CHIAVI_RIFORMA).then(({ data, error }) => {
      if (!vivo) return;
      const m = {};
      (data || []).forEach(r => { m[r.chiave] = r.valore; });
      setPrezzi(error ? { errore: true } : m);
    }, () => { if (vivo) setPrezzi({ errore: true }); });
    return () => { vivo = false; };
  }, []);
  const conPrezzi = t => t.replace("{PREZZI_RIFORMA}", frasePrezzi(prezzi));
  return (
    <div style={{ padding: 20, maxWidth: 900, margin: "0 auto" }}>
      <h1 style={{ color: C.primary, fontSize: 24, margin: "0 0 16px" }}>🔤 Glossario dei report</h1>
      {VOCI_GLOSSARIO.map(v => (
        <div key={v.titolo} style={riquadro}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.primary, marginBottom: 8 }}>{v.titolo}</div>
          {v.parti.map((x, i) => x.p ? <p key={i} style={testo}>{conPrezzi(x.p)}</p>
            : x.elenco ? <ul key={i} style={{ ...testo, paddingLeft: 22 }}>{x.elenco.map(e => <li key={e}>{conPrezzi(e)}</li>)}</ul>
            : <ol key={i} style={{ ...testo, paddingLeft: 22 }}>{x.numerato.map(e => <li key={e}>{conPrezzi(e)}</li>)}</ol>)}
        </div>
      ))}
    </div>
  );
}
