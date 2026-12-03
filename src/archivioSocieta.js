// Versione 415 (Tenente, 02/12/2026) — Archivio documenti, classe 01 SOCIETA': cartella del cloud e copie nel programma.
// Versione 418 (Tenente, 02/12/2026): classi e sottocartelle lette dal database (ci_archivio_titolario); creare, correggere, togliere.
// Giro approvato dal Dott. Bizzarri il 01/12/2026 alle 18:10 (claude/tenente_giro_01_societa_01_12.md, parte 1).
// Decisione 16:15 «b»: l'originale resta nella cartella del cloud «01 SOCIETA'»; il programma ne tiene una copia identica
// nell'archivio privato «archivio» (nome = impronta MD5), come gli estratti conto (365) e i documenti dei soci (408).
// Nella cartella del cloud si scrive con scriviVerificato (cartellaBanche.js): copia provvisoria, rilettura, impronta, mai sovrascrivere.
import { supabase } from "./supabase";
import { md5 } from "./md5";
import { leggiByte, scriviVerificato, esiste, browserAdatto, permesso, cartella, nomeNonAccettato } from "./cartellaBanche";

export const ARCHIVIO = "archivio";
export const NOME_CARTELLA = "01 SOCIETA'";
// percorso vero sul computer del Dottore (letto il 02/12/2026): serve solo per il limite dei 260 caratteri di Windows
export const PREFISSO_WINDOWS = "Z:\\SOCIETA\\SOCIETA' AGRICOLA PODERE VERDE A R.L\\00.ARCHIVIO DOCUMENTI AZIENDALI\\01 SOCIETA'\\";
export const LIMITE_WINDOWS = 259;
export const LIMITE_BYTE = 26214400;   // 25 MB, come l'archivio del programma
// le 11 sottocartelle del titolario di partenza; dalla versione 418 l'elenco vero si legge dal database (leggiTitolario)
export const SOTTOCARTELLE = ["01 ATTO COSTITUTIVO E STATUTO", "02 SOCI E QUOTE", "03 ASSEMBLEE DEI SOCI", "04 AMMINISTRATORI E PROCURE", "05 BILANCI", "06 CAMERA DI COMMERCIO E PARTITA IVA", "07 MARCHI", "08 LIBRI SOCIALI", "09 STATISTICHE E CENSIMENTI", "10 FINANZIAMENTI SOCI", "11 PARTECIPAZIONI IN ALTRE SOCIETA'"];
export { browserAdatto };

// ── Versione 418: il titolario nel database (classi e sottocartelle aggiungibili) ─────────────────────
// Decisioni del 02/12/2026: scelte 1–6 (claude/tenente_decisioni_02_12_1611_chi_aggiunge_cartelle.md). Le regole sono nel database:
// qui si chiamano le funzioni e si scrive nel cloud.
export async function leggiTitolario() {
  const { data, error } = await supabase.from("ci_archivio_titolario")
    .select("id, livello, classe, numero, nome, nome_cartella, cosa, attiva, di_partenza, creata_da, creata_il, tolta_il")
    .order("livello").order("classe").order("numero");
  if (error) throw new Error("titolario non letto: " + error.message);
  return data || [];   // anche le righe tolte: servono per l'anteprima del numero (un numero tolto non si riusa)
}
export const sottocartelleDi = (titolario, classe = "01", ancheTolte = false) => (titolario || []).filter(r => r.livello === "sottocartella" && r.classe === classe && (ancheTolte || !r.tolta_il)).sort((a, b) => a.numero - b.numero);
export const classiDi = (titolario, ancheTolte = false) => (titolario || []).filter(r => r.livello === "classe" && (ancheTolte || !r.tolta_il)).sort((a, b) => a.numero - b.numero);
// se il titolario non si legge (database senza l'SQL della 418, rete): le 11 di partenza, come nella 415
export const titolarioDiRiserva = () => SOTTOCARTELLE.map((n, i) => ({ id: null, livello: "sottocartella", classe: "01", numero: i + 1, nome: n.slice(3), nome_cartella: n, di_partenza: true, tolta_il: null }));
export async function puoCambiareTitolario() {
  const { data, error } = await supabase.rpc("ci_puo_cambiare_titolario");
  return !error && data === true;
}
async function rpc(nome, args) {
  const { data, error } = await supabase.rpc(nome, args);
  if (error) throw new Error(error.message);
  return data;
}
export const creaSottocartella = (classe, nome) => rpc("ci_archivio_crea_sottocartella", { p_classe: classe, p_nome: nome });
export const creaClasse = (nome, cosa) => rpc("ci_archivio_crea_classe", { p_nome: nome, p_cosa: cosa });
export const rinominaNelDatabase = (id, nome, vuotaNelCloud) => rpc("ci_archivio_rinomina", { p_id: id, p_nome: nome, p_vuota_nel_cloud: !!vuotaNelCloud });
export const togliNelDatabase = (id, vuotaNelCloud) => rpc("ci_archivio_togli", { p_id: id, p_vuota_nel_cloud: !!vuotaNelCloud });

