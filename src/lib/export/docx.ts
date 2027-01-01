import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
  Footer,
  PageNumber,
} from "docx";
import { DISCLAIMER_QUOTE } from "@/config/policy";
import type { ExportModel } from "./model";

/** Word export (.docx), built on the device from the same model as the PDF. */

const FONT = "Arial";

function para(text: string, opts: { bold?: boolean; size?: number; color?: string; italic?: boolean; after?: number } = {}) {
  return new Paragraph({
    spacing: { after: opts.after ?? 120 },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        italics: opts.italic,
        size: opts.size ?? 20,
        color: opts.color,
        font: FONT,
      }),
    ],
  });
}

export async function buildDocx(model: ExportModel): Promise<Blob> {
  const children: Paragraph[] = [
    para("TEF APPLICATION HELPER · DRAFT", { bold: true, size: 16, color: "FE0000" }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
      children: [new TextRun({ text: "TEF Entrepreneurship Programme 2027: draft answers", font: FONT, bold: true, size: 32 })],
    }),
    para(`Business: ${model.businessName}`, { size: 18, color: "54595F", after: 40 }),
    para(`Date: ${model.dateLabel}`, { size: 18, color: "54595F", after: 240 }),
  ];

  let current = "";
  for (const f of model.fields) {
    if (f.section !== current) {
      current = f.section;
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 280, after: 140 },
          children: [new TextRun({ text: f.section.toUpperCase(), bold: true, color: "FE0000", font: FONT, size: 22 })],
        }),
      );
    }
    children.push(para(f.question, { bold: true, after: 60 }));
    if (f.answered) {
      f.lines.forEach((line, i) => {
        children.push(para(f.lines.length > 1 ? `${i + 1}. ${line}` : line, { after: 60 }));
      });
    } else {
      children.push(para("Not answered", { italic: true, color: "707070", after: 60 }));
    }
    if (f.wordLimit !== null && f.answered) {
      children.push(para(`${f.words} of ${f.wordLimit} words`, { size: 16, color: "707070", after: 60 }));
    }
    for (const flag of f.flags) {
      children.push(para(`Check: ${flag}`, { size: 16, color: "A16207", after: 60 }));
    }
    children.push(para("", { after: 120 }));
  }

  children.push(para("Your numbers (calculated, not written by AI)", { bold: true, size: 18, after: 80 }));
  for (const l of model.calcLines) children.push(para(l, { size: 18, after: 60 }));

  children.push(para("", { after: 200 }));
  children.push(para(DISCLAIMER_QUOTE.story, { size: 16, color: "54595F", after: 80 }));
  children.push(para(DISCLAIMER_QUOTE.caveat, { size: 16, color: "54595F", after: 80 }));
  children.push(para("Draft only. Check the facts and rewrite in your own words before you send them to TEF.", { size: 16, color: "54595F", after: 80 }));
  children.push(para("Independent tool. Not affiliated with or endorsed by the Tony Elumelu Foundation. Applying to TEF is free. Built by Qudus Oyedeji, TEF Alumni 2025.", { size: 16, color: "54595F" }));

  const doc = new Document({
    creator: "TEF Application Helper",
    title: model.fileBase,
    description: "Draft answers for the TEF Entrepreneurship Programme 2027",
    styles: { default: { document: { run: { font: FONT, size: 20 } } } },
    sections: [
      {
        properties: {},
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${model.fileBase} · Page `, size: 16, font: FONT, color: "707070" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, font: FONT, color: "707070" }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}
