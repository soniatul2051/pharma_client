import type { TargetField } from '@/shared/components/ExcelMapper';

/**
 * Target fields for the doctor importer. Keys are the canonical names
 * handleDoctorImport reads in the worker; labels match the server's import
 * template and export headers, so an exported file auto-maps end to end.
 */
export const DOCTOR_IMPORT_FIELDS: TargetField[] = [
  { key: 'name', label: 'Name', required: true, aliases: ['doctorname', 'drname', 'physician', 'prescriber'] },
  { key: 'registrationNo', label: 'Registration No', hint: 'used to match existing doctors', aliases: ['registrationnumber', 'regno', 'mcinumber', 'mcino', 'licenseno', 'councilno'] },
  { key: 'specialty', label: 'Specialty', aliases: ['speciality', 'department', 'field'] },
  { key: 'hospitalAffiliation', label: 'Hospital Affiliation', aliases: ['hospital', 'clinic', 'affiliation', 'hospitalname'] },
  { key: 'phone', label: 'Phone', aliases: ['mobile', 'contact', 'contactno', 'phoneno', 'mobileno'] },
  { key: 'isActive', label: 'Active', hint: 'yes / no', aliases: ['status', 'enabled'] },
];
