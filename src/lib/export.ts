// File downloads generated in the browser (reports, acknowledgements).
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

type Cell = string | number | null | undefined;

export function downloadCsv(filename: string, headers: string[], rows: Cell[][]) {
  const esc = (v: Cell) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Leading =, +, - or @ would run as a formula in Excel.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  downloadBlob(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }), filename);
}

export async function downloadPdfTable(opts: { filename: string; title: string; subtitle?: string; headers: string[]; rows: Cell[][] }) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: opts.headers.length > 6 ? "landscape" : "portrait" });
  doc.setFillColor(20, 43, 74);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text("Bihar Grievance Management System", 14, 11);
  doc.setFontSize(10);
  doc.text(opts.title, 14, 18);
  doc.setTextColor(90, 100, 115);
  doc.setFontSize(9);
  doc.text(opts.subtitle ?? `Generated on ${new Date().toLocaleString("en-IN")}`, 14, 31);
  autoTable(doc, {
    startY: 36,
    head: [opts.headers],
    body: opts.rows.map((r) => r.map((c) => (c === null || c === undefined ? "" : String(c)))),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [29, 78, 216] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });
  doc.save(opts.filename);
}

export async function downloadAcknowledgement(g: {
  code: string;
  subject: string;
  category: string;
  citizen_name: string;
  citizen_mobile: string;
  district: string;
  block: string;
  panchayat: string;
  department: string;
  created_at: string;
  deadline: string;
  status: string;
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(20, 43, 74);
  doc.rect(0, 0, w, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text("Bihar Grievance Management System", 14, 14);
  doc.setFontSize(10);
  doc.text("Complaint Acknowledgement", 14, 22);
  doc.setTextColor(31, 41, 55);
  doc.setFontSize(11);
  doc.text("Grievance ID", 14, 44);
  doc.setFontSize(18);
  doc.text(g.code, 14, 53);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  const lines: [string, string][] = [
    ["Complainant", g.citizen_name],
    ["Mobile", g.citizen_mobile],
    ["District", g.district],
    ["Block", g.block],
    ["Panchayat / Ward", g.panchayat],
    ["Department", g.department],
    ["Category", g.category],
    ["Subject", g.subject],
    ["Registered on", fmt(g.created_at)],
    ["Expected resolution by", fmt(g.deadline)],
    ["Current status", g.status],
  ];
  let y = 68;
  doc.setFontSize(10);
  for (const [label, value] of lines) {
    doc.setTextColor(107, 114, 128);
    doc.text(label, 14, y);
    doc.setTextColor(31, 41, 55);
    const wrapped = doc.splitTextToSize(value || "-", w - 84) as string[];
    doc.text(wrapped, 70, y);
    y += 8 * Math.max(1, wrapped.length);
  }
  doc.setDrawColor(220, 224, 230);
  doc.line(14, y + 2, w - 14, y + 2);
  doc.setTextColor(107, 114, 128);
  doc.setFontSize(9);
  doc.text("Keep this Grievance ID to track your complaint on the portal.", 14, y + 10);
  doc.save(`${g.code}-acknowledgement.pdf`);
}
