import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Wallet, ChevronDown, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '../components/CartContext';
import { fetchProducts } from '../services/productService';
import { getProductImage } from './HomePage';
import toast from 'react-hot-toast';

export default function CartPage() {
  const navigate = useNavigate();
  const { cartItems, setQuantityCart, emptyCart } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  }

  const cartProducts = products.filter(p => (cartItems[p.name] || 0) > 0);

  const subtotal = cartProducts.reduce((total, product) => {
    return total + product.price * (cartItems[product.name] || 0);
  }, 0);

  const deliveryFee = subtotal > 0 ? 1.00 : 0;
  const total = subtotal + deliveryFee;

  function handleOrder() {
    if (subtotal === 0) return;
    emptyCart();
    toast.success('Order placed successfully!');
    navigate('/thankyou');
  }

  if (loading) {
    return (
      <div className="cart-page">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page" id="cart-page">
      <h1 className="cart-title">Order</h1>

      {cartProducts.length === 0 ? (
        <div className="cart-empty">
          <ShoppingBag size={48} color="var(--color-gray-300)" style={{ margin: '0 auto 16px' }} />
          <h2>No items in your cart yet</h2>
          <p>Let's go get some delicious goodies</p>
          <Link to="/home" className="cart-empty-btn">Browse Menu</Link>
        </div>
      ) : (
        <>
          {cartProducts.map((product, index) => (
            <div
              key={product.name}
              className="cart-item"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <img
                src={getProductImage(product.imagePath)}
                alt={product.name}
                className="cart-item-image"
              />
              <div className="cart-item-info">
                <div className="cart-item-name">{product.name}</div>
                <div className="cart-item-category">{product.category}</div>
                <div className="cart-item-price">
                  ${(product.price * (cartItems[product.name] || 0)).toFixed(2)}
                </div>
              </div>
              <div className="cart-qty-controls">
                <button
                  className="cart-qty-btn"
                  onClick={() => setQuantityCart(product.name, -1)}
                >
                  <Minus size={14} />
                </button>
                <span className="cart-qty-value">{cartItems[product.name] || 0}</span>
                <button
                  className="cart-qty-btn"
                  onClick={() => setQuantityCart(product.name, 1)}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          ))}

          <div className="cart-summary">
            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Delivery Fee</span>
              <span>
                {subtotal > 0 ? (
                  <>
                    <span style={{ textDecoration: 'line-through', marginRight: 6, color: 'var(--color-gray-400)' }}>$2.00</span>
                    $1.00
                  </>
                ) : '$0.00'}
              </span>
            </div>
            <div className="cart-summary-row total">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
        </>
      )}

      <div className="cart-footer">
        <div className="cart-footer-row">
          <div className="cart-wallet">
            <Wallet size={22} color="var(--color-primary)" />
            <div>
              <div className="cart-wallet-label">Cash/Wallet</div>
              <div className="cart-wallet-amount">${total > 0 ? total.toFixed(2) : '0.00'}</div>
            </div>
          </div>
          <ChevronDown size={20} />
        </div>
        <button
          className={`order-btn ${subtotal > 0 ? 'active' : 'disabled'}`}
          onClick={handleOrder}
          disabled={subtotal === 0}
          id="order-btn"
        >
          Order
        </button>
      </div>
    </div>
  );
}
