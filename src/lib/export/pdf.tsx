import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { DISCLAIMER_QUOTE } from "@/config/policy";
import type { ExportModel } from "./model";

/**
 * PDF export, built on the device (PRD section 12). Loaded only on the Download page.
 * DejaVu Sans is embedded so the naira sign (₦) and other symbols render.
 */

let fontsReady = false;

function registerFonts() {
  if (fontsReady) return;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  Font.register({
    family: "DejaVu",
    fonts: [
      { src: `${origin}/fonts/DejaVuSans.ttf`, fontWeight: "normal" },
      { src: `${origin}/fonts/DejaVuSans-Bold.ttf`, fontWeight: "bold" },
    ],
  });
  fontsReady = true;
}

const styles = StyleSheet.create({
  page: { fontFamily: "DejaVu", fontSize: 10, color: "#282828", padding: 40, lineHeight: 1.4 },
  brand: { fontSize: 8, color: "#fe0000", fontWeight: "bold", marginBottom: 4 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 6 },
  meta: { fontSize: 9, color: "#54595f", marginBottom: 2 },
  sectionHead: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#fe0000",
    marginTop: 18,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  field: { marginBottom: 10, paddingBottom: 8, borderBottomWidth: 0.5, borderBottomColor: "#e7e7e9" },
  question: { fontSize: 10, fontWeight: "bold", marginBottom: 3 },
  answer: { fontSize: 10, marginBottom: 3 },
  // Only regular and bold DejaVu are embedded. Italic is not registered, and
  // using it makes the renderer throw, so keep this style upright.
  notAnswered: { fontSize: 10, color: "#707070", marginBottom: 3 },
  count: { fontSize: 8, color: "#707070" },
  flag: { fontSize: 8, color: "#a16207", marginTop: 2 },
  box: { marginTop: 16, padding: 10, backgroundColor: "#f6f6f7", borderRadius: 4 },
  small: { fontSize: 8, color: "#54595f", marginBottom: 3 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: "#707070" },
});

function Doc({ model }: { model: ExportModel }) {
  let current = "";
  return (
    <Document title={model.fileBase} author="TEF Application Helper" subject="Draft answers">
      <Page size="A4" style={styles.page} wrap>
        <Text style={styles.brand}>TEF APPLICATION HELPER · DRAFT</Text>
        <Text style={styles.title}>TEF Entrepreneurship Programme 2027: draft answers</Text>
        <Text style={styles.meta}>Business: {model.businessName}</Text>
        <Text style={styles.meta}>Date: {model.dateLabel}</Text>

        {model.fields.map((f) => {
          const header = f.section !== current;
          current = f.section;
          return (
            <View key={f.key} wrap={false}>
              {header && <Text style={styles.sectionHead}>{f.section}</Text>}
              <View style={styles.field}>
                <Text style={styles.question}>{f.question}</Text>
                {f.answered ? (
                  f.lines.map((line, i) => (
                    <Text key={i} style={styles.answer}>
                      {f.lines.length > 1 ? `${i + 1}. ${line}` : line}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.notAnswered}>Not answered</Text>
                )}
                {f.wordLimit !== null && f.answered && (
                  <Text style={styles.count}>
                    {f.words} of {f.wordLimit} words
                  </Text>
                )}
                {f.flags.map((flag) => (
                  <Text key={flag} style={styles.flag}>
                    Check: {flag}
                  </Text>
                ))}
              </View>
            </View>
          );
        })}

        <View style={styles.box} wrap={false}>
          <Text style={styles.small}>Your numbers (calculated, not written by AI)</Text>
          {model.calcLines.map((l) => (
            <Text key={l} style={styles.small}>
              {l}
            </Text>
          ))}
        </View>

        <View style={styles.box} wrap={false}>
          <Text style={styles.small}>{DISCLAIMER_QUOTE.story}</Text>
          <Text style={styles.small}>{DISCLAIMER_QUOTE.caveat}</Text>
          <Text style={styles.small}>
            Draft only. Check the facts and rewrite in your own words before you send them to TEF.
          </Text>
          <Text style={styles.small}>
            Independent tool. Not affiliated with or endorsed by the Tony Elumelu Foundation. Applying to TEF is free. Built by Qudus Oyedeji, TEF Alumni 2025.
          </Text>
        </View>

        <Text
          fixed
          style={styles.footer}
          render={({ pageNumber, totalPages }) => `${model.fileBase} · Page ${pageNumber} of ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

export async function buildPdf(model: ExportModel): Promise<Blob> {
  registerFonts();
  const instance = pdf(<Doc model={model} />);
  return instance.toBlob();
}
