// Versione 422 (Tenente, 03/12/2026) – calcolo dell'analisi «Confronto tra prodotti» del Controllo prezzi.
// Decisioni del Dott. Bizzarri del 03/12/2026: 14:49 «a» (si fa per primo il Confronto tra prodotti); 15:03 «a» (tipi nel database,
// assegnati da chi ha «Può sistemare i prodotti»); 15:07 «si» al giro (claude/tenente_giro_confronto_prodotti_03_12.md);
// 15:19 «b» e 15:23 «c» (un prezzo con l'ultima fattura più vecchia di 12 mesi, soglia cambiabile, non entra nella differenza:
// «chiedere un preventivo aggiornato»); 15:35 «A» (un solo tipo per i bovini all'ingrasso, scritta «a che cosa serve», nota fissa).
// Parole del 25/11: «confronto tra prodotti diversi (Veronesi, Progeo…) con la differenza di costo annua» (18:21);
// «poi consenti un confronto per famiglia, cioè i diversi fornitori della famiglia» (18:58).
// Solo calcolo: parte dalle schede di analisiPrezzi (calcoloVariazionePrezzi.js), cioè dalle stesse righe di fattura, già
// pulite, convertite e senza righe fuori misura, che usa «Variazione prezzi». Nessuna scrittura nel database.

const somma = l => l.reduce((s, x) => s + x, 0);

// Unità che non si confrontano a quantità: a fattura e al mese
const UNITA_SENZA_QUANTITA = ["importo", "mese"];

// Data «oggi meno N mesi» (mesi di calendario). Esempio: 2026-12-03 meno 12 = 2025-12-03.
export function menoMesi(oggi, mesi) {
  const [a, m, g] = String(oggi).slice(0, 10).split("-").map(Number);
  const totale = a * 12 + (m - 1) - mesi;
  const anno = Math.floor(totale / 12), mese = totale - anno * 12 + 1;
  const ultimo = new Date(Date.UTC(anno, mese, 0)).getUTCDate();
  return `${anno}-${String(mese).padStart(2, "0")}-${String(Math.min(g, ultimo)).padStart(2, "0")}`;
}

// Mesi di validità del prezzo dal parametro: numero intero maggiore di zero, altrimenti 12 (decisione delle 15:23)
export function mesiValidita(valore) {
  const v = Number(String(valore ?? "").trim().replace(",", "."));
  return Number.isInteger(v) && v > 0 ? v : 12;
}

// Una riga del confronto per ogni scheda (prodotto) di analisiPrezzi
// La fattura da aprire: per le righe pagate da Muratella è la fattura di Muratella che le riaddebita (id «m<id>|…»)
export const idFatturaDi = x => (x.muratella ? Number((/^m(\d+)\|/.exec(String(x.fatturaId)) || [])[1]) || null : x.fatturaId);

function rigaDi(s, anno, oggi, limite, inizio) {
  const F = s.famiglia, U = s.unita;
  const fatture = s.fatture.filter(x => x.data <= oggi);
  // entrano i prodotti comprati almeno una volta nei tre anni che si possono scegliere
  if (!fatture.length || fatture[fatture.length - 1].data < inizio) return null;
  const ultimo = fatture[fatture.length - 1];
  const nellAnno = fatture.filter(x => String(x.data).slice(0, 4) === String(anno));
  const baseAnno = somma(nellAnno.map(x => x.base)), spesaAnno = somma(nellAnno.map(x => x.totale));
  // confronto per famiglia: i fornitori della famiglia, con gli stessi numeri
  const nomi = [...new Set(fatture.map(x => x.fornitore))];
  const fornitori = nomi.map(nome => {
    const l = fatture.filter(x => x.fornitore === nome), a = l.filter(x => String(x.data).slice(0, 4) === String(anno));
    const ul = l[l.length - 1], b = somma(a.map(x => x.base)), sp = somma(a.map(x => x.totale));
    return { fornitore: nome, fatture: l.length, prima: l[0].data, ultima: ul.data, ultimoPrezzoBase: ul.prezzoBase,
      ultimaFattura: { id: idFatturaDi(ul), numero: ul.numero, data: ul.data, muratella: !!ul.muratella },
      baseAnno: b, spesaAnno: sp, prezzoMedioAnnoBase: b > 0 ? sp / b : null, fattureAnno: a.length };
  }).sort((x, y) => (x.ultima < y.ultima ? 1 : -1));
  return {
    chiave: s.chiave, famigliaId: F.id, nome: F.nome, caratteristiche: (F.caratteristiche || "").trim(), unita: F.unita, U,
    fornitore: ultimo.fornitore, ultimoPrezzoBase: ultimo.prezzoBase, dataUltimo: ultimo.data,
    ultimaFattura: { id: idFatturaDi(ultimo), numero: ultimo.numero, data: ultimo.data, muratella: !!ultimo.muratella },
    prezzoValido: ultimo.data >= limite,
    baseAnno, spesaAnno, fattureAnno: nellAnno.length, prezzoMedioAnnoBase: baseAnno > 0 ? spesaAnno / baseAnno : null,
    fornitori,
  };
}

