import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  buildReceiptSummaryRows,
  buildThermalReceiptHtml,
  formatPaymentModeLabel,
  getReceiptCustomerDisplay,
  getResolvedReceiptConfig,
} from './printLayouts';
import { formatBillWhatsAppMessage } from './whatsappClient';
import { amountToIndianWords } from './invoiceImage';
import type { Sale, ShopSettings } from '../types';

const settings: ShopSettings = {
  id: 1,
  shopName: 'Kalasurbhi Textile',
  shopPhone: '9422252881',
  shopAddress: 'N.53/A/H1/S/10/02 Raj Ratan Nagar, Cidco, Nashik-09',
  receiptFooter: 'Thank you for shopping with Kalasurbhi Textile!',
  nextInvoiceNo: 9972,
  nextPurchaseNo: 1001,
  printerName: 'TSC TE244',
  printMode: 'DRIVER',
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
  receiptConfig: {
    pageSize: 'CUSTOM',
    customChars: 57,
    textSize: 'SMALL',
    receiptTitle: 'Tax Invoice',
    shopState: '27-Maharashtra',
    shopEmail: 'aicg.kalasurbhi@gmail.com',
    showLogo: true,
    showMrp: true,
    showPlaceOfSupply: true, // even if an older saved config had true, Place of Supply must NOT render
    showCurrentBalance: true,
    waGroupInviteUrl: 'https://rb.gy/qgbnhk',
  },
  whatsappAutoSend: false,
  waProvider: 'QR_PACED',
  waCloudPhoneNumberId: '',
  waCloudAccessToken: '',
  waCloudTemplateName: 'kst_bill_receipt',
  enableGst: false,
  enableLoyalty: false,
};

test('getReceiptCustomerDisplay prints mobile number instead of Walk-in Customer when mobile is given', () => {
  assert.deepEqual(
    getReceiptCustomerDisplay({ customerName: 'Walk-in Customer', customerMobile: '9405019881' }),
    { primaryLabel: '9405019881', phoneLine: null }
  );
  assert.deepEqual(
    getReceiptCustomerDisplay({ customerName: '9405019881', customerMobile: '9405019881' }),
    { primaryLabel: '9405019881', phoneLine: null }
  );
  assert.deepEqual(
    getReceiptCustomerDisplay({ customerName: 'Swati Gulve', customerMobile: '9307786907' }),
    { primaryLabel: 'Swati Gulve', phoneLine: '9307786907' }
  );
  assert.deepEqual(
    getReceiptCustomerDisplay({ customerName: 'Walk-in Customer', customerMobile: '' }),
    { primaryLabel: 'Walk-in Customer', phoneLine: null }
  );
});

test('formatPaymentModeLabel formats CASH, PHONEPE, CARD SWIPE, and SPLIT cleanly', () => {
  assert.equal(formatPaymentModeLabel({ paymentMode: 'CASH', paymentSplit: [] }), 'CASH');
  assert.equal(formatPaymentModeLabel({ paymentMode: 'PHONEPE', paymentSplit: [] }), 'PHONEPE');
  assert.equal(formatPaymentModeLabel({ paymentMode: 'UPI', paymentSplit: [] }), 'PHONEPE');
  assert.equal(formatPaymentModeLabel({ paymentMode: 'CARD', paymentSplit: [] }), 'CARD SWIPE');
  assert.equal(
    formatPaymentModeLabel({
      paymentMode: 'SPLIT',
      paymentSplit: [
        { mode: 'CASH', amount: 500 },
        { mode: 'CARD', amount: 1550 },
      ],
    }),
    'CASH 500 + CARD SWIPE 1550'
  );
});

test('thermal receipt omits Place of Supply, uses single Disc. row, prints mobile instead of Walk-in Customer, and includes Payment Mode', () => {
  const sale: Sale = {
    id: 's-9972',
    docType: 'SALE',
    invoiceNo: '9972',
    saleDate: '2026-12-02T13:13:00.000Z',
    customerName: 'Walk-in Customer',
    customerMobile: '9405019881',
    pricingMode: 'RETAIL',
    subtotal: 3699,
    itemDiscountTotal: 1549,
    billDiscountValue: 100,
    billDiscountType: 'FLAT',
    billDiscountAmount: 100,
    additionalCharges: 0,
    netTotal: 2050,
    amountReceived: 2050,
    balanceDue: 0,
    paymentMode: 'CARD',
    paymentSplit: [],
    remarks: '',
    items: [
      {
        barcode: 'KUR1',
        itemName: 'COTTON KURTI',
        sizeRange: 'L',
        qty: 1,
        unit: 'PCS',
        unitPrice: 500,
        discountValue: 50,
        discountType: 'PERCENT',
        discountAmount: 250,
        lineTotal: 250,
        purchasePriceSnapshot: 150,
      },
    ],
  };

  const cfg = getResolvedReceiptConfig(settings);
  const rows = buildReceiptSummaryRows(sale, cfg);
  const discRows = rows.filter((r) => r.label.toLowerCase().includes('disc'));
  assert.equal(discRows.length, 1);
  assert.equal(discRows[0].label, 'Disc.');
  assert.equal(discRows[0].value, '-1649');

  const html = buildThermalReceiptHtml(sale, settings, { placeOfSupply: 'Maharashtra' });
  assert.ok(html.includes('9405019881'));
  assert.ok(!html.includes('Walk-in Customer'));
  assert.ok(!html.includes('Place of Supply'));
  assert.ok(!html.includes('Total Disc.'));
  assert.ok(html.includes('Payment Mode: CARD SWIPE'));
});

test('formatBillWhatsAppMessage matches VyaparApp greeting, amount, WhatsApp group link, and regards', () => {
  const sale: Sale = {
    id: 's-wa',
    docType: 'SALE',
    invoiceNo: '9972',
    saleDate: '2026-12-02T13:13:00.000Z',
    customerName: '9405019881',
    customerMobile: '9405019881',
    pricingMode: 'RETAIL',
    subtotal: 2050,
    itemDiscountTotal: 0,
    billDiscountValue: 0,
    billDiscountType: 'FLAT',
    billDiscountAmount: 0,
    additionalCharges: 0,
    netTotal: 2050,
    amountReceived: 2050,
    balanceDue: 0,
    paymentMode: 'PHONEPE',
    paymentSplit: [],
    remarks: '',
    items: [],
  };

  const msg = formatBillWhatsAppMessage(sale, settings);
  assert.ok(msg.includes('Greetings from Kalasurbhi Textile'));
  assert.ok(msg.includes('We are pleased to have you as a valuable customer.'));
  assert.ok(msg.includes('Invoice Amount: 2050'));
  assert.ok(msg.includes('Payment Mode: PHONEPE'));
  assert.ok(msg.includes('To Join Our Whatsapp Group For Special Offers and New Stock:-'));
  assert.ok(msg.includes('https://rb.gy/qgbnhk'));
  assert.ok(msg.includes('Thanks for doing business with us.'));
  assert.ok(msg.includes('Regards,\nKalasurbhi Textile'));
});

test('amountToIndianWords formats Indian rupees accurately', () => {
  assert.equal(amountToIndianWords(2050), 'Two Thousand Fifty Rupees only');
  assert.equal(amountToIndianWords(0), 'Zero Rupees only');
  assert.equal(amountToIndianWords(125340), 'One Lakh Twenty Five Thousand Three Hundred Forty Rupees only');
});
