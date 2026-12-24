const { PDFDocument } = require("pdf-lib");

async function mergePdfBuffers(buffers) {
  const valid = buffers.filter(Boolean);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];

  const merged = await PDFDocument.create();
  for (const buf of valid) {
    const doc = await PDFDocument.load(buf);
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  const bytes = await merged.save();
  return Buffer.from(bytes);
}

module.exports = { mergePdfBuffers };
