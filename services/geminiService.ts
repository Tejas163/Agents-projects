import { GoogleGenAI, Type } from '@google/genai';
import { ProblemCategory, ProblemType, DataSet, TrainingConfig, TrainingResults, PredictionResults, ReportContent, DataRow, ChartKind, GeneratedChart } from '../types';
import { DEFAULT_SYNTHETIC_DATA_ROWS, GEMINI_PRO_MODEL, GEMINI_FLASH_MODEL, DEFAULT_SUGGESTED_MODELS } from '../constants';

// Utility function to encode/decode audio data for Live API
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export class GeminiService {
  private getAIInstance() {
    // CRITICAL: Create a new instance every time to ensure the latest API key from window.aistudio.openSelectKey() is used.
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable is not set.");
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  // Helper to parse CSV string into DataSet
  private parseCSV(csvString: string): DataSet {
    const lines = csvString.trim().split('\n');
    if (lines.length === 0) {
      return { headers: [], rows: [], csv: '' };
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const rows: DataRow[] = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const row: DataRow = {};
      headers.forEach((header, index) => {
        // Attempt to convert to number if possible
        const numValue = Number(values[index]);
        row[header] = isNaN(numValue) ? values[index] : numValue;
      });
      return row;
    });

    return { headers, rows, csv: csvString };
  }

  // Analyzes user use case to categorize the problem and suggest ML approaches.
  public async analyzeUsecase(prompt: string): Promise<ProblemCategory> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_PRO_MODEL,
    });

    const systemInstruction = `You are an AI assistant specialized in machine learning, deep learning, and generative AI.
      Analyze the user's problem description and categorize it into one of the following types:
      'Classification', 'Regression', 'Natural Language Processing', 'Image Generation', 'Video Generation', 'Audio Generation', or 'Unknown'.
      Based on the problem type, suggest suitable ML/DL/GenAI models or techniques.
      Also, create a synthetic data schema (column names and types) that would be relevant for this problem, along with a brief description.
      Finally, suggest 2-3 important exploratory data analysis (EDA) visualizations, specifying the chart kind (BarChart, LineChart, ScatterChart, Histogram), data keys, and a title/description for each.
      Return the output as a JSON object with the following structure:
      {
        "problemType": "Classification" | "Regression" | "Natural Language Processing" | "Image Generation" | "Video Generation" | "Audio Generation" | "Unknown",
        "suggestedModels": ["Model A", "Model B", ...],
        "syntheticDataSchema": {
          "description": "A brief description of the dataset.",
          "columns": [
            {"name": "column_name_1", "type": "number" | "string" | "boolean" | "date"},
            {"name": "column_name_2", "type": "number" | "string" | "boolean" | "date"}
          ]
        },
        "edaSuggestions": [
          {
            "kind": "BarChart" | "LineChart" | "ScatterChart" | "Histogram",
            "dataKey": ["key1", "key2"], // List of keys to be plotted, e.g., for scatter, [x, y]; for bar, [category, value]
            "xAxis": "x_axis_key", // Optional: The key for the x-axis, if different from dataKey[0]
            "yAxis": "y_axis_key", // Optional: The key for the y-axis, if different from dataKey[1]
            "title": "Chart Title",
            "description": "Chart Description"
          }
        ]
      }
      Ensure 'dataKey' is an array of strings. If 'xAxis' or 'yAxis' are not explicitly needed (e.g., for simple bar charts where dataKey[0] is category and dataKey[1] is value), they can be omitted.
      For Histogram, 'dataKey' should contain a single numerical column.
      For Image/Video/Audio generation, 'syntheticDataSchema' and 'edaSuggestions' can be empty or minimal.`;

    try {
      const response = await chat.sendMessage({
        message: prompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              problemType: {
                type: Type.STRING,
                enum: Object.values(ProblemType),
                description: 'The category of the ML/DL/GenAI problem.',
              },
              suggestedModels: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Suggested models or techniques for the problem.',
              },
              syntheticDataSchema: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  columns: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        type: { type: Type.STRING, enum: ['number', 'string', 'boolean', 'date'] },
                      },
                      required: ['name', 'type'],
                    },
                  },
                },
                required: ['description', 'columns'],
              },
              edaSuggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    kind: { type: Type.STRING, enum: Object.values(ChartKind) },
                    dataKey: { type: Type.ARRAY, items: { type: Type.STRING } },
                    xAxis: { type: Type.STRING, nullable: true },
                    yAxis: { type: Type.STRING, nullable: true },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ['kind', 'dataKey', 'title', 'description'],
                },
              },
            },
            required: ['problemType', 'suggestedModels', 'syntheticDataSchema', 'edaSuggestions'],
          },
        },
      });

      const parsedResponse = JSON.parse(response.text.trim()) as ProblemCategory;

      // Fill in default models if Gemini doesn't suggest any for a known type
      if (parsedResponse.suggestedModels.length === 0 && DEFAULT_SUGGESTED_MODELS[parsedResponse.problemType]) {
        parsedResponse.suggestedModels = DEFAULT_SUGGESTED_MODELS[parsedResponse.problemType];
      }

      return parsedResponse;
    } catch (error) {
      console.error('Error analyzing use case:', error);
      // Fallback to a generic "Unknown" category
      return {
        problemType: ProblemType.UNKNOWN,
        suggestedModels: DEFAULT_SUGGESTED_MODELS[ProblemType.UNKNOWN],
        syntheticDataSchema: {
          description: 'Could not generate a specific schema. Please provide your own data.',
          columns: [],
        },
        edaSuggestions: [],
      };
    }
  }

  // Generates synthetic CSV data based on a schema.
  public async generateSyntheticData(schema: ProblemCategory['syntheticDataSchema'], numRows: number = DEFAULT_SYNTHETIC_DATA_ROWS): Promise<DataSet> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_FLASH_MODEL,
    });

    const header = schema.columns.map(col => col.name).join(',');
    let prompt = `Generate a CSV string with ${numRows} rows of synthetic data based on the following schema:\n`;
    schema.columns.forEach(col => {
      prompt += `- ${col.name} (${col.type})\n`;
    });
    prompt += `Ensure the data is realistic for a problem described as: "${schema.description}".
      Exclude any introductory or concluding remarks, just output the CSV string.
      The first row must be the header.`;

    try {
      const response = await chat.sendMessage({
        message: prompt,
      });
      const csvString = response.text.trim();
      return this.parseCSV(csvString);
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      throw new Error('Failed to generate synthetic data.');
    }
  }

  // Simulates EDA insights and chart data generation.
  public async generateEDAInsights(dataset: DataSet, edaSuggestions: GeneratedChart[]): Promise<GeneratedChart[]> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_FLASH_MODEL,
    });

    const datasetInfo = `Headers: ${dataset.headers.join(', ')}\nFirst 5 rows:\n${dataset.csv.split('\n').slice(0, 6).join('\n')}`;

    // For each suggested chart, we ask Gemini to confirm if it's feasible and generate mock data if needed.
    const chartsWithData: GeneratedChart[] = [];

    for (const suggestion of edaSuggestions) {
      // In a real app, this would be client-side data processing for charts.
      // Here, we simulate by just returning the suggestion, assuming the data keys exist in the dataset.
      chartsWithData.push(suggestion);
    }
    return chartsWithData;
  }

  // Simulates training and returns mock metrics.
  public async simulateTraining(dataset: DataSet, config: TrainingConfig, problemType: ProblemType): Promise<TrainingResults> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_FLASH_MODEL,
    });

    const prompt = `Simulate a machine learning model training for a ${problemType} problem.
      Dataset headers: ${dataset.headers.join(', ')}.
      Training config: Train/Test Split = ${config.trainTestSplit * 100}%, Model = ${config.model}, Hyperparameters = ${JSON.stringify(config.hyperparameters)}.
      Generate realistic mock training results including common metrics (e.g., accuracy, precision, recall, F1-score for classification; MAE, MSE, R-squared for regression; or loss for general models) and a brief explanation of the model's performance and suitability for the problem.
      Return the output as a JSON object with the following structure:
      {
        "metrics": {
          "accuracy": 0.85,
          "precision": 0.88,
          // ... other metrics
        },
        "explanation": "The ${config.model} model performed well..."
      }`;

    try {
      const response = await chat.sendMessage({
        message: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              metrics: {
                type: Type.OBJECT,
                additionalProperties: {
                  type: Type.NUMBER, // Allows for various numeric metrics
                },
              },
              explanation: { type: Type.STRING },
            },
            required: ['metrics', 'explanation'],
          },
        },
      });
      return JSON.parse(response.text.trim()) as TrainingResults;
    } catch (error) {
      console.error('Error simulating training:', error);
      return {
        metrics: {},
        explanation: 'Failed to simulate training results due to an error.',
      };
    }
  }

  // Simulates prediction for new data.
  public async simulatePrediction(modelType: string, newPredictionData: string, problemType: ProblemType, datasetHeaders: string[]): Promise<PredictionResults> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_FLASH_MODEL,
    });

    const prompt = `Given the following new data for a ${problemType} problem, and assuming a trained ${modelType} model,
      generate mock predictions for each row. The original dataset headers were: ${datasetHeaders.join(', ')}.
      New data to predict:\n${newPredictionData}
      
      Generate a JSON object with a 'predictions' array, where each element is a JSON object representing a predicted row,
      including the original features and the 'prediction' column. Also provide an 'explanation' string.
      
      Example JSON structure for predictions (example 'target' is the predicted value):
      {
        "predictions": [
          {"feature_1": 10, "feature_2": 20, "prediction": 0.5},
          {"feature_1": 15, "feature_2": 25, "prediction": "Class A"}
        ],
        "explanation": "The model predicts based on..."
      }`;

    try {
      const response = await chat.sendMessage({
        message: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              predictions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  additionalProperties: {
                    type: Type.union([Type.STRING, Type.NUMBER, Type.BOOLEAN]),
                  },
                },
              },
              explanation: { type: Type.STRING },
            },
            required: ['predictions', 'explanation'],
          },
        },
      });
      return JSON.parse(response.text.trim()) as PredictionResults;
    } catch (error) {
      console.error('Error simulating prediction:', error);
      return {
        predictions: [],
        explanation: 'Failed to simulate prediction results due to an error.',
      };
    }
  }

  // Generates report content for a given tab.
  public async generateReportContent(tabName: string, data: any): Promise<ReportContent> {
    const ai = this.getAIInstance();
    const chat = ai.chats.create({
      model: GEMINI_FLASH_MODEL,
    });

    const prompt = `Generate a comprehensive HTML report for the "${tabName}" section based on the following data.
      Format the report with clear headings, paragraphs, and lists. Include all relevant details from the provided data.
      Do not include any external CSS or JavaScript. Keep it a pure HTML string.
      
      Data: ${JSON.stringify(data, null, 2)}`;

    try {
      const response = await chat.sendMessage({
        message: prompt,
      });
      return {
        title: `${tabName} Report`,
        htmlContent: response.text.trim(),
      };
    } catch (error) {
      console.error(`Error generating ${tabName} report:`, error);
      return {
        title: `${tabName} Report - Error`,
        htmlContent: `<p>Failed to generate report due to an error: ${error instanceof Error ? error.message : String(error)}</p>`,
      };
    }
  }

  // Utility function for Live API audio decoding (from provided guidance)
  public decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return Promise.resolve(buffer);
  }

  // Utility function for Live API audio encoding (from provided guidance)
  public encodeAudioData(bytes: Uint8Array): string {
    return encode(bytes);
  }

  // Utility function for Live API audio decoding (from provided guidance)
  public decodeBase64(base64: string): Uint8Array {
    return decode(base64);
  }
}

export const geminiService = new GeminiService();