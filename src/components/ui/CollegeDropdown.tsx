import React from 'react';
import { ChevronDown } from 'lucide-react';
import { colleges } from '../../data/colleges';

interface CollegeDropdownProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}

const CollegeDropdown: React.FC<CollegeDropdownProps> = ({
  value,
  onChange,
  required = false,
  className = ''
}) => {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={`input-field text-xl py-6 px-6 pr-16 appearance-none bg-black/60 border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 w-full ${className}`}
      >
        <option value="" className="bg-gray-900 text-gray-300">
          Select College
        </option>
        {colleges.map((college) => (
          <option 
            key={college.id} 
            value={college.id}
            className="bg-gray-900 text-white"
          >
            {college.name} ({college.shortName})
          </option>
        ))}
      </select>
      
      {/* Custom dropdown arrow */}
      <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none">
        <ChevronDown className="h-6 w-6 text-gray-400" />
      </div>
    </div>
  );
};

export default CollegeDropdown;
