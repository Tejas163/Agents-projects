import React from 'react';
import { ReportContent } from '../types';
import Button from './Button';

interface ReportGeneratorProps {
  report: ReportContent | null;
  fileName: string;
}

const ReportGenerator: React.FC<ReportGeneratorProps> = ({ report, fileName }) => {
  const downloadReport = () => {
    if (report && report.htmlContent) {
      const blob = new Blob([report.htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  if (!report) {
    return <p className="text-gray-600 p-4">No report generated yet.</p>;
  }

  return (
    <div className="bg-white shadow rounded-lg p-6 mb-6">
      <h3 className="text-2xl font-bold text-gray-800 mb-4">{report.title}</h3>
      <div
        className="prose max-w-none text-gray-700 leading-relaxed mb-6 border p-4 rounded-md bg-gray-50 overflow-auto max-h-96"
        dangerouslySetInnerHTML={{ __html: report.htmlContent }}
      ></div>
      <Button onClick={downloadReport} variant="secondary">
        Download Report as HTML
      </Button>
    </div>
  );
};

export default ReportGenerator;
