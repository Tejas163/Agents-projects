import React from 'react';
import { DataSet, DataRow } from '../types';

interface DataTableProps {
  data: DataSet | null;
  maxRows?: number; // Optional: Maximum number of rows to display
  title?: string;
  className?: string;
}

const DataTable: React.FC<DataTableProps> = ({ data, maxRows, title, className = '' }) => {
  if (!data || data.rows.length === 0) {
    return <p className="text-gray-600 p-4">No data available to display.</p>;
  }

  const displayedRows = maxRows ? data.rows.slice(0, maxRows) : data.rows;

  return (
    <div className={`bg-white shadow overflow-hidden sm:rounded-lg ${className}`}>
      {title && (
        <div className="px-4 py-3 sm:px-6 border-b border-gray-200">
          <h3 className="text-lg leading-6 font-medium text-gray-900">{title}</h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {data.headers.map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {displayedRows.map((row: DataRow, rowIndex: number) => (
              <tr key={rowIndex}>
                {data.headers.map((header) => (
                  <td key={`${header}-${rowIndex}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {String(row[header])}
                  </td>
                ))}
              </tr>
            ))}
            {maxRows && data.rows.length > maxRows && (
              <tr>
                <td colSpan={data.headers.length} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center italic">
                  ... {data.rows.length - maxRows} more rows
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
