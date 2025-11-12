import React, { useState } from 'react';

interface FileUploadProps {
  onFileRead: (content: string) => void;
  label?: string;
  accept?: string;
  className?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileRead,
  label = 'Upload CSV Data',
  accept = '.csv',
  className = '',
}) => {
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        if (typeof content === 'string') {
          onFileRead(content);
        } else {
          setError('Failed to read file content as text.');
        }
      };
      reader.onerror = () => {
        setError('Error reading file.');
      };
      reader.readAsText(file);
    } else {
      setFileName('');
      onFileRead(''); // Clear content if no file selected
    }
  };

  return (
    <div className={`mb-4 ${className}`}>
      <label htmlFor="file-upload" className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
        <div className="space-y-1 text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-4V24m-4 4l.879-.879m0 0a4 4 0 015.657 0L40 32v4m-4 4H12c-2.21 0-4-1.79-4-4v-8l11.172-11.172a4 4 0 015.656 0L28 28m0 0l4 4m4-4V24"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="flex text-sm text-gray-600">
            <label
              htmlFor="file-upload"
              className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
            >
              <span>Upload a file</span>
              <input
                id="file-upload"
                name="file-upload"
                type="file"
                className="sr-only"
                onChange={handleFileChange}
                accept={accept}
              />
            </label>
            <p className="pl-1">or drag and drop</p>
          </div>
          {fileName && <p className="text-xs text-gray-500 mt-1">File selected: {fileName}</p>}
          <p className="text-xs text-gray-500">
            {accept.split(',').map((ext) => ext.toUpperCase()).join(', ')} up to 10MB
          </p>
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
