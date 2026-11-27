import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Barcode from 'react-barcode';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, RefreshCw } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as businessApi from '@/features/business/api/business.api';
import type { Medicine } from '@/shared/types';
import * as medicineApi from '../api/medicine.api';
import { printBarcodeLabel, type LabelCodeType, type LabelPaperSize } from '../lib/printBarcodeLabel';

const CODE_TYPE_OPTIONS: { value: LabelCodeType; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'barcode', label: 'Barcode Only' },
  { value: 'qr', label: 'QR Code Only' },
];

const PAPER_SIZE_OPTIONS: { value: LabelPaperSize; label: string; hint: string }[] = [
  { value: 'a4', label: 'A4 Sheet', hint: 'Multiple labels per sheet, cut with scissors' },
  { value: 'thermal-40mm', label: '40mm Thermal', hint: '40mm label roll printer, one label per print' },
  { value: 'thermal-50mm', label: '50mm Thermal', hint: '50mm label roll printer, one label per print' },
  { value: 'thermal-58mm', label: '58mm Thermal', hint: '58mm label roll printer, one label per print' },
  { value: 'thermal-80mm', label: '80mm Thermal', hint: '80mm label roll printer, one label per print' },
  { value: 'custom', label: 'Custom Size', hint: 'Enter your own label width (and optional height) in mm' },
];

// '2' + prefix is the GS1 convention for in-store/internal-use codes that were
// never meant to be registered for public retail sale — safe for a pharmacy's
// own generic/repackaged items that didn't ship with a manufacturer barcode.
const generateInternalBarcode = () =>
  `2${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;

interface Props {
  medicine: Medicine;
  businessName: string;
  onClose: () => void;
  onSaved: () => void;
}

export const BarcodeLabelModal: React.FC<Props> = ({ medicine, businessName, onClose, onSaved }) => {
  const business = useSessionStore((s) => s.business);
  const setBusiness = useSessionStore((s) => s.setBusiness);
  const queryClient = useQueryClient();

  const [barcode, setBarcode] = useState(medicine.barcode ?? '');
  const [copies, setCopies] = useState(1);
  const [codeType, setCodeType] = useState<LabelCodeType>('both');
  const [paperSize, setPaperSize] = useState<LabelPaperSize>(business?.labelPaperSize ?? 'a4');
  const [customWidthMm, setCustomWidthMm] = useState(business?.labelCustomWidthMm ?? 50);
  const [customHeightMm, setCustomHeightMm] = useState<number | undefined>(business?.labelCustomHeightMm);
  const [rememberDefault, setRememberDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const saveDefaultSizeMutation = useMutation({
    mutationFn: () =>
      businessApi.updateBusiness(business!._id, {
        labelPaperSize: paperSize,
        labelCustomWidthMm: paperSize === 'custom' ? customWidthMm : undefined,
        labelCustomHeightMm: paperSize === 'custom' ? customHeightMm : undefined,
      }),
    onSuccess: (updated) => {
      setBusiness(updated);
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
    },
  });

  const dirty = barcode !== (medicine.barcode ?? '');

  const handleGenerate = () => setBarcode(generateInternalBarcode());

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      await medicineApi.updateMedicine(medicine._id, { barcode });
      toast.success('Barcode saved');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save this barcode.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    printBarcodeLabel({
      businessName,
      medicineName: medicine.name,
      unit: medicine.unit,
      barcode,
      copies,
      codeType,
      paperSize,
      customWidthMm: paperSize === 'custom' ? customWidthMm : undefined,
      customHeightMm: paperSize === 'custom' ? customHeightMm : undefined,
    });

    const sizeChanged =
      business &&
      (business.labelPaperSize !== paperSize ||
        (paperSize === 'custom' && (business.labelCustomWidthMm !== customWidthMm || business.labelCustomHeightMm !== customHeightMm)));
    if (rememberDefault && sizeChanged) saveDefaultSizeMutation.mutate();
  };

  return (
    <Modal
      title="Barcode / QR Label"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {dirty ? (
            <Button size="sm" onClick={handleSave} loading={saving} disabled={!barcode}>Save Barcode</Button>
          ) : (
            <Button size="sm" icon={Printer} onClick={handlePrint} disabled={!barcode}>Print Label{copies > 1 ? 's' : ''}</Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-500">
          {medicine.name} · {medicine.medicineId}
        </p>

        <FormField label="Barcode Value" hint="Scanned to look up this medicine at billing. Use the manufacturer's printed barcode if it has one, or generate an internal code.">
          <div className="flex gap-2">
            <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="8901234567890" className="flex-1" />
            <Button type="button" variant="secondary" size="sm" icon={RefreshCw} onClick={handleGenerate}>
              Generate
            </Button>
          </div>
        </FormField>

        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

        {barcode && !dirty && (
          <>
            <FormField label="Label Type">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CODE_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCodeType(opt.value)}
                    className="px-3 py-2 text-xs font-semibold rounded-xl border transition-colors"
                    style={{
                      background: codeType === opt.value ? 'var(--indigo-active)' : 'var(--surface)',
                      borderColor: codeType === opt.value ? 'var(--indigo-border)' : 'var(--border)',
                      color: codeType === opt.value ? 'var(--indigo-600)' : 'var(--label)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </FormField>

            <div className="flex items-center justify-center gap-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
              {codeType !== 'qr' && <Barcode value={barcode} height={40} width={1.4} fontSize={11} margin={4} />}
              {codeType !== 'barcode' && <QRCodeSVG value={barcode} size={64} />}
            </div>

            <FormField label="Paper Size" hint={PAPER_SIZE_OPTIONS.find((opt) => opt.value === paperSize)?.hint}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PAPER_SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPaperSize(opt.value)}
                    className="px-3 py-2 text-xs font-semibold rounded-xl border transition-colors"
                    style={{
                      background: paperSize === opt.value ? 'var(--indigo-active)' : 'var(--surface)',
                      borderColor: paperSize === opt.value ? 'var(--indigo-border)' : 'var(--border)',
                      color: paperSize === opt.value ? 'var(--indigo-600)' : 'var(--label)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </FormField>

            {paperSize === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Width (mm)">
                  <Input
                    type="number"
                    min={20}
                    max={210}
                    value={customWidthMm}
                    onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                    onBlur={(e) => setCustomWidthMm(Math.max(20, Number(e.target.value) || 20))}
                  />
                </FormField>
                <FormField label="Height (mm)" hint="Optional — leave blank to auto-advance the roll">
                  <Input
                    type="number"
                    min={10}
                    value={customHeightMm ?? ''}
                    onChange={(e) => setCustomHeightMm(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="auto"
                  />
                </FormField>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={rememberDefault} onChange={(e) => setRememberDefault(e.target.checked)} />
              Remember this paper size as the default for this business
            </label>

            <FormField label="Copies to Print">
              <Input
                type="number"
                min={1}
                max={50}
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Number(e.target.value)))}
              />
            </FormField>
          </>
        )}

        {barcode && dirty && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
            Save this barcode to this medicine before printing a label for it.
          </p>
        )}
      </div>
    </Modal>
  );
};

export default BarcodeLabelModal;
