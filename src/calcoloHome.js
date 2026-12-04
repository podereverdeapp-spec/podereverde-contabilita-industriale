// Versione 412 (01/12/2026): le righe del riquadro «Avvisi operativi» della Home. Versione 414: la riga «PEC urgenti» vera e il malfunzionamento della posta. Solo calcolo, nessuna lettura del database:
// i numeri sono quelli che il programma conta già per le strisce in alto e per i numeri rossi del menu.
// Decisioni del Dott. Bizzarri: 14:13 «tutti e 15 + mail, ma prima i più urgenti»; 14:23 «sopra» (gli urgenti della posta
// sopra «Costi da ricalcolare»); 14:30 «non parlo di mail ma delle pec»: la prima riga è «PEC urgenti» (nella 412 una riga
// grigia fissa, scelta A: quella vera arriva con la versione 414). Ognuno vede solo gli avvisi delle parti che gli sono state date.
import { formattaEuro } from "./parsingUtils";
import { dataRoma } from "./dateRoma";

const dataIt = d => { const s = String(d || "").slice(0, 10); const [a, m, g] = s.split("-"); return g ? `${g}/${m}/${a}` : "—"; };
const euro = n => (n === null || n === undefined || Number.isNaN(Number(n)) ? "—" : formattaEuro(Number(n)));
const piu = (n, uno, tanti) => (n === 1 ? uno : tanti.replace("N", n));
const meseAnno = m => { const [a, mm] = String(m || "").split("-"); return mm ? `${mm}/${a}` : String(m || ""); };

// ordine: prima la PEC, poi i costi, poi gli scaduti, poi da gestire, poi da verificare (a parità, l'ordine in cui sono scritti qui)
const PESO = { "In arrivo": 0, "Da aggiornare": 1, "Scaduto": 2, "Da gestire": 3, "Da verificare": 4 };

// il dettaglio degli anni da ricalcolare, come nel disegno approvato: «2022, 2024, 2025, 2026 · Report Riproduttori»
export function dettaglioCalcoli(stato) {
  if (!stato) return "";
  const anni = (stato.anni || []).filter(a => a.stato === "da_rifare" || a.stato === "sconosciuto").map(a => a.anno);
  if (stato.annoNuovo?.haCosti && !anni.includes(stato.annoNuovo.anno)) anni.push(stato.annoNuovo.anno); // versione 427: anno in corso con costi, mai calcolato
  anni.sort();
  return [anni.join(", "), stato.riproduttori?.daRifare ? "Report Riproduttori" : ""].filter(Boolean).join(" · ");
}

