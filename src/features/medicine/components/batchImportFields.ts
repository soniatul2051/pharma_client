import type { TargetField } from '@/shared/components/ExcelMapper';

/**
 * Target fields for the batch (opening stock) importer. Unlike the medicine
 * master, every row here must resolve to a medicine that already exists —
 * either by MED code or by exact name — because importing stock against a
 * medicine that doesn't exist would create unnamed inventory. The worker skips
 * rows it cannot resolve rather than inventing a medicine.
 *
 * Batch No, Expiry Date and the three numbers are all required by the Batch
 * schema, so a row missing any of them can't produce a valid document; the
 * mapper enforces that up front instead of letting every row skip server-side.
 */
export const BATCH_IMPORT_FIELDS: TargetField[] = [
  { key: 'medicineId', label: 'Medicine Code', hint: 'e.g. MED0001 — matched first', aliases: ['medicinecode', 'itemcode', 'productcode', 'code', 'sku'] },
  { key: 'medicineName', label: 'Medicine Name', hint: 'used when no code is given', aliases: ['medicine', 'itemname', 'productname', 'product', 'item', 'name'] },

  { key: 'batchNo', label: 'Batch No', required: true, aliases: ['batch', 'batchnumber', 'lotno', 'lot'] },
  { key: 'expiryDate', label: 'Expiry Date', required: true, hint: 'YYYY-MM-DD', aliases: ['expiry', 'exp', 'expdate', 'expirydate'] },
  { key: 'purchasePrice', label: 'Purchase Price', required: true, hint: 'cost / PTR', aliases: ['ptr', 'costprice', 'cost', 'rate', 'purchaserate'] },
  { key: 'sellingPrice', label: 'Selling Price', required: true, hint: 'MRP', aliases: ['mrp', 'sellingrate', 'saleprice', 'price'] },
  { key: 'quantity', label: 'Quantity', required: true, aliases: ['qty', 'stock', 'openingstock', 'closingstock', 'balance'] },

  { key: 'freeQuantity', label: 'Free Quantity', hint: 'as printed, e.g. "10+1"', aliases: ['free', 'bonus', 'scheme', 'freeqty'] },
  { key: 'supplierName', label: 'Supplier', aliases: ['supplier', 'party', 'distributor', 'vendor'] },
  { key: 'rackLocation', label: 'Rack Location', aliases: ['rack', 'location', 'shelf', 'bin'] },
];
