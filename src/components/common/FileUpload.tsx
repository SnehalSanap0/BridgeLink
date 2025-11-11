import React, { useRef } from 'react';
import { Upload, FileText, X } from 'lucide-react';

interface FileUploadProps {
  onFileUpload: (url: string, publicId: string) => void;
  onFileRemove: () => void;
  uploadedFile?: {
    url: string;
    publicId: string;
    originalName?: string;
  } | null;
  accept?: string;
  maxFileSize?: number; // in MB
  disabled?: boolean;
  pdfOnly?: boolean; // New prop to restrict to PDF only
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileUpload,
  onFileRemove,
  uploadedFile,
  maxFileSize = 10,
  disabled = false,
  pdfOnly = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    if (fileInputRef.current && !disabled) {
      fileInputRef.current.click();
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      console.log('File selected:', file.name);
      
      // Validate file type if PDF-only mode is enabled
      if (pdfOnly && file.type !== 'application/pdf') {
        // Show error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg z-50';
        errorDiv.textContent = 'Please upload a PDF file only.';
        document.body.appendChild(errorDiv);
        
        // Remove error message after 3 seconds
        setTimeout(() => {
          document.body.removeChild(errorDiv);
        }, 3000);
        
        // Clear the input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      // Validate file size
      if (file.size > maxFileSize * 1024 * 1024) {
        // Show error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg z-50';
        errorDiv.textContent = `File size must be less than ${maxFileSize}MB.`;
        document.body.appendChild(errorDiv);
        
        // Remove error message after 3 seconds
        setTimeout(() => {
          document.body.removeChild(errorDiv);
        }, 3000);
        
        // Clear the input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      // Convert file to base64 for storage
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result as string;
        // Store as data URL which can be accessed later
        onFileUpload(base64String, `local_${Date.now()}_${file.name}`);
        
        // Show success message for PDF uploads
        if (pdfOnly) {
          const successDiv = document.createElement('div');
          successDiv.className = 'fixed top-4 right-4 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg z-50';
          successDiv.textContent = 'PDF resume uploaded successfully!';
          document.body.appendChild(successDiv);
          
          // Remove success message after 3 seconds
          setTimeout(() => {
            if (document.body.contains(successDiv)) {
              document.body.removeChild(successDiv);
            }
          }, 3000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const getFileIcon = (url: string) => {
    if (url.includes('.pdf') || url.includes('application/pdf')) {
      return <FileText className="w-6 h-6 text-gray-400" />;
    }
    return <FileText className="w-6 h-6 text-gray-400" />;
  };

  const getFileName = (url: string, originalName?: string) => {
    if (originalName) return originalName;
    if (url.startsWith('data:')) {
      return 'Uploaded Resume';
    }
    const urlParts = url.split('/');
    const fileName = urlParts[urlParts.length - 1];
    return fileName.split('.')[0];
  };

  return (
    <div className="w-full">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={pdfOnly ? ".pdf" : ".pdf,.doc,.docx,.jpg,.jpeg,.png"}
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />
      
      {!uploadedFile ? (
        <div
          onClick={handleUploadClick}
          className={`
            border-2 border-dashed border-gray-600 rounded-lg p-6 text-center cursor-pointer
            transition-colors hover:border-gray-500 hover:bg-gray-800/50
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-300 mb-2">
            Click to upload your resume
          </p>
          <p className="text-gray-500 text-sm">
            {pdfOnly ? `PDF files only (max ${maxFileSize}MB)` : `PDF, DOC, DOCX, or image files (max ${maxFileSize}MB)`}
            <span className="block text-green-400 text-xs mt-1">
              ✓ Files stored securely in database
            </span>
          </p>
        </div>
      ) : (
        <div className="border border-gray-600 rounded-lg p-4 bg-gray-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getFileIcon(uploadedFile.url)}
              <div>
                <p className="text-white font-medium">
                  {getFileName(uploadedFile.url, uploadedFile.originalName)}
                </p>
                <p className="text-gray-400 text-sm">Resume uploaded</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={onFileRemove}
                className="text-red-400 hover:text-red-300 p-1"
                disabled={disabled}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