export function righeAvvisi(d) {
  const puo = d.puo || (() => false);
  const r = [];
  const aggiungi = (x) => r.push({ ...x, ordine: r.length });

  // 1. PEC urgenti (versione 414): urgenti e truffe sospette non chiuse; prima di tutto anche il malfunzionamento della posta
  if (puo("posta")) {
    const p = d.statoPec;
    if (p && p.senzaPermesso) { /* senza il permesso PEC la riga non c'è */ }
    else if (!p) aggiungi({ chiave: "pec", stato: "In arrivo", icona: "pec", titolo: "PEC urgenti", dettaglio: "stato della PEC non ancora letto", grigia: true, primo: true });
    else {
      // versione 429: chi ha la Posta senza la PEC («solo_posta») vede solo la riga della posta normale ferma, mai quelle della PEC
      if (p.pec_guasta && !p.solo_posta) aggiungi({ chiave: "pec-guasta", stato: "Da gestire", icona: "triangolo", titolo: "Lettura della PEC ferma", dettaglio: `non riesce da ${p.ritiri_falliti_di_fila} ritiri di fila: guardare la casella PEC`, tasto: "Posta", pagina: "posta", scheda: "pec", primo: true });
      // versione 429: «ferma» vuol dire che il postino non lascia il segno del giro da più di un'ora (non più «nessuna mail da un giorno»)
      if (p.mail_ferma) aggiungi({ chiave: "mail-ferma", stato: "Da gestire", icona: "triangolo", titolo: "Posta normale ferma", dettaglio: p.postino_mai_arrivato ? "il postino della casella podereverdeapp non ha mai lasciato il segno del giro: le mail nuove potrebbero non entrare nel programma" : "il postino della casella podereverdeapp non passa da più di un'ora: le mail nuove non entrano nel programma", tasto: "Posta", pagina: "posta", primo: true });
      if (!p.solo_posta) {
      const u = Number(p.urgenti_aperte) || 0;
      if (u > 0) aggiungi({ chiave: "pec", stato: "Da gestire", icona: "pec", titolo: piu(u, "1 PEC urgente", "N PEC urgenti"), dettaglio: [Number(p.scadute_aperte) ? `${p.scadute_aperte} scadute e non chiuse` : "", Number(p.non_lette_da_claude) ? `${p.non_lette_da_claude} non lette da Claude` : ""].filter(Boolean).join(" · ") || "urgenti o truffe sospette, non chiuse", tasto: "Vai alle PEC", pagina: "posta", scheda: "pec", primo: true });
      else {
        // nessuna urgente: la riga resta attiva se ci sono PEC scadute e non chiuse o non lette da Claude (ricontrollo, difetto 9)
        const sc = Number(p.scadute_aperte) || 0, nl = Number(p.non_lette_da_claude) || 0;
        const attiva = sc > 0 || nl > 0;
        aggiungi({ chiave: "pec", stato: sc > 0 ? "Scaduto" : attiva ? "Da gestire" : "In arrivo", icona: "pec", titolo: "PEC urgenti", dettaglio: ["nessuna urgente", sc ? `${sc} scadute e non chiuse` : "", nl ? `${nl} non lette da Claude` : ""].filter(Boolean).join(" · "), grigia: !attiva, tasto: attiva ? "Vai alle PEC" : "", pagina: attiva ? "posta" : null, scheda: "pec", primo: true });
      }
      }
    }
  }

  // 2. costi da ricalcolare (versione 236)
  if (d.avvisoCalcoli && puo("costi")) aggiungi({ chiave: "costi", stato: "Da aggiornare", icona: "monete", titolo: "Costi da ricalcolare", dettaglio: dettaglioCalcoli(d.statoCalcoli) || d.avvisoCalcoli, aiuto: d.avvisoCalcoli, tasto: "Aggiorna i costi", pagina: puo("aggiornamento-costi") ? "aggiornamento-costi" : "costi" }); // versione 424: porta ad «Aggiornamento dei costi» (scelta «A» del 03/12 ore 22:03)
  // versione 423 (decisione del 03/12/2026 ore 12:43, «A»): se la lettura dello stato dei costi non riesce, al posto del silenzio una riga «Da verificare»
  else if (d.erroreStatoCalcoli && puo("costi")) aggiungi({ chiave: "costi-non-leggibile", stato: "Da verificare", icona: "monete", titolo: "Stato dei costi non leggibile", dettaglio: puo("aggiornamento-costi") ? "i costi potrebbero essere da ricalcolare: aprire «Aggiornamento dei costi»" : "i costi potrebbero essere da ricalcolare: aprire il Report Costi", tasto: puo("aggiornamento-costi") ? "Aggiorna i costi" : "Apri il Report Costi", pagina: puo("aggiornamento-costi") ? "aggiornamento-costi" : "costi" }); // versione 424

  // 3. F24 (versione 363): stesse regole della striscia in alto
  const f = d.avvisiF24;
  const consulta = puo("consulta-f24") ? "consulta-f24" : null;
  const carica = puo("f24-arrivati") ? "f24-arrivati" : null;
  if (d.vedeF24 && f && (consulta || carica)) {
    if (!f.pagare) {
      aggiungi({ chiave: "f24-errore", stato: "Da gestire", icona: "triangolo", titolo: "Avvisi degli F24 non calcolabili", dettaglio: f.errore || "", tasto: "Consulta F24", pagina: consulta });
    } else {
      const p = f.pagare;
      if (f.errore) aggiungi({ chiave: "f24-vecchi", stato: "Da gestire", icona: "triangolo", titolo: "Avvisi degli F24 non aggiornati", dettaglio: f.errore, tasto: "Consulta F24", pagina: consulta });
      if (p.scaduti.length) aggiungi({ chiave: "f24-scaduti", stato: "Scaduto", icona: "calendario", titolo: piu(p.scaduti.length, "1 F24 da pagare scaduto", "N F24 da pagare scaduti"), dettaglio: p.scaduti.map(x => `${dataIt(x.data_scadenza)} ${euro(x.saldo)}`).join(" · "), tasto: "Consulta F24", pagina: consulta });
      if (p.inScadenza.length) aggiungi({ chiave: "f24-in-scadenza", stato: "Da gestire", icona: "calendario", titolo: piu(p.inScadenza.length, "1 F24 da pagare", "N F24 da pagare"), dettaglio: p.inScadenza.map(x => `${dataIt(x.data_scadenza)} ${euro(x.saldo)}`).join(" · "), tasto: "Consulta F24", pagina: consulta });
      const zero = p.saldoZeroDaPresentare || [];
      const zeroScaduti = zero.filter(x => !x.data_scadenza || x.data_scadenza < f.oggi);
      const zeroAltri = zero.filter(x => !zeroScaduti.includes(x));
      const zeroTesto = l => l.map(x => `${x.oggetto || x.codice_delega || "F24"} · ${x.data_scadenza ? dataIt(x.data_scadenza) : "senza scadenza"}`).join(" · ");
      if (zeroScaduti.length) aggiungi({ chiave: "f24-zero-scaduti", stato: "Scaduto", icona: "calendario", titolo: piu(zeroScaduti.length, "F24 a saldo zero scaduto", "N F24 a saldo zero scaduti"), dettaglio: zeroTesto(zeroScaduti), tasto: "Consulta F24", pagina: consulta });
      if (zeroAltri.length) aggiungi({ chiave: "f24-zero", stato: "Da gestire", icona: "calendario", titolo: piu(zeroAltri.length, "F24 a saldo zero da presentare", "N F24 a saldo zero da presentare"), dettaglio: zeroTesto(zeroAltri), tasto: "Consulta F24", pagina: consulta });
      if (p.pagatiDaConfermare.length) aggiungi({ chiave: "f24-confermare", stato: "Da verificare", icona: "calendario", titolo: piu(p.pagatiDaConfermare.length, "1 F24 pagato da confermare", "N F24 pagati da confermare"), dettaglio: "secondo l'estratto conto; si conferma nella «Chiusura»", tasto: "Consulta F24", pagina: consulta });
    }
    const fi = f.fiscale;
    if (f.pagare) {   // ricontrollo indipendente, difetto 1: senza dati degli F24 resta solo l'errore, come nella striscia
    if (fi && fi.daCaricare.length) aggiungi({ chiave: "f24-caricare", stato: "Da gestire", icona: "foglio", titolo: piu(fi.daCaricare.length, "1 F24 da caricare", "N F24 da caricare"), dettaglio: fi.ultimo?.eseguito_il ? `Controllo del ${dataIt(dataRoma(fi.ultimo.eseguito_il))}` : "", tasto: carica ? "F24 e quietanze arrivati" : "Consulta F24", pagina: carica || consulta });
    if (fi && fi.stessoNome.length) aggiungi({ chiave: "f24-stesso-nome", stato: "Da verificare", icona: "lente", titolo: piu(fi.stessoNome.length, "1 PDF da verificare", "N PDF da verificare"), dettaglio: "Contenuto non riconosciuto", tasto: "Vedi l'elenco", pagina: consulta });
    if (f.erroreFiscale) aggiungi({ chiave: "f24-fiscale-errore", stato: "Da gestire", icona: "lente", titolo: "Controllo della cartella FISCALE non leggibile", dettaglio: f.erroreFiscale, tasto: "Consulta F24", pagina: consulta });
    if (fi?.ultimo && Number(fi.ultimo.file_trovati) === 0) aggiungi({ chiave: "f24-fiscale-vuota", stato: "Da gestire", icona: "lente", titolo: "Cartella FISCALE: trovati 0 PDF", dettaglio: "forse non è sincronizzata col cloud", tasto: "Consulta F24", pagina: consulta });
    if (!f.erroreFiscale && (!fi || fi.vecchio)) aggiungi({ chiave: "f24-fiscale-vecchio", stato: "Da verificare", icona: "lente", titolo: "Cartella FISCALE da controllare", dettaglio: !fi?.ultimo ? "mai controllata" : `non controllata da ${fi.giorni} giorni`, tasto: "Consulta F24", pagina: consulta });
    }
  }

  // 4. ritenute d'acconto (versione 390)
  const rit = d.ritenuteDaVersare || [];
  if (rit.length && puo("ritenute-acconto")) aggiungi({ chiave: "ritenute", stato: rit.some(m => m.stato === "scaduta") ? "Scaduto" : "Da gestire", icona: "calendario", titolo: piu(rit.length, "Ritenute d'acconto da versare", "Ritenute d'acconto da versare (N mesi)"), dettaglio: rit.map(m => `${meseAnno(m.mese)} entro il ${dataIt(m.termine)}${m.stato === "scaduta" ? " (scaduto)" : m.stato === "F24 diverso" ? " (F24 con importo diverso)" : ""}`).join(" · "), tasto: "Ritenute", pagina: "ritenute-acconto" });

  // 5. richieste di accesso (versione 337)
  if (d.richiesteAccesso > 0 && puo("accessi")) aggiungi({ chiave: "accessi", stato: "Da gestire", icona: "scudo", titolo: piu(d.richiesteAccesso, "1 richiesta di accesso", "N richieste di accesso"), dettaglio: "da decidere", tasto: "Accessi", pagina: "accessi" });

  // 6. anomalie dei registri (versione 232)
  if (d.anomalieAperte > 0 && puo("registro-controlli")) aggiungi({ chiave: "anomalie", stato: "Da gestire", icona: "triangolo", titolo: piu(d.anomalieAperte, "1 anomalia nei registri", "N anomalie nei registri"), dettaglio: "", tasto: "Registro controlli", pagina: "registro-controlli" });

  if (d.controlliNonDisponibili && puo("registro-controlli")) aggiungi({ chiave: "controlli-non-disponibili", stato: "Da verificare", icona: "triangolo", titolo: "Controlli dei registri non disponibili", dettaglio: "il database non ha le strutture della versione 232", tasto: "", pagina: null });

  // 7. modelli 4 non chiusi (versione 349)
  const m4 = d.modelli4Aperti || {};
  if (m4.totale > 0 && puo("modelli4-chiusure")) aggiungi({ chiave: "modelli4", stato: m4.rosso > 0 ? "Da gestire" : "Da verificare", icona: "strati", titolo: "Modelli 4 da chiudere", dettaglio: [m4.rosso ? `${m4.rosso} del 2026` : "", m4.azzurro ? `${m4.azzurro} ${m4.azzurro === 1 ? "scambio" : "scambi"}` : "", m4.arancione ? `${m4.arancione} anni precedenti` : ""].filter(Boolean).join(" · "), tasto: "Vai ai Modelli 4", pagina: "modelli4-chiusure" });
  if (m4.errore && puo("modelli4-chiusure")) aggiungi({ chiave: "modelli4-errore", stato: "Da verificare", icona: "strati", titolo: "Allarmi dei Modelli 4 non leggibili", dettaglio: String(m4.errore), tasto: "Vai ai Modelli 4", pagina: "modelli4-chiusure" });

  // 7-bis. postino dei modelli 4 (versione 417): stesse regole delle strisce in alto
  const sp = d.statoPostino;
  const vedeM4 = puo("modelli4-elenco") || puo("modelli4-chiusure");
  const paginaM4 = puo("modelli4-elenco") ? "modelli4-elenco" : "modelli4-chiusure";
  if (sp && vedeM4) {
    if (sp.errore) aggiungi({ chiave: "postino-errore", stato: "Da verificare", icona: "strati", titolo: "Postino dei modelli 4 non controllabile", dettaglio: String(sp.errore), tasto: "Vai ai Modelli 4", pagina: paginaM4 });
    else {
      if (sp.fermo && !sp.maiArrivato) aggiungi({ chiave: "postino-fermo", stato: "Da gestire", icona: "triangolo", titolo: "Postino dei modelli 4 fermo", dettaglio: `nessun giro da più di 2 ore: i modelli 4 di Cortesi non entrano`, tasto: "Vai ai Modelli 4", pagina: paginaM4 });
      if (sp.rifiutati) aggiungi({ chiave: "postino-rifiutati", stato: "Da verificare", icona: "strati", titolo: piu(sp.rifiutati.n, "1 PDF rifiutato dal postino", "N PDF rifiutati dal postino"), dettaglio: "da guardare: non è un modello 4 oppure va caricato a mano", tasto: "Vai ai Modelli 4", pagina: paginaM4 });
      if (sp.daCopiare > 0 && puo("modelli4-elenco")) aggiungi({ chiave: "modelli4-cloud", stato: "Da gestire", icona: "strati", titolo: piu(sp.daCopiare, "1 PDF del postino da copiare", "N PDF del postino da copiare"), dettaglio: "in MODELLI 4 sul cloud", tasto: "Copia nel cloud", pagina: "modelli4-elenco" });
    }
  }

  // 8. capi usciti da fatturare
  if (d.daFatturare > 0 && puo("fatt-animali-da-fatturare")) aggiungi({ chiave: "da-fatturare", stato: "Da gestire", icona: "capo", titolo: piu(d.daFatturare, "1 capo uscito da fatturare", "N capi usciti da fatturare"), dettaglio: "", tasto: "Uscite da fatturare", pagina: "fatt-animali-da-fatturare" });

  // 9. fatture di vendita da controllare (versione 300)
  if (d.allarmiAttiva > 0 && puo("controllo-attiva")) aggiungi({ chiave: "attiva", stato: "Da gestire", icona: "foglio", titolo: piu(d.allarmiAttiva, "1 fattura di vendita da controllare", "N fatture di vendita da controllare"), dettaglio: "non trovate in Aruba, scartate o con differenze", tasto: "Controlli", pagina: "controllo-attiva" });

  // 10. anticipi su fattura da ricevere (versione 370)
  if (d.anticipiDaGuardare > 0 && puo("anticipi-fornitori")) aggiungi({ chiave: "anticipi", stato: "Da gestire", icona: "orologio", titolo: piu(d.anticipiDaGuardare, "1 anticipo su fattura da ricevere", "N anticipi su fattura da ricevere"), dettaglio: "fattura arrivata da controllare, oppure in ritardo", tasto: "Anticipi", pagina: "anticipi-fornitori" });

  // 11. spese dall'app da controllare (versione 382; il numero c'è solo per chi gestisce i conti)
  if (d.speseDaControllare > 0 && puo("spese-controllo")) aggiungi({ chiave: "spese", stato: "Da gestire", icona: "monete", titolo: piu(d.speseDaControllare, "1 spesa da controllare", "N spese da controllare"), dettaglio: "da controllare o da chiarire", tasto: "Spese", pagina: "spese-controllo" });

  // 12. rapporti con i soci (versione 408; solo per chi gestisce i conti)
  if (d.avvisiSoci > 0 && d.gestoreConti && puo("rapporti-soci")) aggiungi({ chiave: "soci", stato: "Da gestire", icona: "persone", titolo: piu(d.avvisiSoci, "1 avviso sui rapporti con i soci", "N avvisi sui rapporti con i soci"), dettaglio: "", tasto: "Rapporti con i soci", pagina: "rapporti-soci" });

  // 13. posta (versione 364): mail ricevute che nessuno ha aperto
  if (d.postaDaAprire > 0 && puo("posta")) aggiungi({ chiave: "posta", stato: "Da gestire", icona: "busta", titolo: piu(d.postaDaAprire, "1 mail da aprire", "N mail da aprire"), dettaglio: "ricevute e non ancora aperte da nessuno", tasto: "Posta", pagina: "posta" });

  // 14. prezzi d'acquisto (versione 376/409): descrizioni da sistemare e decisioni da leggere
  const paginaPrezzi = puo("da-sistemare-prezzi") ? "da-sistemare-prezzi" : puo("famiglie-prodotto") ? "famiglie-prodotto" : null;
  if (d.descrizioniDaAssegnare > 0 && paginaPrezzi) aggiungi({ chiave: "prezzi", stato: "Da verificare", icona: "etichetta", titolo: piu(d.descrizioniDaAssegnare, "1 prezzo da controllare", "N prezzi da controllare"), dettaglio: "descrizioni nuove non assegnate a un prodotto", tasto: "Controllo prezzi", pagina: paginaPrezzi });

  // 15. alimenti senza composizione (versione 320)
  if (d.senzaComposizione > 0 && puo("alimenti-senza-composizione")) aggiungi({ chiave: "alimenti", stato: "Da verificare", icona: "ciotola", titolo: piu(d.senzaComposizione, "1 alimento senza composizione", "N alimenti senza composizione"), dettaglio: "", tasto: "Alimenti", pagina: "alimenti-senza-composizione" });

  // 16. ovini da verificare con Sborchia (versione 323)
  if (d.verificheAnimali > 0 && puo("verifiche-ovini")) aggiungi({ chiave: "ovini", stato: "Da verificare", icona: "pecora", titolo: piu(d.verificheAnimali, "1 punto degli ovini da verificare", "N punti degli ovini da verificare"), dettaglio: "", tasto: "Ovini da verificare", pagina: "verifiche-ovini" });

  // 17. bilanci della società (versione 415): termini dello statuto passati o in scadenza, documenti mancanti (righe calcolate in calcoloBilanci.js)
  if (puo("archivio-documenti")) for (const b of d.avvisiBilanci || []) aggiungi(b);

  // versione 414: le righe della PEC e del malfunzionamento della posta restano sempre in cima (decisioni del 01/12 ore 14:23 e 14:30)
  return r.sort((a, b) => ((b.primo ? 1 : 0) - (a.primo ? 1 : 0)) || (PESO[a.stato] - PESO[b.stato]) || (a.ordine - b.ordine));
}

// i pallini rossi sui pulsanti grandi (disegno approvato: Analisi dei costi, Posta, Controllo prezzi)
export function pallini(d) {
  const puo = d.puo || (() => false);
  return {
    costi: !!d.avvisoCalcoli && puo("costi"),
    posta: (d.postaDaAprire > 0 || Number(d.statoPec?.urgenti_aperte) > 0) && puo("posta"),
    prezzi: d.descrizioniDaAssegnare > 0 && (puo("da-sistemare-prezzi") || puo("famiglie-prodotto")),
  };
}
