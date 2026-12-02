import type { Party, Sale, ShopSettings } from '../types';
import { formatDateTimeShort, formatInr } from './format';

const BRIDGE_URL = 'http://127.0.0.1:17440';

export type WhatsAppConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'QR_READY'
  | 'CONNECTED'
  | 'BRIDGE_OFFLINE';

export interface WhatsAppState {
  status: WhatsAppConnectionStatus;
  qrDataUrl: string | null;
  phoneNumber: string | null;
  name: string | null;
  lastError: string | null;
  sentToday?: number;
  dailyLimit?: number;
  queuedCount?: number;
}

export function formatBillWhatsAppMessage(sale: Sale, settings: ShopSettings): string {
  const lines = sale.items
    .map(
      (l, i) =>
        `${i + 1}. ${l.itemName} (${l.sizeRange || l.barcode}) × ${l.qty} ${l.unit} = ${formatInr(l.lineTotal)}`
    )
    .join('\n');

  const header = [
    `*${settings.shopName.toUpperCase()}*`,
    settings.shopPhone ? `Ph: ${settings.shopPhone}` : '',
    `Bill #${sale.invoiceNo} | ${formatDateTimeShort(sale.saleDate)}`,
    `Party: ${sale.customerName}${sale.pricingMode === 'WHOLESALE' ? ' (Wholesale)' : ''}`,
  ]
    .filter(Boolean)
    .join('\n');

  const totals = [
    `----------------`,
    lines,
    `----------------`,
    sale.itemDiscountTotal + sale.billDiscountAmount > 0
      ? `Total Discount: -${formatInr(sale.itemDiscountTotal + sale.billDiscountAmount)}`
      : '',
    sale.additionalCharges > 0 ? `Extra Charges: +${formatInr(sale.additionalCharges)}` : '',
    `*Net Total: ${formatInr(sale.netTotal)}*`,
    `Paid (${sale.paymentMode}): ${formatInr(sale.amountReceived)}`,
    sale.balanceDue > 0 ? `*Balance Due: ${formatInr(sale.balanceDue)}*` : 'Status: Paid',
  ]
    .filter(Boolean)
    .join('\n');

  return `${header}\n${totals}\n\n${settings.receiptFooter}`;
}

export function formatPartyReminderMessage(party: Party, settings: ShopSettings): string {
  const due = Math.max(0, party.currentBalance);
  return [
    `Namaste *${party.name}*,`,
    `Your current balance with *${settings.shopName}* is *${formatInr(due)}*.`,
    `Thank you!`,
  ].join('\n');
}

export async function getWhatsAppStatus(): Promise<WhatsAppState> {
  try {
    const res = await fetch(`${BRIDGE_URL}/wa/status`, {
      signal: AbortSignal.timeout(1200),
    });
    if (!res.ok) throw new Error('Bridge error');
    return (await res.json()) as WhatsAppState;
  } catch {
    return {
      status: 'BRIDGE_OFFLINE',
      qrDataUrl: null,
      phoneNumber: null,
      name: null,
      lastError: 'Local Print & WhatsApp Bridge is not running on this PC.',
    };
  }
}

export async function startWhatsAppConnect(): Promise<WhatsAppState> {
  try {
    const res = await fetch(`${BRIDGE_URL}/wa/connect`, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
    });
    return (await res.json()) as WhatsAppState;
  } catch {
    return {
      status: 'BRIDGE_OFFLINE',
      qrDataUrl: null,
      phoneNumber: null,
      name: null,
      lastError: 'Start launch-kst-bills.bat (or npm run print-bridge) to link WhatsApp.',
    };
  }
}

export async function disconnectWhatsApp(): Promise<WhatsAppState> {
  try {
    const res = await fetch(`${BRIDGE_URL}/wa/disconnect`, {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
    });
    return (await res.json()) as WhatsAppState;
  } catch {
    return {
      status: 'BRIDGE_OFFLINE',
      qrDataUrl: null,
      phoneNumber: null,
      name: null,
      lastError: 'Bridge offline',
    };
  }
}

async function sendViaMetaCloudApi(
  mobileDigits: string,
  settings: ShopSettings,
  sale?: Sale,
  fallbackText?: string
): Promise<{ ok: boolean; error?: string }> {
  const phoneId = settings.waCloudPhoneNumberId.trim();
  const token = settings.waCloudAccessToken.trim();
  const templateName = settings.waCloudTemplateName.trim() || 'kst_bill_receipt';

  if (!phoneId || !token) {
    return { ok: false, error: 'Meta Cloud API Phone ID or Access Token missing' };
  }

  const normalized = mobileDigits.length === 10 ? `91${mobileDigits}` : mobileDigits;

  // Send approved Utility template for bills (0% flagging risk); or text inside 24h window if no sale
  const payload = sale
    ? {
        messaging_product: 'whatsapp',
        to: normalized,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: sale.customerName || 'Customer' },
                { type: 'text', text: `#${sale.invoiceNo}` },
                { type: 'text', text: formatInr(sale.netTotal) },
                { type: 'text', text: settings.shopName },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: normalized,
        type: 'text',
        text: { body: fallbackText || '' },
      };

  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as { error?: { message?: string } };
  if (!res.ok) {
    return { ok: false, error: data.error?.message || `Meta API HTTP ${res.status}` };
  }
  return { ok: true };
}

export async function sendWhatsAppSmart(
  mobile: string,
  text: string,
  settings?: ShopSettings,
  sale?: Sale
): Promise<{ method: 'CLOUD_API' | 'DIRECT' | 'WA_ME'; ok: boolean; error?: string }> {
  const digits = mobile.replace(/\D/g, '');
  if (!digits || digits.length < 10) {
    return { method: 'WA_ME', ok: false, error: 'Valid customer mobile number is required' };
  }

  // 1. Official Meta WhatsApp Business Cloud API (Zero ban risk, works Desktop + Mobile)
  if (
    settings?.waProvider === 'CLOUD_API' &&
    settings.waCloudPhoneNumberId &&
    settings.waCloudAccessToken
  ) {
    const cloudRes = await sendViaMetaCloudApi(digits, settings, sale, text);
    return { method: 'CLOUD_API', ...cloudRes };
  }

  // 2. Local PC Paced QR Bridge (Anti-flagging safeguards: onWhatsApp check + composing + pacing)
  try {
    const status = await getWhatsAppStatus();
    if (status.status === 'CONNECTED') {
      const res = await fetch(`${BRIDGE_URL}/wa/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: digits, text }),
        signal: AbortSignal.timeout(25000),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && json.ok) {
        return { method: 'DIRECT', ok: true };
      }
      return { method: 'DIRECT', ok: false, error: json.error || 'WhatsApp send failed' };
    }
  } catch {
    // fallback cleanly to wa.me below
  }

  // 3. Zero-ban manual wa.me fallback
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(text)}`, '_blank');
  return { method: 'WA_ME', ok: true };
}
