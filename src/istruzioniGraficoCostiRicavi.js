// Versione 424 – Istruzioni del Grafico Costi e Ricavi (ordine del Dott. Bizzarri del 03/12/2026 ore 21:29)
const p = (x, extra = {}) => ({ t: "p", r: Array.isArray(x) ? x : [{ x }], ...extra });
const b = (grassetto, testo) => [{ x: grassetto, b: true }, { x: testo }];
export const ISTRUZIONI_GRAFICO_COSTI_RICAVI = { titolo: "Istruzioni della sezione «Analisi dei costi e dei ricavi» — Grafico Costi e Ricavi", blocchi: [
  { t: "titolo", r: [{ x: "Istruzioni — Grafico Costi e Ricavi" }] },
  p("Scritte per la versione 424 del programma (03/12/2026).", { r: [{ x: "Scritte per la versione 424 del programma (03/12/2026).", i: true }] }),
  { t: "h1", r: [{ x: "1. A che cosa serve" }] },
  p(b("In breve. ", "Il Grafico mette uno accanto all'altro, mese per mese, quanto l'azienda ha speso e quanto ha incassato in un anno, senza IVA. Serve a vedere a colpo d'occhio in quali mesi i ricavi coprono i costi e in quali no, e quanto manca nell'anno.")),
  p(b("Esempio. ", "Nel 2025 i costi sono intorno ai 300.000 € e i ricavi intorno ai 140.000 €: la differenza dell'anno è negativa. Nel grafico si vede che solo a novembre i ricavi superano i costi, e che giugno, luglio e dicembre sono i mesi con i costi più alti.")),
  { t: "h1", r: [{ x: "2. Come si legge la pagina" }] },
  p("Aprire «Analisi dei costi e dei ricavi» e premere il pulsante «1. Grafico Costi e Ricavi».", { et: "1.", ind: 1 }),
  p("In alto, scegliere l'anno nel campo «Anno». Il programma rifà il conto ogni volta che si cambia anno.", { et: "2.", ind: 1 }),
  p(b("I tre riquadri: ", "«Costi», «Ricavi» e «Differenza» dell'anno. La differenza è ricavi meno costi: rossa se è negativa, verde se è positiva."), { et: "3.", ind: 1 }),
  p(b("Le barre: ", "per ogni mese due barre, rossa per i costi e verde per i ricavi."), { et: "4.", ind: 1 }),
  p(b("Clic su una barra: ", "sotto il grafico si apre il riquadro «Di che cosa è fatto» del mese: per i costi le voci (le aree delle fatture, come Allevamento o Coltivazione, le spese pagate da Muratella, l'orzo conferito a Ceri in meno, i costi diretti del lavoro, la quota degli ammortamenti); per i ricavi le colonne del Report Ricavi (animali, prodotti, contributi…). «Chiudi» lo richiude."), { et: "5.", ind: 1 }),
  p(b("La tabella: ", "sotto il grafico, una riga per mese con costi, ricavi e differenza, e la riga «Anno» con i totali."), { et: "6.", ind: 1 }),
  p(b("Esporta Excel: ", "scarica la tabella dei 12 mesi in un file Excel."), { et: "7.", ind: 1 }),
  { t: "h1", r: [{ x: "3. Da dove vengono i numeri" }] },
  p(b("Costi: ", "sono gli stessi costi del Report Costi dell'anno, divisi per mese. Le fatture d'acquisto vanno nel mese della fattura; le spese pagate da Muratella nel mese della fattura vera, letto dal riferimento «del gg/mm/aaaa» scritto nella riga; l'orzo conferito a Ceri è in meno nel mese della sua fattura; il lavoro e gli altri costi senza fattura nel mese della loro data; gli ammortamenti sono divisi in 12 parti uguali (i centesimi che avanzano vanno in dicembre)."), { et: "•", ind: 1 }),
  p(b("Ricavi: ", "sono gli stessi ricavi del Report Ricavi dell'anno. Le vendite vanno nel mese del periodo scritto nella riga della fattura (per esempio «mantenimento di marzo 2025»), altrimenti nel mese della fattura; i contributi nel mese dell'accredito, e a dicembre se sono stati accreditati l'anno dopo."), { et: "•", ind: 1 }),
  p(b("Il Grafico non salva niente: ", "legge soltanto. Il conto si rifà ogni volta che si apre la pagina, quindi comprende sempre l'ultima fattura caricata."), { et: "•", ind: 1 }),
  { t: "h1", r: [{ x: "4. Attenzione" }] },
  p(b("Il totale dei costi dell'anno è uguale a quello del Report Costi ", "quando il Report Costi è aggiornato. Se l'anno è da ricalcolare, in cima al Grafico compare l'avviso «Costi dell'anno da aggiornare» con il pulsante per l'Aggiornamento dei costi: il Grafico è già giusto, ma il costo salvato dei capi di quell'anno no.")),
  p(b("Ammortamenti dei beni senza specie. ", "Come nel Report Costi, entrano solo le quote dei beni del Libro Cespiti con la specie indicata. Per il 2025 tre beni non hanno la specie: le loro quote (4.802,21 €) non sono nel Grafico né nel Report Costi. Per farle entrare, scrivere la specie di quei beni nel Libro Cespiti.")),
  p(b("Un mese con i ricavi a zero ", "non vuol dire per forza che non si è venduto niente: può essere che le fatture di quel mese portino scritto il periodo di un altro mese. Cliccare la barra del mese vicino per vedere da che cosa è fatta.")),
]};
