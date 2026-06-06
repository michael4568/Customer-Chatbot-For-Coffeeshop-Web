import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';

export default function ThankYouPage() {
  const navigate = useNavigate();

  return (
    <div className="thankyou-page" id="thankyou-page">
      <div className="thankyou-icon">
        <Check size={40} color="white" strokeWidth={3} />
      </div>
      <h1>Thank You For Your Order</h1>
      <p>Your order has been placed successfully. We'll have it ready for you shortly!</p>
      <button
        className="thankyou-btn"
        onClick={() => navigate('/home')}
        id="return-home-btn"
      >
        Return to Home Page
      </button>
    </div>
  );
}
