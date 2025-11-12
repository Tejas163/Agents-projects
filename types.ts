import { ChartProps } from 'recharts';

// Enum for different problem types identified by the NLP model
export enum ProblemType {
  CLASSIFICATION = 'Classification',
  REGRESSION = 'Regression',
  NLP = 'Natural Language Processing',
  IMAGE_GENERATION = 'Image Generation',
  VIDEO_GENERATION = 'Video Generation',
  AUDIO_GENERATION = 'Audio Generation',
  UNKNOWN = 'Unknown',
}

// Enum for supported chart types
export enum ChartKind {
  BAR = 'BarChart',
  LINE = 'LineChart',
  SCATTER = 'ScatterChart',
  HISTOGRAM = 'Histogram', // Recharts doesn't have a direct histogram, will simulate with BarChart
}

// Interface for a generated chart configuration
export interface GeneratedChart {
  kind: ChartKind;
  dataKey: string[]; // Keys from the data object to be used in the chart
  xAxis?: string; // Data key for the x-axis
  yAxis?: string; // Data key for the y-axis
  title: string;
  description: string;
}

// Interface for the problem category returned by Gemini
export interface ProblemCategory {
  problemType: ProblemType;
  suggestedModels: string[];
  syntheticDataSchema: {
    columns: Array<{ name: string; type: 'number' | 'string' | 'boolean' | 'date' }>;
    description: string;
  };
  edaSuggestions: GeneratedChart[];
}

// Interface for a single row of data
export interface DataRow {
  [key: string]: string | number | boolean;
}

// Interface for overall data state
export interface DataSet {
  headers: string[];
  rows: DataRow[];
  csv: string;
}

// Interface for training configuration
export interface TrainingConfig {
  trainTestSplit: number;
  model: string;
  hyperparameters: { [key: string]: string | number | boolean };
}

// Interface for simulated training results
export interface TrainingResults {
  metrics: {
    accuracy?: number;
    precision?: number;
    recall?: number;
    f1Score?: number;
    mae?: number; // Mean Absolute Error
    mse?: number; // Mean Squared Error
    r2Score?: number; // R-squared
    loss?: number;
  };
  explanation: string;
  charts?: GeneratedChart[]; // Optional charts related to training (e.g., loss curve)
}

// Interface for simulated prediction results
export interface PredictionResults {
  predictions: DataRow[];
  explanation: string;
  charts?: GeneratedChart[]; // Optional charts related to predictions
}

// Interface for report content
export interface ReportContent {
  title: string;
  htmlContent: string;
}

// Interface for a user (for authentication)
export interface User {
  id: string;
  username: string;
  email: string;
}

// Global state interface for the application
export interface AppState {
  currentTab: 'analyze' | 'eda' | 'training' | 'prediction';
  isLoading: boolean;
  errorMessage: string | null;
  successMessage: string | null; // Added for auth success messages
  userUsecase: string;
  problemCategory: ProblemCategory | null;
  dataset: DataSet | null;
  edaReport: ReportContent | null;
  trainingReport: ReportContent | null;
  predictionReport: ReportContent | null;
  trainingResults: TrainingResults | null;
  predictionResults: PredictionResults | null;
  newPredictionData: string; // CSV string for new data input
  isLoggedIn: boolean; // Added for authentication state
  currentUser: User | null; // Added for authenticated user info
  showAuthForm: 'login' | 'signup'; // To toggle between login/signup views
}

// Chart data structure for recharts
export interface RechartData {
  name: string; // Or a specific key for the x-axis
  value?: number; // For simple charts (now optional)
  [key: string]: any; // For multiple data keys
}