import React from 'react';
import { Search } from 'lucide-react';

export const SearchInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, placeholder = 'Search...', className = '' }) => (
  <div className={`flex-1 w-full flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm ${className}`}>
    <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="bg-transparent border-none outline-none focus:ring-0 text-slate-700 w-full placeholder-slate-400"
    />
  </div>
);

export default SearchInput;
