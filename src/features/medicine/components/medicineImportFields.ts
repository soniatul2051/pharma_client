import type { TargetField } from '@/shared/components/ExcelMapper';

/**
 * Target fields for the medicine importer. Keys are the canonical names
 * handleMedicineImport reads in the worker; labels match the server's import
 * template and export headers, so a file exported from Medicines auto-maps
 * end to end and "export → edit → re-upload" works as bulk edit.
 *
 * `aliases` are pre-normalised (lowercase, alphanumerics only) extra header
 * spellings, aimed at exports from Marg/Tally and similar.
 */
export const MEDICINE_IMPORT_FIELDS: TargetField[] = [
  { key: 'name', label: 'Name', required: true, aliases: ['medicinename', 'productname', 'itemname', 'product', 'item', 'drugname', 'description'] },

  { key: 'genericName', label: 'Generic Name', aliases: ['generic', 'salt', 'saltname', 'composition', 'molecule'] },
  { key: 'manufacturer', label: 'Manufacturer', aliases: ['company', 'companyname', 'mfg', 'mfr', 'brand', 'manufacturername'] },
  { key: 'category', label: 'Category', aliases: ['group', 'itemgroup', 'categoryname', 'segment'] },
  { key: 'unit', label: 'Unit', hint: 'strip / bottle / vial', aliases: ['uom', 'packing', 'pack', 'unitofmeasure'] },

  { key: 'hsnCode', label: 'HSN Code', aliases: ['hsn', 'hsnsac', 'hsnno'] },
  { key: 'gstPercent', label: 'GST Percent', hint: 'defaults to 12', aliases: ['gst', 'gstrate', 'gstpercentage', 'tax', 'taxpercent'] },
  { key: 'scheduleType', label: 'Schedule Type', hint: 'OTC / H / H1 / X / NARCOTIC', aliases: ['schedule', 'drugschedule'] },
  { key: 'barcode', label: 'Barcode', hint: 'used to match existing medicines', aliases: ['ean', 'upc', 'barcodeno'] },
  { key: 'rackLocation', label: 'Rack Location', aliases: ['rack', 'location', 'shelf', 'bin'] },

  { key: 'isColdChain', label: 'Cold Chain', hint: 'yes / no', aliases: ['coldchain', 'refrigerated'] },
  { key: 'coldChainMinTemp', label: 'Min Temp', hint: '°C', aliases: ['mintemp', 'mintemperature'] },
  { key: 'coldChainMaxTemp', label: 'Max Temp', hint: '°C', aliases: ['maxtemp', 'maxtemperature'] },

  { key: 'lowStockThreshold', label: 'Low Stock Threshold', aliases: ['lowstock', 'reorderlevel', 'minstock', 'minimumstock'] },
  { key: 'expiryAlertDays', label: 'Expiry Alert Days', aliases: ['expiryalert', 'expirydays'] },
  { key: 'wholesalePrice', label: 'Wholesale Price', aliases: ['wholesalerate', 'bulkprice'] },
  { key: 'wholesaleMinQty', label: 'Wholesale Min Qty', aliases: ['wholesaleqty', 'bulkqty', 'minqty'] },
  { key: 'isActive', label: 'Active', hint: 'yes / no', aliases: ['status', 'enabled'] },
];
