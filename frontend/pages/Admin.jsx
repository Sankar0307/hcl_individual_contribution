import { useState, useEffect } from 'react';
import { addRestaurant, addMenuItem, getAllOrdersAdmin, updateOrderStatusAdmin } from '../api/api';

const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

function Admin() {
  const [restaurantForm, setRestaurantForm] = useState({
    name: '', description: '', address: '', cuisine: '', imageUrl: ''
  });
  const [menuForm, setMenuForm] = useState({
    restaurantId: '', name: '', description: '', price: '', category: '', imageUrl: ''
  });
  const [restLoading, setRestLoading] = useState(false);
  const [menuLoading, setMenuLoading] = useState(false);
  const [restSuccess, setRestSuccess] = useState('');
  const [menuSuccess, setMenuSuccess] = useState('');
  const [restError, setRestError] = useState('');
  const [menuError, setMenuError] = useState('');

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await getAllOrdersAdmin();
      setOrders(res.data);
    } catch (err) {
      setOrdersError('Failed to load orders');
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateOrderStatusAdmin(orderId, newStatus);
      fetchOrders();
    } catch (err) {
      alert('Failed to update status: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRestaurantSubmit = async (e) => {
    e.preventDefault();
    setRestLoading(true);
    setRestError('');
    setRestSuccess('');
    try {
      const res = await addRestaurant(restaurantForm);
      setRestSuccess(`✅ Restaurant "${res.data.name}" added! (ID: ${res.data.id})`);
      setRestaurantForm({ name: '', description: '', address: '', cuisine: '', imageUrl: '' });
    } catch (err) {
      setRestError(err.response?.data?.message || 'Failed to add restaurant');
    } finally {
      setRestLoading(false);
    }
  };

  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    setMenuLoading(true);
    setMenuError('');
    setMenuSuccess('');
    try {
      const res = await addMenuItem({
        ...menuForm,
        restaurantId: Number(menuForm.restaurantId),
        price: parseFloat(menuForm.price)
      });
      setMenuSuccess(`✅ Menu item "${res.data.name}" added successfully!`);
      setMenuForm({ restaurantId: '', name: '', description: '', price: '', category: '', imageUrl: '' });
    } catch (err) {
      setMenuError(err.response?.data?.message || 'Failed to add menu item');
    } finally {
      setMenuLoading(false);
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">⚙️ Admin Panel</h1>
        <p className="page-subtitle">Manage restaurants and menu items</p>
      </div>

      <div className="admin-grid">
        {/* Add Restaurant */}
        <div className="admin-form-card">
          <h3>🏪 Add Restaurant</h3>
          {restError && <div className="alert alert-error">{restError}</div>}
          {restSuccess && <div className="alert alert-success">{restSuccess}</div>}
          <form onSubmit={handleRestaurantSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="rest-name">Restaurant Name *</label>
              <input id="rest-name" className="form-control" placeholder="e.g. The Spice Hub"
                value={restaurantForm.name}
                onChange={e => setRestaurantForm({ ...restaurantForm, name: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rest-cuisine">Cuisine Type</label>
              <input id="rest-cuisine" className="form-control" placeholder="e.g. North Indian, Italian"
                value={restaurantForm.cuisine}
                onChange={e => setRestaurantForm({ ...restaurantForm, cuisine: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rest-address">Address *</label>
              <input id="rest-address" className="form-control" placeholder="Full address"
                value={restaurantForm.address}
                onChange={e => setRestaurantForm({ ...restaurantForm, address: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rest-description">Description</label>
              <textarea id="rest-description" className="form-control" rows={3} placeholder="Brief description"
                value={restaurantForm.description}
                onChange={e => setRestaurantForm({ ...restaurantForm, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rest-image">Image URL</label>
              <input id="rest-image" className="form-control" placeholder="https://..."
                value={restaurantForm.imageUrl}
                onChange={e => setRestaurantForm({ ...restaurantForm, imageUrl: e.target.value })} />
            </div>
            <button type="submit" id="add-restaurant-btn" className="btn btn-primary btn-full" disabled={restLoading}>
              {restLoading ? '⏳ Adding...' : '➕ Add Restaurant'}
            </button>
          </form>
        </div>

        {/* Add Menu Item */}
        <div className="admin-form-card">
          <h3>🍽️ Add Menu Item</h3>
          {menuError && <div className="alert alert-error">{menuError}</div>}
          {menuSuccess && <div className="alert alert-success">{menuSuccess}</div>}
          <form onSubmit={handleMenuSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-restaurant-id">Restaurant ID *</label>
              <input id="menu-restaurant-id" type="number" className="form-control" placeholder="Enter Restaurant ID"
                value={menuForm.restaurantId}
                onChange={e => setMenuForm({ ...menuForm, restaurantId: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-item-name">Item Name *</label>
              <input id="menu-item-name" className="form-control" placeholder="e.g. Butter Chicken"
                value={menuForm.name}
                onChange={e => setMenuForm({ ...menuForm, name: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-category">Category</label>
              <input id="menu-category" className="form-control" placeholder="e.g. Main Course, Starter"
                value={menuForm.category}
                onChange={e => setMenuForm({ ...menuForm, category: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-price">Price (₹) *</label>
              <input id="menu-price" type="number" step="0.01" className="form-control" placeholder="e.g. 299.00"
                value={menuForm.price}
                onChange={e => setMenuForm({ ...menuForm, price: e.target.value })}
                required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-description">Description</label>
              <textarea id="menu-description" className="form-control" rows={2} placeholder="Item description"
                value={menuForm.description}
                onChange={e => setMenuForm({ ...menuForm, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="menu-image">Image URL</label>
              <input id="menu-image" className="form-control" placeholder="https://..."
                value={menuForm.imageUrl}
                onChange={e => setMenuForm({ ...menuForm, imageUrl: e.target.value })} />
            </div>
            <button type="submit" id="add-menu-btn" className="btn btn-primary btn-full" disabled={menuLoading}>
              {menuLoading ? '⏳ Adding...' : '➕ Add Menu Item'}
            </button>
          </form>
        </div>
      </div>

      {/* Manage Orders Section */}
      <div className="admin-form-card" style={{ marginTop: '2rem' }}>
        <h3>📦 Manage Orders</h3>
        {ordersError && <div className="alert alert-error">{ordersError}</div>}
        {ordersLoading ? (
          <p>Loading orders...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', marginTop: '1rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem' }}>Order ID</th>
                  <th style={{ padding: '0.75rem' }}>Amount</th>
                  <th style={{ padding: '0.75rem' }}>Date</th>
                  <th style={{ padding: '0.75rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan="4" style={{ padding: '1rem', textAlign: 'center' }}>No orders found.</td></tr>
                ) : (
                  orders.map(order => (
                    <tr key={order.orderId} style={{ borderBottom: '1px solid var(--bg-glass-border)' }}>
                      <td style={{ padding: '0.75rem' }}>#{order.orderId}</td>
                      <td style={{ padding: '0.75rem' }}>₹{Number(order.totalAmount).toFixed(2)}</td>
                      <td style={{ padding: '0.75rem' }}>{new Date(order.createdAt).toLocaleString()}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <select
                          className="form-control"
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.orderId, e.target.value)}
                          style={{ padding: '0.25rem', width: 'auto', display: 'inline-block' }}
                        >
                          {STATUS_OPTIONS.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info card */}
      <div style={{
        marginTop: '2rem',
        padding: '1.25rem 1.5rem',
        background: 'var(--bg-card)',
        border: '1px solid var(--bg-glass-border)',
        borderRadius: 'var(--radius)',
        fontSize: '0.875rem',
        color: 'var(--text-secondary)'
      }}>
        <strong style={{ color: 'var(--accent)' }}>💡 Tip:</strong> After adding a restaurant, note the ID from the success message and use it when adding menu items.
      </div>
    </div>
  );
}

export default Admin;
