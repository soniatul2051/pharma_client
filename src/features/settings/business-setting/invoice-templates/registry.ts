import type { ComponentType } from 'react';
import type { InvoiceTemplateKey } from '@/shared/types';
import type { SampleInvoice } from './sampleData';
import ClassicCorporate from './ClassicCorporate';
import MinimalistModern from './MinimalistModern';
import PharmaMedicalGreen from './PharmaMedicalGreen';
import BoldGradient from './BoldGradient';
import ThermalReceipt80mm from './ThermalReceipt80mm';
import ElegantLetterhead from './ElegantLetterhead';
import A4LandscapeWholesale from './A4LandscapeWholesale';
import HalfPageCompact from './HalfPageCompact';

export interface TemplateMeta {
  label: string;
  description: string;
  printWidth: number;
  category: 'gst' | 'pos';
  Component: ComponentType<{ data: SampleInvoice }>;
}

/** Single source of truth for the 8 invoice print formats — shared by the
 *  Business Settings picker (tabs/InvoiceTemplates.tsx) and the real Print
 *  Invoice action (features/invoice), so both always list the same set. */
export const TEMPLATES: Record<InvoiceTemplateKey, TemplateMeta> = {
  'classic-corporate': { label: 'Classic Corporate', description: 'Navy banner header with meta strip & signature block.', printWidth: 794, category: 'gst', Component: ClassicCorporate },
  'minimalist-modern': { label: 'Minimalist Modern', description: 'Clean spacious layout with a teal accent.', printWidth: 794, category: 'gst', Component: MinimalistModern },
  'pharma-green': { label: 'Pharma Medical Green', description: 'Medical-themed green design with an Rx badge for prescription items.', printWidth: 794, category: 'gst', Component: PharmaMedicalGreen },
  'bold-gradient': { label: 'Bold Gradient', description: 'Purple-to-blue gradient hero with a floating summary card.', printWidth: 794, category: 'gst', Component: BoldGradient },
  'elegant-letterhead': { label: 'Elegant Letterhead', description: 'Formal serif letterhead with a double-rule border.', printWidth: 794, category: 'gst', Component: ElegantLetterhead },
  'thermal-80mm': { label: 'Thermal Receipt (80mm)', description: 'Monospace POS receipt format for thermal printers.', printWidth: 302, category: 'pos', Component: ThermalReceipt80mm },
  'a4-wholesale': { label: 'A4 Wholesale (Landscape)', description: 'Wide B2B format with MRP, trade rate & scheme discount columns for distributor billing.', printWidth: 1123, category: 'gst', Component: A4LandscapeWholesale },
  'half-page-compact': { label: 'Half-Page Compact', description: 'Short, dense retail format for quick counter sales.', printWidth: 794, category: 'gst', Component: HalfPageCompact },
};

export const TEMPLATE_ORDER: InvoiceTemplateKey[] = ['classic-corporate', 'minimalist-modern', 'pharma-green', 'bold-gradient', 'elegant-letterhead', 'a4-wholesale', 'half-page-compact', 'thermal-80mm'];

export const DEFAULT_TEMPLATE_KEY: InvoiceTemplateKey = 'classic-corporate';
