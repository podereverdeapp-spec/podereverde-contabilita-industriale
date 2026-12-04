// Versione 429 (chat PEC, 04/12/2026) — istruzioni della sezione «Posta».
// Ordine del Dott. Bizzarri del 04/12/2026 ore 14:06 (punto D), scelta «1 E 2» delle 14:20, giro approvato alle 14:37:
// tasto «📖 Istruzioni» (testo intero) e piccoli «?» accanto ai punti difficili (solo il pezzo che serve).
// Metodo: claude/metodo_scrittura_istruzioni.md §13. Lo stesso testo va nel Word della sezione.
// Ogni titolo con «parte» è un pezzo che un «?» può aprire da solo: il pezzo va dal titolo al titolo successivo
// dello stesso livello o più alto.
// Le immagini si aggiungono qui ({ img: "istruzioni/posta/…png", w: … }) quando è verificato che la cartella pubblica
// del programma non si apre senza essere entrati (nomi, indirizzi e oggetti coperti).

const p = (...r) => ({ t: "p", r: r.map(x => (typeof x === "string" ? { x } : x)) });
const b = x => ({ x, b: true });
const punto = (et, ...r) => ({ t: "p", et, r: r.map(x => (typeof x === "string" ? { x } : x)) });
const h1 = (testo, parte) => ({ t: "h1", r: [{ x: testo }], parte });
const h2 = (testo, parte) => ({ t: "h2", r: [{ x: testo }], parte });

