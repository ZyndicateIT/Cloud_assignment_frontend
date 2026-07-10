import React, { createContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { initiateSocket, disconnectSocket } from '../services/socket';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on load
  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
          // Initialize WebSocket connection for the farmer
          initiateSocket(res.data._id);
        } catch (error) {
          console.error('Session restore failed:', error);
          localStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    checkLoggedIn();
    return () => disconnectSocket();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      setUser(res.data);
      initiateSocket(res.data._id);
      setLoading(false);
      return res.data;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const register = async (name, email, password, farmName, location) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password, farmName, location });
      localStorage.setItem('token', res.data.token);
      setUser(res.data);
      initiateSocket(res.data._id);
      setLoading(false);
      return res.data;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    disconnectSocket();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
