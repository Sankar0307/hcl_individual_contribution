import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCart, updateCartItem, removeFromCart, placeOrder } from '../api/api';

function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCart = () => {
    return getCart()
      .then(res => setCart(res.data))
      .catch(() => setError('Failed to load cart'));
  };

  useEffect(() => {
    fetchCart().finally(() => setLoading(false));
  }, []);

  const handleUpdate = async (cartItemId, quantity) => {
    try {
      const res = await updateCartItem(cartItemId, quantity);
      setCart(res.data);
    } catch (err) {
      setError('Failed to update item');
    }
  };

  const handleRemove = async (cartItemId) => {
    try {
      const res = await removeFromCart(cartItemId);
      setCart(res.data);
    } catch (err) {
      setError('Failed to remove item');
    }
  };

  const handlePlaceOrder = async () => {
    if (!cart.items || cart.items.length === 0) {
      setError('Your cart is empty!');
      return;
    }
    setPlacing(true);
    setError('');
    try {
      await placeOrder();
      setSuccess('🎉 Order placed successfully! Check your email for confirmation.');
      setCart({ items: [], totalAmount: 0 });
      setTimeout(() => navigate('/orders'), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order. Try again.');
    } finally {
      setPlacing(false);
    }
  };

  const deliveryFee = cart.items?.length > 0 ? 40 : 0;
  const taxes = cart.totalAmount ? (Number(cart.totalAmount) * 0.05).toFixed(2) : '0.00';
  const grandTotal = cart.totalAmount ? (Number(cart.totalAmount) + deliveryFee + parseFloat(taxes)).toFixed(2) : '0.00';

  if (loading) return (
    <div className="spinner-container">
      <div className="spinner"></div>
      <p style={{ color: 'var(--text-secondary)' }}>Loading cart...</p>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">🛒 Your Cart</h1>
        <p className="page-subtitle">
          {cart.items?.length > 0 ? `${cart.items.length} item(s) in your cart` : 'Your cart is empty'}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {cart.items?.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">🛒</span>
          <h3>Your cart is empty</h3>
          <p>Browse restaurants and add items to get started!</p>
          <button className="btn btn-primary btn-lg" style={{ marginTop: '1rem' }} onClick={() => navigate('/')}>
            Browse Restaurants
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          {/* Cart Items */}
          <div>
            {cart.items.map(item => (
              <div key={item.cartItemId} className="cart-item" id={`cart-item-${item.cartItemId}`}>
                <div className="cart-item-img">
                  {item.menuItemImage ? (
                    <img src={item.menuItemImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} onError={e => { e.target.textContent = '🍽️'; }} />
                  ) : '🍽️'}
                </div>
                <div className="cart-item-info">
                  <p className="cart-item-name">{item.menuItemName}</p>
                  <p className="cart-item-price">₹{Number(item.price).toFixed(2)} each</p>
                  <p style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                    Subtotal: ₹{Number(item.subtotal).toFixed(2)}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="qty-control">
                    <button className="qty-btn" onClick={() => handleUpdate(item.cartItemId, item.quantity - 1)}>−</button>
                    <span style={{ fontWeight: 700, minWidth: 24, textAlign: 'center' }}>{item.quantity}</span>
                    <button className="qty-btn" onClick={() => handleUpdate(item.cartItemId, item.quantity + 1)}>+</button>
                  </div>
                  <button
                    className="btn btn-danger"
                    style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem' }}
                    onClick={() => handleRemove(item.cartItemId)}
                    id={`remove-${item.cartItemId}`}
                  >
                    🗑️ Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="cart-summary">
            <h3>📋 Order Summary</h3>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{Number(cart.totalAmount).toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span>₹{deliveryFee}.00</span>
            </div>
            <div className="summary-row">
              <span>Taxes (5%)</span>
              <span>₹{taxes}</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span className="amount">₹{grandTotal}</span>
            </div>

            <button
              className="btn btn-primary btn-full btn-lg"
              style={{ marginTop: '1.25rem' }}
              onClick={handlePlaceOrder}
              disabled={placing}
              id="place-order-btn"
            >
              {placing ? '⏳ Placing Order...' : '🚀 Place Order'}
            </button>

            <button
              className="btn btn-secondary btn-full"
              style={{ marginTop: '0.75rem' }}
              onClick={() => navigate('/')}
            >
              + Add More Items
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
