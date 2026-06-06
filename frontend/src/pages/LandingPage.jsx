import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-page" id="landing-page">
      <div className="landing-content">
        <h1>Fall in Love with Coffee in Blissful Delight!</h1>
        <p>
          Welcome to our cozy coffee corner, where every cup is a delightful for you.
        </p>
        <button
          className="landing-btn"
          onClick={() => navigate('/home')}
          id="get-started-btn"
        >
          Get Started
        </button>
      </div>
    </div>
  );
}
