import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Doctor } from '@/shared/types';
import * as doctorApi from '../api/doctor.api';
import type { CreateDoctorInput } from '../api/doctor.api';

const emptyForm: CreateDoctorInput = { name: '', registrationNo: '', specialty: '', hospitalAffiliation: '', phone: '' };

export const DoctorFormDrawer: React.FC<{ doctor?: Doctor | null; onClose: () => void; onSaved: () => void }> = ({ doctor, onClose, onSaved }) => {
  const [form, setForm] = useState<CreateDoctorInput>(
    doctor
      ? { name: doctor.name, registrationNo: doctor.registrationNo ?? '', specialty: doctor.specialty ?? '', hospitalAffiliation: doctor.hospitalAffiliation ?? '', phone: doctor.phone ?? '' }
      : emptyForm,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof CreateDoctorInput>(key: K, value: CreateDoctorInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (doctor) {
        await doctorApi.updateDoctor(doctor._id, form);
        toast.success('Doctor updated');
      } else {
        await doctorApi.createDoctor(form);
        toast.success('Doctor added');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save doctor.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={doctor ? 'Edit Doctor' : 'Add Doctor'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{doctor ? 'Save Changes' : 'Add Doctor'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Doctor Name" required>
          <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. Anjali Rao" />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Registration No"><Input value={form.registrationNo} onChange={(e) => set('registrationNo', e.target.value)} /></FormField>
          <FormField label="Specialty"><Input value={form.specialty} onChange={(e) => set('specialty', e.target.value)} placeholder="General Physician" /></FormField>
        </div>
        <FormField label="Hospital Affiliation"><Input value={form.hospitalAffiliation} onChange={(e) => set('hospitalAffiliation', e.target.value)} /></FormField>
        <FormField label="Phone"><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} /></FormField>
      </form>
    </Drawer>
  );
};

export default DoctorFormDrawer;
