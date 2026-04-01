import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser } from '../api/api';
import { useAuth } from '../context/AuthContext';

function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [role, setRole] = useState('USER');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginUser({ ...form, role });
      setUser(res.data);
      navigate(res.data.role === 'ADMIN' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container fade-in-up">
        <div className="auth-card">
          <div className="auth-logo">
            <span className="auth-logo-icon">🍕</span>
            <h1>FoodOrder</h1>
            <p>Sign in to your account</p>
          </div>

          {/* Role Tabs */}
          <div className="role-tabs">
            <button
              className={`role-tab ${role === 'USER' ? 'active' : ''}`}
              onClick={() => setRole('USER')}
              type="button"
              id="role-user"
            >
              👤 Customer
            </button>
            <button
              className={`role-tab ${role === 'ADMIN' ? 'active' : ''}`}
              onClick={() => setRole('ADMIN')}
              type="button"
              id="role-admin"
            >
              ⚙️ Admin
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder="your@email.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              id="login-submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
            >
              {loading ? '⏳ Signing in...' : '🚀 Sign In'}
            </button>
          </form>

          {role === 'USER' && (
            <p className="auth-divider">
              Don't have an account?{' '}
              <span className="auth-link" onClick={() => navigate('/register')} id="go-register">
                Register here
              </span>
            </p>
          )}

          {role === 'ADMIN' && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--bg-glass)', borderRadius: 'var(--radius-sm)' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Default admin: <strong style={{ color: 'var(--text-secondary)' }}>For user there is no admin access</strong> 
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
