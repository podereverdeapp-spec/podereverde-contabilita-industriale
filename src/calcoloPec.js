// Versione 414 (chat PEC, 01/12/2026): calcoli della scheda «PEC» della Posta. Solo calcolo, nessuna lettura del database.
// Giro approvato dal Dott. Bizzarri il 01/12/2026 alle 16:34 (claude/pec_giro_414_01_12.md, parti B e D).
// Le righe arrivano dalla vista ci_v_pec (una riga per PEC; livello, scadenza e stato già corretti dalle azioni delle persone).

export const LIVELLI = ["TRUFFA SOSPETTA", "URGENTE", "IMPORTANTE", "DA ARCHIVIARE", "POCO IMPORTANTE"];
export const NON_LETTA = "NON LETTA DA CLAUDE – da guardare a mano";
export const ARCHIVIO = "archivio – non letta da Claude";
export const RICEVUTA = "non si legge (ricevuta o PEC inviata)";
// indirizzo della webmail di Aruba PEC (procedura dell'Ordine degli Ingegneri di Palermo, 11/2025: https://webmail.pec.it)
export const WEBMAIL_PEC = "https://webmail.pec.it";

// le ricevute (accettazione, consegna, errori) non sono PEC da guardare: si mostrano dentro la PEC inviata
export const eRicevuta = r => r.tipo_pec && r.tipo_pec !== "posta-certificata";

// il giorno di Roma di un'ora del database, come «AAAA-MM-GG» (ricontrollo, difetto 14: non il testo, che può essere in UTC)
export function giornoRoma(t) {
  if (!t) return "";
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? String(t).slice(0, 10) : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(d);
}

// oggi a Roma, come «AAAA-MM-GG»
export function oggiRoma(adesso = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(adesso);
}

export const scaduta = (r, oggi) => !!(r.scadenza && r.scadenza < oggi && r.stato !== "Chiusa" && r.direzione === "ricevuta");

// in rosso (giro B4): urgenti, truffe, non lette da Claude, mancate consegne, scadute e non chiuse
export function inRosso(r, oggi) {
  if (r.stato === "Chiusa") return false;
  if (r.direzione === "inviata") return !!r.mancata_consegna;
  return r.livello === "URGENTE" || r.livello === "TRUFFA SOSPETTA" || r.stato_lettura === NON_LETTA || scaduta(r, oggi);
}

// il motivo del rosso, in parole
export function motivoRosso(r, oggi) {
  if (r.stato === "Chiusa") return "";
  if (r.direzione === "inviata") return r.mancata_consegna ? "MANCATA CONSEGNA" : "";
  const m = [];
  if (r.livello === "TRUFFA SOSPETTA") m.push("TRUFFA SOSPETTA");
  else if (r.livello === "URGENTE") m.push("URGENTE");
  if (r.stato_lettura === NON_LETTA) m.push("NON LETTA DA CLAUDE");
  if (scaduta(r, oggi)) m.push("SCADUTA");
  return m.join(" · ");
}

const peso = l => { const i = LIVELLI.indexOf(l); return i < 0 ? LIVELLI.length : i; };

// ordine dell'elenco: prima le rosse, poi per livello, poi dalla più nuova
export function ordina(righe, oggi) {
  return [...righe].sort((a, b) =>
    (inRosso(b, oggi) - inRosso(a, oggi)) || (peso(a.livello) - peso(b.livello)) || String(b.data_pec).localeCompare(String(a.data_pec)));
}

export const indirizzoDi = t => { const m = String(t || "").match(/<([^>]+)>/); return (m ? m[1] : String(t || "")).trim().toLowerCase(); };

// indirizzo → ente letto da Claude per quell'indirizzo (il più frequente): le PEC dello stesso mittente senza ente
// (archivio, non lette) vanno nel gruppo dell'ente (ricontrollo, difetto 7: CoopCeri e Città dei Ragazzi in due gruppi)
export function entiPerIndirizzo(righe) {
  const conta = new Map();
  for (const r of righe) {
    if (r.direzione !== "ricevuta" || !r.ente || !r.ente.trim()) continue;
    const a = indirizzoDi(r.mittente);
    if (!conta.has(a)) conta.set(a, new Map());
    const m = conta.get(a); m.set(r.ente.trim(), (m.get(r.ente.trim()) || 0) + 1);
  }
  const fuori = new Map();
  for (const [a, m] of conta) fuori.set(a, [...m.entries()].sort((x, y) => y[1] - x[1])[0][0]);
  return fuori;
}

