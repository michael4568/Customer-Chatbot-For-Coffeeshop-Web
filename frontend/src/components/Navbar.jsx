import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Bot } from 'lucide-react';
import { useCart } from './CartContext';

export default function Navbar() {
  const location = useLocation();
  const { getCartCount } = useCart();
  const cartCount = getCartCount();

  const links = [
    { to: '/home', label: 'Home', icon: Home },
    { to: '/cart', label: 'Cart', icon: ShoppingCart },
  ];

  return (
    <nav className="navbar" id="main-navbar">
      <Link to="/home" className="navbar-brand">
        <img src="/images/cappuccino.jpg" alt="Merry's Way" />
        <span>Merry's Way</span>
      </Link>
      <div className="navbar-links">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`navbar-link ${location.pathname === to ? 'active' : ''}`}
            id={`nav-${label.toLowerCase()}`}
          >
            <Icon size={18} />
            <span>{label}</span>
            {label === 'Cart' && cartCount > 0 && (
              <span className="navbar-badge">{cartCount}</span>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
