import React, { useState, useEffect, useCallback } from 'react';
import { DataSet, ProblemCategory, TrainingConfig, TrainingResults, ReportContent } from '../types';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';
import ReportGenerator from './ReportGenerator';
import { geminiService } from '../services/geminiService';
import { DEFAULT_TRAIN_TEST_SPLIT } from '../constants';

interface TrainingTabProps {
  dataset: DataSet | null;
  problemCategory: ProblemCategory | null;
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  trainingReport: ReportContent | null;
  setTrainingReport: (report: ReportContent) => void;
  trainingResults: TrainingResults | null;
  setTrainingResults: (results: TrainingResults) => void;
}

const TrainingTab: React.FC<TrainingTabProps> = ({
  dataset,
  problemCategory,
  isLoading,
  setLoading,
  setError,
  trainingReport,
  setTrainingReport,
  trainingResults,
  setTrainingResults,
}) => {
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    trainTestSplit: DEFAULT_TRAIN_TEST_SPLIT,
    model: problemCategory?.suggestedModels[0] || 'Generic ML Model',
    hyperparameters: {},
  });

  useEffect(() => {
    // Update model suggestion when problemCategory changes
    if (problemCategory && problemCategory.suggestedModels.length > 0) {
      setTrainingConfig(prev => ({
        ...prev,
        model: problemCategory.suggestedModels[0],
      }));
    }
  }, [problemCategory]);

  const handleConfigChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setTrainingConfig(prev => ({
      ...prev,
      [name]: name === 'trainTestSplit' ? parseFloat(value) : value,
    }));
  };

  const handleHyperparameterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    try {
      // Attempt to parse as JSON for complex hyperparameters
      setTrainingConfig(prev => ({
        ...prev,
        hyperparameters: { ...prev.hyperparameters, [name]: JSON.parse(value) },
      }));
    } catch {
      // Fallback to plain string if not valid JSON
      setTrainingConfig(prev => ({
        ...prev,
        hyperparameters: { ...prev.hyperparameters, [name]: value },
      }));
    }
  };


  const handleRunTraining = useCallback(async () => {
    if (!dataset) {
      setError('Please load data in the EDA tab first.');
      return;
    }
    if (!problemCategory) {
        setError('Please analyze your use case first.');
        return;
    }

    setLoading(true);
    setError(null);
    try {
      const results = await geminiService.simulateTraining(dataset, trainingConfig, problemCategory.problemType);
      setTrainingResults(results);
    } catch (e) {
      setError(`Failed to simulate training: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [dataset, problemCategory, trainingConfig, setLoading, setError, setTrainingResults]);

  const handleGenerateReport = useCallback(async () => {
    if (!trainingResults) {
      setError('Please run training first to generate a report.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const reportData = {
        trainingConfiguration: trainingConfig,
        trainingMetrics: trainingResults.metrics,
        trainingExplanation: trainingResults.explanation,
        problemType: problemCategory?.problemType,
        modelUsed: trainingConfig.model,
      };
      const report = await geminiService.generateReportContent('Training', reportData);
      setTrainingReport(report);
    } catch (e) {
      setError(`Failed to generate training report: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [trainingResults, trainingConfig, problemCategory, setTrainingReport, setLoading, setError]);

  return (
    <div className="p-4 sm:p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-6">Training Configuration & Results</h2>

        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Training Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="train-test-split" className="block text-sm font-medium text-gray-700 mb-1">
                Train/Test Split Ratio
              </label>
              <input
                type="number"
                id="train-test-split"
                name="trainTestSplit"
                step="0.05"
                min="0.1"
                max="0.9"
                value={trainingConfig.trainTestSplit}
                onChange={handleConfigChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
              <p className="mt-2 text-sm text-gray-500">E.g., 0.8 means 80% for training, 20% for testing.</p>
            </div>
            <div>
              <label htmlFor="model-select" className="block text-sm font-medium text-gray-700 mb-1">
                Model to Run
              </label>
              <select
                id="model-select"
                name="model"
                value={trainingConfig.model}
                onChange={handleConfigChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 bg-white"
                disabled={!problemCategory || problemCategory.suggestedModels.length === 0}
              >
                {problemCategory?.suggestedModels.map((modelName) => (
                  <option key={modelName} value={modelName}>
                    {modelName}
                  </option>
                ))}
                {(!problemCategory || problemCategory.suggestedModels.length === 0) && (
                  <option value="Generic ML Model">Generic ML Model (Analyze use case first)</option>
                )}
              </select>
            </div>
          </div>
          <div className="mt-6">
            <label htmlFor="hyperparameters" className="block text-sm font-medium text-gray-700 mb-1">
              Hyperparameters (JSON/Key-Value)
            </label>
            <textarea
              id="hyperparameters"
              name="hyperparameters"
              rows={4}
              value={JSON.stringify(trainingConfig.hyperparameters, null, 2)}
              onChange={handleHyperparameterChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 font-mono"
              placeholder="{&quot;learning_rate&quot;: 0.01, &quot;epochs&quot;: 100}"
            />
            <p className="mt-2 text-sm text-gray-500">Enter as JSON or key-value pairs (e.g., `learning_rate: 0.01`).</p>
          </div>
          <div className="mt-6">
            <Button
              onClick={handleRunTraining}
              disabled={!dataset || !problemCategory || isLoading}
              fullWidth
            >
              {isLoading ? 'Running Training...' : 'Run Training'}
            </Button>
            {isLoading && <LoadingSpinner />}
          </div>
        </div>

        {trainingResults && (
          <div className="bg-white shadow rounded-lg p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Training Results</h3>
            <p className="text-gray-700 mb-4">{trainingResults.explanation}</p>
            <div className="border border-gray-200 rounded-md p-4 bg-gray-50">
              <h4 className="text-lg font-medium text-gray-800 mb-2">Metrics:</h4>
              <ul className="list-disc list-inside text-gray-700">
                {Object.entries(trainingResults.metrics).map(([key, value]) => (
                  <li key={key}>
                    <span className="font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>{' '}
                    {typeof value === 'number' ? value.toFixed(4) : String(value)}
                  </li>
                ))}
              </ul>
            </div>
            {/* You could render charts here if trainingResults.charts was populated */}
          </div>
        )}

        <div className="sticky bottom-0 bg-white p-4 sm:p-6 border-t border-gray-200 shadow-lg -mx-4 sm:-mx-6">
          <div className="max-w-7xl mx-auto flex justify-end">
            <Button onClick={handleGenerateReport} disabled={!trainingResults || isLoading}>
              {isLoading ? 'Generating Report...' : 'Generate Training Report'}
            </Button>
          </div>
        </div>

        {trainingReport && (
          <div className="mt-8">
            <ReportGenerator report={trainingReport} fileName="training_report" />
          </div>
        )}
      </div>
    </div>
  );
};

export default TrainingTab;
