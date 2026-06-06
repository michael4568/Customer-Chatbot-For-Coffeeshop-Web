import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Plus, Star, MapPin, ChevronDown } from 'lucide-react';
import { fetchProducts } from '../services/productService';
import { useCart } from '../components/CartContext';
import toast from 'react-hot-toast';

// Image mapping from imagePath to local file
const IMAGE_MAP = {
  'cappuccino.jpg': '/images/cappuccino.jpg',
  'SavoryScone.webp': '/images/SavoryScone.webp',
  'Latte.jpg': '/images/Latte.jpg',
  'chocolat_biscotti.jpg': '/images/chocolat_biscotti.jpg',
  'Espresso_shot.webp': '/images/Espresso_shot.webp',
  'Hazelnut_Biscotti.jpg': '/images/Hazelnut_Biscotti.jpg',
  'Chocolate_Croissant.jpg': '/images/Chocolate_Croissant.jpg',
  'Dark_chocolate.jpg': '/images/Dark_chocolate.jpg',
  'Cranberry_Scone.jpg': '/images/Cranberry_Scone.jpg',
  'Croissant.jpg': '/images/Croissant.jpg',
  'almond_croissant.jpg': '/images/almond_croissant.jpg',
  'Ginger_Biscotti.webp': '/images/Ginger_Biscotti.webp',
  'oatmeal_scones.jpg': '/images/oatmeal_scones.jpg',
  'Ginger_Scone.webp': '/images/Ginger_Scone.webp',
  'Chocolate_syrup.jpg': '/images/Chocolate_syrup.jpg',
  'Hazelnut_syrup.webp': '/images/Hazelnut_syrup.webp',
  'caramel_syrup.jpg': '/images/caramel_syrup.jpg',
  'Vanilla_syrup.jpg': '/images/Vanilla_syrup.jpg',
};

export function getProductImage(imagePath) {
  return IMAGE_MAP[imagePath] || `/images/${imagePath}`;
}

export default function HomePage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [shownProducts, setShownProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [selectedCategory, searchQuery, products]);

  async function loadProducts() {
    try {
      const data = await fetchProducts();
      setProducts(data);
      setShownProducts(data);
      const cats = ['All', ...new Set(data.map(p => p.category))];
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load products:', err);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  function filterProducts() {
    let filtered = products;
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
    }
    setShownProducts(filtered);
  }

  function handleAddToCart(e, name) {
    e.stopPropagation();
    addToCart(name, 1);
    toast.success(`${name} added to cart`);
  }

  function handleProductClick(product) {
    const params = new URLSearchParams({
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description || '',
      ingredients: product.ingredients || '',
      price: product.price,
      rating: product.rating || 0,
      imagePath: product.imagePath || '',
    });
    navigate(`/details?${params.toString()}`);
  }

  if (loading) {
    return (
      <div className="home-page">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="home-page" id="home-page">
      {/* Header with search */}
      <div className="home-header">
        <div className="home-header-top">
          <div>
            <div className="home-location">Location</div>
            <div className="home-location-name">
              Greenwich Village, NYC <ChevronDown size={14} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="search-bar" style={{ flex: 1 }}>
            <Search size={18} className="search-bar-icon" />
            <input
              type="text"
              placeholder="Search coffee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="search-input"
            />
          </div>
          <button className="filter-btn" id="filter-btn">
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* Banner */}
      <div className="banner-container">
        <img src="/images/banner.png" alt="Promo Banner" className="banner-image" />
        <div className="banner-overlay">
          <span className="banner-badge">Promo</span>
          <div className="banner-title">Buy one get one FREE</div>
        </div>
      </div>

      {/* Categories */}
      <div className="categories-container" id="categories">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      <div className="products-grid" id="products-grid">
        {shownProducts.map((product, index) => (
          <div
            key={product.id || index}
            className="product-card"
            style={{ animationDelay: `${index * 50}ms` }}
            onClick={() => handleProductClick(product)}
            id={`product-${product.id}`}
          >
            <div className="product-card-image-wrapper">
              <img
                src={getProductImage(product.imagePath)}
                alt={product.name}
                className="product-card-image"
                loading="lazy"
              />
              {product.rating && (
                <div className="product-card-rating">
                  <Star size={10} fill="var(--color-star)" stroke="var(--color-star)" />
                  {product.rating}
                </div>
              )}
            </div>
            <div className="product-card-name">{product.name}</div>
            <div className="product-card-category">{product.category}</div>
            <div className="product-card-footer">
              <span className="product-card-price">${product.price.toFixed(2)}</span>
              <button
                className="product-card-add"
                onClick={(e) => handleAddToCart(e, product.name)}
                id={`add-${product.id}`}
              >
                <Plus size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