// d = risultato di analisiPrezzi; tipoDi = Map(id famiglia → id tipo); tipi = righe di ci_tipi_prodotto
export function confrontoProdotti({ analisi, tipoDi, tipi, anno, oggi, mesi }) {
  const limite = menoMesi(oggi, mesi);
  const annoOggi = Number(String(oggi).slice(0, 4));
  const anni = [annoOggi - 2, annoOggi - 1, annoOggi];
  const perTipo = new Map(tipi.map(t => [t.id, { tipo: t, righe: [], escluse: [] }]));
  const miste = [];
  for (const s of analisi.schede || []) {
    const F = s.famiglia;
    if (typeof F.id !== "number") continue;   // nomi «Va bene così» e canoni: non sono famiglie
    const tipoId = tipoDi.get(F.id);
    if (!tipoId || !perTipo.has(tipoId)) continue;
    const t = perTipo.get(tipoId);
    if (F.mista) { miste.push({ tipo: tipoId, nome: F.nome }); t.escluse.push({ nome: F.nome, motivo: "famiglia mista (più prodotti con un nome ciascuno): non entra nel confronto finché non è divisa" }); continue; }
    if (UNITA_SENZA_QUANTITA.includes(F.unita)) { t.escluse.push({ nome: F.nome, motivo: `prezzo ${F.unita === "mese" ? "al mese" : "a fattura"}: non si confronta a quantità` }); continue; }
    const r = rigaDi(s, anno, oggi, limite, `${anni[0]}-01-01`);
    if (r) t.righe.push(r);
  }
  const risultato = [];
  for (const t of perTipo.values()) {
    // unità di confronto: quella (kg, litri, pezzi) della maggior parte delle famiglie del tipo; a parità, quella della spesa maggiore
    const conta = new Map();
    for (const r of t.righe) { const c = conta.get(r.U.base) || { n: 0, spesa: 0 }; c.n++; c.spesa += r.spesaAnno; conta.set(r.U.base, c); }
    const base = [...conta.entries()].sort((a, b) => b[1].n - a[1].n || b[1].spesa - a[1].spesa)[0]?.[0];
    const righe = [];
    for (const r of t.righe) {
      if (r.U.base !== base) t.escluse.push({ nome: r.nome, motivo: `misurato in ${r.U.base}, gli altri prodotti del tipo in ${base}: non si confronta` });
      else righe.push(r);
    }
    // unità in cui si mostrano i prezzi del tipo: quella della famiglia con più spesa nell'anno (a parità, la prima per nome)
    const conUnita = righe.slice().sort((a, b) => b.spesaAnno - a.spesaAnno || a.nome.localeCompare(b.nome));
    const U = conUnita.length ? conUnita[0].U : null;
    const baseTipo = somma(righe.map(r => r.baseAnno)), spesaTipo = somma(righe.map(r => r.spesaAnno));
    for (const r of righe) {
      r.prezzoUltimo = U ? r.ultimoPrezzoBase * U.fattore : null;
      r.prezzoMedioAnno = U && r.prezzoMedioAnnoBase !== null ? r.prezzoMedioAnnoBase * U.fattore : null;
      r.quantitaAnno = U ? r.baseAnno / U.fattore : 0;
      // differenza di costo annua: tutta la quantità del tipo comprata nell'anno, pagata a questo prezzo, meno quanto si è speso davvero
      r.differenza = r.prezzoValido && baseTipo > 0 ? r.ultimoPrezzoBase * baseTipo - spesaTipo : null;
      for (const f of r.fornitori) {
        f.ultimoPrezzo = U ? f.ultimoPrezzoBase * U.fattore : null;
        f.prezzoMedioAnno = U && f.prezzoMedioAnnoBase !== null ? f.prezzoMedioAnnoBase * U.fattore : null;
        f.quantitaAnno = U ? f.baseAnno / U.fattore : 0;
        f.prezzoValido = f.ultima >= limite;
      }
    }
    righe.sort((a, b) => (a.prezzoValido === b.prezzoValido ? a.ultimoPrezzoBase - b.ultimoPrezzoBase : a.prezzoValido ? -1 : 1));
    risultato.push({ tipo: t.tipo, U, righe, escluse: t.escluse, baseAnno: baseTipo, spesaAnno: spesaTipo, quantitaAnno: U ? baseTipo / U.fattore : 0,
      // nel menu solo i tipi con almeno due famiglie diverse (una famiglia divisa in «sacchi» e «sfuso» conta una volta)
      famiglie: new Set(righe.map(r => r.famigliaId)).size, nelMenu: new Set(righe.map(r => r.famigliaId)).size >= 2 });
  }
  risultato.sort((a, b) => String(a.tipo.nome).localeCompare(String(b.tipo.nome)));
  return { limite, anni, anno, mesi, tipi: risultato, miste };
}

// Righe di fattura escluse dal conto (unità che non si converte, quantità fuori misura) delle famiglie di un tipo
export function righeEscluse(analisi, nomiFamiglie) {
  const nomi = new Set(nomiFamiglie);
  const appartiene = nome => [...nomi].some(n => nome === n || String(nome).startsWith(`${n} – `));
  return [
    ...(analisi.senzaConversione || []).filter(x => appartiene(x.famiglia)).map(x => ({ ...x, motivo: `unità «${x.unita || "nessuna"}» non convertibile` })),
    ...(analisi.anomale || []).filter(x => appartiene(x.famiglia)).map(x => ({ famiglia: x.famiglia, data: x.data, numero: x.numero, fornitore: x.fornitore, descrizione: (x.descrizioni || [])[0] || "", totale: x.totale, motivo: x.motivo })),
  ].sort((a, b) => (a.data < b.data ? 1 : -1));
}
