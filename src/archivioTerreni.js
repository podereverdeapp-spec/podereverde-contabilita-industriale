// Versione 430 (Tenente, 04/12/2026) — Archivio documenti, classe 02 TERRENI E IMMOBILI operativa.
// Decisioni del Dott. Bizzarri del 04/12/2026: 12:46 (scelta A: una sola sottocartella registrata, «01 COMPRAVENDITE»; pratica, fase e
// cartelle interne lette dal percorso del file), 12:48 («01 COMPRAVENDITE»), 12:56 (si copia tutto, ricevute e assegni compresi),
// 13:49 («Nuova pratica» crea le 10 fasi), 13:54 (data di apertura nel nome, il nome non cambia), 13:55 (bene da elenco fisso),
// 13:58 («Segna non conclusa» / «Riapri», il nome della cartella non cambia). Giro approvato alle 13:46 e alle 14:01
// (claude/tenente_giro_classe_02_04_12.md, giri A–F, casi brutti 1–17).
// Le regole su documenti e segni sono nel database (ci_archivio_registra, trigger della sottocartella, ci_archivio_segna_pratica).
// Il cloud si scrive solo con «Aggiungi documento» (scrittura verificata) e con «Nuova pratica» (solo cartelle, mai file).
import { supabase } from "./supabase";
import { md5 } from "./md5";
import { esiste, scriviVerificato, permesso, browserAdatto, nomeNonAccettato } from "./cartellaBanche";
import { estensione, dataDalNome, copiaERegistra, LIMITE_BYTE, leggiTitolario, sottocartelleDi } from "./archivioSocieta";

export const CLASSE = "02";
export const NOME_CLASSE = "02 TERRENI E IMMOBILI";
export const NOME_ARCHIVIO = "00.ARCHIVIO DOCUMENTI AZIENDALI";
export const COMPRAVENDITE = "01 COMPRAVENDITE";
// percorso vero sul computer del Dottore (letto il 04/12/2026): serve solo per il limite dei 260 caratteri di Windows
export const PREFISSO_WINDOWS = "Z:\\SOCIETA\\SOCIETA' AGRICOLA PODERE VERDE A R.L\\00.ARCHIVIO DOCUMENTI AZIENDALI\\02 TERRENI E IMMOBILI\\";
export const LIMITE_WINDOWS = 259;
export const SPAZIO_PER_I_FILE = 40;   // «Nuova pratica»: dopo la fase più lunga devono restare almeno 40 caratteri per il nome dei documenti (con 60 la pratica vera «2026.08.07_ACQUISTO TERRENO_GASPARRINI BALDANZA» sarebbe stata rifiutata: prova del 04/12)
// le 10 fasi di ogni pratica: nomi approvati il 30/11 alle 10:13 (claude/tenente_archivio_compravendite_30_11.md), uguali a quelle del cloud (lette il 04/12)
export const FASI = ["01 TRATTATIVA E STUDI", "02 MAPPE E DATI CATASTALI", "03 VERIFICHE PRIMA DELL'ACQUISTO", "04 DECISIONI DELLA SOCIETA'", "05 PRELIMINARE", "06 ATTO NOTARILE", "07 DOPO L'ATTO", "08 INCARICHI A PROFESSIONISTI", "09 CORRISPONDENZA", "10 CONTENZIOSO"];
export const TIPI = ["ACQUISTO", "VENDITA"];
export const BENI = ["TERRENO", "FABBRICATO", "TERRENO E FABBRICATO"];   // decisione 13:55: una parola nuova si aggiunge solo con una versione
export const FUORI_DALLE_FASI = "fuori dalle fasi";
export const FUORI_DALLE_PRATICHE = "fuori dalle pratiche";
export const fileDiWindows = n => /^(thumbs\.db|desktop\.ini|\.ds_store)$/i.test(n) || String(n).startsWith("~$");
const oggiRoma = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });

