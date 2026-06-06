import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from './components/CartContext';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import DetailsPage from './pages/DetailsPage';
import CartPage from './pages/CartPage';
import ThankYouPage from './pages/ThankYouPage';
import ChatRoom from './components/ChatRoom';
import './App.css';

function App() {
  return (
    <CartProvider>
      <Router>
        <div className="app">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<><Navbar /><HomePage /><ChatRoom /></>} />
            <Route path="/details" element={<><Navbar /><DetailsPage /></>} />
            <Route path="/cart" element={<><Navbar /><CartPage /><ChatRoom /></>} />
            <Route path="/thankyou" element={<ThankYouPage />} />
          </Routes>
          <Toaster
            position="bottom-center"
            toastOptions={{
              duration: 2000,
              style: {
                background: 'var(--color-dark)',
                color: 'var(--color-white)',
                fontFamily: 'var(--font-family)',
                borderRadius: 'var(--radius-md)',
                fontSize: '14px',
              },
            }}
          />
        </div>
      </Router>
    </CartProvider>
  );
}

export default App;
