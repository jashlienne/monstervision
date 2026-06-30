import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BookingCalendar from './pages/BookingCalendar';
import AdminDashboard from './pages/AdminDashboard';
import PaymentPage from './components/PaymentPage';
import './App.css';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Landing Page - Home */}
            <Route path="/" element={<Home />} />
            
            {/* Auth Pages */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* App Pages */}
            <Route path="/dashboard" element={<Dashboard />} />
            
            <Route path="/booking" element={<BookingCalendar />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/payment" element={<PrivateRoute><PaymentPage /></PrivateRoute>} />




            
            {/* Fallback - redirect unknown routes to home */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;