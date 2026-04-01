import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRestaurants } from '../api/api';

function Restaurants() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    getRestaurants()
      .then(res => setRestaurants(res.data))
      .catch(() => setError('Failed to load restaurants. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = restaurants.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    (r.cuisine || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div className="spinner-container">
      <div className="spinner"></div>
      <p style={{ color: 'var(--text-secondary)' }}>Discovering restaurants...</p>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">🍽️ Discover Restaurants</h1>
        <p className="page-subtitle">Find your favourite cuisine and start ordering</p>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '2rem' }}>
        <input
          id="restaurant-search"
          type="text"
          className="form-control"
          placeholder="🔍 Search by restaurant name or cuisine..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: '500px', fontSize: '1rem' }}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {filtered.length === 0 && !loading ? (
        <div className="empty-state">
          <span className="empty-state-icon">🍽️</span>
          <h3>No restaurants found</h3>
          <p>Try a different search or ask admin to add restaurants.</p>
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map(restaurant => (
            <div
              key={restaurant.id}
              className="card restaurant-card fade-in-up"
              onClick={() => navigate(`/menu/${restaurant.id}`)}
              id={`restaurant-${restaurant.id}`}
            >
              {restaurant.imageUrl ? (
                <img src={restaurant.imageUrl} alt={restaurant.name} className="card-img" onError={e => { e.target.style.display = 'none'; }} />
              ) : (
                <div className="card-img-placeholder">🍴</div>
              )}
              <div className="card-body">
                <p className="restaurant-cuisine">{restaurant.cuisine || 'Various Cuisines'}</p>
                <h3 className="card-title">{restaurant.name}</h3>
                <p className="card-text" style={{ marginBottom: '0.75rem' }}>
                  {restaurant.description
                    ? restaurant.description.substring(0, 80) + (restaurant.description.length > 80 ? '...' : '')
                    : 'Serving delicious food near you'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="restaurant-rating">
                    ⭐ {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : 'New'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    📍 {restaurant.address?.split(',')[0] || 'Nearby'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Restaurants;
