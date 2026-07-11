import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Phone, Mail, Calendar, Users } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useStore, generateId } from '../lib/store';
import type { User } from '../lib/types';

const avatarColors = ['purple', 'blue', 'green', 'amber'];
function getAvatarColor(name: string) {
  return avatarColors[name.charCodeAt(0) % avatarColors.length];
}
function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

type EmployeeForm = Omit<User, 'id' | 'role'>;
const defaultForm: EmployeeForm = {
  name: '',
  email: '',
  phone: '',
  joinDate: new Date().toISOString().split('T')[0],
  active: true,
};

export default function Employees() {
  const { state, dispatch } = useStore();
  const employees = state.users.filter(u => u.role === 'employee');

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<User | null>(null);
  const [showDelete, setShowDelete] = useState<User | null>(null);
  const [form, setForm] = useState<EmployeeForm>(defaultForm);
  const [search, setSearch] = useState('');

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  );

  const update = (field: keyof EmployeeForm, value: any) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const openEdit = (user: User) => {
    const { id, role, ...rest } = user;
    setForm(rest);
    setShowEdit(user);
  };

  const handleCreate = () => {
    dispatch({
      type: 'ADD_USER',
      payload: { ...form, id: generateId('user'), role: 'employee' },
    });
    setShowCreate(false);
    setForm(defaultForm);
  };

  const handleEdit = () => {
    if (!showEdit) return;
    dispatch({ type: 'UPDATE_USER', payload: { ...showEdit, ...form } });
    setShowEdit(null);
  };

  const handleDelete = () => {
    if (!showDelete) return;
    dispatch({ type: 'DELETE_USER', payload: showDelete.id });
    setShowDelete(null);
  };

  const toggleActive = (user: User) => {
    dispatch({ type: 'UPDATE_USER', payload: { ...user, active: !user.active } });
  };

  const renderEmployeeFormFields = (onSubmit: () => void, label: string) => (
    <>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input className="form-input" value={form.name} onChange={e => update('name', e.target.value)} placeholder="Aisha Khan" required />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="aisha@lusio.com" required />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Phone</label>
          <input className="form-input" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="+92 300 1234567" />
        </div>
        <div className="form-group">
          <label className="form-label">Join Date</label>
          <input className="form-input" type="date" value={form.joinDate} onChange={e => update('joinDate', e.target.value)} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={form.active ? 'active' : 'inactive'} onChange={e => update('active', e.target.value === 'active')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>
      <div className="modal-footer" style={{ padding: 0, border: 'none' }}>
        <button className="btn btn-secondary" type="button" onClick={() => { setShowCreate(false); setShowEdit(null); }}>Cancel</button>
        <button className="btn btn-primary" type="button" onClick={onSubmit}>{label}</button>
      </div>
    </>
  );

  return (
    <AppLayout title="Employees">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Employees</h1>
          <p>{employees.length} team member{employees.length !== 1 ? 's' : ''} · {employees.filter(e => e.active).length} active</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(defaultForm); setShowCreate(true); }} id="add-employee-btn">
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Search */}
      <div className="toolbar" style={{ marginBottom: 20 }}>
        <div className="search-input-wrap" style={{ maxWidth: 360 }}>
          <input className="form-input" placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} id="employee-search" style={{ paddingLeft: 12 }} />
        </div>
      </div>

      {/* Employee Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" style={{ opacity: 0.3, display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <Users size={48} />
          </div>
          <h3>No employees found</h3>
          <p>Add team members to get started</p>
        </div>
      ) : (
        <div className="employee-grid">
          {filtered.map(emp => {
            const color = getAvatarColor(emp.name);
            const assignedOrders = state.orders.filter(o => o.assignedEmployeeId === emp.id && o.status !== 'Completed').length;
            return (
              <div key={emp.id} className="employee-card">
                <div className={`employee-avatar ${color}`}>
                  {getInitials(emp.name)}
                </div>
                <div className="employee-info">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div className="employee-name">{emp.name}</div>
                    <Badge status={emp.active ? 'active' : 'inactive'} />
                  </div>
                  <div className="employee-email">{emp.email}</div>
                  <div className="employee-meta">
                    <span><Phone size={11} style={{ display: 'inline', marginRight: 3 }} />{emp.phone || '—'}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    <Calendar size={11} style={{ display: 'inline', marginRight: 3 }} />
                    Joined {new Date(emp.joinDate).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                    &nbsp;·&nbsp; {assignedOrders} active order{assignedOrders !== 1 ? 's' : ''}
                  </div>
                  <div className="employee-actions">
                    <button
                      className={`btn btn-sm ${emp.active ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => toggleActive(emp)}
                      id={`toggle-emp-${emp.id}`}
                    >
                      {emp.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button className="btn btn-secondary btn-sm btn-icon" onClick={() => openEdit(emp)} id={`edit-emp-${emp.id}`} title="Edit">
                      <Pencil size={13} />
                    </button>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => setShowDelete(emp)} id={`delete-emp-${emp.id}`} title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Add Employee" size="md">
        {renderEmployeeFormFields(handleCreate, "Add Employee")}
      </Modal>
      <Modal isOpen={!!showEdit} onClose={() => setShowEdit(null)} title="Edit Employee" size="md">
        {renderEmployeeFormFields(handleEdit, "Save Changes")}
      </Modal>
      <Modal isOpen={!!showDelete} onClose={() => setShowDelete(null)} title="Remove Employee" size="sm">
        <div className="confirm-icon"><Trash2 size={26} /></div>
        <div className="confirm-text">
          <h3>Remove {showDelete?.name}?</h3>
          <p>This employee will be permanently removed from the system.</p>
        </div>
        <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 8 }}>
          <button className="btn btn-secondary" onClick={() => setShowDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete}>Remove</button>
        </div>
      </Modal>
    </AppLayout>
  );
}
