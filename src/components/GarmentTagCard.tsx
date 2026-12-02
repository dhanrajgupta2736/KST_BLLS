import React from 'react';
import type { LabelCalibration, ShopSettings } from '../types';
import {
  formatStickerMrpLine,
  formatStickerTitleLine,
  getResolvedLabelCalibration,
  renderCode128SvgDataUri,
  type ExpandableTag,
} from '../lib/printLayouts';

interface GarmentTagCardProps {
  tag: ExpandableTag;
  settings: ShopSettings;
  calibration?: LabelCalibration;
  size?: 'compact' | 'large';
}

/**
 * Renders the 2" x 1.5" (50mm x 38mm) KALASURBHI TEXTILE garment sticker design:
 * - Bold Serif ALL-CAPS shop header spanning full width
 * - Bold Serif ALL-CAPS Item Name + (Size)
 * - Heavy Bold Underlined MRP :- ₹xxxx
 * - Bars-only Code 128 barcode (no human-readable digits underneath)
 * - 3 Bold Underlined exchange/refund policy lines filling sticker width
 */
export const GarmentTagCard: React.FC<GarmentTagCardProps> = ({
  tag,
  settings,
  calibration,
  size = 'compact',
}) => {
  const cal = getResolvedLabelCalibration(settings, calibration);
  const barcodeUri = React.useMemo(
    () =>
      renderCode128SvgDataUri(tag.barcode, {
        displayValue: false,
        height: 44,
        width: 2,
      }),
    [tag.barcode]
  );

  const titleLine = formatStickerTitleLine(tag, cal.showSize);
  const mrpLine = formatStickerMrpLine(tag, cal.showMrp);
  const policyLines = cal.showPolicyLines
    ? [cal.policyLine1, cal.policyLine2, cal.policyLine3].filter((l) => Boolean(l && l.trim()))
    : [];

  const isLarge = size === 'large';

  return (
    <div
      data-testid={isLarge ? 'garment-tag-large-preview' : 'garment-tag-card'}
      className="bg-white border border-slate-300 shadow-xs aspect-[50/38] w-full flex flex-col justify-between items-center text-center text-black overflow-hidden select-none"
      style={{
        padding: isLarge ? '14px 8px 12px' : '6px 3px 5px',
      }}
    >
      {/* Line 1: Shop Name in Bold Serif */}
      {cal.showShopName && (
        <div
          className="w-full font-bold uppercase tracking-tight leading-none whitespace-nowrap overflow-hidden"
          style={{
            fontFamily: "'Times New Roman', Georgia, Cambria, serif",
            fontSize: isLarge ? '26px' : '13px',
          }}
        >
          {settings.shopName.toUpperCase()}
        </div>
      )}

      {/* Line 2: Item Name + (Size) in Bold Serif */}
      <div
        className="w-full font-bold uppercase leading-none whitespace-nowrap overflow-hidden text-ellipsis"
        style={{
          fontFamily: "'Times New Roman', Georgia, Cambria, serif",
          fontSize: isLarge ? '21px' : '10.5px',
        }}
      >
        {titleLine}
      </div>

      {/* Line 3: Underlined Heavy Bold MRP */}
      <div className="w-full leading-none">
        <span
          className="inline-block font-black tracking-tight"
          style={{
            fontFamily: "'Arial Black', 'Segoe UI', Arial, sans-serif",
            fontSize: isLarge ? '23px' : '11.5px',
            borderBottom: isLarge ? '2.5px solid #000' : '1.5px solid #000',
            paddingBottom: isLarge ? '1px' : '0.5px',
          }}
        >
          {mrpLine}
        </span>
      </div>

      {/* Line 4: Bars-Only Code 128 Barcode */}
      <div className="w-full flex justify-center items-center py-0.5">
        <img
          src={barcodeUri}
          alt={`Barcode ${tag.barcode}`}
          className="block object-fill"
          style={{
            width: '66%',
            height: isLarge ? '46px' : '23px',
          }}
        />
      </div>

      {/* Lines 5-7: Three Bold Underlined Exchange/Refund Policy Lines */}
      {policyLines.length > 0 && (
        <div className="w-full flex flex-col items-center" style={{ gap: isLarge ? '4px' : '2px' }}>
          {policyLines.map((line, idx) => (
            <div
              key={idx}
              className="w-full font-black uppercase leading-none whitespace-nowrap overflow-hidden"
              style={{
                fontFamily: "'Bookman Old Style', Georgia, 'Times New Roman', serif",
                fontSize: isLarge ? '15.2px' : '7.5px',
                letterSpacing: '-0.35px',
              }}
            >
              <span
                className="inline-block"
                style={{
                  borderBottom: isLarge ? '2.2px solid #000' : '1.2px solid #000',
                  paddingBottom: isLarge ? '1px' : '0.5px',
                }}
              >
                {line}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
