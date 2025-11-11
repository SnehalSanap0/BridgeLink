import React, { useState, useRef } from 'react';
import { Upload, FileText, Check, AlertCircle, Download } from 'lucide-react';

interface CSVUploadProps {
  onUploadSuccess: (csvData: ParsedCSVData) => void;
  onUploadError: (error: string) => void;
  isUploading: boolean;
}

interface ParsedCSVData {
  fileName: string;
  uploadedAt: Date;
  cloudinaryUrl: string;
  students: StudentRecord[];
  totalRecords: number;
}

interface StudentRecord {
  name: string;
  batchYear: number;
  branch: string;
  rollNumber?: string;
  email?: string;
}

const CSVUpload: React.FC<CSVUploadProps> = ({ 
  onUploadSuccess, 
  onUploadError, 
  isUploading 
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setUploadStatus('error');
      setUploadMessage('Please upload a CSV file only');
      onUploadError('Invalid file type. Please upload a CSV file.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadStatus('error');
      setUploadMessage('File size too large (max 5MB)');
      onUploadError('File size exceeds 5MB limit');
      return;
    }

    setUploadStatus('uploading');
    setUploadMessage('Parsing and uploading CSV...');

    try {
      // Parse CSV first
      const csvText = await file.text();
      const parsedData = parseCSV(csvText);
      
      if (parsedData.students.length === 0) {
        throw new Error('No valid student records found in CSV');
      }

      // Upload to Cloudinary
      const cloudinaryUrl = await uploadToCloudinary(file);

      const csvData: ParsedCSVData = {
        fileName: file.name,
        uploadedAt: new Date(),
        cloudinaryUrl,
        students: parsedData.students,
        totalRecords: parsedData.students.length
      };

      setUploadStatus('success');
      setUploadMessage(`Successfully uploaded ${parsedData.students.length} student records`);
      onUploadSuccess(csvData);

    } catch (error) {
      console.error('CSV upload error:', error);
      setUploadStatus('error');
      setUploadMessage(error instanceof Error ? error.message : 'Upload failed');
      onUploadError(error instanceof Error ? error.message : 'Upload failed');
    }
  };

  const parseCSV = (csvText: string): { students: StudentRecord[] } => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error('CSV must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const students: StudentRecord[] = [];

    // Expected headers: name, batch_year, branch, roll_number (optional), email (optional)
    const nameIndex = headers.findIndex(h => h.includes('name'));
    const batchIndex = headers.findIndex(h => h.includes('batch') || h.includes('year'));
    const branchIndex = headers.findIndex(h => h.includes('branch') || h.includes('department'));
    const rollIndex = headers.findIndex(h => h.includes('roll') || h.includes('id'));
    const emailIndex = headers.findIndex(h => h.includes('email'));

    if (nameIndex === -1 || batchIndex === -1 || branchIndex === -1) {
      throw new Error('CSV must contain Name, Batch Year, and Branch columns');
    }

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      
      if (values.length < 3) continue; // Skip incomplete rows

      const name = values[nameIndex]?.trim();
      const batchYear = parseInt(values[batchIndex]?.trim());
      const branch = values[branchIndex]?.trim();

      if (!name || !batchYear || !branch) continue; // Skip invalid rows

      students.push({
        name,
        batchYear,
        branch,
        rollNumber: rollIndex !== -1 ? values[rollIndex]?.trim() : undefined,
        email: emailIndex !== -1 ? values[emailIndex]?.trim() : undefined
      });
    }

    return { students };
  };

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'bridgelink_csv');
    formData.append('resource_type', 'raw'); // For non-image files
    formData.append('folder', 'bridgelink/csv-uploads');

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/raw/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Cloudinary upload error:', errorData);
      throw new Error(`Failed to upload file to Cloudinary: ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.secure_url;
  };

  const downloadSampleCSV = () => {
    const sampleData = `Name,Batch Year,Branch,Roll Number,Email
John Doe,2024,Computer Science,CS001,john.doe@example.com
Jane Smith,2023,Information Technology,IT002,jane.smith@example.com
Mike Johnson,2024,Electronics,EC003,mike.johnson@example.com`;

    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'sample_student_data.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive
            ? 'border-blue-400 bg-blue-50/5'
            : uploadStatus === 'success'
            ? 'border-green-400 bg-green-50/5'
            : uploadStatus === 'error'
            ? 'border-red-400 bg-red-50/5'
            : 'border-gray-600 hover:border-gray-500'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isUploading}
        />

        <div className="space-y-4">
          {uploadStatus === 'uploading' ? (
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          ) : uploadStatus === 'success' ? (
            <Check className="w-12 h-12 text-green-400 mx-auto" />
          ) : uploadStatus === 'error' ? (
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
          ) : (
            <Upload className="w-12 h-12 text-gray-400 mx-auto" />
          )}

          <div>
            <h3 className="text-lg font-medium text-white mb-2">
              {uploadStatus === 'uploading' ? 'Uploading CSV...' : 'Upload Student Data CSV'}
            </h3>
            <p className="text-gray-400 text-sm">
              {uploadMessage || 'Drag and drop your CSV file here, or click to browse'}
            </p>
          </div>

          {uploadStatus === 'idle' && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Choose CSV File
            </button>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-gray-800/50 rounded-lg p-4 space-y-3">
        <h4 className="text-white font-medium flex items-center">
          <AlertCircle className="w-4 h-4 mr-2 text-blue-400" />
          CSV Format Requirements
        </h4>
        <ul className="text-gray-300 text-sm space-y-1 ml-6">
          <li>• Required columns: <strong>Name</strong>, <strong>Batch Year</strong>, <strong>Branch</strong></li>
          <li>• Optional columns: Roll Number, Email</li>
          <li>• First row must contain column headers</li>
          <li>• Maximum file size: 5MB</li>
          <li>• File format: .csv only</li>
        </ul>
        
        <button
          onClick={downloadSampleCSV}
          className="text-blue-400 hover:text-blue-300 text-sm font-medium flex items-center mt-2"
        >
          <Download className="w-4 h-4 mr-1" />
          Download Sample CSV
        </button>
      </div>

      {/* Reset Button */}
      {(uploadStatus === 'success' || uploadStatus === 'error') && (
        <button
          onClick={() => {
            setUploadStatus('idle');
            setUploadMessage('');
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          }}
          className="w-full bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Upload Another CSV
        </button>
      )}
    </div>
  );
};

export default CSVUpload;
export type { ParsedCSVData, StudentRecord };
