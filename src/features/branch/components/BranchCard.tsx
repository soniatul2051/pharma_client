import React from 'react';
import { MapPin } from 'lucide-react';
import type { Branch } from '@/shared/types';

const getInitials = (name = '') =>
  name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'B';

interface Props {
  branch: Branch;
  isMain: boolean;
  isSelected: boolean;
  onSelect: () => void;
}

/** Mirrors the reference app's BranchTable card list — a clickable identity
 *  card (logo/initials, name, Main/Active badges, city) instead of a plain
 *  data-grid row, since selecting one drives the detail panel alongside it. */
export const BranchCard: React.FC<Props> = ({ branch, isMain, isSelected, onSelect }) => {
  const location = [branch.address?.city, branch.address?.state].filter(Boolean).join(', ');

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left rounded-xl border p-3 transition-colors"
      style={{
        borderColor: isSelected ? 'var(--indigo-600)' : 'var(--border-soft)',
        background: isSelected ? 'var(--indigo-tint)' : 'var(--surface)',
        boxShadow: isSelected ? '0 0 0 3px var(--indigo-tint2)' : 'none',
      }}
    >
      <div className="flex items-start gap-2.5">
        {branch.logoUrl ? (
          <img src={branch.logoUrl} alt={branch.name} className="h-9 w-9 rounded-lg object-cover shrink-0 border" style={{ borderColor: 'var(--border-soft)' }} />
        ) : (
          <div
            className="h-9 w-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
            style={{ background: isSelected ? 'var(--indigo-600)' : 'var(--subtle)', color: isSelected ? '#fff' : 'var(--label)' }}
          >
            {getInitials(branch.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold" style={{ color: isSelected ? 'var(--indigo-600)' : 'var(--body)' }}>
            {branch.name}
          </p>
          <div className="flex items-center gap-1 mt-1 flex-wrap">
            {isMain && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--indigo-tint)', color: 'var(--indigo-600)' }}>
                Main
              </span>
            )}
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: branch.isActive ? 'rgba(16,185,129,0.12)' : 'var(--subtle)', color: branch.isActive ? '#059669' : 'var(--faint)' }}
            >
              {branch.isActive ? 'Active' : 'Inactive'}
            </span>
            {location && (
              <span className="flex items-center gap-0.5 text-[10px]" style={{ color: 'var(--faint)' }}>
                <MapPin className="h-2.5 w-2.5" /> {location}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
};

export default BranchCard;
