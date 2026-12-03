// Versione 423 (03/12/2026): la riga «Costi da ricalcolare» in cima ai Report di analisi (Suini, Bovini, Ovini, Break Even).
// Decisioni del Dott. Bizzarri del 03/12/2026: 11:07 (riga con lo stile e la posizione della Home), 12:22 «B» (senza accesso ai costi:
// la stessa riga senza tasto, «Avvisare l'amministrazione»), 12:26 «A» (in cima, prima dei numeri), 12:35 «B» (stato non leggibile:
// riga arancione «Da verificare»), 12:55 «A» (la riga parla dell'anno guardato e del confronto, e dice gli altri anni da ricalcolare;
// il Report Riproduttori da rifare lo dice sempre). Solo calcolo: nessuna lettura del database.
const daRifare = a => a.stato === "da_rifare" || a.stato === "sconosciuto"; // anno «sconosciuto» (salvato prima del 07/10/2026): da rifare, come in Home

// stato: risultato di statoCalcoli() (oppure null se non ancora letto); errore: true se la lettura non è riuscita;
// guardati: { tipo: "specie", anno } oppure { tipo: "breakeven", anni: [..] }; puoCosti: la persona apre il Report Costi.
// Restituisce la riga nel formato di RigaAvviso (Home.jsx) oppure null (nessuna riga).
export function rigaCostiReport(stato, errore, guardati, puoCosti) {
  if (errore) {
    return { chiave: "costi-report", stato: "Da verificare", icona: "monete", titolo: "Stato dei costi non leggibile",
      dettaglio: puoCosti ? "i numeri potrebbero non essere aggiornati" : "i numeri potrebbero non essere aggiornati · Avvisare l'amministrazione",
      tasto: puoCosti ? "Aggiorna i costi" : "", pagina: puoCosti ? "aggiornamento-costi" : null }; // versione 424: porta ad «Aggiornamento dei costi» (scelta «A» del 03/12 ore 22:03)
  }
  if (!stato || !guardati) return null;
  const elenco = (stato.anni || []).filter(daRifare).map(a => a.anno).sort((x, y) => x - y);
  const rip = !!stato.riproduttori?.daRifare;
  const salvati = new Set((stato.anni || []).map(a => a.anno));
  // versione 423b (ricontrollo indipendente): un anno guardato che non è mai stato calcolato non è «aggiornato»
  const guardatiAnni = guardati.tipo === "breakeven" ? (guardati.anni || []) : [Number(guardati.anno)];
  const maiCalcolati = salvati.size ? guardatiAnni.filter(a => !salvati.has(a)) : [];
  if (!elenco.length && !rip && !maiCalcolati.length) return null;
  const altri = [elenco.length ? `Da ricalcolare: ${elenco.join(", ")}` : "", maiCalcolati.length ? `Mai calcolato: ${maiCalcolati.join(", ")}` : "", rip ? "Report Riproduttori da rifare" : ""].filter(Boolean).join(" · ");
  let frase, tocca;
  if (guardati.tipo === "breakeven") {
    const toccati = guardatiAnni.filter(a => elenco.includes(a) || maiCalcolati.includes(a));
    tocca = toccati.length > 0 || rip;
    frase = toccati.length ? `I numeri del Break Even che usano il ${toccati.join(", il ")} non sono aggiornati.`
      : rip ? "Il Break Even usa il costo di nascita del Report Riproduttori, che non è aggiornato."
      : "I periodi del Break Even sono aggiornati.";
  } else {
    const anno = Number(guardati.anno);
    const prima = salvati.has(anno - 1) ? anno - 1 : null; // primo anno dei dati: niente confronto (caso brutto 6)
    const aRifare = elenco.includes(anno) || maiCalcolati.includes(anno), primaRifare = prima !== null && elenco.includes(prima);
    tocca = aRifare || primaRifare || rip;
    if (aRifare && primaRifare) frase = `I numeri del ${anno} e il confronto con il ${prima} non sono aggiornati.`;
    else if (maiCalcolati.includes(anno)) frase = `Il ${anno} non è ancora calcolato nel Report Costi.`;
    else if (aRifare) frase = prima !== null ? `I numeri del ${anno} e il confronto con il ${prima} non sono aggiornati.` : `I numeri del ${anno} non sono aggiornati.`;
    else if (primaRifare) frase = `Il confronto con il ${prima} non è aggiornato.`;
    else if (rip) frase = `Il ${anno} usa il costo di nascita del Report Riproduttori, che non è aggiornato.`;
    else frase = `Il ${anno} che sta guardando è aggiornato.`;
  }
  if (!tocca) {
    // anno guardato aggiornato, altri anni da ricalcolare: riga che informa (grigia, senza tasto)
    return { chiave: "costi-report", stato: "Altri anni", icona: "monete", titolo: "Costi da ricalcolare", dettaglio: `${frase} ${altri}`, grigia: true, tasto: "", pagina: null };
  }
  return { chiave: "costi-report", stato: "Da aggiornare", icona: "monete", titolo: "Costi da ricalcolare",
    dettaglio: puoCosti ? `⚠ ${frase} ${altri}` : `⚠ I numeri di questo report non sono aggiornati · Avvisare l'amministrazione. ${altri}`,
    tasto: puoCosti ? "Aggiorna i costi" : "", pagina: puoCosti ? "aggiornamento-costi" : null }; // versione 424: porta ad «Aggiornamento dei costi» (scelta «A» del 03/12 ore 22:03)
}