// il nome con cui una PEC si raggruppa (giro B4): ricevute per ente, inviate per destinatario
export function gruppoDi(r, enti) {
  if (r.direzione === "inviata") return indirizzoDi((r.destinatari || "").split(/[,;]/)[0]) || "(destinatario non scritto)";
  if (r.ente && r.ente.trim()) return r.ente.trim();
  const a = indirizzoDi(r.mittente);
  return (enti && enti.get(a)) || a || "(mittente non scritto)";
}

// gruppi in ordine: prima quelli con almeno una PEC rossa, poi dalla PEC più nuova
export function raggruppa(righe, oggi, enti) {
  const mappa = new Map();
  for (const r of ordina(righe, oggi)) {
    const k = gruppoDi(r, enti);
    if (!mappa.has(k)) mappa.set(k, []);
    mappa.get(k).push(r);
  }
  return [...mappa.entries()].map(([nome, pec]) => ({
    nome, pec, rosse: pec.filter(p => inRosso(p, oggi)).length,
    ultima: pec.reduce((m, p) => (String(p.data_pec) > m ? String(p.data_pec) : m), ""),
  })).sort((a, b) => ((b.rosse > 0) - (a.rosse > 0)) || b.ultima.localeCompare(a.ultima));
}

const minuscolo = s => String(s || "").toLowerCase();

// i filtri della parte alta (giro B3). f = { testo, livello, ente, tipoEnte, direzione, stato, lettaDa, scadenza, allegati, anno, mese }
export function filtra(righe, f, oggi, enti) {
  const parole = minuscolo(f.testo).split(/\s+/).filter(Boolean);
  return righe.filter(r => {
    if (eRicevuta(r)) return false;
    if (f.direzione && r.direzione !== f.direzione) return false;
    if (f.livello) {
      if (f.livello === "NON LETTA") { if (r.stato_lettura !== NON_LETTA) return false; }
      else if (f.livello === "ARCHIVIO") { if (r.stato_lettura !== ARCHIVIO) return false; }
      else if (f.livello === "URGENTI E TRUFFE") { if (r.livello !== "URGENTE" && r.livello !== "TRUFFA SOSPETTA") return false; }
      else if (r.livello !== f.livello) return false;
    }
    if (f.ente && gruppoDi(r, enti) !== f.ente) return false;
    if (f.tipoEnte && (r.tipo_ente || "") !== f.tipoEnte) return false;
    if (f.stato && r.stato !== f.stato) return false;
    if (f.lettaDa === "nessuno" && r.letta_da) return false;
    if (f.lettaDa && f.lettaDa !== "nessuno" && !minuscolo(r.letta_da).includes(minuscolo(f.lettaDa))) return false;
    if (f.scadenza === "scadute" && !scaduta(r, oggi)) return false;
    if (f.scadenza === "con" && !r.scadenza) return false;
    if (f.consegna === "mancata" && !r.mancata_consegna) return false;
    if (f.allegati === "con" && !(r.numero_allegati > 0)) return false;
    if (f.allegati === "senza" && r.numero_allegati > 0) return false;
    const giorno = giornoRoma(r.data_pec);
    if (f.anno && giorno.slice(0, 4) !== String(f.anno)) return false;
    if (f.mese && giorno.slice(5, 7) !== String(f.mese).padStart(2, "0")) return false;
    if (parole.length) {
      const nomiAllegati = (r.allegati || []).map(a => a.nome).join(" ");
      const tutto = minuscolo([r.ente, r.mittente, r.destinatari, r.oggetto, r.testo, r.riassunto, r.cosa_fare, r.importi, r.frasi, nomiAllegati, r.testo_allegati].join(" "));
      if (!parole.every(p => tutto.includes(p))) return false;
    }
    return true;
  });
}