// stesse regole del database (ci_archivio_nome_pulito): servono per mostrare subito il nome e l'errore prima di premere
export function nomeCartellaPulito(nome) {
  const n = String(nome || "").replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/[\u00A0\u2007\u202F]/g, " ").trim().replace(/\s+/g, " ").toUpperCase();
  if (!n) return { errore: "Scrivere il nome della cartella." };
  if (/[\\/:*?"<>|~\x00-\x1f]/.test(n)) return { errore: "Il nome contiene un carattere non accettato (\\ / : * ? \" < > | ~)." };
  if (n.startsWith(".")) return { errore: "Il nome non può cominciare con un punto." };
  if (["CON","PRN","AUX","NUL",..."123456789".split("").flatMap(c => ["COM" + c, "LPT" + c])].includes(n.split(".")[0])) return { errore: `Il nome «${n}» è riservato da Windows.` };
  if (/[. ]$/.test(n)) return { errore: "Il nome non può finire con un punto." };
  if (/^[0-9]{1,2} /.test(n)) return { errore: "Scrivere solo il nome, senza numero davanti: il numero lo dà il programma." };
  if (n.length > 60) return { errore: `Il nome è lungo ${n.length} caratteri: al massimo 60.` };
  return { nome: n };
}
// numero che darà il database (il primo dopo l'ultimo, anche delle tolte: le tolte non si vedono qui, quindi è solo un'anteprima)
export const prossimoNumero = righe => String((righe || []).reduce((m, r) => Math.max(m, r.numero), 0) + 1).padStart(2, "0");
// caso brutto 1: nome uguale o molto simile a una cartella che c'è già (parole in comune)
export function cartellaSimile(nome, righe) {
  const parole = s => String(s || "").toUpperCase().split(/[^A-Z0-9À-Ù']+/).filter(p => p.length > 3);
  const mie = new Set(parole(nome));
  if (!mie.size) return null;
  for (const r of righe || []) {
    const sue = parole(r.nome);
    if (r.nome.toUpperCase() === String(nome).toUpperCase().trim()) return r.nome_cartella;
    const comuni = sue.filter(p => mie.has(p) || [...mie].some(m => m.startsWith(p.slice(0, 6)) || p.startsWith(m.slice(0, 6))));
    if (comuni.length && comuni.length >= Math.min(mie.size, sue.length)) return r.nome_cartella;
  }
  return null;
}

// ── Cartelle nel cloud ─────────────────────────────────────────────────────────────────────────────
// la cartella c'è nel cloud? (dentro la radice scelta: per le sottocartelle «01 SOCIETA'»)
export async function cartellaNelCloud(radice, nome) { return radice ? esiste(radice, nome) : null; }
// vuota nel cloud: nessun file e nessuna cartella dentro (anche i file nascosti contano)
export async function vuotaNelCloud(radice, nome) {
  const vero = await esiste(radice, nome);
  if (!vero) return true;
  const dir = await radice.getDirectoryHandle(vero);
  for await (const _ of dir.keys()) return false; // eslint-disable-line no-unused-vars
  return true;
}
// crea la cartella nel cloud (non sovrascrive niente: se c'è già la lascia com'è)
export async function creaNelCloud(radice, nome) {
  if (!radice) throw new Error("cartella del cloud non scelta");
  const gia = await esiste(radice, nome);
  if (gia) return gia;
  await radice.getDirectoryHandle(nome, { create: true });
  if (!(await esiste(radice, nome))) throw new Error("la cartella non risulta creata nel cloud");
  return nome;
}
// rinomina nel cloud. Vuota: si crea quella nuova e si toglie la vecchia (vuota). Piena: «move» del browser, se lo sa fare;
// se non lo sa fare non si tocca niente e si dice (decisione 2: la rinomina delle cartelle piene resta all'SQL con l'ok del Dottore).
export async function rinominaNelCloud(radice, vecchio, nuovo) {
  const vero = await esiste(radice, vecchio);
  if (!vero) return { esito: "manca nel cloud" };
  if (await esiste(radice, nuovo)) throw new Error(`nel cloud c'è già una cartella «${nuovo}»: non tocco niente`);
  const dir = await radice.getDirectoryHandle(vero);
  if (await vuotaNelCloud(radice, vero)) {
    await radice.getDirectoryHandle(nuovo, { create: true });
    await radice.removeEntry(vero);
    return { esito: "rinominata" };
  }
  if (typeof dir.move !== "function") throw new Error("questo browser non sa rinominare una cartella che contiene file: non ho cambiato niente. Si fa con l'aiuto di Claude (SQL e cloud), con l'ok del Dott. Bizzarri");
  await dir.move(nuovo);
  if (!(await esiste(radice, nuovo)) || (await esiste(radice, vecchio))) throw new Error("la rinomina nel cloud non risulta fatta");
  return { esito: "rinominata" };
}
// toglie dal cloud solo una cartella vuota
export async function togliDalCloud(radice, nome) {
  const vero = await esiste(radice, nome);
  if (!vero) return;
  if (!(await vuotaNelCloud(radice, vero))) throw new Error("nel cloud la cartella contiene file: non la tolgo");
  await radice.removeEntry(vero);
}

const TIPI = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xbrl: "application/xml", xml: "application/xml", txt: "text/plain", p7m: "application/pkcs7-mime" };
export const estensione = nome => { const m = String(nome || "").toLowerCase().match(/\.([a-z0-9]{1,5})$/); return m ? (m[1] === "jpeg" ? "jpg" : m[1]) : null; };
export const tipoFile = nome => TIPI[estensione(nome)] || "application/octet-stream";
export const siApreNellaFinestra = nome => ["pdf", "jpg", "png"].includes(estensione(nome));

// la data «aaaa.mm.gg_…» all'inizio del nome (giro, punto A3); senza data: null (il documento va in fondo all'elenco, caso 5)
export function dataDalNome(nome) {
  const m = String(nome || "").match(/^((?:19|20)\d{2})\.(0[1-9]|1[0-2])\.(0[1-9]|[12]\d|3[01])(?=[_ .-])/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

// ── La cartella «01 SOCIETA'» scelta sul computer e ricordata dal browser ──────────────────────────
export function controllaCartellaSocieta(h) {
  if (!h) return "Cartella non scelta.";
  if (String(h.name || "").trim().toUpperCase() !== NOME_CARTELLA.toUpperCase())
    return `Hai scelto «${h.name}». Va scelta la cartella «${NOME_CARTELLA}», dentro «00.ARCHIVIO DOCUMENTI AZIENDALI»: un clic su di lei, senza entrarci, poi «Seleziona cartella». Non ho letto né scritto niente.`;
  return null;
}
const DB = "podereverde-archivio", STORE = "cartelle", CHIAVE = "01 SOCIETA";
function apriDb() { return new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); }
async function ricorda(h) { try { const db = await apriDb(); await new Promise((ok, ko) => { const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).put(h, CHIAVE); t.oncomplete = ok; t.onerror = () => ko(t.error); }); } catch { /* non indispensabile */ } }
export async function cartellaRicordata() {
  try {
    const db = await apriDb();
    const h = await new Promise((ok) => { const r = db.transaction(STORE).objectStore(STORE).get(CHIAVE); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
    if (!h || controllaCartellaSocieta(h)) return null;
    return (await permesso(h, false)) ? h : null;
  } catch { return null; }
}
export async function scegliCartella() {
  if (!browserAdatto()) throw new Error("Questo browser non sa aprire le cartelle del computer: usare Chrome o Edge sul computer. I documenti già copiati nel programma si aprono lo stesso.");
  const h = await window.showDirectoryPicker({ mode: "readwrite" });
  const no = controllaCartellaSocieta(h); if (no) throw new Error(no);
  if (!(await permesso(h, true))) throw new Error("Permesso di lettura e scrittura sulla cartella non dato.");
  await ricorda(h);
  return h;
}

// versione 418: le sottocartelle che ci sono nel cloud dentro «01 SOCIETA'» (solo i nomi)
export async function cartelleNelCloudElenco(radice) {
  const out = [];
  for await (const [n, h] of radice.entries()) if (h.kind === "directory") out.push(n);
  return out.sort();
}

// tutti i file della cartella, a qualunque profondità: { percorso, sottocartella, interna, nome, data, byte, handle }
// (non legge il contenuto: solo nome e dimensione; l'impronta si calcola quando serve)
export async function leggiCartella(radice) {
  const out = [];
  async function giro(dir, strada) {
    for await (const [n, h] of dir.entries()) {
      if (h.kind === "directory") { await giro(h, [...strada, n]); continue; }
      if (h.kind !== "file" || !strada.length) continue;          // i file sciolti in «01 SOCIETA'» non sono di nessuna sottocartella
      if (/^PROVV \d+/.test(n)) continue;                           // file provvisori di una scrittura interrotta
      const f = await h.getFile();
      out.push({ percorso: [...strada, n].join("\\"), sottocartella: strada[0], interna: strada.slice(1).join("\\"), nome: n, data: dataDalNome(n), byte: f.size, handle: h });
    }
  }
  await giro(radice, []);
  return out;
}

// ── Documenti registrati nel programma ─────────────────────────────────────────────────────────────
export async function documentiNelProgramma() {
  const { data, error } = await supabase.from("ci_archivio_documenti").select("id, sottocartella, percorso, nome, titolo, data_documento, impronta, file, byte, caricato_il").order("percorso");
  if (error) throw new Error("documenti dell'Archivio non letti: " + error.message);
  return data || [];
}

export async function leggiCopia(file) {
  if (!/^[0-9a-f]{32}\.[a-z0-9]{1,5}$/.test(String(file || ""))) return null;
  const { data, error } = await supabase.storage.from(ARCHIVIO).download(file);
  if (error || !data) return null;
  const byte = new Uint8Array(await data.arrayBuffer());
  if (md5(byte) !== file.slice(0, 32)) throw new Error("la copia nel programma non è identica all'originale (impronta diversa): avvisare chi gestisce i conti");
  return byte;
}

// apre un documento: dalla copia nel programma; se non c'è, dalla cartella del cloud.
// Se ci sono tutti e due e l'impronta del cloud non torna: avviso (caso brutto 11). Esito: { byte, tipo, nome, avviso }
export async function preparaApertura({ doc, file, radice }) {
  const nome = doc?.nome || file?.nome || "documento";
  let byte = null, avviso = "";
  if (doc?.file) byte = await leggiCopia(doc.file);
  const percorso = doc?.percorso || file?.percorso;
  if (radice && percorso) {
    try {
      const nelCloud = await leggiByte(radice, percorso);
      if (byte && md5(nelCloud) !== doc.impronta) avviso = "Il file nel cloud non è più quello archiviato (impronta diversa): mostro la copia del programma. Avvisare chi gestisce i conti.";
      if (!byte && doc?.impronta && md5(nelCloud) !== doc.impronta) avviso = "Il file nel cloud non è più quello assegnato alla scheda (impronta diversa): controllare e assegnarlo di nuovo.";
      if (!byte) byte = nelCloud;
    } catch (e) { if (!byte) throw new Error(`nella cartella del cloud: ${e.message}`); avviso = "Il file non è più nella cartella del cloud: mostro la copia del programma."; }
  }
  if (!byte) throw new Error(radice ? "documento non trovato" : `il documento è solo nella cartella del cloud: scegliere la cartella «${NOME_CARTELLA}» in alto`);
  return { byte, tipo: tipoFile(nome), nome, avviso };
}

// ── «Aggiungi documento» ───────────────────────────────────────────────────────────────────────────
const PAROLE = [
  ["01 ATTO COSTITUTIVO E STATUTO", /STATUTO|ATTO COSTITUTIVO/],
  ["02 SOCI E QUOTE", /CESSIONE QUOTE|VERSAMENTO|CARTA D.IDENTIT|TESSERA SANITARIA|PATENTE|PASSAPORTO/],
  ["03 ASSEMBLEE DEI SOCI", /VERBALE ASSEMBLEA(?!.*BILANCIO)/],
  ["04 AMMINISTRATORI E PROCURE", /PROCURA/],
  ["05 BILANCI", /BILANCIO|DEPOSITO BILANCIO/],
  ["06 CAMERA DI COMMERCIO E PARTITA IVA", /VISURA|CAMERA DI COMMERCIO|PARTITA IVA|AA7|AA9/],
  ["07 MARCHI", /MARCHIO|MARCHI/],
  ["08 LIBRI SOCIALI", /LIBRO|LIBRI/],
  ["09 STATISTICHE E CENSIMENTI", /CENSIMENTO|ISTAT|STATISTIC/],
  ["10 FINANZIAMENTI SOCI", /FINANZIAMENTO SOCI|FINANZIAMENTI SOCI/],
];
// caso brutto 1: il titolo fa pensare a un'altra sottocartella → domanda di conferma (null se torna)
export function sottocartellaSospetta(titolo, sottocartella) {
  const t = String(titolo || "").toUpperCase();
  for (const [s, re] of PAROLE) if (re.test(t)) return s === sottocartella ? null : s;
  return null;
}
export function nomeProposto(data, titolo, nomeFile) {
  const est = estensione(nomeFile);   // estensione del file in minuscolo (.jpeg → .jpg); senza estensione nessuna, e la scrittura si ferma
  const t = String(titolo || "").toUpperCase().replace(/[\x00-\x1f"~*/:<>?\\|]+/g, " ").replace(/\s+/g, " ").trim().replace(/[ .]+$/, "");
  if (!t) return "";                  // titolo fatto solo di caratteri non accettati da Windows
  const d = data ? String(data).slice(0, 10).replace(/-/g, ".") + "_" : "";
  return `${d}${t}${est ? "." + est : ""}`;
}

// controlli prima di scrivere (si fermano senza toccare niente). p: { sottocartella, interna, nome, byte, elenco, documenti }
export function controllaPrimaDiScrivere(p) {
  if (!(p.sottocartelle || SOTTOCARTELLE).includes(p.sottocartella)) return "Sottocartella non valida.";   // versione 418: elenco dal titolario
  if (!p.byte || !p.byte.length) return "Il file è vuoto.";
  if (p.byte.length > LIMITE_BYTE) return `Il file pesa ${(p.byte.length / 1048576).toFixed(1)} MB: il limite è 25 MB.`;
  const no = nomeNonAccettato(p.nome); if (no) return `Il nome «${p.nome}» ${no}.`;
  if (!estensione(p.nome)) return `Il file «${p.nome}» non ha un'estensione (.pdf, .doc, .jpg…): il programma non sa che cosa sia. Rinominarlo sul computer e sceglierlo di nuovo.`;
  for (const n of String(p.interna || "").split("\\").filter(Boolean)) { const x = nomeNonAccettato(n); if (x || n === "." || n === "..") return `Il nome della cartella «${n}» non è accettato.`; }
  const percorso = [p.sottocartella, ...String(p.interna || "").split("\\").filter(Boolean), p.nome].join("\\");
  const lungo = (PREFISSO_WINDOWS + percorso).length;
  if (lungo > LIMITE_WINDOWS) return `Il percorso sarebbe lungo ${lungo} caratteri: Windows ne accetta al massimo ${LIMITE_WINDOWS}. Accorciare il titolo.`;
  const stessoNome = (p.elenco || []).find(f => f.percorso.toUpperCase() === percorso.toUpperCase());
  if (stessoNome) return `Nella cartella c'è già un file che si chiama «${p.nome}»: non sovrascrivo. Cambiare il titolo o la data.`;
  return null;
}

// cerca lo stesso contenuto già presente (caso brutto 2): nel programma per impronta, nel cloud per dimensione e poi impronta
export async function contenutoGiaPresente(impronta, byteLunghezza, elenco, documenti) {
  const d = (documenti || []).find(x => x.impronta === impronta);
  if (d) return d.percorso;
  for (const f of (elenco || []).filter(x => x.handle && x.byte === byteLunghezza)) {
    const b = new Uint8Array(await (await f.handle.getFile()).arrayBuffer());
    if (md5(b) === impronta) return f.percorso;
  }
  return null;
}

// scrive nel cloud (copia verificata), salva la copia nel programma, la rilegge e registra il documento.
export async function aggiungiDocumento(radice, { sottocartella, interna, nome, titolo, data, byte }) {
  const percorso = [sottocartella, ...String(interna || "").split("\\").filter(Boolean), nome].join("\\");
  const impronta = md5(byte);
  const est = estensione(nome) || "bin";
  // 0. ricontrollo del 02/12 19:0x: la sottocartella può essere stata tolta o rinominata da un altro mentre la pagina era aperta
  const viva = sottocartelleDi(await leggiTitolario(), "01").some(r => r.nome_cartella === sottocartella);
  if (!viva) throw new Error(`la sottocartella «${sottocartella}» non è più nel titolario (forse tolta o rinominata da un altro): premere «Aggiorna». Non ho scritto niente.`);
  if ((await esiste(radice, sottocartella)) !== sottocartella) throw new Error(`nel cloud la cartella «${sottocartella}» non c'è (o ha un nome scritto diverso): prima «Crea nel cloud» oppure «Aggiorna». Non ho scritto niente.`);
  // 1. cloud
  const w = await scriviVerificato(radice, percorso, byte);
  if (w.esito !== "Scritto") throw new Error(`nel cloud c'è già lo stesso documento: ${w.percorso}`);
  // 2 e 3. copia nel programma e registro
  try { return await copiaERegistra({ sottocartella, percorso: w.percorso, titolo, data, byte, impronta, est }); }
  catch (e) { throw new Error(`scritto nel cloud (${w.percorso}), ma ${e.message}. Il file nel cloud resta: si completa con «Copia nel programma» sulla sua riga.`); }
}

// copia nel programma (mai sostituita: se c'è già con la stessa impronta va bene, è lo stesso contenuto), rilettura, registro
async function copiaERegistra({ sottocartella, percorso, titolo, data, byte, impronta, est }) {
  const nome = percorso.split("\\").pop();
  const file = `${impronta}.${est}`;
  const tipo = tipoFile(nome);
  const { error } = await supabase.storage.from(ARCHIVIO).upload(file, new Blob([byte], { type: tipo }), { upsert: false, contentType: tipo });
  if (error && !/exist|duplicate|409/i.test(`${error.message || ""} ${error.statusCode || ""} ${error.status || ""}`)) throw new Error(`la copia nel programma non è stata salvata: ${error.message}`);
  const riletta = await leggiCopia(file);
  if (!riletta) throw new Error("la copia nel programma non si rilegge identica");
  const { data: r, error: e2 } = await supabase.rpc("ci_archivio_registra", { p_sottocartella: sottocartella, p_percorso: percorso, p_nome: nome, p_titolo: titolo || null, p_data: data || null, p_file: file, p_byte: byte.length });
  if (e2) throw new Error(`il documento non è stato registrato: ${e2.message}`);
  return { percorso, id: r?.id };
}

// un file che è già nel cloud (messo a mano, o rimasto a metà di un «Aggiungi») entra nel programma: copia identica e registro. Il cloud non si tocca.
export async function copiaNelProgramma(f, titolo = null, sottocartelle = SOTTOCARTELLE) {
  if (!f?.handle) throw new Error("il file non è nella cartella del cloud scelta");
  if (f.sottocartella === "10 FINANZIAMENTI SOCI") throw new Error("i documenti di «10 FINANZIAMENTI SOCI» sono di «Rapporti con i soci»");
  if (!sottocartelle.includes(f.sottocartella)) throw new Error(`«${f.sottocartella}» non è una sottocartella registrata della classe 01: prima si registra nel programma`);
  const byte = new Uint8Array(await (await f.handle.getFile()).arrayBuffer());
  if (!byte.length) throw new Error("il file è vuoto");
  if (byte.length > LIMITE_BYTE) throw new Error(`il file pesa ${(byte.length / 1048576).toFixed(1)} MB: il limite è 25 MB`);
  return copiaERegistra({ sottocartella: f.sottocartella, percorso: f.percorso, titolo, data: f.data || null, byte, impronta: md5(byte), est: estensione(f.nome) || "bin" });
}

// ── Bilanci ────────────────────────────────────────────────────────────────────────────────────────
export async function leggiBilanci() {
  const [e, d] = await Promise.all([
    supabase.from("ci_bilanci_esercizi").select("esercizio, ragioni_180, data_approvazione, data_deposito_ri, note, aggiornato_il"),
    supabase.from("ci_bilanci_documenti").select("esercizio, casella, percorso, nome, impronta, byte, assegnato_il"),
  ]);
  if (e.error) throw new Error("schede dei bilanci non lette: " + e.error.message);
  if (d.error) throw new Error("documenti dei bilanci non letti: " + d.error.message);
  return { esercizi: e.data || [], documenti: d.data || [] };
}
export async function assegnaCasella(esercizio, casella, file) {
  let impronta = null, byte = null;
  if (file) { const b = new Uint8Array(await (await file.handle.getFile()).arrayBuffer()); impronta = md5(b); byte = b.length; }
  const { error } = await supabase.rpc("ci_bilanci_assegna", { p_esercizio: esercizio, p_casella: casella, p_percorso: file ? file.percorso : null, p_nome: file ? file.nome : null, p_impronta: impronta, p_byte: byte });
  if (error) throw new Error(error.message);
}
export async function salvaDate(esercizio, { ragioni180, approvazione, deposito, note }) {
  const { error } = await supabase.rpc("ci_bilanci_date", { p_esercizio: esercizio, p_ragioni_180: !!ragioni180, p_data_approvazione: approvazione || null, p_data_deposito_ri: deposito || null, p_note: note || null });
  if (error) throw new Error(error.message);
}

export { esiste, cartella };
