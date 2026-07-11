import React, { useState } from 'react';
import { Pencil, Plus, Zap, Star, Crown } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Modal from '../components/ui/Modal';
import { useStore, generateId } from '../lib/store';
import type { Package } from '../lib/types';

const packageIcons = { Basic: Zap, Standard: Star, Premium: Crown };
const packageColors = { Basic: 'basic', Standard: 'standard', Premium: 'premium' };
const iconColors = {
  Basic: 'var(--accent-blue)',
  Standard: 'var(--accent-purple-light)',
  Premium: 'var(--accent-amber)',
};

export default function Packages() {
  const { state, dispatch } = useStore();
  const { packages } = state;

  const [showEdit, setShowEdit] = useState<Package | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', price: 0, description: '' });

  const openEdit = (pkg: Package) => {
    setForm({ name: pkg.name, price: pkg.price, description: pkg.description });
    setShowEdit(pkg);
  };

  const handleEditSave = () => {
    if (!showEdit) return;
    dispatch({ type: 'UPDATE_PACKAGE', payload: { ...showEdit, ...form } });
    setShowEdit(null);
  };

  const handleCreate = () => {
    dispatch({
      type: 'ADD_PACKAGE',
      payload: { id: generateId('pkg'), ...form },
    });
    setShowCreate(false);
    setForm({ name: '', price: 0, description: '' });
  };

  const renderPackageForm = (onSubmit: () => void, label: string) => (
    <>
      <div className="form-group">
        <label className="form-label">Package Name</label>
        <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Basic, Standard, Premium" required />
      </div>
      <div className="form-group">
        <label className="form-label">Price (Rs.)</label>
        <input className="form-input" type="number" min={0} value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} />
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What's included in this package?" />
      </div>
      <div className="modal-footer" style={{ padding: 0, border: 'none' }}>
        <button className="btn btn-secondary" type="button" onClick={() => { setShowEdit(null); setShowCreate(false); }}>Cancel</button>
        <button className="btn btn-primary" type="button" onClick={onSubmit}>{label}</button>
      </div>
    </>
  );

  return (
    <AppLayout title="Packages">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Packages</h1>
          <p>Manage your service tiers and pricing</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', price: 0, description: '' }); setShowCreate(true); }} id="add-package-btn">
          <Plus size={16} /> New Package
        </button>
      </div>

      <div className="package-grid">
        {packages.map(pkg => {
          const colorClass = (packageColors as any)[pkg.name] ?? 'basic';
          const Icon = (packageIcons as any)[pkg.name] ?? Star;
          const iconColor = (iconColors as any)[pkg.name] ?? 'var(--accent-purple-light)';
          const ordersCount = state.orders.filter(o => o.packageId === pkg.id).length;

          return (
            <div key={pkg.id} className={`package-card ${colorClass}`}>
              <div className="package-badge" style={{ color: iconColor }}>
                <Icon size={14} />
                {pkg.name}
              </div>
              <div className="package-price">
                Rs.<span>{pkg.price.toLocaleString()}</span>
              </div>
              <div className="package-price-sub">per order</div>
              <div className="package-desc">{pkg.description || 'No description'}</div>

              <div style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                marginBottom: 16,
                padding: '6px 10px',
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-sm)',
                display: 'inline-block',
              }}>
                {ordersCount} order{ordersCount !== 1 ? 's' : ''} used
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => openEdit(pkg)}
                  id={`edit-pkg-${pkg.id}`}
                >
                  <Pencil size={13} /> Edit Package
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal isOpen={!!showEdit} onClose={() => setShowEdit(null)} title="Edit Package" size="sm">
        {renderPackageForm(handleEditSave, "Save Changes")}
      </Modal>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Package" size="sm">
        {renderPackageForm(handleCreate, "Create Package")}
      </Modal>
    </AppLayout>
  );
}
