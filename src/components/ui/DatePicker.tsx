import React from "react";
import DatePicker from "react-datepicker";
import { Calendar, Clock } from "lucide-react";
import "react-datepicker/dist/react-datepicker.css";

interface CustomDatePickerProps {
  selected: Date | null;
  onChange: (date: Date | null) => void;
  placeholderText?: string;
  showTimeSelect?: boolean;
  dateFormat?: string;
  className?: string;
  error?: string;
}

const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  selected,
  onChange,
  placeholderText = "Select date",
  showTimeSelect = false,
  dateFormat = "yyyy-MM-dd",
  className = "",
  error,
}) => {
  return (
    <div className="relative">
      <DatePicker
        selected={selected}
        onChange={onChange}
        placeholderText={placeholderText}
        showTimeSelect={showTimeSelect}
        dateFormat={dateFormat}
        className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-gray-300 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 ${
          error ? "border-red-500" : "border-gray-600"
        } ${className}`}
        calendarClassName="dark-calendar"
        popperClassName="dark-calendar-popper"
        wrapperClassName="w-full"
      />
      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
        {showTimeSelect ? (
          <Clock className="w-4 h-4 text-gray-400" />
        ) : (
          <Calendar className="w-4 h-4 text-gray-400" />
        )}
      </div>
    </div>
  );
};

export default CustomDatePicker;
