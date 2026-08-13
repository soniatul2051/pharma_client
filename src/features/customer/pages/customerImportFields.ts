import type { TargetField } from '@/shared/components/ExcelMapper';

/**
 * Target fields for the customer importer. Keys are the canonical names
 * handleCustomerImport reads in the worker; `aliases` are pre-normalised
 * (lowercase, alphanumerics only) extra header spellings for auto-matching.
 */
export const CUSTOMER_IMPORT_FIELDS: TargetField[] = [
  { key: 'name', label: 'Name', required: true, aliases: ['customername', 'fullname', 'party'] },
  { key: 'phone', label: 'Phone', required: true, aliases: ['mobile', 'customerphone', 'contact', 'contactno', 'phoneno', 'mobileno'] },

  { key: 'email', label: 'Email', aliases: ['emailaddress', 'emailid', 'mail'] },
  { key: 'altPhone', label: 'Alt Phone', aliases: ['alternatephone', 'alternatenumber', 'secondaryphone'] },
  { key: 'whatsappNumber', label: 'WhatsApp', aliases: ['whatsapp', 'whatsappno'] },

  { key: 'addressLine', label: 'Address', aliases: ['addressline', 'street', 'addressline1'] },
  { key: 'city', label: 'City', aliases: ['town'] },
  { key: 'state', label: 'State' },
  { key: 'stateCode', label: 'State Code', aliases: ['gststatecode'] },
  { key: 'pinCode', label: 'PIN Code', aliases: ['pincode', 'pin', 'zip', 'zipcode', 'postalcode'] },

  { key: 'gender', label: 'Gender', hint: 'male / female / other', aliases: ['sex'] },
  { key: 'dob', label: 'Date of Birth', aliases: ['dob', 'birthdate', 'birthday'] },
  { key: 'anniversaryDate', label: 'Anniversary', aliases: ['anniversary'] },
  { key: 'occupation', label: 'Occupation', aliases: ['profession'] },

  { key: 'outstandingDue', label: 'Outstanding Due', hint: 'opening balance', aliases: ['outstanding', 'due', 'balance', 'openingbalance'] },
  { key: 'creditLimit', label: 'Credit Limit', aliases: ['credit'] },
  { key: 'loyaltyPoints', label: 'Loyalty Points', aliases: ['loyalty', 'points'] },
  { key: 'isWholesale', label: 'Wholesale', hint: 'yes / no', aliases: ['iswholesale'] },
  { key: 'gstNumber', label: 'GST Number', aliases: ['gstin', 'gst', 'gstno'] },
  { key: 'panNumber', label: 'PAN Number', aliases: ['pan', 'panno'] },

  { key: 'source', label: 'Source', hint: 'walk_in / referral / online', aliases: ['leadsource'] },
  { key: 'notes', label: 'Notes', aliases: ['remarks', 'comment', 'comments'] },
];
