import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMenu, getRestaurant, addToCart } from '../api/api';

function Menu() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [addingItem, setAddingItem] = useState(null);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    Promise.all([
      getRestaurant(restaurantId),
      getMenu(restaurantId)
    ]).then(([restRes, menuRes]) => {
      setRestaurant(restRes.data);
      setMenu(menuRes.data);
    }).catch(() => setError('Failed to load menu.'))
      .finally(() => setLoading(false));
  }, [restaurantId]);

  const categories = ['All', ...new Set(menu.map(m => m.category).filter(Boolean))];

  const filteredMenu = category === 'All' ? menu : menu.filter(m => m.category === category);

  const setQty = (id, val) => {
    setQuantities(prev => ({ ...prev, [id]: Math.max(1, val) }));
  };

  const handleAddToCart = async (item) => {
    setAddingItem(item.id);
    setError('');
    try {
      await addToCart({ menuItemId: item.id, quantity: quantities[item.id] || 1 });
      setSuccess(`✅ ${item.name} added to cart!`);
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingItem(null);
    }
  };

  if (loading) return (
    <div className="spinner-container">
      <div className="spinner"></div>
      <p style={{ color: 'var(--text-secondary)' }}>Loading menu...</p>
    </div>
  );

  return (
    <div className="page fade-in">
      {/* Restaurant Hero */}
      {restaurant && (
        <div className="menu-hero">
          <div className="menu-hero-emoji">
            {restaurant.imageUrl ? (
              <img src={restaurant.imageUrl} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }} onError={e => { e.target.replaceWith(document.createTextNode('🍴')); }} />
            ) : '🍴'}
          </div>
          <div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: '0.3rem' }}>{restaurant.name}</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              {restaurant.cuisine} • {restaurant.address}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span className="restaurant-rating">⭐ {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : 'New'}</span>
              <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem' }}>
                ← Back
              </button>
            </div>
          </div>
        </div>
      )}

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Category Filter */}
      {categories.length > 1 && (
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button
              key={cat}
              className={`btn ${category === cat ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategory(cat)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {filteredMenu.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">🍽️</span>
          <h3>No items available</h3>
          <p>This restaurant hasn't added menu items yet.</p>
        </div>
      ) : (
        <div className="grid-4">
          {filteredMenu.map(item => (
            <div key={item.id} className="card menu-item-card fade-in-up" id={`menu-item-${item.id}`}>
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="card-img" onError={e => { e.target.style.display = 'none'; }} />
              ) : (
                <div className="card-img-placeholder" style={{ height: 150, fontSize: '2.5rem' }}>🍽️</div>
              )}
              <div className="card-body">
                <p className="menu-item-category">{item.category || 'Food'}</p>
                <h3 className="card-title">{item.name}</h3>
                <p className="card-text" style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                  {item.description || 'Delicious item'}
                </p>
                <p className="menu-item-price">₹{Number(item.price).toFixed(2)}</p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem' }}>
                  <div className="qty-control">
                    <button className="qty-btn" onClick={() => setQty(item.id, (quantities[item.id] || 1) - 1)}>−</button>
                    <span style={{ fontWeight: 600, minWidth: 20, textAlign: 'center' }}>
                      {quantities[item.id] || 1}
                    </span>
                    <button className="qty-btn" onClick={() => setQty(item.id, (quantities[item.id] || 1) + 1)}>+</button>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1, fontSize: '0.8rem', padding: '0.5rem' }}
                    onClick={() => handleAddToCart(item)}
                    disabled={addingItem === item.id}
                    id={`add-cart-${item.id}`}
                  >
                    {addingItem === item.id ? '⏳' : '🛒 Add'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Cart Button */}
      <div style={{
        position: 'fixed', bottom: '2rem', right: '2rem',
        background: 'var(--primary)', borderRadius: '50px',
        padding: '0.85rem 1.5rem', cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(255, 107, 53, 0.5)',
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        fontWeight: 700, fontSize: '0.95rem',
        transition: 'var(--transition)',
        zIndex: 50
      }}
        onClick={() => navigate('/cart')}
        id="view-cart-btn"
      >
        🛒 View Cart
      </div>
    </div>
  );
}

export default Menu;
