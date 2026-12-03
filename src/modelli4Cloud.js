// Versione 417 (03/12/2026): Modelli 4 – segno del postino, copie dei PDF nel cloud («MODELLI 4\anno») e carico a mano
// da «MODELLI 4\MODELLI 4 DA SMISTARE». Decisioni del Dott. Bizzarri: 02/12 ore 15:03 (segno del postino, striscia rossa dopo
// 2 ore), 16:04 «B» (striscia arancione dei PDF rifiutati finché qualcuno preme «Visto» o «Lo carico a mano»), 16:22 «B»
// (con la striscia rossa: «Apri lo script» per il Dottore, «Avvisa il Dott. Bizzarri» per gli altri); 03/12 ore 12:44–13:13
// (cartella DA SMISTARE, copie in MODELLI 4\anno, tasto «Copia nel cloud (N)», giro e casi brutti approvati), 14:04 «b».
// Regola zero: si scrive SOLO dentro la cartella «MODELLI 4» scelta, che deve contenere «MODELLI 4 DA SMISTARE».
// Un file si scrive con un nome provvisorio, si rilegge, si controlla l'impronta e solo allora prende il nome vero.
// Un file con lo stesso nome e contenuto diverso non si sovrascrive mai. Le regole su chi scrive sono nel database.
import { supabase } from "./supabase";
import { md5 } from "./md5";
import { testoDaPdf, leggiModello4, motivoNonIntero } from "./letturaModello4";

export const CARTELLA_DA_SMISTARE = "MODELLI 4 DA SMISTARE";
export const ORE_POSTINO_FERMO = 2;
export const URL_SCRIPT = "https://script.google.com/home/projects/1r6oY0M0A1du8WAwNilMp2bZOZKzzm2Uz6Ix3x3vwdTRLiGXkhmalNCPm/edit";
// Lunghezza della cartella «…\00.DATI PROGRAMMA CONTABILITA' INDUSTRIALE\MODELLI 4\» sul cloud Z (101 caratteri, contati il 03/12):
// serve per non scrivere percorsi oltre il limite di 260 caratteri di Windows.
export const LUNGHEZZA_CARTELLA_MODELLI4 = 101;
const LIMITE_PERCORSO = 259;
const pausa = ms => new Promise(r => setTimeout(r, ms));

// ── Nomi ─────────────────────────────────────────────────────────────────────────────────────────────
const soloLettereCifre = s => String(s || "").replace(/[^A-Za-z0-9]+/g, "");
// Nome del LEGGIMI: data di uscita_specie_numero_codice.pdf (stessa regola di modelli4_nome_cloud nel database)
export function nomeCloud(d) {
  if (!d?.data_uscita || !String(d.numero_documento || "").trim()) return null;
  const specie = soloLettereCifre(String(d.specie || "").trim()) || "Specie";
  const cod = String(d.codice_controllo || "").trim();
  return `${String(d.data_uscita).slice(0, 10)}_${specie}_${soloLettereCifre(d.numero_documento)}${cod ? "_" + soloLettereCifre(cod) : ""}.pdf`;
}
export const annoDi = d => (d?.data_uscita ? String(d.data_uscita).slice(0, 4) : null);
// Nome del PDF nell'archivio del programma: come lo salva il postino (funzione modelli4-ricevi)
export const percorsoArchivio = d => `${d.numero_documento}_${d.codice_controllo || "senza-codice"}.pdf`;
export const percorsoTroppoLungo = (anno, nome) => LUNGHEZZA_CARTELLA_MODELLI4 + anno.length + 1 + nome.length > LIMITE_PERCORSO;

// ── Cartella «MODELLI 4» ────────────────────────────────────────────────────────────────────────────
export async function trova(dir, nome) {
  const cerca = nome.toUpperCase();
  for await (const [n, h] of dir.entries()) if (n.toUpperCase() === cerca) return { nome: n, handle: h };
  return null;
}
// Apre la finestra di Windows e controlla che sia la cartella giusta. Restituisce la cartella o lancia l'errore da mostrare.
export async function scegliCartellaModelli4() {
  if (typeof window === "undefined" || typeof window.showDirectoryPicker !== "function")
    throw new Error("Serve Chrome o Edge sul computer: dal telefono la cartella del cloud non si può scrivere.");
  let h;
  try { h = await window.showDirectoryPicker({ id: "modelli4-podere-verde", mode: "readwrite" }); }
  catch (e) { if (e?.name === "AbortError") return null; throw e; }
  if (h.requestPermission && (await h.requestPermission({ mode: "readwrite" })) !== "granted")
    throw new Error("Il browser non ha il permesso di scrivere nella cartella: premere «Consenti».");
  const smistare = await trova(h, CARTELLA_DA_SMISTARE);
  if (!smistare || smistare.handle.kind !== "directory")
    throw new Error(`Questa non è la cartella MODELLI 4 (dentro non c'è «${CARTELLA_DA_SMISTARE}»): non ho scritto niente.`);
  return h;
}

