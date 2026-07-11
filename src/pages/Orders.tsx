import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Pencil, Trash2, UserCheck, AlertTriangle } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useStore, generateId } from '../lib/store';
import type { Order, OrderStatus } from '../lib/types';

const STATUSES: OrderStatus[] = ['Pending', 'Assigned', 'InProgress', 'Review', 'Completed'];
const PLATFORMS = ['Fiverr', 'Upwork', 'Direct', 'Other'];
const PER_PAGE = 10;

type FormData = Omit<Order, 'id' | 'files' | 'createdAt' | 'profit' | 'orderAmount' | 'employeePayment'> & {
  orderAmount: number | string;
  employeePayment: number | string;
};

const defaultForm: FormData = {
  clientName: '',
  platform: 'Fiverr',
  title: '',
  packageId: '',
  deadline: '',
  assignedEmployeeId: null,
  status: 'Pending',
  notes: '',
  orderAmount: 0,
  employeePayment: 0,
};

export default function Orders() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const { orders, packages, users } = state;
  const isAdmin = state.currentUser?.role === 'admin';

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('');
  const [page, setPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<Order | null>(null);
  const [showDelete, setShowDelete] = useState<Order | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);

  const employees = users.filter(u => u.role === 'employee' && u.active);

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const q = search.toLowerCase();
      const matchSearch = !q || o.title.toLowerCase().includes(q) || o.clientName.toLowerCase().includes(q) || o.id.toLowerCase().includes(q);
      const matchStatus = !filterStatus || o.status === filterStatus;
      const matchPlatform = !filterPlatform || o.platform === filterPlatform;
      return matchSearch && matchStatus && matchPlatform;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, search, filterStatus, filterPlatform]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const getPackageName = (id: string) => packages.find(p => p.id === id)?.name ?? '—';
  const getEmployeeName = (id: string | null) => id ? (users.find(u => u.id === id)?.name ?? '—') : '—';

  const openCreate = () => {
    setForm({ ...defaultForm, packageId: packages[0]?.id ?? '' });
    setShowCreate(true);
  };

  const openEdit = (order: Order) => {
    const { id, files, createdAt, profit, ...rest } = order;
    setForm(rest);
    setShowEdit(order);
  };

  const updateForm = (field: keyof FormData, value: any) => {
    setForm(prev => {
      const updated = { ...prev, [field]: value };
      // Auto-set amount from package
      if (field === 'packageId') {
        const pkg = packages.find(p => p.id === value);
        if (pkg) updated.orderAmount = pkg.price;
      }
      // Auto-update status when employee assigned
      if (field === 'assignedEmployeeId' && value && updated.status === 'Pending') {
        updated.status = 'Assigned';
      }
      return updated;
    });
  };

  const handleCreate = () => {
    const amount = Number(form.orderAmount) || 0;
    const payment = Number(form.employeePayment) || 0;
    const profit = amount - payment;
    const order: Order = {
      ...form,
      orderAmount: amount,
      employeePayment: payment,
      id: `ORD-${String(orders.length + 1).padStart(3, '0')}`,
      profit,
      files: [],
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_ORDER', payload: order });
    setShowCreate(false);
  };

  const handleEdit = () => {
    if (!showEdit) return;
    const amount = Number(form.orderAmount) || 0;
    const payment = Number(form.employeePayment) || 0;
    const profit = amount - payment;
    dispatch({
      type: 'UPDATE_ORDER',
      payload: { ...showEdit, ...form, orderAmount: amount, employeePayment: payment, profit },
    });
    setShowEdit(null);
  };

  const handleDelete = () => {
    if (!showDelete) return;
    dispatch({ type: 'DELETE_ORDER', payload: showDelete.id });
    setShowDelete(null);
  };

  const deadlineColor = (deadline: string) => {
    const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
    if (days < 0) return 'var(--accent-red)';
    if (days <= 2) return 'var(--accent-amber)';
    return 'var(--text-muted)';
  };

  const renderOrderForm = (onSubmit: () => void, label: string) => (
    <>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Client Name</label>
          <input className="form-input" value={form.clientName} onChange={e => updateForm('clientName', e.target.value)} placeholder="John Smith" required />
        </div>
        <div className="form-group">
          <label className="form-label">Platform</label>
          <select className="form-select" value={form.platform} onChange={e => updateForm('platform', e.target.value)}>
            {PLATFORMS.map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Order Title</label>
        <input className="form-input" value={form.title} onChange={e => updateForm('title', e.target.value)} placeholder="Logo Design for Startup" required />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Package</label>
          {packages.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--accent-amber)', padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={14} /> No packages yet. <a href="/packages" style={{ color: 'var(--accent-cyan)' }}>Create packages first</a>.
            </div>
          ) : (
            <select className="form-select" value={form.packageId} onChange={e => updateForm('packageId', e.target.value)}>
              <option value="">— Select a package —</option>
              {packages.map(p => <option key={p.id} value={p.id}>{p.name} — Rs.{p.price}</option>)}
            </select>
          )}
        </div>
        <div className="form-group">
          <label className="form-label">Deadline</label>
          <input className="form-input" type="date" value={form.deadline} onChange={e => updateForm('deadline', e.target.value)} required />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Order Amount (Rs.)</label>
          <input className="form-input" type="number" min={0} value={form.orderAmount} onChange={e => updateForm('orderAmount', e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label className="form-label">Employee Payment (Rs.)</label>
          <input className="form-input" type="number" min={0} value={form.employeePayment} onChange={e => updateForm('employeePayment', e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Assign Employee</label>
          <select className="form-select" value={form.assignedEmployeeId ?? ''} onChange={e => updateForm('assignedEmployeeId', e.target.value || null)}>
            <option value="">— Unassigned —</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={e => updateForm('status', e.target.value as OrderStatus)}>
            {STATUSES.map(s => <option key={s} value={s}>{s === 'InProgress' ? 'In Progress' : s}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-textarea" value={form.notes} onChange={e => updateForm('notes', e.target.value)} placeholder="Any special instructions..." />
      </div>

      {Number(form.orderAmount) > 0 && (
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 13,
        }}>
          <span style={{ color: 'var(--text-muted)' }}>Profit</span>
          <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>
            Rs.{(Number(form.orderAmount) - Number(form.employeePayment)).toLocaleString()}
          </span>
        </div>
      )}

      <div className="modal-footer" style={{ padding: 0, border: 'none' }}>
        <button className="btn btn-secondary" type="button" onClick={() => { setShowCreate(false); setShowEdit(null); }}>Cancel</button>
        <button className="btn btn-primary" type="button" onClick={onSubmit}>{label}</button>
      </div>
    </>
  );

  return (
    <AppLayout title="Orders">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Orders</h1>
          <p>{filtered.length} order{filtered.length !== 1 ? 's' : ''} found</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openCreate} id="create-order-btn">
            <Plus size={16} /> New Order
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-input-wrap">
          <Search size={15} className="search-icon" />
          <input
            className="form-input"
            placeholder="Search orders..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            id="order-search"
          />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} id="filter-status">
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s === 'InProgress' ? 'In Progress' : s}</option>)}
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={filterPlatform} onChange={e => { setFilterPlatform(e.target.value); setPage(1); }} id="filter-platform">
          <option value="">All Platforms</option>
          {PLATFORMS.map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Client</th>
              <th>Title</th>
              <th>Platform</th>
              <th>Package</th>
              <th>Deadline</th>
              <th>Assigned To</th>
              <th>Status</th>
              {isAdmin && <th>Amount</th>}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 10 : 9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No orders found
                </td>
              </tr>
            ) : paginated.map(order => (
              <tr key={order.id}>
                <td><span className="td-mono">{order.id}</span></td>
                <td><span className="td-primary">{order.clientName}</span></td>
                <td>
                  <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, maxWidth: 180, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {order.title}
                  </span>
                </td>
                <td><span className="platform-pill">{order.platform}</span></td>
                <td>{getPackageName(order.packageId)}</td>
                <td>
                  <span style={{ fontSize: 13, color: deadlineColor(order.deadline) }}>
                    {new Date(order.deadline).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </td>
                <td>{getEmployeeName(order.assignedEmployeeId)}</td>
                <td><Badge status={order.status} /></td>
                {isAdmin ? (
                  <td><span className="money-green">Rs.{order.orderAmount.toLocaleString()}</span></td>
                ) : null}
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/orders/${order.id}`)} title="View" id={`view-order-${order.id}`}>
                      <Eye size={14} />
                    </button>
                    {isAdmin && (
                      <>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(order)} title="Edit" id={`edit-order-${order.id}`}>
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-danger btn-icon btn-sm" onClick={() => setShowDelete(order)} title="Delete" id={`delete-order-${order.id}`}>
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <span>Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}</span>
            <div className="pagination-btns">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Order" size="lg">
        {renderOrderForm(handleCreate, "Create Order")}
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!showEdit} onClose={() => setShowEdit(null)} title="Edit Order" size="lg">
        {renderOrderForm(handleEdit, "Save Changes")}
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!showDelete} onClose={() => setShowDelete(null)} title="Delete Order" size="sm">
        <div className="confirm-icon"><Trash2 size={26} /></div>
        <div className="confirm-text">
          <h3>Delete this order?</h3>
          <p>"{showDelete?.title}" will be permanently removed.</p>
        </div>
        <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 8 }}>
          <button className="btn btn-secondary" onClick={() => setShowDelete(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
    </AppLayout>
  );
}
