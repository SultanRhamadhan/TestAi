// Pencarian jurnal untuk panel "Cari jurnal". Sumber: OpenAlex (utama) dan Crossref (cadangan).
const { searchJournals } = require("../lib/journal.js");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Gunakan metode POST." });
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  res.setHeader("Cache-Control", "no-store");
  try {
    const r = await searchJournals(body || {});
    return res.status(200).json(r);
  } catch (e) {
    const short = /pendek/.test(e.message || "");
    return res.status(short ? 400 : 502).json({ error: short ? e.message : "Pencarian jurnal gagal: " + (e.message || "tidak bisa terhubung") + " Coba lagi sebentar lagi." });
  }
};
