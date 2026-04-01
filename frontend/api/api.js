import axios from 'axios';

// Axios instance — withCredentials ensures session cookie is sent
const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── AUTH ─────────────────────────────────────────────────────
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const logoutUser = () => api.post('/auth/logout');
export const getCurrentUser = () => api.get('/auth/me');

// ─── RESTAURANTS ──────────────────────────────────────────────
export const getRestaurants = () => api.get('/restaurants');
export const getRestaurant = (id) => api.get(`/restaurants/${id}`);
export const getMenu = (restaurantId) => api.get(`/menu/${restaurantId}`);

// ─── CART ─────────────────────────────────────────────────────
export const getCart = () => api.get('/cart');
export const addToCart = (data) => api.post('/cart/add', data);
export const updateCartItem = (cartItemId, quantity) =>
  api.put(`/cart/update`, null, { params: { cartItemId, quantity } });
export const removeFromCart = (cartItemId) => api.delete(`/cart/remove/${cartItemId}`);
export const clearCart = () => api.delete('/cart/clear');

// ─── ORDERS ───────────────────────────────────────────────────
export const placeOrder = () => api.post('/order/place');
export const cancelOrder = (orderId) => api.put(`/order/cancel/${orderId}`);
export const getOrderHistory = () => api.get('/order/history');

// ─── RATINGS ──────────────────────────────────────────────────
export const submitRating = (data) => api.post('/rating', data);
export const getRestaurantRatings = (restaurantId) => api.get(`/restaurant/${restaurantId}/rating`);

// ─── ADMIN ────────────────────────────────────────────────────
export const addRestaurant = (data) => api.post('/admin/restaurants', data);
export const addMenuItem = (data) => api.post('/admin/menu', data);
export const getAllOrdersAdmin = () => api.get('/admin/orders');
export const updateOrderStatusAdmin = (orderId, status) => 
  api.put(`/admin/orders/${orderId}/status`, null, { params: { status } });

export default api;
