import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DataSet, ProblemCategory, GeneratedChart, ChartKind, RechartData, ReportContent } from '../types';
import DataTable from './DataTable';
import ChartComponent from './ChartComponent';
import Button from './Button';
import ReportGenerator from './ReportGenerator';
import LoadingSpinner from './LoadingSpinner';
import { geminiService } from '../services/geminiService';
import { DEFAULT_SYNTHETIC_DATA_ROWS } from '../constants';
import FileUpload from './FileUpload';
import TextArea from './TextArea';

interface EDATabProps {
  dataset: DataSet | null;
  problemCategory: ProblemCategory | null;
  setDataset: (data: DataSet) => void;
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  edaReport: ReportContent | null;
  setEDAReport: (report: ReportContent) => void;
}

const EDATab: React.FC<EDATabProps> = ({
  dataset,
  problemCategory,
  setDataset,
  isLoading,
  setLoading,
  setError,
  edaReport,
  setEDAReport,
}) => {
  const [syntheticDataPrompt, setSyntheticDataPrompt] = useState<string>('');
  const [chartsToDisplay, setChartsToDisplay] = useState<GeneratedChart[]>([]);
  const [isGeneratingSyntheticData, setIsGeneratingSyntheticData] = useState<boolean>(false);

  // Parse CSV content and update dataset state
  const handleFileUpload = useCallback((content: string) => {
    try {
      const lines = content.trim().split('\n');
      if (lines.length === 0) {
        setError('Uploaded file is empty.');
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim());
      const rows = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        const row: { [key: string]: string | number } = {};
        headers.forEach((header, index) => {
          const numValue = Number(values[index]);
          row[header] = isNaN(numValue) ? values[index] : numValue;
        });
        return row;
      });
      setDataset({ headers, rows, csv: content });
      setError(null);
    } catch (e) {
      setError('Failed to parse CSV file. Please ensure it is correctly formatted.');
      console.error(e);
    }
  }, [setDataset, setError]);

  // Generate synthetic data based on the problem category's schema
  const handleGenerateSyntheticData = useCallback(async () => {
    if (!problemCategory || problemCategory.syntheticDataSchema.columns.length === 0) {
      setError('Cannot generate synthetic data: problem category or schema is missing.');
      return;
    }

    setIsGeneratingSyntheticData(true);
    setError(null);
    try {
      const generatedData = await geminiService.generateSyntheticData(
        problemCategory.syntheticDataSchema,
        DEFAULT_SYNTHETIC_DATA_ROWS
      );
      setDataset(generatedData);
    } catch (e) {
      setError(`Failed to generate synthetic data: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setIsGeneratingSyntheticData(false);
    }
  }, [problemCategory, setDataset, setError]);

  // Process EDA suggestions from problemCategory
  useEffect(() => {
    if (dataset && problemCategory && problemCategory.edaSuggestions) {
      setChartsToDisplay(problemCategory.edaSuggestions);
    } else {
      setChartsToDisplay([]);
    }
  }, [dataset, problemCategory]);

  // Prepare data for Recharts based on chart configuration
  const getChartData = useCallback((chartConfig: GeneratedChart, data: DataSet): RechartData[] => {
    if (!data || data.rows.length === 0) return [];

    switch (chartConfig.kind) {
      case ChartKind.BAR:
      case ChartKind.LINE:
      case ChartKind.SCATTER:
        if (chartConfig.dataKey.length === 1) { // Simple value chart (e.g., histogram-like bar chart)
            // Group by the single data key and count occurrences or sum values if numeric
            const counts = data.rows.reduce((acc: { [key: string]: number }, row) => {
                const key = String(row[chartConfig.dataKey[0]]);
                if (key) {
                    acc[key] = (acc[key] || 0) + 1;
                }
                return acc;
            }, {});
            return Object.entries(counts).map(([name, value]) => ({ name, [chartConfig.dataKey[0]]: value }));
        } else if (chartConfig.dataKey.length >= 2) {
            // Assume first dataKey is category/x-axis, rest are values
            return data.rows.map(row => {
                const chartRow: RechartData = {
                    name: String(row[chartConfig.dataKey[0]]) // Use first dataKey for name/x-axis
                };
                chartConfig.dataKey.forEach(key => {
                    chartRow[key] = Number(row[key]);
                });
                return chartRow;
            });
        }
        return [];
      case ChartKind.HISTOGRAM: // For histogram, we just take the single dataKey and prepare for a bar chart representation
        if (chartConfig.dataKey.length === 1) {
            const values = data.rows.map(row => Number(row[chartConfig.dataKey[0]])).filter(v => !isNaN(v));
            if (values.length === 0) return [];

            const min = Math.min(...values);
            const max = Math.max(...values);
            const numBins = 10; // Fixed number of bins for simplicity
            const binSize = (max - min) / numBins;

            const bins = Array(numBins).fill(0);
            values.forEach(value => {
                let binIndex = Math.floor((value - min) / binSize);
                if (binIndex >= numBins) binIndex = numBins - 1; // Handle max value edge case
                bins[binIndex]++;
            });

            return bins.map((count, index) => ({
                name: `${(min + index * binSize).toFixed(1)}-${(min + (index + 1) * binSize).toFixed(1)}`,
                [chartConfig.dataKey[0]]: count,
            }));
        }
        return [];
      default:
        return [];
    }
  }, []);

  // Generate EDA Report
  const handleGenerateReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const reportData = {
        problemCategory: problemCategory,
        datasetSummary: {
          headers: dataset?.headers,
          numRows: dataset?.rows.length,
          firstRows: dataset?.rows.slice(0, 5),
        },
        edaChartsDisplayed: chartsToDisplay.map(chart => ({
          title: chart.title,
          description: chart.description,
          kind: chart.kind,
          dataKeys: chart.dataKey,
        })),
      };
      const report = await geminiService.generateReportContent('EDA', reportData);
      setEDAReport(report);
    } catch (e) {
      setError(`Failed to generate EDA report: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [dataset, problemCategory, chartsToDisplay, setEDAReport, setLoading, setError]);

  useEffect(() => {
    if (problemCategory && problemCategory.syntheticDataSchema.description) {
      setSyntheticDataPrompt(problemCategory.syntheticDataSchema.description);
    }
  }, [problemCategory]);


  return (
    <div className="p-4 sm:p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-6">Exploratory Data Analysis (EDA)</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Data Source</h3>
            <FileUpload
              label="Upload your own CSV data"
              onFileRead={handleFileUpload}
              className="mb-4"
            />
            <div className="flex items-center justify-between my-4">
              <span className="text-gray-600">OR</span>
            </div>
            {problemCategory && problemCategory.syntheticDataSchema.columns.length > 0 && (
              <div className="mb-4">
                <TextArea
                  id="synthetic-data-prompt"
                  label="Synthetic Data Description (from usecase analysis)"
                  value={syntheticDataPrompt}
                  onChange={(e) => setSyntheticDataPrompt(e.target.value)}
                  rows={3}
                  readOnly
                />
                <Button
                  onClick={handleGenerateSyntheticData}
                  disabled={isGeneratingSyntheticData || isLoading}
                  fullWidth
                >
                  {isGeneratingSyntheticData ? 'Generating Data...' : 'Generate Synthetic Data'}
                </Button>
                {isGeneratingSyntheticData && <LoadingSpinner />}
              </div>
            )}
            {(!problemCategory || problemCategory.syntheticDataSchema.columns.length === 0) && (
                 <p className="text-sm text-gray-500 mt-2">Analyze your use case first to enable synthetic data generation.</p>
            )}
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Problem Overview</h3>
            <p className="mb-2">
              <span className="font-medium">Problem Type:</span>{' '}
              <span className="text-indigo-600 font-semibold">{problemCategory?.problemType || 'Not analyzed yet'}</span>
            </p>
            <p className="mb-2">
              <span className="font-medium">Suggested Models:</span>{' '}
              {problemCategory?.suggestedModels.join(', ') || 'N/A'}
            </p>
            <p className="mb-2">
              <span className="font-medium">Synthetic Data Schema:</span>{' '}
              {problemCategory?.syntheticDataSchema.description || 'N/A'}
            </p>
            {problemCategory?.syntheticDataSchema.columns.length ? (
              <ul className="list-disc list-inside text-sm text-gray-600">
                {problemCategory.syntheticDataSchema.columns.map((col, index) => (
                  <li key={index}>{col.name} ({col.type})</li>
                ))}
              </ul>
            ) : (
                <p className="text-sm text-gray-500">No schema defined.</p>
            )}
          </div>
        </div>


        <div className="bg-white shadow rounded-lg mb-8">
          <DataTable data={dataset} title="Loaded Data (First 10 Rows)" maxRows={10} />
        </div>

        {dataset && chartsToDisplay.length > 0 && (
          <div className="mb-8">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">Key Visualizations</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chartsToDisplay.map((chartConfig, index) => (
                <ChartComponent
                  key={index}
                  chartConfig={chartConfig}
                  data={getChartData(chartConfig, dataset)}
                />
              ))}
            </div>
          </div>
        )}

        {isLoading && <LoadingSpinner />}

        <div className="sticky bottom-0 bg-white p-4 sm:p-6 border-t border-gray-200 shadow-lg -mx-4 sm:-mx-6">
          <div className="max-w-7xl mx-auto flex justify-end">
            <Button onClick={handleGenerateReport} disabled={!dataset || isLoading}>
              {isLoading ? 'Generating Report...' : 'Generate EDA Report'}
            </Button>
          </div>
        </div>

        {edaReport && (
          <div className="mt-8">
            <ReportGenerator report={edaReport} fileName="eda_report" />
          </div>
        )}
      </div>
    </div>
  );
};

export default EDATab;