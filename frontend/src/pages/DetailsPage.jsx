import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Star, Heart } from 'lucide-react';
import { useCart } from '../components/CartContext';
import { getProductImage } from './HomePage';
import toast from 'react-hot-toast';

export default function DetailsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState('M');

  const name = searchParams.get('name') || '';
  const category = searchParams.get('category') || '';
  const description = searchParams.get('description') || '';
  const ingredients = searchParams.get('ingredients') || '';
  const price = parseFloat(searchParams.get('price') || '0');
  const rating = parseFloat(searchParams.get('rating') || '0');
  const imagePath = searchParams.get('imagePath') || '';

  function handleBuyNow() {
    addToCart(name, 1);
    toast.success(`${name} added to cart`);
    navigate(-1);
  }

  return (
    <div className="details-page" id="details-page">
      <div className="details-back" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} />
        <span>Detail</span>
      </div>

      <img
        src={getProductImage(imagePath)}
        alt={name}
        className="details-image"
      />

      <div className="details-info-container">
        <div className="details-header">
          <div>
            <h1 className="details-name">{name}</h1>
            <p className="details-category">{category}</p>
          </div>
          <div className="details-rating">
            <Star size={16} fill="var(--color-star)" stroke="var(--color-star)" />
            <span>{rating}</span>
            <span className="details-rating-count">(230)</span>
          </div>
        </div>

        <h3 className="details-section-title">Description</h3>
        <p className="details-description">{description}</p>

        {ingredients && (
          <>
            <h3 className="details-section-title">Ingredients</h3>
            <p className="details-description">{ingredients}</p>
          </>
        )}

        <h3 className="details-section-title">Size</h3>
        <div className="details-sizes">
          {['S', 'M', 'L'].map((size) => (
            <button
              key={size}
              className={`size-btn ${selectedSize === size ? 'active' : ''}`}
              onClick={() => setSelectedSize(size)}
              id={`size-${size}`}
            >
              {size}
            </button>
          ))}
        </div>

        <div className="details-footer">
          <div>
            <div className="details-price-label">Price</div>
            <div className="details-price-value">${price.toFixed(2)}</div>
          </div>
          <button className="buy-now-btn" onClick={handleBuyNow} id="buy-now-btn">
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
