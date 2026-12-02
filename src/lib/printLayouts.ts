import JsBarcode from 'jsbarcode';
import type { LabelCalibration, Sale, ShopSettings, TagQueueEntry } from '../types';

export interface ExpandableTag {
  barcode: string;
  itemName: string;
  sizeRange: string;
  retailPrice: number;
  mrp: number;
}

export function expandTagQueue(entries: TagQueueEntry[]): ExpandableTag[] {
  const expanded: ExpandableTag[] = [];
  for (const entry of entries) {
    const count = Math.max(1, Math.round(entry.qtyToPrint));
    for (let i = 0; i < count; i += 1) {
      expanded.push({
        barcode: entry.barcode,
        itemName: entry.itemName,
        sizeRange: entry.sizeRange,
        retailPrice: entry.retailPrice,
        mrp: entry.mrp,
      });
    }
  }
  return expanded;
}

export function renderCode128SvgDataUri(code: string): string {
  const doc = document.implementation.createHTMLDocument('barcode');
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  try {
    JsBarcode(svg, code || 'KST000', {
      format: 'CODE128',
      width: 1.8,
      height: 36,
      displayValue: true,
      fontSize: 11,
      margin: 2,
      background: '#ffffff',
      lineColor: '#000000',
    });
  } catch {
    JsBarcode(svg, '000000', { format: 'CODE128', height: 34, displayValue: true });
  }
  const serialized = new XMLSerializer().serializeToString(svg);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInr(val: number): string {
  return `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

/**
 * Generates clean 3-inch (80mm continuous thermal roll) HTML receipt for TSC TE244.
 */
export function buildThermalReceiptHtml(sale: Sale, settings: ShopSettings): string {
  const dateStr = new Date(sale.saleDate).toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const rowsHtml = sale.items
    .map((line, i) => {
      const rateAfterDisc =
        line.qty > 0 ? Math.round((line.lineTotal / line.qty) * 100) / 100 : line.unitPrice;
      const meta = [line.barcode, line.sizeRange].filter(Boolean).join(' · ');
      return `
        <tr>
          <td colspan="4" class="item-title">${i + 1}. ${escapeHtml(line.itemName)}
            <span class="item-meta">(${escapeHtml(meta)})</span>
          </td>
        </tr>
        <tr class="item-nums">
          <td>${line.qty} ${escapeHtml(line.unit)}</td>
          <td class="r">${formatInr(line.unitPrice)}</td>
          <td class="r">${line.discountAmount > 0 ? '-' + formatInr(line.discountAmount) : formatInr(rateAfterDisc)}</td>
          <td class="r b">${formatInr(line.lineTotal)}</td>
        </tr>`;
    })
    .join('');

  const totalQty = sale.items.reduce((acc, l) => acc + l.qty, 0);
  const change = Math.max(0, sale.amountReceived - sale.netTotal);

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: 78mm auto; margin: 2mm 3mm; }
  * { box-sizing: border-box; }
  body {
    width: 72mm;
    margin: 0 auto;
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 11px;
    color: #000;
    line-height: 1.3;
  }
  .c { text-align: center; }
  .r { text-align: right; }
  .b { font-weight: 700; }
  .shop-name { font-size: 15px; font-weight: 800; letter-spacing: 0.3px; }
  .divider { border-top: 1px dashed #000; margin: 5px 0; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 10px; border-bottom: 1px solid #000; padding: 2px 0; text-align: left; }
  th.r { text-align: right; }
  .item-title { padding-top: 3px; font-weight: 600; font-size: 11px; }
  .item-meta { font-weight: 400; font-size: 9.5px; }
  .item-nums td { padding-bottom: 3px; border-bottom: 1px dotted #ccc; font-size: 10.5px; }
  .totals td { padding: 2px 0; font-size: 11px; }
  .net-row td { font-size: 14px; font-weight: 800; border-top: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 0; }
  .badge { display: inline-block; border: 1px solid #000; padding: 1px 4px; font-size: 9px; font-weight: 700; margin-top: 2px; }
  .footer { margin-top: 8px; font-size: 10px; text-align: center; }
</style>
</head>
<body>
  <div class="c">
    <div class="shop-name">${escapeHtml(settings.shopName.toUpperCase())}</div>
    ${settings.shopAddress ? `<div>${escapeHtml(settings.shopAddress)}</div>` : ''}
    ${settings.shopPhone ? `<div>Ph: ${escapeHtml(settings.shopPhone)}</div>` : ''}
    ${sale.pricingMode === 'WHOLESALE' ? `<div class="badge">WHOLESALE BILL</div>` : ''}
  </div>
  <div class="divider"></div>
  <table>
    <tr><td><b>Bill No:</b> #${escapeHtml(sale.invoiceNo)}</td><td class="r">${escapeHtml(dateStr)}</td></tr>
    <tr><td colspan="2"><b>Customer:</b> ${escapeHtml(sale.customerName)}${sale.customerMobile ? ` (${escapeHtml(sale.customerMobile)})` : ''}</td></tr>
  </table>
  <div class="divider"></div>
  <table>
    <thead>
      <tr>
        <th>Qty</th>
        <th class="r">Rate</th>
        <th class="r">Disc/Net</th>
        <th class="r">Amt</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="divider"></div>
  <table class="totals">
    <tr><td>Items: ${sale.items.length} | Total Qty: ${totalQty}</td><td class="r">${formatInr(sale.subtotal)}</td></tr>
    ${sale.itemDiscountTotal > 0 ? `<tr><td>Item Discount</td><td class="r">-${formatInr(sale.itemDiscountTotal)}</td></tr>` : ''}
    ${sale.billDiscountAmount > 0 ? `<tr><td>Bill Discount</td><td class="r">-${formatInr(sale.billDiscountAmount)}</td></tr>` : ''}
    ${sale.additionalCharges > 0 ? `<tr><td>Additional Charges</td><td class="r">+${formatInr(sale.additionalCharges)}</td></tr>` : ''}
    <tr class="net-row"><td>NET PAYABLE</td><td class="r">${formatInr(sale.netTotal)}</td></tr>
    <tr><td>Paid (${escapeHtml(sale.paymentMode)})</td><td class="r">${formatInr(sale.amountReceived)}</td></tr>
    ${change > 0 ? `<tr><td>Change Returned</td><td class="r">${formatInr(change)}</td></tr>` : ''}
    ${sale.balanceDue > 0 ? `<tr><td class="b">Balance Due (Credit)</td><td class="r b">${formatInr(sale.balanceDue)}</td></tr>` : ''}
  </table>
  ${sale.remarks ? `<div class="divider"></div><div><b>Note:</b> ${escapeHtml(sale.remarks)}</div>` : ''}
  <div class="footer">${escapeHtml(settings.receiptFooter)}</div>
</body>
</html>`;
}

/**
 * Generates HTML pages sized for True-Ally 4" 2-Up Direct Thermal roll (50mm W x 38mm H per label).
 */
export function buildTwoUpStickerHtml(
  tags: ExpandableTag[],
  settings: ShopSettings,
  calibration?: LabelCalibration
): string {
  const cal = calibration ?? settings.labelCalibration;
  const cols = Math.max(1, cal.columns || 2);
  const pageWidthMm =
    cal.marginLeftMm * 2 + cal.labelWidthMm * cols + cal.colGapMm * Math.max(0, cols - 1);
  const pageHeightMm = cal.labelHeightMm;

  const rows: ExpandableTag[][] = [];
  for (let i = 0; i < tags.length; i += cols) {
    rows.push(tags.slice(i, i + cols));
  }

  const rowsHtml = rows
    .map((pair) => {
      const cells = Array.from({ length: cols })
        .map((_, idx) => {
          const t = pair[idx];
          if (!t) {
            return `<div class="label empty"></div>`;
          }
          const barcodeUri = renderCode128SvgDataUri(t.barcode);
          const priceDisplay = formatInr(t.retailPrice);
          const mrpDisplay = t.mrp > t.retailPrice ? `MRP ${formatInr(t.mrp)}` : '';
          return `
            <div class="label">
              ${cal.showShopName ? `<div class="shop">${escapeHtml(settings.shopName)}</div>` : ''}
              <div class="name">${escapeHtml(t.itemName)}</div>
              <div class="meta-row">
                ${cal.showSize ? `<span class="size">SIZE: ${escapeHtml(t.sizeRange || 'FREE')}</span>` : '<span></span>'}
                <span class="price">${priceDisplay}</span>
              </div>
              ${cal.showMrp && mrpDisplay ? `<div class="mrp">${escapeHtml(mrpDisplay)}</div>` : ''}
              <img class="bc" src="${barcodeUri}" alt="${escapeHtml(t.barcode)}" />
            </div>`;
        })
        .join('');
      return `<div class="row">${cells}</div>`;
    })
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page {
    size: ${pageWidthMm}mm ${pageHeightMm}mm;
    margin: 0;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #000;
    background: #fff;
  }
  .row {
    width: ${pageWidthMm}mm;
    height: ${pageHeightMm}mm;
    padding-left: ${cal.marginLeftMm + cal.offsetXmm}mm;
    padding-top: ${Math.max(0, cal.offsetYmm)}mm;
    display: flex;
    flex-direction: row;
    gap: ${cal.colGapMm}mm;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .row:last-child { page-break-after: auto; break-after: auto; }
  .label {
    width: ${cal.labelWidthMm}mm;
    height: ${cal.labelHeightMm - 1}mm;
    padding: 1.5mm 2mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
    overflow: hidden;
  }
  .label.empty { visibility: hidden; }
  .shop {
    font-size: 7pt;
    font-weight: 800;
    letter-spacing: 0.3px;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
  }
  .name {
    font-size: 8pt;
    font-weight: 700;
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 7.5pt;
    padding: 0 1mm;
  }
  .size { font-weight: 700; border: 0.8pt solid #000; padding: 0 1.2mm; font-size: 6.8pt; }
  .price { font-weight: 800; font-size: 9pt; }
  .mrp { font-size: 6.5pt; text-decoration: line-through; color: #333; line-height: 1; }
  .bc {
    width: 100%;
    max-height: 14.5mm;
    object-fit: contain;
    display: block;
    margin: 0 auto;
  }
</style>
</head>
<body>${rowsHtml}</body>
</html>`;
}

/**
 * Generates raw TSPL-EZ commands for TSC TE244 (203 DPI = 8 dots/mm)
 * calibrated for 2-up 50mm W x 38mm H Direct Thermal labels.
 */
export function buildTsplStickerScript(
  tags: ExpandableTag[],
  settings: ShopSettings,
  calibration?: LabelCalibration
): string {
  const cal = calibration ?? settings.labelCalibration;
  const dotsPerMm = 8; // TSC TE244 = 203 DPI
  const totalWidthMm =
    cal.marginLeftMm * 2 + cal.labelWidthMm * 2 + cal.colGapMm;

  const lines: string[] = [
    `SIZE ${totalWidthMm} mm,${cal.labelHeightMm} mm`,
    `GAP ${cal.rowGapMm} mm,0 mm`,
    `DIRECTION 1,0`,
    `REFERENCE 0,0`,
    `DENSITY ${Math.min(15, Math.max(1, cal.darkness || 10))}`,
    `SET RIBBON OFF`,
    `SET TEAR ON`,
  ];

  const safeTspl = (s: string) => s.replace(/"/g, "'").replace(/₹/g, 'Rs.');

  for (let i = 0; i < tags.length; i += 2) {
    lines.push('CLS');
    const pair = [tags[i], tags[i + 1]];
    pair.forEach((tag, colIdx) => {
      if (!tag) return;
      const baseXmm =
        cal.marginLeftMm +
        cal.offsetXmm +
        colIdx * (cal.labelWidthMm + cal.colGapMm);
      const xDots = Math.max(0, Math.round((baseXmm + 2) * dotsPerMm));
      const yBase = Math.max(0, Math.round(cal.offsetYmm * dotsPerMm));

      if (cal.showShopName) {
        lines.push(
          `TEXT ${xDots},${yBase + 14},"2",0,1,1,"${safeTspl(settings.shopName.slice(0, 22).toUpperCase())}"`
        );
      }
      lines.push(
        `TEXT ${xDots},${yBase + 42},"2",0,1,1,"${safeTspl(tag.itemName.slice(0, 22))}"`
      );
      const sizeText = cal.showSize ? `SZ:${tag.sizeRange || 'FREE'}` : '';
      const rateText = `Rs.${Math.round(tag.retailPrice)}`;
      lines.push(
        `TEXT ${xDots},${yBase + 72},"2",0,1,1,"${safeTspl(`${sizeText}  ${rateText}`.trim())}"`
      );
      if (cal.showMrp && tag.mrp > tag.retailPrice) {
        lines.push(
          `TEXT ${xDots},${yBase + 100},"1",0,1,1,"MRP Rs.${Math.round(tag.mrp)}"`
        );
      }
      lines.push(
        `BARCODE ${xDots},${yBase + 125},"128",88,1,0,2,4,"${safeTspl(tag.barcode)}"`
      );
    });
    lines.push('PRINT 1,1');
  }

  return `${lines.join('\r\n')}\r\n`;
}
