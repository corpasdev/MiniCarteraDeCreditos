import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { CreditDetail, InstallmentWithStatus } from "@/types";

export type ExportableCreditDetail = Omit<CreditDetail, "installments"> & {
  statusLabel: string;
  installments: (InstallmentWithStatus & { statusLabel: string })[];
};

const money = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const formatMoney = (amount: number) => money.format(amount);

function statusRgb(label: string): [number, number, number] {
  switch (label) {
    case "Al día":
    case "Pagada":
      return [5, 150, 105];
    case "En mora":
      return [225, 29, 72];
    case "Terminado":
      return [2, 132, 199];
    case "Pendiente":
      return [217, 119, 6];
    default:
      return [71, 85, 105];
  }
}

export function exportCreditPdf(detail: ExportableCreditDetail): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Franja superior con el color primario de la marca
  doc.setFillColor(227, 6, 19);
  doc.rect(0, 0, pageWidth, 3, "F");

  // Encabezado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("Celutecn Creditos", margin, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Estado de cuenta · Crédito #${detail.id}`, margin, 22);

  const generatedAt = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date());
  doc.setFontSize(9);
  doc.text(`Generado: ${generatedAt}`, pageWidth - margin, 16, { align: "right" });

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 26, pageWidth - margin, 26);

  // Tarjeta resumen del cliente y crédito
  const cardTop = 31;
  const cardHeight = 36;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, cardTop, contentWidth, cardHeight, 3, 3, "FD");

  // Columna izquierda: cliente y estado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(detail.client.name, margin + 5, cardTop + 9, { maxWidth: 82 });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Cédula: ${detail.client.nationalId}`, margin + 5, cardTop + 17);

  const [sr, sg, sb] = statusRgb(detail.statusLabel);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(sr, sg, sb);
  doc.text(`Estado: ${detail.statusLabel}`, margin + 5, cardTop + 26);

  // Columna derecha: datos financieros
  const colRightX = margin + 92;
  const colRightEndX = pageWidth - margin - 5;
  const colMidX = colRightX + 44;

  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Valor equipo:", colRightX, cardTop + 9);
  doc.text("Cuota inicial:", colRightX, cardTop + 16);
  doc.text("Cuotas:", colMidX, cardTop + 9);
  doc.text("Inicio:", colMidX, cardTop + 16);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(formatMoney(detail.devicePrice), colMidX - 4, cardTop + 9, { align: "right" });
  doc.text(formatMoney(detail.downPayment), colMidX - 4, cardTop + 16, { align: "right" });
  doc.text(String(detail.installmentCount), colRightEndX, cardTop + 9, { align: "right" });
  doc.text(detail.startDate, colRightEndX, cardTop + 16, { align: "right" });

  doc.setDrawColor(226, 232, 240);
  doc.line(colRightX, cardTop + 21, colRightEndX, cardTop + 21);

  doc.setFontSize(10.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Saldo pendiente:", colRightX, cardTop + 29);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(formatMoney(detail.outstandingBalance), colRightEndX, cardTop + 29, { align: "right" });

  // Sección: Plan de cuotas
  let nextY = cardTop + cardHeight + 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Plan de cuotas (${detail.installments.length})`, margin, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    margin: { left: margin, right: margin },
    head: [["Cuota", "Vencimiento", "Valor", "Pagado", "Estado"]],
    body: detail.installments.map((item) => [
      `Cuota ${item.number}`,
      item.dueDate,
      formatMoney(item.amount),
      formatMoney(item.paidAmount),
      item.statusLabel,
    ]),
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [0, 0, 102],
      textColor: 255,
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "center", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 4) {
        data.cell.styles.textColor = statusRgb(String(data.cell.raw ?? ""));
      }
    },
  });

  const lastTableY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 20;
  nextY = lastTableY + 10;

  if (nextY > doc.internal.pageSize.getHeight() - 30) {
    doc.addPage();
    nextY = 20;
  }

  // Sección: Historial de pagos
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Historial de pagos (${detail.payments.length})`, margin, nextY);

  if (detail.payments.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Aún no hay pagos registrados.", margin, nextY + 7);
  } else {
    autoTable(doc, {
      startY: nextY + 3,
      margin: { left: margin, right: margin },
      head: [["Fecha", "Referencia", "Monto"]],
      body: detail.payments.map((payment) => [
        payment.paymentDate,
        payment.reference,
        formatMoney(payment.amount),
      ]),
      styles: {
        font: "helvetica",
        fontSize: 9,
        cellPadding: 3,
        textColor: [15, 23, 42],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [0, 0, 102],
        textColor: 255,
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        2: { halign: "right", fontStyle: "bold" },
      },
    });
  }

  // Pie de página en todas las páginas
  const totalPages = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Celutecn Creditos · Documento informativo", margin, pageHeight - 10);
    doc.text(`Página ${page} de ${totalPages}`, pageWidth - margin, pageHeight - 10, {
      align: "right",
    });
  }

  const safeClientName =
    detail.client.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "cliente";

  doc.save(`${safeClientName}-credito-${detail.id}.pdf`);
}
