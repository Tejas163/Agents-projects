import React, { useState } from 'react';
import Button from './Button';
import TextArea from './TextArea'; // Using TextArea as a generic input for consistency
import LoadingSpinner from './LoadingSpinner';

interface AuthFormProps {
  mode: 'login' | 'signup';
  isLoading: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  onLogin: (emailOrUsername: string, password: string) => void;
  onSignup: (username: string, email: string, password: string) => void;
  onSwitchMode: (mode: 'login' | 'signup') => void;
  clearMessages: () => void;
}

const AuthForm: React.FC<AuthFormProps> = ({
  mode,
  isLoading,
  errorMessage,
  successMessage,
  onLogin,
  onSignup,
  onSwitchMode,
  clearMessages,
}) => {
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoginMode = mode === 'login';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLocalError(null);

    if (!emailOrUsername.trim() || !password.trim()) {
      setLocalError('All fields are required.');
      return;
    }

    if (isLoginMode) {
      onLogin(emailOrUsername, password);
    } else { // Signup mode
      if (!username.trim() || !email.trim() || !confirmPassword.trim()) {
        setLocalError('All fields are required.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      onSignup(username, email, password);
    }
  };

  const handleSwitch = (newMode: 'login' | 'signup') => {
    clearMessages();
    setLocalError(null);
    setEmailOrUsername('');
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    onSwitchMode(newMode);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white shadow-xl rounded-lg p-8 sm:p-10 w-full max-w-md">
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-6">
          {isLoginMode ? 'Welcome Back!' : 'Create Your Account'}
        </h2>

        {(errorMessage || localError) && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Error!</strong>
            <span className="block sm:inline ml-2">{errorMessage || localError}</span>
          </div>
        )}
        {successMessage && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Success!</strong>
            <span className="block sm:inline ml-2">{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isLoginMode && (
            <>
              <TextArea
                id="signup-username"
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Enter your desired username"
              />
              <TextArea
                id="signup-email"
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your.email@example.com"
              />
            </>
          )}

          {isLoginMode && (
            <TextArea
              id="login-email-username"
              label="Email or Username"
              type="text"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              required
              placeholder="Enter your email or username"
            />
          )}

          <TextArea
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Minimum 8 characters"
          />

          {!isLoginMode && (
            <TextArea
              id="confirm-password"
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Re-enter your password"
            />
          )}

          <Button type="submit" fullWidth disabled={isLoading}>
            {isLoading ? <LoadingSpinner /> : (isLoginMode ? 'Log In' : 'Sign Up')}
          </Button>
        </form>

        <div className="mt-8 text-center text-sm text-gray-600">
          {isLoginMode ? (
            <p>
              Don't have an account?{' '}
              <a
                href="#"
                onClick={() => handleSwitch('signup')}
                className="font-medium text-indigo-600 hover:text-indigo-500"
              >
                Sign Up
              </a>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <a
                href="#"
                onClick={() => handleSwitch('login')}
                className="font-medium text-indigo-600 hover:text-indigo-500"
              >
                Log In
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthForm;