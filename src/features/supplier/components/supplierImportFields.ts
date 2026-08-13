import type { TargetField } from '@/shared/components/ExcelMapper';

/**
 * Target fields for the supplier importer. Keys are the canonical names
 * handleSupplierImport reads in the worker; labels match the server's import
 * template and export headers, so a file exported from Suppliers auto-maps end
 * to end and "export → edit → re-upload" works as bulk edit.
 *
 * `aliases` are pre-normalised (lowercase, alphanumerics only) extra header
 * spellings, aimed at distributor lists exported from Marg/Tally and similar.
 */
export const SUPPLIER_IMPORT_FIELDS: TargetField[] = [
  { key: 'name', label: 'Name', required: true, aliases: ['suppliername', 'partyname', 'party', 'vendorname', 'vendor', 'distributor', 'company'] },

  { key: 'brandName', label: 'Brand Name', aliases: ['brand', 'tradename'] },
  { key: 'supplierType', label: 'Supplier Type', hint: 'manufacturer / wholesaler / distributor / stockist / importer', aliases: ['type', 'vendortype', 'partytype'] },

  { key: 'phone', label: 'Phone', hint: 'used to match existing suppliers', aliases: ['mobile', 'contact', 'contactno', 'phoneno', 'mobileno'] },
  { key: 'alternateNumber', label: 'Alternate Number', aliases: ['altphone', 'alternatephone', 'secondaryphone'] },
  { key: 'email', label: 'Email', aliases: ['emailaddress', 'emailid', 'mail'] },
  { key: 'website', label: 'Website', aliases: ['url', 'site'] },

  { key: 'gstin', label: 'GSTIN', aliases: ['gst', 'gstno', 'gstnumber'] },
  { key: 'panNumber', label: 'PAN Number', aliases: ['pan', 'panno'] },

  { key: 'addressLine', label: 'Address', aliases: ['addressline', 'street', 'addressline1'] },
  { key: 'city', label: 'City', aliases: ['town'] },
  { key: 'state', label: 'State' },
  { key: 'pinCode', label: 'PIN Code', aliases: ['pincode', 'pin', 'zip', 'zipcode', 'postalcode'] },

  { key: 'paymentTermsDays', label: 'Payment Terms Days', hint: 'defaults to 30', aliases: ['creditdays', 'paymentterms', 'credit', 'terms'] },
  { key: 'ratingScore', label: 'Rating Score', hint: '0-5', aliases: ['rating', 'score'] },
  { key: 'payableBalance', label: 'Payable Balance', hint: 'opening balance', aliases: ['payable', 'openingbalance', 'balance', 'outstanding'] },
  { key: 'status', label: 'Status', hint: 'active / inactive / blacklisted', aliases: [] },
  { key: 'notes', label: 'Notes', aliases: ['remarks', 'comment', 'comments'] },
  { key: 'isActive', label: 'Active', hint: 'yes / no', aliases: ['enabled'] },
];
