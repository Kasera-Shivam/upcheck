import type { Incident, Monitor, PaymentRecord, PingLog, User } from "@/@types";
import { formatDateTime, formatDuration } from "./date";

const escapePdfText = (text: string): string =>
  text
    .replace(/₹/g, "INR ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const formatMoney = (amount: number, currency: "INR" | "USD"): string =>
  `${currency === "INR" ? "INR " : "$"}${amount.toLocaleString("en-IN")}`;

class SimplePdfBuilder {
  private pages: string[][] = [[]];
  private currentPage = 0;

  private cmds(): string[] {
    return this.pages[this.currentPage]!;
  }

  newPage() {
    this.pages.push([]);
    this.currentPage = this.pages.length - 1;
  }

  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
  ) {
    const out: string[] = ["q"];
    if (fillRgb) {
      out.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
    }
    if (strokeRgb) {
      out.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
      out.push("0.75 w");
    }
    const op = fillRgb && strokeRgb ? "B" : fillRgb ? "f" : "S";
    out.push(
      `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re ${op}`,
    );
    out.push("Q");
    this.cmds().push(out.join("\n"));
  }

  line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rgb: [number, number, number] = [0.85, 0.87, 0.9],
  ) {
    this.cmds().push(
      `q ${rgb[0]} ${rgb[1]} ${rgb[2]} RG 0.75 w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q`,
    );
  }

  text(
    str: string,
    x: number,
    y: number,
    opts: {
      size?: number;
      bold?: boolean;
      rgb?: [number, number, number];
      align?: "left" | "right";
    } = {},
  ) {
    const size = opts.size ?? 10;
    const font = opts.bold ? "/F2" : "/F1";
    const [r, g, b] = opts.rgb ?? [0.1, 0.12, 0.16];
    const safe = escapePdfText(str);
    const approxWidth = safe.length * size * 0.52;
    const drawX = opts.align === "right" ? x - approxWidth : x;

    this.cmds().push(
      `BT ${font} ${size} Tf ${r} ${g} ${b} rg 1 0 0 1 ${drawX.toFixed(1)} ${y.toFixed(1)} Tm (${safe}) Tj ET`,
    );
  }

  toBlob(): Blob {
    const objects: string[] = [];
    const addObj = (body: string): number => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj("");
    const pagesId = addObj("");
    const fontRegularId = addObj(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    );
    const fontBoldId = addObj(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    );

    const pageIds: number[] = [];

    for (const pageCmds of this.pages) {
      const stream = pageCmds.join("\n");
      const contentId = addObj(
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      );
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] /Count ${pageIds.length} >>`;

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];

    objects.forEach((obj, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    return new Blob([pdf], { type: "application/pdf" });
  }
}

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const downloadPaymentReceiptPdf = (
  payment: PaymentRecord,
  user?: User | null,
) => {
  const pdf = new SimplePdfBuilder();

  pdf.rect(0, 745, 595.28, 97, [0.05, 0.07, 0.09]);
  pdf.text("UpCheck", 42, 796, {
    size: 22,
    bold: true,
    rgb: [0.06, 0.73, 0.51],
  });
  pdf.text("PAYMENT RECEIPT & BILLING STATEMENT", 42, 774, {
    size: 9.5,
    bold: true,
    rgb: [0.63, 0.65, 0.7],
  });
  pdf.text(`Receipt #${payment.id.toUpperCase()}`, 553, 796, {
    size: 11,
    bold: true,
    rgb: [1, 1, 1],
    align: "right",
  });
  pdf.text(formatDateTime(payment.createdAt), 553, 776, {
    size: 9.5,
    rgb: [0.7, 0.72, 0.76],
    align: "right",
  });

  const statusUpper = payment.status.toUpperCase();
  const statusColor: [number, number, number] =
    payment.status === "success"
      ? [0.05, 0.58, 0.39]
      : payment.status === "failed"
        ? [0.85, 0.18, 0.28]
        : payment.status === "cancelled"
          ? [0.38, 0.4, 0.45]
          : [0.8, 0.52, 0.05];

  pdf.rect(42, 680, 511, 46, [0.97, 0.98, 0.99], [0.88, 0.9, 0.93]);
  pdf.text("Transaction Status:", 56, 699, {
    size: 10,
    bold: true,
    rgb: [0.3, 0.33, 0.38],
  });
  pdf.text(statusUpper, 165, 699, {
    size: 11,
    bold: true,
    rgb: statusColor,
  });
  pdf.text(
    `Amount: ${formatMoney(payment.amount, payment.currency)}`,
    538,
    699,
    {
      size: 11,
      bold: true,
      rgb: [0.08, 0.1, 0.14],
      align: "right",
    },
  );

  let y = 642;
  pdf.text("BILLED TO", 42, y, {
    size: 9,
    bold: true,
    rgb: [0.45, 0.48, 0.54],
  });
  pdf.text("TRANSACTION DETAILS", 310, y, {
    size: 9,
    bold: true,
    rgb: [0.45, 0.48, 0.54],
  });
  y -= 18;
  pdf.text(user?.name || "UpCheck Customer", 42, y, {
    size: 11,
    bold: true,
    rgb: [0.1, 0.12, 0.16],
  });
  pdf.text(`Order ID: ${payment.razorpayOrderId}`, 310, y, {
    size: 9.5,
    rgb: [0.2, 0.22, 0.26],
  });

  y -= 16;
  pdf.text(user?.email || "-", 42, y, { size: 10, rgb: [0.35, 0.38, 0.43] });
  pdf.text(
    `Payment ID: ${payment.razorpayPaymentId || "Not captured"}`,
    310,
    y,
    { size: 9.5, rgb: [0.2, 0.22, 0.26] },
  );

  y -= 16;
  pdf.text("Billing Cycle: 30 Days (Monthly)", 42, y, {
    size: 9.5,
    rgb: [0.35, 0.38, 0.43],
  });
  pdf.text(`Gateway: Razorpay (${payment.currency})`, 310, y, {
    size: 9.5,
    rgb: [0.2, 0.22, 0.26],
  });

  y -= 42;
  pdf.rect(42, y, 511, 26, [0.94, 0.95, 0.97]);
  pdf.text("DESCRIPTION", 54, y + 9, {
    size: 9,
    bold: true,
    rgb: [0.3, 0.33, 0.38],
  });
  pdf.text("AMOUNT", 540, y + 9, {
    size: 9,
    bold: true,
    rgb: [0.3, 0.33, 0.38],
    align: "right",
  });

  y -= 28;
  const basePrice =
    payment.planPriceMonthly || payment.amount + payment.creditAmount;
  pdf.text(`UpCheck ${payment.planName} Plan (30-Day Subscription)`, 54, y + 8, {
    size: 10,
    bold: true,
  });
  pdf.text(formatMoney(basePrice, payment.currency), 540, y + 8, {
    size: 10,
    align: "right",
  });
  pdf.line(42, y, 553, y);

  if (payment.creditAmount > 0) {
    y -= 26;
    pdf.text("Unused Previous Plan Proration Credit", 54, y + 8, {
      size: 10,
      rgb: [0.05, 0.58, 0.39],
    });
    pdf.text(
      `- ${formatMoney(payment.creditAmount, payment.currency)}`,
      540,
      y + 8,
      {
        size: 10,
        rgb: [0.05, 0.58, 0.39],
        align: "right",
      },
    );
    pdf.line(42, y, 553, y);
  }

  y -= 32;
  pdf.rect(320, y, 233, 28, [0.96, 0.98, 0.97], [0.8, 0.9, 0.85]);
  pdf.text("Total Paid / Billed", 332, y + 10, { size: 10, bold: true });
  pdf.text(formatMoney(payment.amount, payment.currency), 540, y + 10, {
    size: 11,
    bold: true,
    rgb: [0.05, 0.58, 0.39],
    align: "right",
  });

  if (payment.failureReason && payment.status !== "success") {
    y -= 42;
    pdf.rect(42, y, 511, 34, [0.99, 0.95, 0.95], [0.93, 0.8, 0.82]);
    pdf.text(`Note: ${payment.failureReason.slice(0, 88)}`, 54, y + 13, {
      size: 9.5,
      rgb: [0.75, 0.15, 0.25],
    });
  }

  pdf.line(42, 72, 553, 72);
  pdf.text(
    "This is a computer-generated receipt from UpCheck Uptime Monitoring.",
    42,
    54,
    { size: 8.5, rgb: [0.5, 0.53, 0.58] },
  );

  triggerDownload(
    pdf.toBlob(),
    `UpCheck-Receipt-${payment.planName}-${payment.id}.pdf`,
  );
};

