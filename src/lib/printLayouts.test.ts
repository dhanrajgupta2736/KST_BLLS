import { describe, expect, it } from 'vitest';
import {
  buildThermalReceiptHtml,
  buildTsplStickerScript,
  expandTagQueue,
} from './printLayouts';
import { formatBillWhatsAppMessage } from './whatsappClient';
import type { Sale, ShopSettings, TagQueueEntry } from '../types';

const mockSettings: ShopSettings = {
  id: 1,
  shopName: 'Kalasurbhi Textile',
  shopPhone: '9822001122',
  shopAddress: 'Main Road',
  receiptFooter: 'Thanks',
  nextInvoiceNo: 9971,
  nextPurchaseNo: 1001,
  printerName: 'TSC TE244',
  printMode: 'TSPL',
  labelCalibration: {
    labelWidthMm: 50,
    labelHeightMm: 38,
    columns: 2,
    colGapMm: 2,
    rowGapMm: 3,
    marginLeftMm: 1,
    offsetXmm: 0,
    offsetYmm: 0,
    showMrp: true,
    showSize: true,
    showShopName: true,
    darkness: 10,
  },
  whatsappAutoSend: false,
  waProvider: 'QR_PACED',
  waCloudPhoneNumberId: '',
  waCloudAccessToken: '',
  waCloudTemplateName: 'kst_bill_receipt',
  enableGst: false,
  enableLoyalty: false,
};

describe('TSC TE244 2-Up 50x38mm Print Layout & TSPL-EZ Generator', () => {
  it('expands queued tag rows by qtyToPrint', () => {
    const queue: TagQueueEntry[] = [
      {
        id: 'q1',
        barcode: 'ALP260',
        itemName: 'ALPHINE NIGHTY',
        sizeRange: 'M-XXL',
        retailPrice: 700,
        mrp: 750,
        qtyToPrint: 3,
        source: 'ITEM',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      },
    ];
    const expanded = expandTagQueue(queue);
    expect(expanded).toHaveLength(3);
    expect(expanded.every((e) => e.barcode === 'ALP260')).toBe(true);
  });

  it('builds valid TSPL-EZ commands for 2-up 50x38mm Direct Thermal stickers', () => {
    const tags = [
      { barcode: 'ALP260', itemName: 'ALPHINE NIGHTY', sizeRange: 'M-XXL', retailPrice: 700, mrp: 750 },
      { barcode: 'ALP260', itemName: 'ALPHINE NIGHTY', sizeRange: 'M-XXL', retailPrice: 700, mrp: 750 },
      { barcode: 'KIDS2232', itemName: 'COTTON FROCK SET', sizeRange: '22-32', retailPrice: 480, mrp: 520 },
    ];
    const tspl = buildTsplStickerScript(tags, mockSettings);
    expect(tspl).toContain('SIZE 104 mm,38 mm');
    expect(tspl).toContain('SET RIBBON OFF');
    expect(tspl).toContain('BARCODE ');
    expect(tspl).toContain('"ALP260"');
    expect(tspl).toContain('"KIDS2232"');
    // 3 tags on 2-up roll = 2 PRINT commands (row 1 has 2 labels, row 2 has 1 label)
    expect(tspl.match(/PRINT 1,1/g)?.length).toBe(2);
  });

  it('renders clean 3-inch thermal receipt without UPI QR and formats WhatsApp bill text', () => {
    const sale: Sale = {
      id: 's1',
      docType: 'SALE',
      invoiceNo: '9971',
      saleDate: '2026-12-01T19:45:00Z',
      customerName: 'Shree Sai Garments',
      customerMobile: '9822001122',
      pricingMode: 'WHOLESALE',
      subtotal: 2800,
      itemDiscountTotal: 0,
      billDiscountValue: 0,
      billDiscountType: 'FLAT',
      billDiscountAmount: 0,
      additionalCharges: 0,
      netTotal: 2800,
      amountReceived: 1000,
      balanceDue: 1800,
      paymentMode: 'CASH',
      paymentSplit: [],
      remarks: '',
      items: [
        {
          barcode: 'ALP260',
          itemName: 'ALPHINE NIGHTY',
          sizeRange: 'M-XXL',
          qty: 10,
          unit: 'PCS',
          unitPrice: 280,
          discountValue: 0,
          discountType: 'FLAT',
          discountAmount: 0,
          lineTotal: 2800,
          purchasePriceSnapshot: 210,
        },
      ],
    };

    const html = buildThermalReceiptHtml(sale, mockSettings);
    expect(html).toContain('WHOLESALE BILL');
    expect(html).not.toContain('Scan to Pay');
    expect(html).not.toContain('UPI QR');

    const waText = formatBillWhatsAppMessage(sale, mockSettings);
    expect(waText).toContain('*KALASURBHI TEXTILE*');
    expect(waText).toContain('Bill #9971');
    expect(waText).not.toContain('upi://pay');
  });
});
