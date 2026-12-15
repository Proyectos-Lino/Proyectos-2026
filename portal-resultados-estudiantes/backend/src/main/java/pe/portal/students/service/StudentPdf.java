package pe.portal.students.service;

import org.librepdf.openpdf.fonts.Liberation;
import org.openpdf.text.Document;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.pdf.ColumnText;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfPageEventHelper;
import org.openpdf.text.pdf.PdfWriter;
import pe.portal.students.model.Result;

import java.awt.Color;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Iterator;

final class StudentPdf {
    private static final Color NAVY = new Color(18, 56, 71);
    private static final Color MUTED = new Color(79, 97, 102);
    private static final Color LIGHT_ROW = new Color(234, 242, 239);
    private static final Color BORDER = new Color(214, 226, 221);
    private static final ZoneId LIMA = ZoneId.of("America/Lima");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/uuuu HH:mm");
    private static final int ROW_BATCH = 100;

    private StudentPdf() {}

    static void write(Iterator<Result.AdminRow> rows, Long exam, String search, OutputStream output) throws IOException {
        Font text = Liberation.SANS.create();
        text.setSize(8);
        text.setColor(NAVY);
        Font metadata = new Font(text);
        metadata.setColor(MUTED);
        Font title = Liberation.SANS_BOLD.create();
        title.setSize(20);
        title.setColor(NAVY);
        Font header = Liberation.SANS_BOLD.create();
        header.setSize(8);
        header.setColor(Color.WHITE);

        var document = new Document(PageSize.A4.rotate(), 28, 28, 27, 34);
        var writer = PdfWriter.getInstance(document, output);
        writer.setCloseStream(false);
        writer.setPageEvent(new PdfPageEventHelper() {
            @Override
            public void onEndPage(PdfWriter current, Document page) {
                ColumnText.showTextAligned(current.getDirectContent(), Element.ALIGN_RIGHT,
                        new Phrase("Portal de resultados  ·  Página " + current.getPageNumber(), text),
                        page.right(), page.bottom() - 13, 0);
            }
        });

        document.addTitle("Resultados por estudiante");
        document.open();
        try {
            document.add(new Paragraph("Resultados por estudiante", title));
            var filters = new Paragraph((exam == null ? "Todos los exámenes" : "Examen #" + exam)
                    + (search.isEmpty() ? "" : "   ·   Búsqueda: " + search)
                    + "   ·   " + date(OffsetDateTime.now()) + " (Lima)", metadata);
            filters.setSpacingAfter(10);
            document.add(filters);

            var table = table(header);
            int count = 0;
            while (rows.hasNext()) {
                addRow(table, rows.next(), text, count % 2 == 0 ? Color.WHITE : LIGHT_ROW);
                if (++count % ROW_BATCH == 0) document.add(table);
            }
            table.setComplete(true);
            if (table.size() > table.getHeaderRows()) document.add(table);
            var total = new Paragraph(count == 0 ? "No hay resultados con estos filtros."
                    : "Registros exportados: " + count, text);
            total.setSpacingBefore(10);
            document.add(total);
        } finally {
            document.close();
        }
    }

    private static PdfPTable table(Font header) {
        var table = new PdfPTable(new float[]{1.1f, 1.9f, 2.55f, 1.5f, 2.35f, .95f, .95f, 1.35f});
        table.setWidthPercentage(100);
        table.setHeaderRows(1);
        table.setSplitRows(true);
        table.setSplitLate(true);
        table.setComplete(false);
        for (String label : new String[]{"DNI", "Estudiante", "Contacto", "Carrera", "Examen · Área · Tema",
                "Puntaje", "Nota oficial", "Última consulta"}) {
            table.addCell(cell(label, header, NAVY));
        }
        return table;
    }

    private static void addRow(PdfPTable table, Result.AdminRow row, Font text, Color background) {
        for (String value : new String[]{row.dni(), row.givenNames() + " " + row.familyNames(),
                row.email() + "\n" + row.phone(), row.career(),
                row.exam() + "\n" + (row.area() == null ? "" : row.area() + " · ") + "Tema " + row.topic(),
                score(row.originalScore()), score(row.officialScore()), date(row.updatedAt())}) {
            table.addCell(cell(value, text, background));
        }
    }

    private static PdfPCell cell(String value, Font font, Color background) {
        var cell = new PdfPCell(new Phrase(value, font));
        cell.setPadding(5);
        cell.setBackgroundColor(background);
        cell.setBorderColor(BORDER);
        cell.setVerticalAlignment(Element.ALIGN_TOP);
        return cell;
    }

    private static String date(OffsetDateTime value) {
        return DATE.format(value.atZoneSameInstant(LIMA));
    }

    private static String score(BigDecimal value) {
        return value == null ? "—" : value.stripTrailingZeros().toPlainString();
    }
}