export const downloadPaymentHistoryPdf = (
  payments: PaymentRecord[],
  user?: User | null,
  statusFilter = "all",
) => {
  const pdf = new SimplePdfBuilder();

  const drawHeader = (pageNum: number) => {
    pdf.rect(0, 760, 595.28, 82, [0.05, 0.07, 0.09]);
    pdf.text("UpCheck - Payment History Statement", 42, 804, {
      size: 17,
      bold: true,
      rgb: [0.06, 0.73, 0.51],
    });
    pdf.text(
      `Account: ${user?.name || "User"} (${user?.email || ""})  |  Filter: ${statusFilter.toUpperCase()}`,
      42,
      782,
      { size: 9, rgb: [0.75, 0.78, 0.82] },
    );
    pdf.text(`Page ${pageNum}`, 553, 804, {
      size: 9.5,
      rgb: [0.7, 0.72, 0.76],
      align: "right",
    });
  };

  let pageNum = 1;
  drawHeader(pageNum);

  let y = 724;
  pdf.text(`Generated on ${formatDateTime(new Date().toISOString())}`, 42, y, {
    size: 9,
    rgb: [0.45, 0.48, 0.53],
  });
  pdf.text(`Total Records: ${payments.length}`, 553, y, {
    size: 9,
    bold: true,
    rgb: [0.25, 0.28, 0.33],
    align: "right",
  });

  const drawTableHeader = (topY: number) => {
    pdf.rect(42, topY, 511, 24, [0.93, 0.95, 0.97]);
    pdf.text("PLAN", 50, topY + 8, { size: 8.5, bold: true });
    pdf.text("AMOUNT", 130, topY + 8, { size: 8.5, bold: true });
    pdf.text("STATUS", 205, topY + 8, { size: 8.5, bold: true });
    pdf.text("ORDER ID", 285, topY + 8, { size: 8.5, bold: true });
    pdf.text("DATE", 545, topY + 8, { size: 8.5, bold: true, align: "right" });
  };

  y -= 32;
  drawTableHeader(y);
  y -= 24;

  for (const item of payments) {
    if (y < 85) {
      pdf.newPage();
      pageNum += 1;
      drawHeader(pageNum);
      y = 720;
      drawTableHeader(y);
      y -= 24;
    }

    const statusRgb: [number, number, number] =
      item.status === "success"
        ? [0.05, 0.58, 0.39]
        : item.status === "failed"
          ? [0.85, 0.18, 0.28]
          : item.status === "cancelled"
            ? [0.4, 0.42, 0.47]
            : [0.8, 0.52, 0.05];

    pdf.text(item.planName, 50, y + 7, { size: 9, bold: true });
    pdf.text(formatMoney(item.amount, item.currency), 130, y + 7, { size: 9 });
    pdf.text(item.status.toUpperCase(), 205, y + 7, {
      size: 8.5,
      bold: true,
      rgb: statusRgb,
    });
    pdf.text(item.razorpayOrderId, 285, y + 7, {
      size: 8.5,
      rgb: [0.3, 0.33, 0.38],
    });
    pdf.text(formatDateTime(item.createdAt), 545, y + 7, {
      size: 8.5,
      rgb: [0.35, 0.38, 0.43],
      align: "right",
    });

    pdf.line(42, y, 553, y);
    y -= 24;
  }

  triggerDownload(
    pdf.toBlob(),
    `UpCheck-Payment-History-${statusFilter}-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
};

export const downloadPingLogsPdf = (
  monitor: Monitor,
  logs: PingLog[],
  statusFilter = "all",
) => {
  const pdf = new SimplePdfBuilder();

  const drawHeader = (pageNum: number) => {
    pdf.rect(0, 760, 595.28, 82, [0.05, 0.07, 0.09]);
    pdf.text(`UpCheck - Ping Logs (${monitor.name})`, 42, 804, {
      size: 16,
      bold: true,
      rgb: [0.06, 0.73, 0.51],
    });
    pdf.text(
      `${monitor.method} ${monitor.url.slice(0, 62)}  |  Filter: ${statusFilter.toUpperCase()}`,
      42,
      782,
      { size: 8.5, rgb: [0.75, 0.78, 0.82] },
    );
    pdf.text(`Page ${pageNum}`, 553, 804, {
      size: 9.5,
      rgb: [0.7, 0.72, 0.76],
      align: "right",
    });
  };

  let pageNum = 1;
  drawHeader(pageNum);

  let y = 724;
  pdf.text(`Generated on ${formatDateTime(new Date().toISOString())}`, 42, y, {
    size: 9,
    rgb: [0.45, 0.48, 0.53],
  });
  pdf.text(`Total Logs: ${logs.length}`, 553, y, {
    size: 9,
    bold: true,
    rgb: [0.25, 0.28, 0.33],
    align: "right",
  });

  const drawTableHeader = (topY: number) => {
    pdf.rect(42, topY, 511, 24, [0.93, 0.95, 0.97]);
    pdf.text("RESULT", 50, topY + 8, { size: 8.5, bold: true });
    pdf.text("HTTP", 105, topY + 8, { size: 8.5, bold: true });
    pdf.text("LATENCY", 155, topY + 8, { size: 8.5, bold: true });
    pdf.text("ERROR / NOTE", 220, topY + 8, { size: 8.5, bold: true });
    pdf.text("CHECKED AT", 545, topY + 8, {
      size: 8.5,
      bold: true,
      align: "right",
    });
  };

  y -= 32;
  drawTableHeader(y);
  y -= 24;

  for (const log of logs) {
    if (y < 85) {
      pdf.newPage();
      pageNum += 1;
      drawHeader(pageNum);
      y = 720;
      drawTableHeader(y);
      y -= 24;
    }

    const resColor: [number, number, number] = log.isUp
      ? [0.05, 0.58, 0.39]
      : [0.85, 0.18, 0.28];

    pdf.text(log.isUp ? "UP" : "DOWN", 50, y + 7, {
      size: 8.5,
      bold: true,
      rgb: resColor,
    });
    pdf.text(log.statusCode ? String(log.statusCode) : "-", 105, y + 7, {
      size: 8.5,
    });
    pdf.text(
      log.responseTimeMs !== null ? `${log.responseTimeMs} ms` : "-",
      155,
      y + 7,
      { size: 8.5 },
    );
    pdf.text((log.errorMessage ?? "OK").slice(0, 42), 220, y + 7, {
      size: 8.5,
      rgb: [0.3, 0.33, 0.38],
    });
    pdf.text(formatDateTime(log.checkedAt), 545, y + 7, {
      size: 8.5,
      rgb: [0.35, 0.38, 0.43],
      align: "right",
    });

    pdf.line(42, y, 553, y);
    y -= 24;
  }

  triggerDownload(
    pdf.toBlob(),
    `UpCheck-Ping-Logs-${monitor.id}-${statusFilter}-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
};

export const downloadIncidentsPdf = (
  monitor: Monitor,
  incidentList: Incident[],
) => {
  const pdf = new SimplePdfBuilder();

  const drawHeader = (pageNum: number) => {
    pdf.rect(0, 760, 595.28, 82, [0.05, 0.07, 0.09]);
    pdf.text(`UpCheck - Incident Report (${monitor.name})`, 42, 804, {
      size: 16,
      bold: true,
      rgb: [0.06, 0.73, 0.51],
    });
    pdf.text(`${monitor.method} ${monitor.url.slice(0, 72)}`, 42, 782, {
      size: 8.5,
      rgb: [0.75, 0.78, 0.82],
    });
    pdf.text(`Page ${pageNum}`, 553, 804, {
      size: 9.5,
      rgb: [0.7, 0.72, 0.76],
      align: "right",
    });
  };

  let pageNum = 1;
  drawHeader(pageNum);

  let y = 724;
  pdf.text(`Generated on ${formatDateTime(new Date().toISOString())}`, 42, y, {
    size: 9,
    rgb: [0.45, 0.48, 0.53],
  });
  pdf.text(`Total Incidents: ${incidentList.length}`, 553, y, {
    size: 9,
    bold: true,
    rgb: [0.25, 0.28, 0.33],
    align: "right",
  });

  const drawTableHeader = (topY: number) => {
    pdf.rect(42, topY, 511, 24, [0.93, 0.95, 0.97]);
    pdf.text("STATUS", 50, topY + 8, { size: 8.5, bold: true });
    pdf.text("ROOT CAUSE", 115, topY + 8, { size: 8.5, bold: true });
    pdf.text("STARTED", 315, topY + 8, { size: 8.5, bold: true });
    pdf.text("DURATION", 435, topY + 8, { size: 8.5, bold: true });
    pdf.text("RESOLVED", 545, topY + 8, {
      size: 8.5,
      bold: true,
      align: "right",
    });
  };

  y -= 32;
  drawTableHeader(y);
  y -= 24;

  for (const inc of incidentList) {
    if (y < 85) {
      pdf.newPage();
      pageNum += 1;
      drawHeader(pageNum);
      y = 720;
      drawTableHeader(y);
      y -= 24;
    }

    const isResolved = Boolean(inc.resolvedAt);
    pdf.text(isResolved ? "RESOLVED" : "ONGOING", 50, y + 7, {
      size: 8.5,
      bold: true,
      rgb: isResolved ? [0.05, 0.58, 0.39] : [0.85, 0.18, 0.28],
    });
    pdf.text(inc.cause.slice(0, 34), 115, y + 7, {
      size: 8.5,
      rgb: [0.15, 0.17, 0.2],
    });
    pdf.text(formatDateTime(inc.startedAt), 315, y + 7, {
      size: 8,
      rgb: [0.35, 0.38, 0.43],
    });
    pdf.text(formatDuration(inc.durationSeconds), 435, y + 7, {
      size: 8.5,
    });
    pdf.text(
      inc.resolvedAt ? formatDateTime(inc.resolvedAt) : "Active",
      545,
      y + 7,
      {
        size: 8,
        rgb: [0.35, 0.38, 0.43],
        align: "right",
      },
    );

    pdf.line(42, y, 553, y);
    y -= 24;
  }

  triggerDownload(
    pdf.toBlob(),
    `UpCheck-Incidents-${monitor.id}-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
};
