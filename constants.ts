import { ProblemType, ChartKind } from './types';

// Gemini Model Names
export const GEMINI_PRO_MODEL = 'gemini-2.5-pro';
export const GEMINI_FLASH_MODEL = 'gemini-2.5-flash';
export const IMAGEN_MODEL = 'imagen-4.0-generate-001';
export const VEO_MODEL = 'veo-3.1-fast-generate-preview';
export const NATIVE_AUDIO_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';
export const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

// Default values
export const DEFAULT_TRAIN_TEST_SPLIT = 0.8;
export const DEFAULT_SYNTHETIC_DATA_ROWS = 50;

// Placeholder for chart color palette (Tailwind friendly)
export const CHART_COLORS = [
  '#4F46E5', // indigo-600
  '#EC4899', // pink-500
  '#F59E0B', // amber-500
  '#10B981', // emerald-500
  '#6366F1', // indigo-500
  '#8B5CF6', // violet-500
  '#EF4444', // red-500
  '#3B82F6', // blue-500
];

// Map problem types to default suggested models
export const DEFAULT_SUGGESTED_MODELS: Record<ProblemType, string[]> = {
  [ProblemType.CLASSIFICATION]: ['Logistic Regression', 'Random Forest', 'SVM'],
  [ProblemType.REGRESSION]: ['Linear Regression', 'Decision Tree Regressor', 'XGBoost'],
  [ProblemType.NLP]: ['BERT', 'GPT-3', 'T5'],
  [ProblemType.IMAGE_GENERATION]: ['Imagen', 'Stable Diffusion'],
  [ProblemType.VIDEO_GENERATION]: ['Veo'],
  [ProblemType.AUDIO_GENERATION]: ['TTS Model (Gemini)'],
  [ProblemType.UNKNOWN]: ['Generic ML Model'],
};

// Default problem category structure for initialization
export const INITIAL_PROBLEM_CATEGORY = {
  problemType: ProblemType.UNKNOWN,
  suggestedModels: ['Generic ML Model'],
  syntheticDataSchema: {
    columns: [
      { name: 'feature_1', type: 'number' },
      { name: 'feature_2', type: 'number' },
      { name: 'target', type: 'number' },
    ],
    description: 'A generic dataset with two features and one target.',
  },
  edaSuggestions: [
    {
      kind: ChartKind.SCATTER,
      dataKey: ['feature_1', 'target'],
      xAxis: 'feature_1',
      yAxis: 'target',
      title: 'Feature 1 vs Target',
      description: 'Scatter plot showing the relationship between feature_1 and the target variable.',
    },
  ],
};

// Simulated user credentials for frontend-only authentication
export const SIMULATED_USERS = [
  { id: 'user1', username: 'testuser', email: 'test@example.com', password: 'password123' },
];