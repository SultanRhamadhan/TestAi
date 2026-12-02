// Pencari jurnal ilmiah dari internet (sumber terbuka tanpa API key):
//  - OpenAlex  https://api.openalex.org  (utama, abstrak + jumlah kutipan + status akses terbuka)
//  - Crossref  https://api.crossref.org  (cadangan)
// Dipakai oleh api/journal.js (panel Cari jurnal) dan api/chat.js (Mode Riset).
const UA = "TanyaAI/1.0 (aplikasi chat pribadi; pencari jurnal)";
const MAILTO = process.env.CONTACT_EMAIL || ""; // opsional: email kontak untuk "polite pool" OpenAlex/Crossref
const yearNow = () => new Date().getFullYear();

const clean = (s, n) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ").trim().slice(0, n || 400);
const httpUrl = (u) => (/^https?:\/\//i.test(String(u || "")) ? String(u) : "");
const stripDoi = (d) => String(d || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim();

function abstractFrom(inv) {
  if (!inv || typeof inv !== "object") return "";
  const words = [];
  for (const [w, pos] of Object.entries(inv)) for (const p of pos || []) words[p] = w;
  return words.filter(Boolean).join(" ");
}

function normalize(p) {
  const y = yearNow();
  let from = String((p && p.from) || y);
  if (from !== "all") {
    const n = Number(from);
    from = Number.isInteger(n) && n >= 1990 && n <= y + 1 ? String(n) : String(y);
  }
  return {
    q: String((p && p.q) || "").replace(/[\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200),
    from,
    sort: ["terbaru", "relevan", "kutipan"].includes(p && p.sort) ? p.sort : "relevan",
    lang: ["all", "en", "id"].includes(p && p.lang) ? p.lang : "all",
    oa: Boolean(p && p.oa),
    source: ["auto", "openalex", "crossref"].includes(p && p.source) ? p.source : "auto",
    limit: Math.max(1, Math.min(15, Number(p && p.limit) || 10)),
  };
}

async function getJson(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("Server jurnal menjawab " + r.status + ".");
  return r.json();
}

async function openAlex(o) {
  const u = new URL("https://api.openalex.org/works");
  u.searchParams.set("search", o.q);
  const f = ["type:article|review", "has_abstract:true"];
  if (o.from !== "all") f.push("from_publication_date:" + o.from + "-01-01");
  if (o.lang !== "all") f.push("language:" + o.lang);
  if (o.oa) f.push("is_oa:true");
  u.searchParams.set("filter", f.join(","));
  if (o.sort === "terbaru") u.searchParams.set("sort", "publication_date:desc");
  else if (o.sort === "kutipan") u.searchParams.set("sort", "cited_by_count:desc");
  u.searchParams.set("per-page", String(o.limit));
  u.searchParams.set("select", "id,doi,title,display_name,publication_year,publication_date,type,cited_by_count,open_access,primary_location,authorships,abstract_inverted_index,language");
  if (MAILTO) u.searchParams.set("mailto", MAILTO);
  const d = await getJson(u);
  return {
    total: (d.meta && d.meta.count) || 0,
    results: (d.results || []).map((w) => {
      const loc = w.primary_location || {}, oa = w.open_access || {};
      const authors = (w.authorships || []).slice(0, 20).map((a) => clean(a.author && a.author.display_name, 80)).filter(Boolean);
      const doi = stripDoi(w.doi);
      return {
        title: clean(w.title || w.display_name, 300),
        authors, moreAuthors: (w.authorships || []).length > 20,
        year: w.publication_year || null, date: w.publication_date || "",
        journal: clean(loc.source && loc.source.display_name, 160),
        doi, url: httpUrl(loc.landing_page_url) || (doi ? "https://doi.org/" + doi : httpUrl(w.id)),
        oaUrl: httpUrl(oa.oa_url), pdfUrl: httpUrl(loc.pdf_url),
        isOA: Boolean(oa.is_oa), cited: w.cited_by_count || 0, type: w.type || "", lang: w.language || "",
        abstract: clean(abstractFrom(w.abstract_inverted_index), 1500), source: "OpenAlex",
      };
    }),
  };
}

async function crossref(o) {
  const u = new URL("https://api.crossref.org/works");
  u.searchParams.set("query.bibliographic", o.q);
  const f = ["type:journal-article"];
  if (o.from !== "all") f.push("from-pub-date:" + o.from + "-01-01");
  u.searchParams.set("filter", f.join(","));
  if (o.sort === "terbaru") { u.searchParams.set("sort", "published"); u.searchParams.set("order", "desc"); }
  else if (o.sort === "kutipan") { u.searchParams.set("sort", "is-referenced-by-count"); u.searchParams.set("order", "desc"); }
  u.searchParams.set("rows", String(o.limit));
  u.searchParams.set("select", "DOI,title,author,container-title,issued,abstract,URL,is-referenced-by-count,type,language");
  if (MAILTO) u.searchParams.set("mailto", MAILTO);
  const d = await getJson(u);
  const m = d.message || {};
  return {
    total: m["total-results"] || 0,
    results: (m.items || []).map((w) => {
      const parts = (w.issued && w.issued["date-parts"] && w.issued["date-parts"][0]) || [];
      const date = parts[0] ? [parts[0], String(parts[1] || 1).padStart(2, "0"), String(parts[2] || 1).padStart(2, "0")].join("-") : "";
      const doi = stripDoi(w.DOI);
      return {
        title: clean(w.title && w.title[0], 300),
        authors: (w.author || []).slice(0, 20).map((a) => clean([a.given, a.family].filter(Boolean).join(" "), 80)).filter(Boolean),
        moreAuthors: (w.author || []).length > 20,
        year: parts[0] || null, date,
        journal: clean(w["container-title"] && w["container-title"][0], 160),
        doi, url: doi ? "https://doi.org/" + doi : httpUrl(w.URL),
        oaUrl: "", pdfUrl: "", isOA: false,
        cited: w["is-referenced-by-count"] || 0, type: w.type || "", lang: w.language || "",
        abstract: clean(w.abstract, 1500), source: "Crossref",
      };
    }).filter((x) => x.title),
  };
}

// Pencarian dengan cadangan otomatis: OpenAlex dulu, lalu Crossref bila gagal atau kosong
async function searchJournals(params) {
  const o = normalize(params);
  if (o.q.length < 2) throw new Error("Kata kunci terlalu pendek.");
  const order = o.source === "crossref" ? [crossref] : o.source === "openalex" ? [openAlex] : [openAlex, crossref];
  let lastErr = null;
  for (const fn of order) {
    try {
      const r = await fn(o);
      if (r.results.length || fn === order[order.length - 1]) return { ...r, source: r.results[0] ? r.results[0].source : fn === openAlex ? "OpenAlex" : "Crossref", query: o.q, filters: { from: o.from, sort: o.sort, lang: o.lang, oa: o.oa } };
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("Pencarian jurnal gagal.");
}

// ----- Dipakai Mode Riset di chat -----
const ID_WORDS = new Set("yang dan di untuk pada dengan terhadap tentang dalam adalah dari ke atau oleh sebagai bagaimana apa apakah pengaruh dampak penerapan analisis studi kajian peran hubungan antara".split(" "));
const looksIndonesian = (q) => q.toLowerCase().split(/\s+/).filter((w) => ID_WORDS.has(w)).length >= 1;

// Menyaring kalimat perintah ("carikan jurnal terbaru tentang ...") menjadi topik pencarian
function topicOf(text) {
  let t = String(text || "").replace(/\[(?:File|Gambar terlampir)[^\]]*\][\s\S]*$/i, " ").replace(/\s+/g, " ").trim().slice(0, 300);
  t = t.replace(/^(tolong|bantu|mohon|silakan|bisa|bisakah|dapatkah)\s+/i, "")
    .replace(/^(carikan|cari|temukan|berikan|tampilkan|rekomendasikan|sebutkan|buatkan|find|search|give me|show me)\s+(saya\s+|aku\s+|me\s+)?/i, "")
    .replace(/^(\d+\s+)?(jurnal|artikel|paper|papers|penelitian|referensi|literatur|journals?|articles?)(\s+ilmiah)?(\s+terbaru)?(\s+tahun\s+\d{4})?(\s+(tentang|mengenai|soal|terkait|on|about))?\s*/i, "")
    .replace(/\b(terbaru|tahun\s+20\d\d|20\d\d)\b/gi, " ")
    .replace(/[?!"“”]/g, " ").replace(/\s+/g, " ").trim();
  return t.length >= 2 ? t : String(text || "").trim().slice(0, 200);
}

function mergeUnique(lists, max) {
  const seen = new Set(), out = [];
  const maxLen = Math.max(...lists.map((l) => l.length), 0);
  for (let i = 0; i < maxLen && out.length < max; i++) {
    for (const l of lists) {
      const it = l[i];
      if (!it) continue;
      const key = (it.doi || it.title).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key); out.push(it);
      if (out.length >= max) break;
    }
  }
  return out;
}

// expandFn(topikIndonesia) -> kata kunci bahasa Inggris (opsional, memakai model AI)
async function researchSearch(opts, expandFn) {
  const base = topicOf(opts.text);
  const queries = [base];
  if (expandFn && opts.lang !== "id" && looksIndonesian(base)) {
    try {
      const en = await expandFn(base);
      if (en && en.toLowerCase() !== base.toLowerCase()) queries.unshift(en);
    } catch { /* abaikan, pakai kata kunci asli */ }
  }
  const per = Math.min(15, Math.ceil(opts.max / queries.length) + 2);
  const sets = await Promise.all(queries.map((q) => searchJournals({ ...opts, q, limit: per }).then((r) => r.results).catch(() => [])));
  return { results: mergeUnique(sets, opts.max), queries };
}

module.exports = { searchJournals, researchSearch, normalize, topicOf, looksIndonesian, abstractFrom };