// le voci dei menu a tendina, prese dalle PEC che ci sono
export function vociMenu(righe, enti) {
  const vere = righe.filter(r => !eRicevuta(r));
  const unici = a => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, "it"));
  return {
    enti: unici(vere.map(r => gruppoDi(r, enti))),
    tipiEnte: unici(vere.map(r => r.tipo_ente)),
    anni: unici(vere.map(r => giornoRoma(r.data_pec).slice(0, 4))).reverse(),
    lettori: unici(vere.flatMap(r => String(r.letta_da || "").split(",").map(s => s.trim()))),
  };
}

// numeri per la Home e per l'avviso in cima alla pagina
export function conteggi(righe, oggi) {
  const vere = righe.filter(r => !eRicevuta(r) && r.stato !== "Chiusa");
  return {
    urgenti: vere.filter(r => r.direzione === "ricevuta" && (r.livello === "URGENTE" || r.livello === "TRUFFA SOSPETTA")).length,
    nonLette: vere.filter(r => r.stato_lettura === NON_LETTA).length,
    scadute: vere.filter(r => scaduta(r, oggi)).length,
    mancateConsegne: vere.filter(r => r.mancata_consegna).length,
  };
}

// le righe dell'avviso di malfunzionamento (giro A8), dallo stato del servizio (funzione ci_pec_stato_servizio)
export function malfunzionamenti(s) {
  if (!s) return [];
  const m = [];
  if (s.pec_guasta) m.push(`La lettura della casella PEC non riesce da ${s.ritiri_falliti_di_fila} ritiri di fila${s.ultimo_ritiro_riuscito ? ` (l'ultimo riuscito: ${quandoIt(s.ultimo_ritiro_riuscito)})` : ""}. Le PEC nuove non entrano nel programma: guardare la casella PEC.`);
  // versione 429: la posta normale (podereverdeapp) ha un suo riquadro, con «Controlla» (statoPostaNormale qui sotto)
  if (Number(s.avvisi_non_spediti) > 0) m.push(`${s.avvisi_non_spediti === 1 ? "1 mail di avviso di una PEC non è partita" : `${s.avvisi_non_spediti} mail di avviso di PEC non sono partite`}: il programma riprova.`);
  return m;
}

// Versione 429 (decisioni del Dott. Bizzarri del 04/12/2026, 12:48 «C» e 12:52): stato della posta normale dal
// «segno del giro» del postino. Rosso: nessun segno da più di 1 ora. Arancione: il postino passa ma mail rifiutate
// o giro pieno. Grigio: il postino non ha ancora lasciato il primo segno. Niente: tutto a posto.
// Il testo per chi non può controllare dice a chi rivolgersi (decisione «B» delle 12:31; nomi approvati alle 12:52).
export const A_CHI_RIVOLGERSI = "Avvisa Teresa Demaria o il Dott. Bizzarri: possono controllare loro.";
export function statoPostaNormale(s) {
  if (!s) return null;
  if (s.mail_ferma && s.postino_mai_arrivato) return { livello: "rosso", titolo: "Il postino della posta non ha mai lasciato il segno",
    testo: "È passata più di un'ora dall'installazione e il postino della casella podereverdeapp non ha lasciato nessun segno del giro: le mail nuove potrebbero non entrare nel programma." };
  if (s.mail_ferma) return { livello: "rosso", titolo: "Il postino della posta non passa",
    testo: `Il postino della casella podereverdeapp non passa dalle ore ${quandoIt(s.ultimo_giro_postino)}: le mail nuove non entrano nel programma.` };
  if (Number(s.mail_rifiutate) > 0) return { livello: "arancio", titolo: "Mail non entrate nel programma",
    testo: `Il postino passa, ma ${Number(s.mail_rifiutate) === 1 ? "1 mail non è entrata" : `${s.mail_rifiutate} mail non sono entrate`} nel programma (ultimo giro: ${quandoIt(s.ultimo_giro_postino)}).` };
  if (s.giro_pieno) return { livello: "arancio", titolo: "Troppe mail in un giro",
    testo: `Il postino ha trovato più di 100 conversazioni in un giro (ultimo giro: ${quandoIt(s.ultimo_giro_postino)}): le porta un po' alla volta, cominciando dalle più vecchie.` };
  if (s.postino_mai_arrivato) return { livello: "grigio", titolo: "Postino della posta in attesa del primo segno",
    testo: "Il postino della casella podereverdeapp non ha ancora lasciato il segno del giro: il primo arriva entro 5 minuti dall'aggiornamento del postino." };
  return null;
}
// il risultato dell'ultimo «Controlla», in parole
export function testoControllo(c) {
  if (!c) return "";
  const chi = String(c.fatto_da_nome || "").trim();
  const quando = quandoIt(c.fatto_il);
  if (c.esito === "postino non risponde") return `Controllo delle ${quando}${chi ? ` di ${chi}` : ""}: il postino non risponde. Avvisa il Dott. Bizzarri: solo lui può riavviare il postino.`;
  if (c.esito === "errore") return `Controllo delle ${quando}${chi ? ` di ${chi}` : ""} non riuscito${c.dettaglio ? `: ${c.dettaglio}` : ""}.`;
  const extra = [Number(c.tenute_fuori) ? `${c.tenute_fuori} tenute fuori (spam bloccato o senza mittente)` : "",
    Number(c.in_arrivo) ? `${c.in_arrivo} in arrivo (entrano al prossimo giro)` : ""].filter(Boolean).join(", ");
  const base = `Controllo delle ${quando}${chi ? ` di ${chi}` : ""}: nella casella ${c.nella_casella === 1 ? "c'è 1 mail" : `ci sono ${c.nella_casella} mail`} degli ultimi ${c.giorni || 7} giorni`;
  if (c.esito === "tutte presenti") return `${base}, tutte nel programma${extra ? ` (${extra})` : ""}.`;
  return `${base}: ${c.mancanti === 1 ? "1 non è" : `${c.mancanti} non sono`} nel programma${extra ? ` (${extra})` : ""}.`;
}

export function quandoIt(t) {
  if (!t) return "—";
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return String(t);
  return new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}

export const dataBreve = t => {
  if (!t) return "—";
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? String(t) : new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
};

export const giornoIt = g => { const s = String(g || "").slice(0, 10); const [a, m, d] = s.split("-"); return d ? `${d}/${m}/${a}` : "—"; };

// ---- Ricevute del gestore legate alla PEC inviata (ricontrollo, difetto 1) ----
// Il codice del messaggio della copia in «Inviata» non è quello spedito (esempio vero: PEC 37 del 29/10/2026 «comunicazione
// cambio amministratore»: copia 005101dd…, ricevute 004b01dd…). Si lega per: oggetto senza «ACCETTAZIONE: », «CONSEGNA: »…,
// stessi destinatari e ricevuta da 5 minuti prima a 2 giorni dopo; se più PEC vanno bene, la più vicina nel tempo.
// Le ricevute degli inoltri automatici di Aruba a Demaria e Di Prima (alfaomegasrls.it) non sono PEC nostre spedite.
const PREFISSO_RICEVUTA = /^\s*(ACCETTAZIONE|CONSEGNA|AVVISO DI MANCATA CONSEGNA|AVVISO DI NON ACCETTAZIONE|ERRORE DI CONSEGNA|PREAVVISO DI ERRORE CONSEGNA|PREAVVISO DI MANCATA CONSEGNA|AVVISO DI ERRORE CONSEGNA|ANOMALIA MESSAGGIO)\s*:\s*/i;
export const INOLTRO_AUTOMATICO = /@alfaomegasrls\.it$/i;
const ERRORI = new Set(["errore-consegna", "preavviso-errore-consegna", "non-accettazione", "rilevazione-virus"]);
export const oggettoPulito = o => String(o || "").replace(PREFISSO_RICEVUTA, "").replace(/\s+/g, " ").trim().toLowerCase();
const destinatariUguali = d => String(d || "").split(/[,;]/).map(indirizzoDi).filter(Boolean).sort().join(",");
// stesso oggetto: uguale, oppure uno l'inizio dell'altro (oggetti lunghi tagliati in modo diverso nelle ricevute)
const stessoOggetto = (a, b) => a === b || (Math.min(a.length, b.length) >= 20 && (a.startsWith(b) || b.startsWith(a)));
const ms = t => { const x = new Date(t).getTime(); return Number.isNaN(x) ? 0 : x; };

export function legaRicevute(righe) {
  const inviate = righe.filter(r => r.direzione === "inviata" && !eRicevuta(r)).sort((a, b) => ms(a.data_pec) - ms(b.data_pec));
  const perInviata = new Map(inviate.map(r => [r.id, []]));
  const presa = new Set();
  // 1) le ricevute della stessa spedizione hanno lo stesso codice di riferimento: si tengono insieme (secondo ricontrollo, difetto B)
  const gruppi = new Map();
  for (const q of righe.filter(eRicevuta)) {
    const k = q.riferimento_message_id ? "r:" + q.riferimento_message_id : "q:" + q.id;
    if (!gruppi.has(k)) gruppi.set(k, []);
    gruppi.get(k).push(q);
  }
  const elenco = [...gruppi.values()].map(g => {
    g.sort((a, b) => ms(a.data_pec) - ms(b.data_pec));
    const prima = g.find(x => x.tipo_pec === "accettazione") || g[0];
    return { g, prima, t: ms(prima.data_pec), ogg: oggettoPulito(prima.oggetto), dest: destinatariUguali(prima.destinatari), rif: prima.riferimento_message_id };
  }).sort((a, b) => a.t - b.t);
  const orfane = [];
  for (const x of elenco) {
    // 2) il codice del messaggio, quando coincide; 3) altrimenti oggetto, destinatari e ora, una PEC per spedizione,
    //    in ordine di tempo (le PEC già prese non si danno a un'altra spedizione)
    let scelta = inviate.find(i => x.rif && i.message_id === x.rif) || null;
    if (!scelta) {
      const buone = inviate.filter(i => !presa.has(i.id) && stessoOggetto(oggettoPulito(i.oggetto), x.ogg) && destinatariUguali(i.destinatari) === x.dest
        && x.t >= ms(i.data_pec) - 5 * 60e3 && x.t <= ms(i.data_pec) + 48 * 3600e3);
      buone.sort((a, b) => Math.abs(x.t - ms(a.data_pec)) - Math.abs(x.t - ms(b.data_pec)));
      scelta = buone[0] || null;
    }
    if (scelta) { presa.add(scelta.id); perInviata.get(scelta.id).push(...x.g); }
    else if (!String(x.prima.destinatari || "").split(/[,;]/).map(indirizzoDi).filter(Boolean).every(a => INOLTRO_AUTOMATICO.test(a))) orfane.push(x);
  }
  // spedizioni senza PEC nella cartella «Inviata»: una riga per spedizione
  const spedizioni = orfane.map(x => ({ prima: x.prima.data_pec, idPrima: x.g[0].id, ricevute: x.g, oggetto: String(x.prima.oggetto || "").replace(PREFISSO_RICEVUTA, ""), destinatari: x.prima.destinatari }));
  return { perInviata, spedizioni };
}

// le righe della pagina: inviate con consegnata / mancata consegna calcolate dalle ricevute legate, più una riga per ogni
// spedizione con le sole ricevute (ricontrollo, difetto 2: ASL Roma 1 del 07/02/2025 e ccbi del 20/12/2024 sparivano)
export function righeConRicevute(righe) {
  const { perInviata, spedizioni } = legaRicevute(righe);
  const fuori = righe.map(r => {
    if (!perInviata.has(r.id)) return r;
    const q = perInviata.get(r.id);
    return { ...r, ricevute: q, consegnata: !!r.consegnata || q.some(x => x.tipo_pec === "avvenuta-consegna"), mancata_consegna: !!r.mancata_consegna || q.some(x => ERRORI.has(x.tipo_pec)) };
  });
  spedizioni.forEach(s => fuori.push({
    id: -s.idPrima,   // fisso: non cambia se arrivano altre PEC (secondo ricontrollo, difetto E)
    solo_ricevute: true, direzione: "inviata", tipo_pec: "posta-certificata", data_pec: s.prima, oggetto: s.oggetto,
    destinatari: s.destinatari, mittente: "", testo: "", allegati: [], numero_allegati: 0, stato: "Da guardare", stato_lettura: RICEVUTA,
    ricevute: s.ricevute, consegnata: s.ricevute.some(x => x.tipo_pec === "avvenuta-consegna"), mancata_consegna: s.ricevute.some(x => ERRORI.has(x.tipo_pec)),
  }));
  return fuori;
}