// rilegge un file: sul disco di rete la lettura subito dopo la scrittura può dare il contenuto vecchio, quindi si riprova
async function impronta(dir, nome) { return md5(new Uint8Array(await (await (await dir.getFileHandle(nome)).getFile()).arrayBuffer())); }
async function rileggiFinoA(dir, nome, atteso, tentativi = 6) {
  for (let k = 0; k < tentativi; k++) {
    try { if ((await impronta(dir, nome)) === atteso) return true; } catch { /* non ancora leggibile */ }
    await pausa(700);
  }
  return false;
}

// Scrive byte in «MODELLI 4\anno\nome». Esiti: «scritto», «già presente uguale». Errore se c'è un file con lo stesso nome
// e contenuto diverso (mai sovrascrivere), se il percorso è troppo lungo o se la rilettura non torna.
export async function scriviNelCloud(radice, anno, nome, byte, chiave) {
  if (!/^\d{4}$/.test(String(anno))) throw new Error("anno di uscita mancante");
  if (percorsoTroppoLungo(String(anno), nome)) throw new Error("percorso oltre i 260 caratteri di Windows: non scritto");
  const atteso = md5(byte);
  let passo = "apertura della cartella dell'anno";
  try {
    const dir = await radice.getDirectoryHandle(String(anno), { create: true });
    passo = "controllo del nome già presente";
    // nome provvisorio fisso per modello 4: un provvisorio rimasto da una copia interrotta si riscrive (caso brutto 8)
    const provv = `PROVV M4 ${String(chiave).replace(/[^A-Za-z0-9]/g, "")}.pdf`;
    const gia = await trova(dir, nome);
    if (gia) {
      if (gia.handle.kind !== "file") throw new Error("c'è una cartella con lo stesso nome");
      const vecchia = await impronta(dir, gia.nome);
      if (vecchia === atteso) {
        // ricontrollo indipendente (difetto 8): un provvisorio rimasto di questo modello 4 si toglie
        try { if (await trova(dir, provv)) await dir.removeEntry(provv); } catch { /* resta: si riconosce dal nome */ }
        return { esito: "già presente uguale", md5: atteso };
      }
      throw new Error("nel cloud c'è già un file con questo nome e contenuto diverso: non l'ho toccato");
    }
    passo = "scrittura del file provvisorio";
    let fh;
    for (let t = 1; ; t++) {
      try {
        fh = await dir.getFileHandle(provv, { create: true });
        const w = await fh.createWritable(); await w.write(byte); await w.close();
        break;
      } catch (e) {
        try { await dir.removeEntry(provv); } catch { /* resta: si vede dal nome */ }
        if (t >= 3 || !["InvalidStateError", "NotReadableError", "NoModificationAllowedError", "AbortError"].includes(e?.name)) throw e;
        await pausa(1500);
      }
    }
    passo = "rilettura e controllo dell'impronta";
    if (!(await rileggiFinoA(dir, provv, atteso))) {
      try { await dir.removeEntry(provv); } catch { /* resta */ }
      throw new Error("la copia scritta non è uguale all'originale (impronta diversa)");
    }
    passo = "cambio del nome provvisorio nel nome vero";
    let fatto = false;
    // Versione 417 (terzo ricontrollo, D7): ricontrollo del nome vero subito prima di spostare o scrivere.
    const giaOra = await trova(dir, nome);
    if (giaOra) {
      try { await dir.removeEntry(provv); } catch { /* resta: si riconosce dal nome */ }
      if (giaOra.handle.kind === "file" && (await impronta(dir, giaOra.nome)) === atteso) return { esito: "già presente uguale", md5: atteso };
      throw new Error("nel frattempo nel cloud è comparso un file con questo nome e contenuto diverso: non l'ho toccato");
    }
    if (typeof fh.move === "function") { try { await fh.move(nome); fatto = true; } catch { fatto = false; } }
    if (!fatto) {
      // Versione 417 (terzo ricontrollo, difetto D7): prima di scrivere il nome vero si ricontrolla che nel frattempo
      // non sia comparso un file con quel nome. Se c'è ed è uguale, va bene; se è diverso, non si tocca (mai sovrascrivere).
      const comparso = await trova(dir, nome);
      if (comparso) {
        try { await dir.removeEntry(provv); } catch { /* resta: si riconosce dal nome */ }
        if (comparso.handle.kind === "file" && (await impronta(dir, comparso.nome)) === atteso) return { esito: "già presente uguale", md5: atteso };
        throw new Error("nel frattempo nel cloud è comparso un file con questo nome e contenuto diverso: non l'ho toccato");
      }
      const fv = await dir.getFileHandle(nome, { create: true }); const w = await fv.createWritable(); await w.write(byte); await w.close();
      await dir.removeEntry(provv);
    }
    passo = "controllo finale dell'impronta";
    if (!(await rileggiFinoA(dir, nome, atteso))) throw new Error("dopo il cambio di nome l'impronta non torna");
    return { esito: "scritto", md5: atteso };
  } catch (e) {
    throw new Error(`${passo}: ${e?.name && e.name !== "Error" ? e.name + " — " : ""}${e?.message || e}`);
  }
}