export const ISTRUZIONI_POSTA = {
  titolo: "Istruzioni della Posta",
  blocchi: [
    h1("Per chi sono queste istruzioni", "chi"),
    p("Sono per chi apre la Posta dal computer: l'amministrazione e il Dott. Bizzarri."),
    punto("•", b("Chi legge e basta"), ": guarda le mail e le PEC, le apre, vede chi le ha già aperte."),
    punto("•", b("Chi scrive"), ": ha il permesso «Può spedire mail dal programma». Scrive, risponde, salva le bozze, blocca lo spam, lavora le PEC e controlla la posta normale."),
    p("La Posta ha due parti: ", b("✉️ Mail"), " (la casella podereverdeapp@gmail.com) e ", b("📨 PEC"), " (la casella agricolapodereverdesrl@pec.it)."),

    h1("Come ci si muove nella Posta", "muoversi"),
    p("In alto, nella fascia scura, ci sono:"),
    punto("1.", b("← Home"), ": torna alla pagina iniziale."),
    punto("2.", b("← Indietro"), ": torna alla pagina di prima. Se eri passato da Mail a PEC, torna a Mail. Se eri appena entrato, torna alla pagina da cui sei venuto. Se non c'è una pagina di prima (per esempio dopo aver ricaricato la pagina), il tasto dice «← Indietro (Home)» e porta alla Home."),
    punto("3.", b("Il percorso"), " «Home › Posta › Mail»: ogni parola si può cliccare. «Home» porta alla Home, «Posta» riporta a Mail."),
    punto("4.", b("Vai a un'altra sezione ▾"), ": apre l'elenco delle sezioni che puoi aprire. Scegli e ci vai."),
    p("Sotto la fascia ci sono i tasti ", b("✉️ Mail"), ", ", b("📨 PEC"), " e ", b("📖 Istruzioni"), ". Quello colorato è quello aperto."),
    p(b("Se stai scrivendo una mail"), ": la finestra «Scrivi» copre la pagina. Per uscire devi prima chiuderla. Se hai scritto qualcosa, il programma ti chiede: «Salva come bozza e chiudi», «Chiudi senza salvare» oppure «Torna alla mail». Il testo non si perde senza che tu lo decida."),

    h1("Mail", "mail"),
    p("Qui ci sono le mail della casella podereverdeapp@gmail.com, ricevute e inviate, e le mail partite dal programma. La pagina si aggiorna da sola ogni minuto."),
    h2("Le schede", "mail-schede"),
    punto("•", b("📥 In arrivo"), ": le mail ricevute. Quelle che nessuno ha ancora aperto hanno il fondo giallo e il pallino ●. Il numero «da aprire» è lo stesso del rettangolino rosso sul pulsante Posta della Home."),
    punto("•", b("📤 Inviate"), ": le mail spedite. La colonna «Spedita da» dice chi l'ha mandata."),
    punto("•", b("📝 Bozze"), ": le tue mail non ancora spedite. Ognuno vede solo le proprie."),
    punto("•", b("⛔ Spam: mittenti bloccati"), ": gli indirizzi bloccati. Da qui si possono sbloccare."),
    p("Cliccando una riga la mail si apre. Il programma scrive chi l'ha aperta e quando: lo vedi in «Aperta da»."),
    h2("Scrivere e rispondere", "mail-scrivi"),
    punto("1.", "Premi ", b("✏️ Scrivi"), " per una mail nuova, oppure apri una mail ricevuta e premi ", b("↩️ Rispondi"), "."),
    punto("2.", "Il destinatario si sceglie dall'elenco: clienti, fornitori, persone dell'elenco dei report e rubrica. Un indirizzo nuovo si aggiunge con «➕ Nuovo destinatario»."),
    punto("3.", "Scrivi oggetto e testo, scegli la firma e premi «✉️ Manda la mail». Il programma chiede conferma: premi «✉️ Sì, manda»: solo allora la mail parte."),
    punto("4.", "Se non hai finito, premi ", b("💾 Salva come bozza"), ". La ritrovi in «📝 Bozze». Gli allegati non si salvano nelle bozze."),
    p(b("Se compare un errore"), " mentre la mail parte: la mail non è partita. Non chiudere: riprova. Se l'errore resta, salva come bozza e avvisa il Dott. Bizzarri."),
    h2("«È spam»: bloccare un mittente", "spam"),
    p("Serve per le mail pubblicitarie o pericolose."),
    punto("1.", "Apri la mail ricevuta."),
    punto("2.", "Premi ", b("⛔ È spam"), "."),
    punto("3.", "Scegli «Solo l'indirizzo» oppure «Tutto il dominio» (la parte dopo la @). Il dominio non si può bloccare per le caselle di tutti, come gmail.com o libero.it."),
    p("Da quel momento le mail di quel mittente non entrano più, e quelle già entrate escono dall'elenco. Se l'indirizzo è di un cliente o di un fornitore, il programma te lo dice prima."),
    p(b("Se hai sbagliato"), ": vai in «⛔ Spam: mittenti bloccati» e premi «Sblocca» accanto al mittente."),

    h1("Posta normale ferma: il riquadro in cima", "posta-normale"),
    p("In cima alla Posta c'è il riquadro della posta normale (podereverdeapp). Il «postino» è il servizio di Google che porta le mail della casella dentro il programma. A ogni passaggio lascia un segno."),
    punto("•", b("Riquadro bianco"), ": il postino è passato da poco. Va tutto bene."),
    punto("•", b("Riquadro rosso «Posta normale ferma»"), ": il postino non passa da più di un'ora. Le mail nuove potrebbero non entrare nel programma."),
    h2("«Controlla»", "controlla"),
    p("Il tasto lo vede solo chi ha il permesso «Può spedire mail dal programma»."),
    punto("1.", "Premi ", b("Controlla"), "."),
    punto("2.", "Si apre la posta di Google in una scheda nuova. Guarda in alto a destra che l'account sia podereverdeapp@gmail.com."),
    punto("3.", "Intanto il programma confronta le mail degli ultimi 7 giorni della casella con quelle del programma, e scrive il risultato nel riquadro."),
    p(b("Se le mail ci sono tutte"), " ma il postino è fermo: avvisa il Dott. Bizzarri, solo lui può riavviare il postino."),
    p(b("Se compare «Non riesco a controllare adesso»"), ": il computer non è collegato o il server non risponde. Non vuol dire che la posta è ferma. Riprova tra qualche minuto."),
    p(b("Se non hai il permesso"), ": non vedi il tasto. Avvisa Teresa Demaria o il Dott. Bizzarri: possono controllare loro."),
    h2("«Fai entrare adesso le mail mancanti»", "fai-entrare"),
    p("Compare solo se il controllo trova mail che sono nella casella ma non nel programma. Sopra c'è l'elenco: data, mittente, oggetto."),
    punto("1.", "Premi ", b("Fai entrare adesso le mail mancanti"), " (al massimo 20 alla volta)."),
    punto("2.", "Il riquadro dice quante sono entrate, quante c'erano già e quante sono rimaste fuori perché spam."),
    p(b("Se non entrano"), ": avvisa il Dott. Bizzarri. Intanto le mail le trovi nella posta di Google."),

    h1("PEC", "pec"),
    p("Qui ci sono le PEC della casella agricolapodereverdesrl@pec.it. Il programma le prende ogni ora, dalle 7 alle 21, e le fa leggere a Claude, che dà un giudizio a ciascuna. Il programma non scrive mai nella casella PEC: le PEC restano «non lette» anche nella webmail."),
    p("Le PEC sono raggruppate per ente (Agenzia delle Entrate, INPS, Regione…). In cima ci sono le etichette rosse: urgenti e truffe, non lette da Claude, scadute, mancate consegne. Cliccando un'etichetta vedi solo quelle."),
    h2("Che cosa vuol dire il giudizio di Claude", "livelli"),
    punto("•", b("TRUFFA SOSPETTA"), " (viola): mittente mai visto che chiede soldi o manda allegati strani. Non aprire gli allegati. Avvisa il Dott. Bizzarri."),
    punto("•", b("URGENTE"), " (rosso): c'è un termine breve per rispondere, pagare o mandare documenti; oppure si rischia di perdere soldi o diritti; oppure un ente chiede documenti. Va guardata subito. Resta urgente finché qualcuno non la chiude."),
    punto("•", b("IMPORTANTE"), " (arancio): va letta e seguita, ma senza un termine breve."),
    punto("•", b("DA ARCHIVIARE"), " (verde): documento da conservare, nessuna azione."),
    punto("•", b("POCO IMPORTANTE"), " (grigio): avvisi e comunicazioni generali."),
    punto("•", b("NON LETTA DA CLAUDE"), " (rosso): Claude non è riuscito a leggerla. Non vuol dire che non è importante: va guardata a mano."),
    p("Il giudizio di Claude va sempre confermato da una persona."),
    h2("Lavorare una PEC", "pec-lavora"),
    punto("1.", "Clicca la PEC: si apre il dettaglio con che cosa chiede, il termine e le frasi su cui Claude si basa."),
    punto("2.", "Se il giudizio è giusto premi «Giudizio giusto». Se no premi «Correggo il giudizio» e scrivi il motivo. Se è una truffa premi «È una truffa»."),
    punto("3.", "Controlla il termine: «Termine giusto» oppure «Correggo il termine», con il motivo."),
    punto("4.", "Premi «Prendo in carico» quando te ne occupi tu."),
    punto("5.", "Quando hai finito premi «Chiusa» e scrivi una nota su che cosa hai fatto."),
    p("Nome e ora di ogni passo li scrive il programma. Una PEC chiusa per errore si riapre con «Riapri», scrivendo il motivo."),
    p(b("Se una PEC scaduta non è chiusa"), ": resta in rosso in cima a tutte finché qualcuno non la chiude."),
  ],
};

// Il pezzo che un «?» apre: dal titolo con quella «parte» fino al titolo successivo dello stesso livello o più alto
export function pezzoIstruzioni(parte, doc = ISTRUZIONI_POSTA) {
  const livello = t => (t === "h1" ? 1 : t === "h2" ? 2 : t === "h3" ? 3 : 9);
  const i = doc.blocchi.findIndex(x => x.parte === parte);
  if (i < 0) return null;
  const lv = livello(doc.blocchi[i].t);
  let fine = doc.blocchi.length;
  for (let k = i + 1; k < doc.blocchi.length; k++) if (livello(doc.blocchi[k].t) <= lv) { fine = k; break; }
  const blocchi = doc.blocchi.slice(i, fine);
  return { titolo: blocchi[0].r.map(x => x.x).join(""), blocchi };
}
