import React, { useState, useCallback } from 'react';
import { DataSet, ProblemCategory, PredictionResults, ReportContent, DataRow } from '../types';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';
import ReportGenerator from './ReportGenerator';
import TextArea from './TextArea';
import DataTable from './DataTable';
import { geminiService } from '../services/geminiService';

interface PredictionTabProps {
  dataset: DataSet | null;
  problemCategory: ProblemCategory | null;
  trainingModel: string; // The model selected during training
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  predictionReport: ReportContent | null;
  setPredictionReport: (report: ReportContent) => void;
  predictionResults: PredictionResults | null;
  setPredictionResults: (results: PredictionResults) => void;
  newPredictionData: string;
  setNewPredictionData: (data: string) => void;
}

const PredictionTab: React.FC<PredictionTabProps> = ({
  dataset,
  problemCategory,
  trainingModel,
  isLoading,
  setLoading,
  setError,
  predictionReport,
  setPredictionReport,
  predictionResults,
  setPredictionResults,
  newPredictionData,
  setNewPredictionData,
}) => {

  const handleRunPrediction = useCallback(async () => {
    if (!dataset || dataset.headers.length === 0) {
      setError('Please load data in the EDA tab first.');
      return;
    }
    if (!problemCategory) {
        setError('Please analyze your use case first.');
        return;
    }
    if (!newPredictionData.trim()) {
        setError('Please enter new data for prediction.');
        return;
    }

    setLoading(true);
    setError(null);
    try {
      const results = await geminiService.simulatePrediction(
        trainingModel,
        newPredictionData,
        problemCategory.problemType,
        dataset.headers // Pass original dataset headers for context
      );
      setPredictionResults(results);
    } catch (e) {
      setError(`Failed to simulate prediction: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [dataset, problemCategory, trainingModel, newPredictionData, setLoading, setError, setPredictionResults]);

  const handleGenerateReport = useCallback(async () => {
    if (!predictionResults) {
      setError('Please run prediction first to generate a report.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const reportData = {
        problemType: problemCategory?.problemType,
        modelUsedForPrediction: trainingModel,
        newDataInput: newPredictionData,
        predictionOutputs: predictionResults.predictions,
        predictionExplanation: predictionResults.explanation,
      };
      const report = await geminiService.generateReportContent('Prediction', reportData);
      setPredictionReport(report);
    } catch (e) {
      setError(`Failed to generate prediction report: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [predictionResults, problemCategory, trainingModel, newPredictionData, setPredictionReport, setLoading, setError]);

  // Transform prediction results into DataSet format for DataTable
  const predictionDataSet: DataSet | null = predictionResults
    ? {
        headers: predictionResults.predictions.length > 0
          ? Object.keys(predictionResults.predictions[0])
          : [],
        rows: predictionResults.predictions,
        csv: predictionResults.predictions.map(row => Object.values(row).join(',')).join('\n'), // Simplified CSV
      }
    : null;

  const getPredictionHeadersExample = (): string => {
    if (dataset && dataset.headers.length > 0) {
      // Exclude the last column which is usually the target for prediction input
      return dataset.headers.slice(0, dataset.headers.length - 1).join(',');
    }
    return 'feature_1,feature_2';
  };

  return (
    <div className="p-4 sm:p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-6">Prediction</h2>

        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Enter New Data for Prediction</h3>
          <TextArea
            id="new-prediction-data"
            label="New Data (CSV format, without target/prediction column)"
            rows={8}
            value={newPredictionData}
            onChange={(e) => setNewPredictionData(e.target.value)}
            placeholder={`e.g.,\n${getPredictionHeadersExample()}\n10,20\n15,25`}
            className="font-mono"
          />
          <p className="mt-2 text-sm text-gray-600">
            Enter new data rows in CSV format. Do not include the target or prediction column. The headers will be inferred from your original dataset.
          </p>
          <div className="mt-6">
            <Button
              onClick={handleRunPrediction}
              disabled={isLoading || !dataset || !problemCategory || !newPredictionData.trim()}
              fullWidth
            >
              {isLoading ? 'Running Prediction...' : 'Run Prediction'}
            </Button>
            {isLoading && <LoadingSpinner />}
          </div>
        </div>

        {predictionResults && (
          <div className="bg-white shadow rounded-lg p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Prediction Results</h3>
            <p className="text-gray-700 mb-4">{predictionResults.explanation}</p>
            {predictionDataSet && <DataTable data={predictionDataSet} title="Predicted Values" />}
            {/* Optional: Render charts related to predictions */}
          </div>
        )}

        <div className="sticky bottom-0 bg-white p-4 sm:p-6 border-t border-gray-200 shadow-lg -mx-4 sm:-mx-6">
          <div className="max-w-7xl mx-auto flex justify-end">
            <Button onClick={handleGenerateReport} disabled={!predictionResults || isLoading}>
              {isLoading ? 'Generating Report...' : 'Generate Prediction Report'}
            </Button>
          </div>
        </div>

        {predictionReport && (
          <div className="mt-8">
            <ReportGenerator report={predictionReport} fileName="prediction_report" />
          </div>
        )}
      </div>
    </div>
  );
};

export default PredictionTab;