// ── Archivio del programma ───────────────────────────────────────────────────────────────────────────
export async function scaricaDallArchivio(percorso) {
  const { data, error } = await supabase.storage.from("modelli4").download(percorso);
  if (error) throw new Error(`PDF non scaricato dall'archivio del programma (${percorso}): ${error.message}`);
  return new Uint8Array(await data.arrayBuffer());
}

// ── Lettura del PDF con la stessa lettura del postino ────────────────────────────────────────────────
let pdfjsPromessa = null;
async function pdfjs() {
  if (!pdfjsPromessa) pdfjsPromessa = (async () => {
    const p = await import("pdfjs-dist"); const w = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    p.GlobalWorkerOptions.workerSrc = w.default; return p;
  })();
  return pdfjsPromessa;
}
// Versione 417: restituisce il modello 4 letto con, in «nonIntero», il motivo per cui il PDF non è intero
// (pagina mancante, più modelli 4 nello stesso file): stesso controllo del server.
export async function leggiPdf(byte) {
  try {
    const pagine = [];
    const t = await testoDaPdf(await pdfjs(), byte.slice(), pagine);
    const letto = leggiModello4(t);
    if (!letto) return null;
    return { ...letto, nonIntero: motivoNonIntero(t, letto, pagine) };
  } catch { return null; }
}

// ── Stato del postino (per le strisce e la Home) ─────────────────────────────────────────────────────
// Restituisce { ultimoGiro, fermo, oreDaUltimo, rifiutati: { giro, n, file: [...] } | null, daCopiare, errore }
export async function leggiStatoPostino() {
  try {
    const [g, v, n] = await Promise.all([
      supabase.from("modelli4_giri_postino").select("id, ricevuto_il, giro_il, pdf_mandati, pdf_rifiutati, messaggi_visti").order("id", { ascending: false }).limit(1),
      supabase.from("modelli4_giri_visti").select("fino_al_giro").order("fino_al_giro", { ascending: false }).limit(1),
      supabase.rpc("modelli4_conta_da_copiare"),
    ]);
    if (g.error) throw new Error(g.error.message);
    if (v.error) throw new Error(v.error.message);
    if (n.error) throw new Error(n.error.message);
    const ultimo = g.data?.[0] || null;
    const oreDaUltimo = ultimo ? (Date.now() - new Date(ultimo.ricevuto_il).getTime()) / 3600000 : null;
    const fino = v.data?.[0]?.fino_al_giro || 0;
    // Ricontrollo indipendente (difetto 6): tutti i giri con PDF rifiutati dopo l'ultimo «Visto», senza limite di
    // numero: la striscia resta finché qualcuno preme «Visto» o «Lo carico a mano» (decisione del 02/12 ore 16:04, «B»).
    const r = await supabase.from("modelli4_giri_postino").select("id, ricevuto_il, pdf_rifiutati").gt("id", fino).gt("pdf_rifiutati", 0).order("id", { ascending: false }).limit(5000);
    if (r.error) throw new Error(r.error.message);
    let rifiutati = null;
    if (r.data?.length) {
      const nRif = r.data.reduce((s, x) => s + Number(x.pdf_rifiutati || 0), 0);
      // i file scartati o in errore dopo l'ultimo «Visto» (dal registro delle importazioni del postino)
      let q = supabase.from("modelli4_importazioni").select("ricevuto_il, file_nome, esito, dettaglio, email_oggetto").in("esito", ["scartato", "errore"]).order("ricevuto_il", { ascending: false }).limit(20);
      if (fino) {
        const dg = await supabase.from("modelli4_giri_postino").select("ricevuto_il").eq("id", fino).maybeSingle();
        if (dg.error) throw new Error(dg.error.message);
        if (dg.data) q = q.gt("ricevuto_il", dg.data.ricevuto_il);
      }
      const { data: imp, error: eImp } = await q;
      if (eImp) throw new Error(eImp.message);
      rifiutati = { giro: r.data[0], n: nRif, file: imp || [] };
    }
    return { ultimoGiro: ultimo, oreDaUltimo, fermo: !ultimo || oreDaUltimo > ORE_POSTINO_FERMO, maiArrivato: !ultimo, rifiutati, daCopiare: Number(n.data) || 0, errore: null };
  } catch (e) {
    return { errore: e?.message || String(e) };
  }
}

export async function segnaVisto(giroId, come) {
  const { error } = await supabase.rpc("modelli4_segna_visto", { p_fino_al_giro: giroId, p_come: come });
  if (error) throw new Error(error.message);
}
