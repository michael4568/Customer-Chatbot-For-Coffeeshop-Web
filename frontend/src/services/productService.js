const API_BASE = '/api';

export async function fetchProducts() {
  const response = await fetch(`${API_BASE}/products`);
  if (!response.ok) throw new Error('Failed to fetch products');
  return response.json();
}

export async function fetchProductsByCategory(category) {
  const response = await fetch(`${API_BASE}/products/category/${encodeURIComponent(category)}`);
  if (!response.ok) throw new Error('Failed to fetch products');
  return response.json();
}

export async function fetchCategories() {
  const response = await fetch(`${API_BASE}/products/categories`);
  if (!response.ok) throw new Error('Failed to fetch categories');
  return response.json();
}

export async function searchProducts(query) {
  const response = await fetch(`${API_BASE}/products/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error('Failed to search products');
  return response.json();
}
