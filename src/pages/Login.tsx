import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Palette, Eye, EyeOff, Zap, Shield, TrendingUp } from 'lucide-react';
import { useStore, generateId } from '../lib/store';
import { supabase } from '../lib/supabase';

export default function Login() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();

  const [role, setRole] = useState<'admin' | 'employee'>('admin');
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  React.useEffect(() => {
    if (state.currentUser) {
      navigate(state.currentUser.role === 'admin' ? '/dashboard' : '/my-tasks');
    }
  }, [state.currentUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignup && role === 'employee') {
      const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              phone,
              role: 'employee',
              joinDate: new Date().toISOString().split('T')[0],
            }
          }
        });
        
        if (signUpError) throw signUpError;
        setSignupSuccess(true); // Will redirect automatically if email confirm is off
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        
        if (signInError) throw signInError;
      }
    } catch (err: any) {
      const msg = err?.message || err?.error_description || JSON.stringify(err);
      setError(msg || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Panel */}
      <div className="login-left">
        <div className="login-brand">
          <div className="login-brand-icon">
            <Palette size={32} color="white" />
          </div>
          <div className="login-brand-name">Lusio</div>
          <div className="login-brand-tagline">Digital Artist Work Management</div>
        </div>

        <div className="login-features">
          <div className="login-feature">
            <div className="login-feature-dot" />
            Manage Fiverr & Upwork orders in one place
          </div>
          <div className="login-feature">
            <div className="login-feature-dot" style={{ background: 'var(--accent-cyan)' }} />
            Assign tasks to your team instantly
          </div>
          <div className="login-feature">
            <div className="login-feature-dot" style={{ background: 'var(--accent-green)' }} />
            Track revenue, profit & employee earnings
          </div>
          <div className="login-feature">
            <div className="login-feature-dot" style={{ background: 'var(--accent-amber)' }} />
            Upload & deliver files securely
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="login-right">
        <div className="login-form-wrap">
          <h2 className="login-title">{isSignup ? 'Create Account' : 'Welcome back'}</h2>
          <p className="login-subtitle">{isSignup ? 'Sign up for your workspace' : 'Sign in to your workspace'}</p>

          {/* Role Tabs */}
          <div className="role-tabs">
            <button
              className={`role-tab ${role === 'admin' ? 'active' : ''}`}
              onClick={() => { setRole('admin'); setIsSignup(false); setEmail(''); setPassword(''); setError(''); }}
              type="button"
            >
              <Shield size={14} style={{ display: 'inline', marginRight: 6 }} />
              Admin
            </button>
            <button
              className={`role-tab ${role === 'employee' ? 'active' : ''}`}
              onClick={() => { setRole('employee'); setEmail(''); setPassword(''); setError(''); }}
              type="button"
            >
              <Zap size={14} style={{ display: 'inline', marginRight: 6 }} />
              Employee
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {isSignup && role === 'employee' && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="login-name">Full Name</label>
                  <input
                    id="login-name"
                    className="form-input"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required={isSignup}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="login-phone">Phone Number</label>
                  <input
                    id="login-phone"
                    className="form-input"
                    type="tel"
                    placeholder="Enter your phone number (optional)"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                className="form-input"
                type="email"
                placeholder={role === 'admin' ? 'admin@lusio.com' : 'aisha@lusio.com'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                padding: '10px 14px',
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--accent-red)',
                fontSize: 13,
              }}>
                {error}
              </div>
            )}

            {signupSuccess && (
              <div style={{
                padding: '10px 14px',
                background: 'rgba(34,197,94,0.1)',
                border: '1px solid rgba(34,197,94,0.3)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--accent-green)',
                fontSize: 13,
              }}>
                Account created! If you are not redirected automatically, please check your email to confirm your account, then sign in.
              </div>
            )}

            <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? (isSignup ? 'Creating account...' : 'Signing in...') : (isSignup ? 'Create Account' : 'Sign In')}
            </button>
            
            {role === 'employee' && (
              <div style={{ textAlign: 'center', marginTop: 8, fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>
                  {isSignup ? 'Already have an account?' : "Don't have an account?"}
                </span>
                <button
                  type="button"
                  onClick={() => { setIsSignup(!isSignup); setError(''); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--accent-cyan)',
                    fontWeight: 600, cursor: 'pointer', marginLeft: 6, textDecoration: 'none'
                  }}
                >
                  {isSignup ? 'Sign In' : 'Create Account'}
                </button>
              </div>
            )}
          </form>

          <div className="login-hint">
            Sign in with your registered email and password.
          </div>
        </div>
      </div>
    </div>
  );
}
