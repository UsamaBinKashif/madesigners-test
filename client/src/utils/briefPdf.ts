import { jsPDF } from "jspdf";
import type { CreativeDirectionDoc } from "@/types";

export function buildCreativeBriefPdf(doc: CreativeDirectionDoc, title = "Creative direction — Maddesigner") {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  let y = margin;
  const line = (text: string, size = 11, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text, 515);
    for (const ln of lines) {
      if (y > 780) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(ln, margin, y);
      y += size + 4;
    }
  };
  line(title, 16, true);
  y += 8;
  if (doc.campaignTitle) line(`Campaign title: ${doc.campaignTitle}`, 13, true);
  y += 6;
  if (doc.headlines?.length) {
    line("Headline options", 12, true);
    doc.headlines.forEach((h, i) => line(`${i + 1}. ${h}`));
    y += 6;
  }
  if (doc.toneOfVoiceGuide) {
    line("Tone of voice", 12, true);
    line(doc.toneOfVoiceGuide);
    y += 6;
  }
  if (doc.channels?.length) {
    line("Channel mix", 12, true);
    doc.channels.forEach((ch) => line(`• ${ch.name}: ${ch.budgetPercent}%`));
    y += 6;
  }
  if (doc.heroVisualDirection) {
    line("Hero visual", 12, true);
    line(doc.heroVisualDirection);
  }
  return pdf;
}

export function downloadCreativeBriefPdf(doc: CreativeDirectionDoc, filename = "creative-direction.pdf") {
  buildCreativeBriefPdf(doc).save(filename);
}
