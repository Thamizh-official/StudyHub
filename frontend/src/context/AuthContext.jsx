import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const API_AUTH_URL = 'http://localhost:5000/api/auth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('studyhub-token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineAuth, setIsOfflineAuth] = useState(false);

  // Load user info if token exists
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_AUTH_URL}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const json = await res.ok ? await res.json() : {};
          if (json.success) {
            setUser(json.data);
            setIsOfflineAuth(false);
          } else {
            logout();
          }
        } else {
          throw new Error('Could not retrieve user details');
        }
      } catch (err) {
        console.warn('Authentication API is unreachable. Checking local mock storage.', err);
        // Fallback to offline stored user
        const storedUser = localStorage.getItem('studyhub-mock-user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
          setIsOfflineAuth(true);
        } else {
          // If no local mock user, clear token
          logout();
        }
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // Login handler
  const login = async (email, password) => {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_AUTH_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        localStorage.setItem('studyhub-token', json.token);
        setToken(json.token);
        setUser(json.user);
        setIsOfflineAuth(false);
        return true;
      } else {
        throw new Error(json.error || 'Invalid credentials');
      }
    } catch (err) {
      console.warn('API login failed. Attempting offline fallback check.', err);
      
      // Offline fallback: Check local storage for matching user email
      const localUsers = JSON.parse(localStorage.getItem('studyhub-mock-users') || '[]');
      const foundUser = localUsers.find(u => u.email === email.toLowerCase());
      
      if (foundUser && password === 'password123') { // Simple default matching password for offline testing
        const mockToken = `mock-jwt-token-${Date.now()}`;
        localStorage.setItem('studyhub-token', mockToken);
        localStorage.setItem('studyhub-mock-user', JSON.stringify(foundUser));
        
        setToken(mockToken);
        setUser(foundUser);
        setIsOfflineAuth(true);
        return true;
      } else if (email === 'demo@studyhub.com' && password === 'password') {
        // Quick demo user setup
        const demoUser = {
          id: 'demo-123',
          name: 'Demo Student',
          email: 'demo@studyhub.com',
          avatar: 'avatar-1.png',
          preferences: { theme: 'light' }
        };
        const mockToken = `mock-jwt-token-demo`;
        localStorage.setItem('studyhub-token', mockToken);
        localStorage.setItem('studyhub-mock-user', JSON.stringify(demoUser));
        
        setToken(mockToken);
        setUser(demoUser);
        setIsOfflineAuth(true);
        return true;
      }
      
      setError(err.message || 'Server error. Authentication failed.');
      setLoading(false);
      return false;
    }
  };

  // Register handler
  const register = async (name, email, password, avatar) => {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_AUTH_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, avatar }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        localStorage.setItem('studyhub-token', json.token);
        setToken(json.token);
        setUser(json.user);
        setIsOfflineAuth(false);
        return true;
      } else {
        throw new Error(json.error || 'Registration failed');
      }
    } catch (err) {
      console.warn('API registration failed. Saving offline local mock user.', err);
      
      // Offline fallback: save user locally
      const mockUser = {
        id: `mock-user-${Date.now()}`,
        name,
        email: email.toLowerCase(),
        avatar: avatar || `avatar-${Math.floor(Math.random() * 5) + 1}.png`,
        preferences: { theme: 'light' }
      };

      const localUsers = JSON.parse(localStorage.getItem('studyhub-mock-users') || '[]');
      
      // Prevent duplicates
      if (localUsers.some(u => u.email === mockUser.email)) {
        setError('User already exists in local offline storage.');
        setLoading(false);
        return false;
      }

      localUsers.push(mockUser);
      localStorage.setItem('studyhub-mock-users', JSON.stringify(localUsers));

      const mockToken = `mock-jwt-token-${Date.now()}`;
      localStorage.setItem('studyhub-token', mockToken);
      localStorage.setItem('studyhub-mock-user', JSON.stringify(mockUser));

      setToken(mockToken);
      setUser(mockUser);
      setIsOfflineAuth(true);
      return true;
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await fetch(`${API_AUTH_URL}/logout`);
    } catch (err) {
      console.log('Logout API call failed, logging out locally');
    }
    localStorage.removeItem('studyhub-token');
    localStorage.removeItem('studyhub-mock-user');
    setToken(null);
    setUser(null);
    setIsOfflineAuth(false);
  };

  // Forgot password
  const forgotPassword = async (email) => {
    setError(null);
    try {
      const res = await fetch(`${API_AUTH_URL}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return json;
      } else {
        throw new Error(json.error || 'Forgot password failed');
      }
    } catch (err) {
      // Mock check
      const localUsers = JSON.parse(localStorage.getItem('studyhub-mock-users') || '[]');
      const userFound = localUsers.find(u => u.email === email.toLowerCase()) || email === 'demo@studyhub.com';
      if (userFound) {
        return {
          success: true,
          message: 'Password reset link simulated (offline). Reset token is active.',
          resetToken: 'offline-reset-token-123'
        };
      }
      throw new Error(err.message || 'Forgot password failed');
    }
  };

  // Reset password
  const resetPassword = async (resetToken, password) => {
    setError(null);
    try {
      const res = await fetch(`${API_AUTH_URL}/reset-password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, password }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        localStorage.setItem('studyhub-token', json.token);
        setToken(json.token);
        setUser(json.user);
        setIsOfflineAuth(false);
        return true;
      } else {
        throw new Error(json.error || 'Password reset failed');
      }
    } catch (err) {
      if (resetToken === 'offline-reset-token-123') {
        // Offline Reset Success
        alert('Offline Password reset mock successful! You can now log in.');
        return true;
      }
      throw new Error(err.message || 'Password reset failed');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        isOfflineAuth,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        setError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