// ── La cartella «02 TERRENI E IMMOBILI» scelta sul computer e ricordata dal browser ────────────────────
// Si può scegliere «02 TERRENI E IMMOBILI» oppure «00.ARCHIVIO DOCUMENTI AZIENDALI» (giro D, punto 4): in quel caso si entra nella classe.
const DB = "podereverde-archivio", STORE = "cartelle", CHIAVE = "02 TERRENI E IMMOBILI";
function apriDb() { return new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); }
async function ricorda(h) { try { const db = await apriDb(); await new Promise((ok, ko) => { const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).put(h, CHIAVE); t.oncomplete = ok; t.onerror = () => ko(t.error); }); } catch { /* non indispensabile */ } }
const nomeGiusto = h => String(h?.name || "").trim().toUpperCase() === NOME_CLASSE;
export async function cartellaRicordata() {
  try {
    const db = await apriDb();
    const h = await new Promise((ok) => { const r = db.transaction(STORE).objectStore(STORE).get(CHIAVE); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
    if (!h || !nomeGiusto(h)) return null;
    return (await permesso(h, false)) ? h : null;
  } catch { return null; }
}
export const SPIEGA_SCELTA = `nella finestra di Windows aprire Z: → SOCIETA → SOCIETA' AGRICOLA PODERE VERDE A R.L → ${NOME_ARCHIVIO}, cliccare una volta su «${NOME_CLASSE}» senza aprirla e premere «Seleziona cartella»`;
export async function scegliCartella() {
  if (!browserAdatto()) throw new Error("Questo browser non sa aprire le cartelle del computer: usare Chrome o Edge sul computer. I documenti già copiati nel programma si aprono lo stesso.");
  let h = await window.showDirectoryPicker({ mode: "readwrite" });
  const nome = String(h.name || "").trim().toUpperCase();
  if (nome === NOME_ARCHIVIO) {
    const vero = await esiste(h, NOME_CLASSE);
    if (!vero) throw new Error(`Nella cartella «${h.name}» non c'è «${NOME_CLASSE}». Non ho letto né scritto niente.`);
    if (!(await permesso(h, true))) throw new Error("Permesso di lettura e scrittura sulla cartella non dato.");
    h = await h.getDirectoryHandle(vero);
  } else if (nome !== NOME_CLASSE) {
    throw new Error(`Hai scelto «${h.name}». Va scelta la cartella «${NOME_CLASSE}»: ${SPIEGA_SCELTA}. Non ho letto né scritto niente.`);
  }
  if (!(await permesso(h, true))) throw new Error("Permesso di lettura e scrittura sulla cartella non dato.");
  await ricorda(h);
  return h;
}

// ── Lettura del cloud: cartelle (anche vuote) e file, a qualunque profondità ─────────────────────────
// esito: { cartelle: [...], file: [{ percorso, sottocartella, interna, nome, data, byte, handle }], illeggibili: [{ percorso, motivo }], sciolti: [nomi] }
// Ogni file e ogni cartella si legge per conto suo (ricontrollo indipendente del 04/12, difetto 1): un file che il browser non legge
// (per esempio percorso oltre i 260 caratteri di Windows) va nell'elenco «illeggibili» con il motivo e non ferma la lettura delle altre.
export function motivoLettura(e) {
  const n = e?.name || "";
  if (n === "NotFoundError") return "il browser non lo trova: di solito il percorso supera i 260 caratteri che Windows accetta, oppure il file è stato spostato";
  if (n === "NotAllowedError" || n === "SecurityError") return "il browser non ha il permesso di leggerlo";
  if (n === "NotReadableError") return "il file è aperto o bloccato da un altro programma, oppure non è ancora scaricato dal cloud";
  return "non letto: " + (e?.message || n || "errore sconosciuto");
}
export async function leggiClasse(radice) {
  const cartelle = [], file = [], illeggibili = [], sciolti = [];
  async function giro(dir, strada) {
    let voci;
    try { voci = []; for await (const v of dir.entries()) voci.push(v); }
    catch (e) { if (!strada.length) throw e; illeggibili.push({ percorso: strada.join("\\"), cartella: true, motivo: motivoLettura(e) }); return; }
    for (const [n, h] of voci) {
      if (h.kind === "directory") { cartelle.push([...strada, n].join("\\")); await giro(h, [...strada, n]); continue; }
      if (h.kind !== "file") continue;
      if (/^PROVV \d+/.test(n) || fileDiWindows(n)) continue;       // file provvisori di una scrittura interrotta, file di Windows (Thumbs.db)
      if (!strada.length) { sciolti.push(n); continue; }            // file sciolti in «02 TERRENI E IMMOBILI»: si elencano, non sono di nessuna sottocartella
      const percorso = [...strada, n].join("\\");
      try {
        const f = await h.getFile();
        file.push({ percorso, sottocartella: strada[0], interna: strada.slice(1).join("\\"), nome: n, data: dataDalNome(n), byte: f.size, handle: h });
      } catch (e) { illeggibili.push({ percorso, cartella: false, motivo: motivoLettura(e) }); }
    }
  }
  await giro(radice, []);
  return { cartelle: cartelle.sort(), file, illeggibili, sciolti: sciolti.sort() };
}
// un percorso sta in un file o in una cartella che il browser non ha letto?
export function nonLetto(percorso, illeggibili) {
  const P = String(percorso).toUpperCase();
  return (illeggibili || []).some(x => x.cartella ? P.startsWith(x.percorso.toUpperCase() + "\\") : P === x.percorso.toUpperCase());
}

// documenti della classe 02 registrati nel programma
export async function documentiDellaClasse() {
  const { data, error } = await supabase.from("ci_archivio_documenti").select("id, classe, sottocartella, percorso, nome, titolo, data_documento, impronta, file, byte, caricato_il").eq("classe", CLASSE).order("percorso");
  if (error) throw new Error("documenti della classe 02 non letti: " + error.message);
  return data || [];
}

// ── Pratica, fase, cartella interna dal percorso (decisione 12:46) ───────────────────────────────────
// percorso = «01 COMPRAVENDITE\pratica\fase\[interne…\]nome»
export function posizione(percorso) {
  const p = String(percorso).split("\\");
  const nome = p.pop();
  const [sottocartella, pratica = null, fase = null, ...interne] = p;
  return { sottocartella, pratica, fase: pratica ? (fase || FUORI_DALLE_FASI) : null, interna: interne.join("\\"), nome, fuoriDallePratiche: !pratica };
}
// dove sta un documento, in parole: «BETTACCHI › 06 ATTO NOTARILE › …»
export function doveSta(percorso) {
  const x = posizione(percorso);
  if (x.fuoriDallePratiche) return `${x.sottocartella} › ${FUORI_DALLE_PRATICHE}`;
  return [x.pratica, x.fase, x.interna].filter(Boolean).join(" › ");
}

// albero della sottocartella «01 COMPRAVENDITE»: pratiche → fasi → gruppi (cartelle interne), con i documenti uniti cloud + programma.
// cartelle: elenco delle cartelle del cloud (anche vuote); righe: file uniti ({ percorso, … }).
// illeggibili (ricontrollo del 04/12, secondo giro, difetto 1): gli elementi che il browser non ha letto si contano su pratica, fase e cartella
// interna («nonLetti»), così una fase che nel cloud ha documenti non si presenta come «nessun documento».
export function alberoPratiche(cartelle, righe, sottocartella = COMPRAVENDITE, illeggibili = []) {
  const pratiche = new Map();
  const pratica = nome => { if (!pratiche.has(nome)) pratiche.set(nome, { nome, fasi: new Map(), righe: [], nonLetti: 0 }); return pratiche.get(nome); };
  const fase = (p, nome) => { if (!p.fasi.has(nome)) p.fasi.set(nome, { nome, gruppi: new Map(), righe: [], standard: FASI.includes(nome), nonLetti: 0, nonLettiGruppi: new Map() }); return p.fasi.get(nome); };
  const fuori = [];
  let fuoriNonLetti = 0, tuttaNonLetta = false;
  for (const c of cartelle || []) {
    const parti = c.split("\\");
    if (parti[0] !== sottocartella || parti.length < 2) continue;
    const p = pratica(parti[1]);
    if (parti.length >= 3) { const f = fase(p, parti[2]); if (parti.length >= 4) { const g = parti.slice(3).join("\\"); if (!f.gruppi.has(g)) f.gruppi.set(g, []); } }
  }
  for (const r of righe || []) {
    if (r.sottocartella !== sottocartella) continue;
    const x = posizione(r.percorso);
    if (x.fuoriDallePratiche) { fuori.push(r); continue; }
    const p = pratica(x.pratica); p.righe.push(r);
    const f = fase(p, x.fase); f.righe.push(r);
    if (x.interna) { if (!f.gruppi.has(x.interna)) f.gruppi.set(x.interna, []); f.gruppi.get(x.interna).push(r); }
  }
  for (const x of illeggibili || []) {
    const parti = String(x.percorso).split("\\");
    if (parti[0] !== sottocartella) continue;
    if (parti.length === 1) { tuttaNonLetta = true; continue; }                      // tutta «01 COMPRAVENDITE» non letta
    if (parti.length === 2 && !x.cartella) { fuoriNonLetti++; continue; }             // file fuori dalle pratiche
    const p = pratica(parti[1]); p.nonLetti++;
    if (parti.length === 2) continue;                                                 // la cartella della pratica intera non letta
    const nomeFase = parti.length === 3 && !x.cartella ? FUORI_DALLE_FASI : parti[2];
    const f = fase(p, nomeFase); f.nonLetti++;
    const g = (x.cartella ? parti.slice(3) : parti.slice(3, -1)).join("\\");
    if (g) { if (!f.gruppi.has(g)) f.gruppi.set(g, []); f.nonLettiGruppi.set(g, (f.nonLettiGruppi.get(g) || 0) + 1); }
  }
  // ogni pratica mostra sempre le 10 fasi, anche vuote (giro A, punto 3), poi le cartelle diverse, poi «fuori dalle fasi»
  const out = [...pratiche.values()].map(p => {
    for (const n of FASI) fase(p, n);
    const fasi = [...p.fasi.values()].sort((a, b) => (a.nome === FUORI_DALLE_FASI) - (b.nome === FUORI_DALLE_FASI) || (b.standard - a.standard) || a.nome.localeCompare(b.nome));
    for (const f of fasi) {
      f.gruppiElenco = [...f.gruppi.entries()].map(([nome, l]) => ({ nome, righe: l, nonLetti: f.nonLettiGruppi.get(nome) || 0 })).sort((a, b) => a.nome.localeCompare(b.nome));
      f.nonLettiFuoriGruppi = f.nonLetti - [...f.nonLettiGruppi.values()].reduce((a, b) => a + b, 0);
    }
    const ultima = p.righe.map(r => r.data).filter(Boolean).sort().pop() || null;
    return { nome: p.nome, fasi, quanti: p.righe.length, ultima, nonLetti: p.nonLetti };
  }).sort((a, b) => a.nome.localeCompare(b.nome));
  return { pratiche: out, fuori, fuoriNonLetti, tuttaNonLetta };
}

// ── «Nuova pratica» (giro D; decisioni 13:49, 13:54, 13:55) ─────────────────────────────────────────
// esito: { nome } oppure { errore }. Controlla data, tipo, bene, controparte e lunghezza del percorso PRIMA di creare (casi 10, 11, 12, 15).
export function nomePratica({ data, tipo, bene, controparte }, oggi = oggiRoma()) {
  const c = String(controparte || "").replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g, "").replace(/[\u00A0\u2007\u202F]/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || ""))) return { errore: "Scrivere la data di apertura." };
  if (data > oggi) return { errore: `La data di apertura (${data.split("-").reverse().join("/")}) è nel futuro: si scrive il giorno in cui la pratica è cominciata.` };
  if (!TIPI.includes(tipo)) return { errore: "Scegliere acquisto o vendita." };
  if (!BENI.includes(bene)) return { errore: "Scegliere il bene." };
  if (!c) return { errore: "Scrivere la controparte." };
  const vietati = [...new Set((c.match(/[\\/:*?"<>|~\x00-\x1f\x7f]/g) || []))];
  if (vietati.length) return { errore: `La controparte contiene caratteri che Windows non accetta nei nomi delle cartelle: ${vietati.map(x => (x < " " || x === "\x7f") ? "(carattere invisibile)" : x).join(" ")}. Toglierli.` };
  if (/[. ]$/.test(c) || /^[. ]/.test(c)) return { errore: "La controparte non può cominciare o finire con un punto." };
  if (/^_/.test(c)) return { errore: "La controparte non può cominciare con «_»: il segno «_» separa le parti del nome della pratica." };
  const nome = `${data.replace(/-/g, ".")}_${tipo} ${bene}_${c}`;
  const lungo = (PREFISSO_WINDOWS + COMPRAVENDITE + "\\" + nome + "\\" + FASI.reduce((m, f) => (f.length > m.length ? f : m), "") + "\\").length + SPAZIO_PER_I_FILE;
  if (lungo > LIMITE_WINDOWS) return { errore: `Il nome è troppo lungo per Windows: con le fasi e i documenti il percorso arriverebbe a ${lungo} caratteri (al massimo ${LIMITE_WINDOWS}). Accorciare la controparte di almeno ${lungo - LIMITE_WINDOWS} caratteri.` };
  return { nome };
}
// crea nel cloud la pratica con le 10 fasi. Caso 13: se la pratica c'è già con tutte le fasi, si ferma e non tocca niente.
// Caso 14: se c'è ma è incompleta (creazione interrotta), crea solo le fasi che mancano e lo dice. Poi rilegge e controlla che ci siano tutte e 10.
export async function creaPratica(radice, nome) {
  if (!radice) throw new Error("cartella del cloud non scelta");
  const vera = await esiste(radice, COMPRAVENDITE);
  if (vera !== COMPRAVENDITE) throw new Error(`nel cloud la cartella «${COMPRAVENDITE}» non c'è (o ha un nome scritto diverso): non ho creato niente`);
  const comp = await radice.getDirectoryHandle(COMPRAVENDITE);
  const gia = await esiste(comp, nome);
  if (gia && gia !== nome) throw new Error(`nel cloud c'è già «${gia}», scritta con maiuscole e minuscole diverse: non ho toccato niente`);
  let dir, mancanti;
  if (gia) {
    dir = await comp.getDirectoryHandle(gia);
    mancanti = [];
    for (const f of FASI) if ((await esiste(dir, f)) !== f) mancanti.push(f);
    if (!mancanti.length) throw new Error(`la pratica «${nome}» c'è già nel cloud, con tutte le 10 fasi: non ho toccato niente`);
  } else {
    dir = await comp.getDirectoryHandle(nome, { create: true });
    mancanti = [...FASI];
  }
  for (const f of mancanti) {
    const x = await esiste(dir, f);
    if (x && x !== f) throw new Error(`nella pratica c'è «${x}», scritta diversa da «${f}»: correggere il nome sul computer. Fasi create fin qui: ${FASI.length - mancanti.length + mancanti.indexOf(f)}`);
    await dir.getDirectoryHandle(f, { create: true });
  }
  // rilettura: devono esserci tutte e 10
  const dopo = await comp.getDirectoryHandle(nome);
  const assenti = [];
  for (const f of FASI) if ((await esiste(dopo, f)) !== f) assenti.push(f);
  if (assenti.length) throw new Error(`dopo la creazione mancano ancora nel cloud: ${assenti.join(", ")}. Premere di nuovo «Crea la pratica» con gli stessi dati`);
  return { nome, completata: !!gia, create: mancanti.length };
}

// ── «Segna non conclusa» / «Riapri» (decisione 13:58) ────────────────────────────────────────────────
export async function leggiSegni() {
  const { data, error } = await supabase.from("ci_archivio_pratiche_segni").select("id, classe, sottocartella, pratica, azione, motivo, fatto_da_nome, fatto_il").eq("classe", CLASSE).order("id");
  if (error) throw new Error("segni delle pratiche non letti: " + error.message);
  return data || [];
}
// per pratica (maiuscole indifferenti): { ultima, storia }
export function segniPerPratica(segni, sottocartella = COMPRAVENDITE) {
  const m = new Map();
  for (const s of segni || []) {
    if (s.sottocartella !== sottocartella) continue;
    const k = s.pratica.toUpperCase();
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(s);
  }
  const out = new Map();
  for (const [k, l] of m) out.set(k, { ultima: l[l.length - 1], storia: l, nonConclusa: l[l.length - 1].azione === "non conclusa" });
  return out;
}
export async function segnaPratica(pratica, azione, motivo, sottocartella = COMPRAVENDITE) {
  const { data, error } = await supabase.rpc("ci_archivio_segna_pratica", { p_classe: CLASSE, p_sottocartella: sottocartella, p_pratica: pratica, p_azione: azione, p_motivo: motivo });
  if (error) throw new Error(error.message);
  return data;
}

// ── «Aggiungi documento» e «Copia nel programma» per la classe 02 ───────────────────────────────────
// controlli prima di scrivere (si fermano senza toccare niente)
export function controllaPrimaDiScrivere({ sottocartella, cartelle, nome, byte, elenco, sottocartelle }) {
  if (!(sottocartelle || []).includes(sottocartella)) return "Cartella non valida: non è registrata nella classe 02.";
  if (!byte || !byte.length) return "Il file è vuoto.";
  if (byte.length > LIMITE_BYTE) return `Il file pesa ${(byte.length / 1048576).toFixed(1)} MB: il limite è 25 MB.`;
  const no = nomeNonAccettato(nome); if (no) return `Il nome «${nome}» ${no}.`;
  if (!estensione(nome)) return `Il file «${nome}» non ha un'estensione (.pdf, .doc, .jpg…): il programma non sa che cosa sia.`;
  for (const n of cartelle) { const x = nomeNonAccettato(n); if (x || n === "." || n === "..") return `Il nome della cartella «${n}» non è accettato.`; }
  const percorso = [sottocartella, ...cartelle, nome].join("\\");
  const lungo = (PREFISSO_WINDOWS + percorso).length;
  if (lungo > LIMITE_WINDOWS) return `Il percorso sarebbe lungo ${lungo} caratteri: Windows ne accetta al massimo ${LIMITE_WINDOWS}. Accorciare il titolo.`;
  if ((elenco || []).some(f => f.percorso.toUpperCase() === percorso.toUpperCase())) return `In quella cartella c'è già un file che si chiama «${nome}»: non sovrascrivo. Cambiare il titolo o la data.`;
  return null;
}
// scrive nel cloud (copia verificata), salva la copia nel programma e registra il documento nella classe 02.
// La cartella di destinazione (pratica, fase, cartella interna) deve esistere già nel cloud: «Aggiungi» non crea cartelle.
export async function aggiungiDocumento(radice, { sottocartella, cartelle, nome, titolo, data, byte }) {
  const percorso = [sottocartella, ...cartelle, nome].join("\\");
  const viva = sottocartelleDi(await leggiTitolario(), CLASSE).some(r => r.nome_cartella === sottocartella);
  if (!viva) throw new Error(`la cartella «${sottocartella}» non è più nel titolario della classe 02: premere «Aggiorna». Non ho scritto niente.`);
  let dir = radice;
  for (const n of [sottocartella, ...cartelle]) {
    const vero = await esiste(dir, n);
    if (vero !== n) throw new Error(`nel cloud la cartella «${n}» non c'è (o ha un nome scritto diverso): premere «Aggiorna». Non ho scritto niente.`);
    dir = await dir.getDirectoryHandle(n);
  }
  const w = await scriviVerificato(radice, percorso, byte);
  if (w.esito !== "Scritto") throw new Error(`nel cloud c'è già lo stesso documento: ${w.percorso}`);
  try { return await copiaERegistra({ classe: CLASSE, sottocartella, percorso: w.percorso, titolo, data, byte, impronta: md5(byte), est: estensione(nome) || "bin" }); }
  catch (e) { throw new Error(`scritto nel cloud (${w.percorso}), ma ${e.message}. Il file nel cloud resta: si completa con «Copia nel programma» sulla sua riga.`); }
}
// un file che è già nel cloud entra nel programma: copia identica e registro nella classe 02. Il cloud non si tocca.
export async function copiaNelProgramma(f, sottocartelle) {
  if (!f?.handle) throw new Error("il file non è nella cartella del cloud scelta");
  if (!(sottocartelle || []).includes(f.sottocartella)) throw new Error(`«${f.sottocartella}» non è una cartella registrata della classe 02: prima si registra nel programma`);
  const byte = new Uint8Array(await (await f.handle.getFile()).arrayBuffer());
  if (!byte.length) throw new Error("il file è vuoto");
  if (byte.length > LIMITE_BYTE) throw new Error(`il file pesa ${(byte.length / 1048576).toFixed(1)} MB: il limite è 25 MB. Si apre solo dal cloud`);
  return copiaERegistra({ classe: CLASSE, sottocartella: f.sottocartella, percorso: f.percorso, titolo: null, data: f.data || null, byte, impronta: md5(byte), est: estensione(f.nome) || "bin" });
}
