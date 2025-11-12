import React, { useState, useCallback, useEffect } from 'react';
import {
  AppState,
  ProblemCategory,
  DataSet,
  ReportContent,
  TrainingResults,
  PredictionResults,
  ProblemType,
  User,
} from './types';
import { geminiService } from './services/geminiService';
import { authService } from './services/authService'; // Import new auth service
import LoadingSpinner from './components/LoadingSpinner';
import Button from './components/Button';
import TextArea from './components/TextArea';
import EDATab from './components/EDATab';
import TrainingTab from './components/TrainingTab';
import PredictionTab from './components/PredictionTab';
import AuthForm from './components/AuthForm'; // Import AuthForm
import { INITIAL_PROBLEM_CATEGORY } from './constants';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    currentTab: 'analyze',
    isLoading: false,
    errorMessage: null,
    successMessage: null, // Added
    userUsecase: '',
    problemCategory: null,
    dataset: null,
    edaReport: null,
    trainingReport: null,
    predictionReport: null,
    trainingResults: null,
    predictionResults: null,
    newPredictionData: '',
    isLoggedIn: false, // Initial auth state
    currentUser: null, // Initial current user
    showAuthForm: 'login', // Default to login view
  });

  const {
    currentTab,
    isLoading,
    errorMessage,
    successMessage,
    userUsecase,
    problemCategory,
    dataset,
    edaReport,
    trainingReport,
    predictionReport,
    trainingResults,
    predictionResults,
    newPredictionData,
    isLoggedIn,
    currentUser,
    showAuthForm,
  } = appState;

  const setLoading = useCallback((loading: boolean) => {
    setAppState(prev => ({ ...prev, isLoading: loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setAppState(prev => ({ ...prev, errorMessage: error, successMessage: null }));
  }, []);

  const setSuccess = useCallback((message: string | null) => {
    setAppState(prev => ({ ...prev, successMessage: message, errorMessage: null }));
  }, []);

  const clearMessages = useCallback(() => {
    setAppState(prev => ({ ...prev, errorMessage: null, successMessage: null }));
  }, []);

  const setDataset = useCallback((data: DataSet) => {
    setAppState(prev => ({ ...prev, dataset: data }));
    // In a real app, you'd save this data to the backend associated with currentUser.id
    // saveUserDataset(currentUser.id, data);
  }, []);

  const setEDAReport = useCallback((report: ReportContent) => {
    setAppState(prev => ({ ...prev, edaReport: report }));
  }, []);

  const setTrainingReport = useCallback((report: ReportContent) => {
    setAppState(prev => ({ ...prev, trainingReport: report }));
  }, []);

  const setTrainingResults = useCallback((results: TrainingResults) => {
    setAppState(prev => ({ ...prev, trainingResults: results }));
    // In a real app, you'd save these results to the backend associated with currentUser.id
    // saveUserTrainingResults(currentUser.id, results);
  }, []);

  const setPredictionReport = useCallback((report: ReportContent) => {
    setAppState(prev => ({ ...prev, predictionReport: report }));
  }, []);

  const setPredictionResults = useCallback((results: PredictionResults) => {
    setAppState(prev => ({ ...prev, predictionResults: results }));
    // In a real app, you'd save these results to the backend associated with currentUser.id
    // saveUserPredictionResults(currentUser.id, results);
  }, []);

  const setNewPredictionData = useCallback((data: string) => {
    setAppState(prev => ({ ...prev, newPredictionData: data }));
  }, []);

  const handleUsecaseChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAppState(prev => ({ ...prev, userUsecase: e.target.value }));
  };

  const handleAnalyzeUsecase = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const category = await geminiService.analyzeUsecase(userUsecase);
      setAppState(prev => ({
        ...prev,
        problemCategory: category,
        currentTab: 'eda', // Automatically switch to EDA after analysis
      }));
      // In a real app, you'd save this problemCategory to the backend associated with currentUser.id
      // saveUserProblemCategory(currentUser.id, category);
    } catch (e) {
      setError(`Failed to analyze use case: ${e instanceof Error ? e.message : String(e)}`);
      setAppState(prev => ({ ...prev, problemCategory: INITIAL_PROBLEM_CATEGORY })); // Set a fallback
    } finally {
      setLoading(false);
    }
  }, [userUsecase, setLoading, setError]);

  const trainingModelName = appState.trainingResults?.explanation ?
    (appState.problemCategory?.suggestedModels?.[0] || 'Generic Model') :
    (appState.problemCategory?.suggestedModels?.[0] || 'Generic Model');


  // Ensure `problemCategory` is initialized even if analysis fails or hasn't run
  useEffect(() => {
    if (!problemCategory) {
      setAppState(prev => ({ ...prev, problemCategory: INITIAL_PROBLEM_CATEGORY }));
    }
  }, [problemCategory]);


  // --- Authentication Handlers ---
  const handleLogin = useCallback(async (emailOrUsername: string, password: string) => {
    setLoading(true);
    clearMessages();
    try {
      const response = await authService.loginUser(emailOrUsername, password);
      if (response.success && response.user) {
        setAppState(prev => ({
          ...prev,
          isLoggedIn: true,
          currentUser: response.user,
          errorMessage: null,
          successMessage: `Welcome, ${response.user.username}!`,
          // Reset project-specific data on login for a new "project session"
          userUsecase: '',
          problemCategory: INITIAL_PROBLEM_CATEGORY,
          dataset: null,
          edaReport: null,
          trainingReport: null,
          predictionReport: null,
          trainingResults: null,
          predictionResults: null,
          newPredictionData: '',
          currentTab: 'analyze', // Start fresh on analyze tab
        }));
        // In a real app, you'd load user's saved projects/data here
        // const userProjects = await loadUserProjects(response.user.id);
        // setAppState(prev => ({ ...prev, userProjects }));
      } else {
        setError(response.message || 'Login failed.');
      }
    } catch (e) {
      setError(`Login error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setSuccess, clearMessages]);

  const handleSignup = useCallback(async (username: string, email: string, password: string) => {
    setLoading(true);
    clearMessages();
    try {
      const response = await authService.signupUser(username, email, password);
      if (response.success) {
        setSuccess(response.message || 'Registration successful! Please log in.');
        setAppState(prev => ({ ...prev, showAuthForm: 'login' })); // Switch to login after signup
      } else {
        setError(response.message || 'Registration failed.');
      }
    } catch (e) {
      setError(`Signup error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setSuccess, clearMessages]);

  const handleLogout = useCallback(() => {
    // Clear all user-specific state
    setAppState(prev => ({
      ...prev,
      isLoggedIn: false,
      currentUser: null,
      userUsecase: '',
      problemCategory: INITIAL_PROBLEM_CATEGORY,
      dataset: null,
      edaReport: null,
      trainingReport: null,
      predictionReport: null,
      trainingResults: null,
      predictionResults: null,
      newPredictionData: '',
      currentTab: 'analyze',
      errorMessage: null,
      successMessage: 'You have been logged out.',
      showAuthForm: 'login', // Go back to login form
    }));
  }, []);

  const handleSwitchAuthMode = useCallback((mode: 'login' | 'signup') => {
    setAppState(prev => ({ ...prev, showAuthForm: mode }));
    clearMessages();
  }, [clearMessages]);
  // --- End Authentication Handlers ---


  const renderTabContent = () => {
    if (!isLoggedIn) {
      return (
        <AuthForm
          mode={showAuthForm}
          isLoading={isLoading}
          errorMessage={errorMessage}
          successMessage={successMessage}
          onLogin={handleLogin}
          onSignup={handleSignup}
          onSwitchMode={handleSwitchAuthMode}
          clearMessages={clearMessages}
        />
      );
    }

    switch (currentTab) {
      case 'analyze':
        return (
          <div className="max-w-4xl mx-auto p-4 sm:p-6 bg-white shadow-lg rounded-lg min-h-[calc(100vh-160px)] flex flex-col justify-center items-center">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-6 text-center">
              Describe Your ML/DL/GenAI Usecase
            </h2>
            <TextArea
              id="usecase-description"
              label="Enter your problem description here:"
              value={userUsecase}
              onChange={handleUsecaseChange}
              rows={10}
              placeholder="E.g., I want to predict house prices based on features like square footage, number of bedrooms, and location. Or, I need to generate realistic images of cats."
              className="text-base"
            />
            <Button
              onClick={handleAnalyzeUsecase}
              disabled={isLoading || userUsecase.trim() === ''}
              fullWidth
              className="mt-6"
            >
              {isLoading ? 'Analyzing...' : 'Analyze Usecase'}
            </Button>
            {isLoading && <LoadingSpinner />}
          </div>
        );
      case 'eda':
        return (
          <EDATab
            dataset={dataset}
            problemCategory={problemCategory}
            setDataset={setDataset}
            isLoading={isLoading}
            setLoading={setLoading}
            setError={setError}
            edaReport={edaReport}
            setEDAReport={setEDAReport}
          />
        );
      case 'training':
        return (
          <TrainingTab
            dataset={dataset}
            problemCategory={problemCategory}
            isLoading={isLoading}
            setLoading={setLoading}
            setError={setError}
            trainingReport={trainingReport}
            setTrainingReport={setTrainingReport}
            trainingResults={trainingResults}
            setTrainingResults={setTrainingResults}
          />
        );
      case 'prediction':
        return (
          <PredictionTab
            dataset={dataset}
            problemCategory={problemCategory}
            trainingModel={trainingModelName}
            isLoading={isLoading}
            setLoading={setLoading}
            setError={setError}
            predictionReport={predictionReport}
            setPredictionReport={setPredictionReport}
            predictionResults={predictionResults}
            setPredictionResults={setPredictionResults}
            newPredictionData={newPredictionData}
            setNewPredictionData={setNewPredictionData}
          />
        );
      default:
        return null;
    }
  };

  const tabs = [
    { id: 'analyze', name: 'Analyze Usecase' },
    { id: 'eda', name: 'EDA' },
    { id: 'training', name: 'Training' },
    { id: 'prediction', name: 'Prediction' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-indigo-700 py-4 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white text-center flex-grow">AI Use Case Platform</h1>
          {isLoggedIn && currentUser && (
            <div className="flex items-center space-x-4">
              <span className="text-white text-lg">Welcome, <span className="font-semibold">{currentUser.username}</span>!</span>
              <Button onClick={handleLogout} variant="secondary" className="bg-indigo-500 hover:bg-indigo-600 text-white border-white border-opacity-30">
                Log Out
              </Button>
            </div>
          )}
        </div>
      </header>

      {isLoggedIn && ( // Only show tabs if logged in
        <nav className="bg-white shadow-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-center h-16">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setAppState(prev => ({ ...prev, currentTab: tab.id as AppState['currentTab'] }))}
                  className={`inline-flex items-center px-4 pt-1 border-b-2 text-sm font-medium transition-colors duration-200
                    ${currentTab === tab.id
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                >
                  {tab.name}
                </button>
              ))}
            </div>
          </div>
        </nav>
      )}

      <main className="py-8">
        {(errorMessage && isLoggedIn) && ( // Only show error/success alerts when logged in
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Error!</strong>
              <span className="block sm:inline ml-2">{errorMessage}</span>
              <span className="absolute top-0 bottom-0 right-0 px-4 py-3 cursor-pointer" onClick={() => setError(null)}>
                <svg className="fill-current h-6 w-6 text-red-500" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
              </span>
            </div>
          </div>
        )}
        {(successMessage && isLoggedIn) && ( // Show success alert when logged in
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Success!</strong>
              <span className="block sm:inline ml-2">{successMessage}</span>
              <span className="absolute top-0 bottom-0 right-0 px-4 py-3 cursor-pointer" onClick={() => setSuccess(null)}>
                <svg className="fill-current h-6 w-6 text-green-500" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
              </span>
            </div>
          </div>
        )}
        {renderTabContent()}
      </main>
    </div>
  );
};

export default App;