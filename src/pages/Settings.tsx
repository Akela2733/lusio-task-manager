import React, { useState } from 'react';
import { Save, Eye, EyeOff } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';

export default function Settings() {
  const { state, dispatch } = useStore();
  const user = state.currentUser!;

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    if (newPass.length < 6) {
      setMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPass !== confirmPass) {
      setMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPass });
    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      setMsg({ type: 'success', text: 'Password updated successfully!' });
      setNewPass(''); setConfirmPass('');
    }
  };

  const renderPasswordField = (label: string, value: string, onChange: (val: string) => void, show: boolean, onToggle: () => void, id: string) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          className="form-input"
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{ paddingRight: 40 }}
          required
        />
        <button
          type="button"
          onClick={onToggle}
          style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );

  return (
    <AppLayout title="Settings">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Settings</h1>
          <p>Manage your account preferences</p>
        </div>
      </div>

      <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Profile Info */}
        <div className="card">
          <div className="card-header"><div className="card-title">Profile Information</div></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '4px 0' }}>
            <div className="user-avatar purple" style={{ width: 56, height: 56, borderRadius: 14, fontSize: 20 }}>
              {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{user.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user.email}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>
                Role: <span style={{ color: 'var(--accent-purple-light)' }}>{user.role}</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { label: 'Phone', value: user.phone || '—' },
                { label: 'Join Date', value: new Date(user.joinDate).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) },
              ].map(({ label, value }) => (
                <div key={label} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 14, color: 'var(--text-primary)' }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="card">
          <div className="card-header"><div className="card-title">Change Password</div></div>
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {renderPasswordField(
              "New Password",
              newPass,
              setNewPass,
              showNew,
              () => setShowNew(s => !s),
              "new-password"
            )}
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                id="confirm-password"
                className="form-input"
                type="password"
                value={confirmPass}
                onChange={e => setConfirmPass(e.target.value)}
                required
              />
            </div>

            {msg && (
              <div style={{
                padding: '10px 14px',
                background: msg.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${msg.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                borderRadius: 'var(--radius-md)',
                color: msg.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)',
                fontSize: 13,
              }}>
                {msg.text}
              </div>
            )}

            <button className="btn btn-primary" type="submit" style={{ alignSelf: 'flex-start' }}>
              <Save size={15} /> Update Password
            </button>
          </form>
        </div>

        {/* About */}
        <div className="card">
          <div className="card-header"><div className="card-title">About Lusio</div></div>
          <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.8 }}>
            <strong style={{ color: 'var(--text-secondary)' }}>Lusio Work Manager</strong> v1.0.0<br />
            Digital Artist Work Management System<br />
            Designed for freelance teams managing Fiverr & Upwork orders.<br />
            <br />
            <span style={{ fontSize: 12 }}>All data is stored locally in your browser.</span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
