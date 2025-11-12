import { User } from '../types';
import { SIMULATED_USERS } from '../constants';

interface AuthResponse {
  success: boolean;
  user?: User;
  message?: string;
}

class AuthService {
  private users: typeof SIMULATED_USERS = [...SIMULATED_USERS];

  public async loginUser(emailOrUsername: string, password: string): Promise<AuthResponse> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const user = this.users.find(
      u => (u.email === emailOrUsername || u.username === emailOrUsername) && u.password === password
    );

    if (user) {
      // In a real app, you'd generate a JWT here and return it.
      // For simulation, we return a stripped-down user object.
      return { success: true, user: { id: user.id, username: user.username, email: user.email } };
    } else {
      return { success: false, message: 'Invalid credentials. Please try again.' };
    }
  }

  public async signupUser(username: string, email: string, password: string): Promise<AuthResponse> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check if user already exists (email or username)
    if (this.users.some(u => u.email === email || u.username === username)) {
      return { success: false, message: 'User with this email or username already exists.' };
    }

    // In a real app, password would be hashed before storing.
    const newUser = {
      id: `user${this.users.length + 1}`,
      username,
      email,
      password,
    };
    this.users.push(newUser); // Add to our simulated user store

    // Return success but don't automatically log in for this simulation.
    return { success: true, message: 'Registration successful! Please log in.' };
  }
}

export const authService = new AuthService();