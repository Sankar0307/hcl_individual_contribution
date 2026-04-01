import { useEffect, useState } from 'react';
import { getOrderHistory, cancelOrder, submitRating } from '../api/api';

const STATUS_CONFIG = {
  PENDING: { label: 'Pending', badge: 'badge-warning', emoji: '⏳' },
  CONFIRMED: { label: 'Confirmed', badge: 'badge-info', emoji: '✅' },
  PREPARING: { label: 'Preparing', badge: 'badge-info', emoji: '👨‍🍳' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', badge: 'badge-primary', emoji: '🚴' },
  DELIVERED: { label: 'Delivered', badge: 'badge-success', emoji: '🎉' },
  CANCELLED: { label: 'Cancelled', badge: 'badge-danger', emoji: '❌' },
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function RatingModal({ order, onClose, onSubmit }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [review, setReview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const restaurantId = order.items?.[0]?.restaurantId;

  const handleSubmit = async () => {
    if (!rating) { setError('Please select a rating'); return; }
    if (!restaurantId) { setError('Could not determine restaurant'); return; }
    setLoading(true);
    try {
      await onSubmit({ restaurantId, orderId: order.orderId, rating, review });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit rating');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>⭐ Rate Your Order</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
          Order #{order.orderId} from {order.items?.[0]?.restaurantName}
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="star-rating" style={{ marginBottom: '1rem' }}>
          {[1,2,3,4,5].map(s => (
            <span
              key={s}
              className="star"
              style={{ color: s <= (hover || rating) ? '#fdcb6e' : 'var(--text-muted)' }}
              onClick={() => setRating(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
            >★</span>
          ))}
        </div>
        <div className="form-group">
          <textarea
            className="form-control"
            placeholder="Write a review (optional)..."
            value={review}
            onChange={e => setReview(e.target.value)}
            rows={3}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmit} disabled={loading}>
            {loading ? 'Submitting...' : '⭐ Submit Rating'}
          </button>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [ratingOrder, setRatingOrder] = useState(null);

  const fetchOrders = () => {
    return getOrderHistory()
      .then(res => setOrders(res.data))
      .catch(() => setError('Failed to load orders'));
  };

  useEffect(() => {
    fetchOrders().finally(() => setLoading(false));
  }, []);

  const handleCancel = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await cancelOrder(orderId);
      setSuccess('Order cancelled successfully');
      fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  const handleRatingSubmit = async (data) => {
    await submitRating(data);
    setSuccess('Rating submitted! Thank you for your feedback.');
    fetchOrders();
  };

  if (loading) return (
    <div className="spinner-container">
      <div className="spinner"></div>
      <p style={{ color: 'var(--text-secondary)' }}>Loading order history...</p>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">📦 Order History</h1>
        <p className="page-subtitle">{orders.length} order(s) placed</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">✅ {success}</div>}

      {orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📦</span>
          <h3>No orders yet</h3>
          <p>Place your first order to see it here!</p>
        </div>
      ) : (
        <div>
          {orders.map(order => {
            const statusCfg = STATUS_CONFIG[order.status] || { label: order.status, badge: 'badge-info', emoji: '📋' };
            const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
            const canRate = order.status === 'DELIVERED';

            return (
              <div key={order.orderId} className="order-card fade-in-up" id={`order-${order.orderId}`}>
                <div className="order-header">
                  <div>
                    <p className="order-id">#{order.orderId}</p>
                    <p className="order-date">📅 {formatDate(order.createdAt)}</p>
                  </div>
                  <span className={`badge ${statusCfg.badge}`}>
                    {statusCfg.emoji} {statusCfg.label}
                  </span>
                </div>

                <div className="order-items-list">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="order-item-row">
                      <span>🍽️ {item.menuItemName} ×{item.quantity}</span>
                      <span>₹{Number(item.subtotal).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  📍 {order.deliveryAddress}
                </div>

                <div className="order-footer">
                  <span className="order-total">Total: ₹{Number(order.totalAmount).toFixed(2)}</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {canRate && (
                      <button
                        className="btn btn-success"
                        style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                        onClick={() => setRatingOrder(order)}
                        id={`rate-${order.orderId}`}
                      >
                        ⭐ Rate
                      </button>
                    )}
                    {canCancel && (
                      <button
                        className="btn btn-danger"
                        style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                        onClick={() => handleCancel(order.orderId)}
                        id={`cancel-${order.orderId}`}
                      >
                        ✕ Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {ratingOrder && (
        <RatingModal
          order={ratingOrder}
          onClose={() => setRatingOrder(null)}
          onSubmit={handleRatingSubmit}
        />
      )}
    </div>
  );
}

export default Orders;
