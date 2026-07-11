import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Calendar, User, Package, DollarSign,
  FileText, Clock, CheckCircle,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import FileUpload from '../components/ui/FileUpload';
import { useStore } from '../lib/store';
import type { OrderStatus, FileAttachment, FileCategory } from '../lib/types';

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'Pending', label: 'Pending' },
  { key: 'Assigned', label: 'Assigned' },
  { key: 'InProgress', label: 'In Progress' },
  { key: 'Review', label: 'Review' },
  { key: 'Completed', label: 'Done' },
];

const STATUS_ORDER = ['Pending', 'Assigned', 'InProgress', 'Review', 'Completed'];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const { orders, users, packages } = state;
  const isAdmin = state.currentUser?.role === 'admin';
  const order = orders.find(o => o.id === id);
  const financeItems = order && isAdmin
    ? [
        { label: 'Order Amount', value: order.orderAmount, color: 'var(--accent-purple-light)' },
        { label: 'Employee Payment', value: order.employeePayment, color: 'var(--accent-amber)' },
        { label: 'Profit', value: order.profit, color: 'var(--accent-green)' },
      ]
    : order
      ? [
          { label: 'Employee Payment', value: order.employeePayment, color: 'var(--accent-amber)' },
        ]
      : [];
  if (!order) {
    return (
      <AppLayout title="Order Not Found">
        <div className="empty-state">
          <div className="empty-state-icon"><FileText size={48} /></div>
          <h3>Order not found</h3>
          <p>This order may have been deleted.</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/orders')}>Back to Orders</button>
        </div>
      </AppLayout>
    );
  }

  const employee = order.assignedEmployeeId ? users.find(u => u.id === order.assignedEmployeeId) : null;
  const pkg = packages.find(p => p.id === order.packageId);
  const currentStepIdx = STATUS_ORDER.indexOf(order.status);

  const handleStatusChange = (status: OrderStatus) => {
    dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { id: order.id, status } });
  };

  const handleAddFile = (category: FileCategory) => (file: Omit<FileAttachment, 'uploadedAt'>) => {
    dispatch({
      type: 'ADD_FILE_TO_ORDER',
      payload: {
        orderId: order.id,
        file: { ...file, uploadedAt: new Date().toISOString() },
      },
    });
  };

  const handleRemoveFile = (fileId: string) => {
    dispatch({ type: 'REMOVE_FILE_FROM_ORDER', payload: { orderId: order.id, fileId } });
  };

  const filesByCategory = (cat: FileCategory) => order.files.filter(f => f.category === cat);

  const deadlineDays = Math.ceil((new Date(order.deadline).getTime() - Date.now()) / 86400000);

  return (
    <AppLayout title={`Order ${order.id}`}>
      <button className="back-btn" onClick={() => navigate('/orders')}>
        <ArrowLeft size={15} /> Back to Orders
      </button>

      {/* Order Header */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <span className="td-mono" style={{ fontSize: 14 }}>{order.id}</span>
              <Badge status={order.status} />
              <span className="platform-pill">{order.platform}</span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{order.title}</h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Client: <strong style={{ color: 'var(--text-secondary)' }}>{order.clientName}</strong></p>
          </div>

          {/* Status Selector */}
          {(isAdmin || (employee && employee.id === state.currentUser?.id)) && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {STATUS_STEPS.map(step => (
                <button
                  key={step.key}
                  className={`btn btn-sm ${order.status === step.key ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => handleStatusChange(step.key)}
                  id={`status-${step.key}`}
                >
                  {step.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status Timeline */}
        <div className="status-steps" style={{ marginTop: 24 }}>
          {STATUS_STEPS.map((step, i) => (
            <div
              key={step.key}
              className={`status-step ${i < currentStepIdx ? 'done' : i === currentStepIdx ? 'current' : ''}`}
            >
              <div className="step-dot">
                {i < currentStepIdx ? <CheckCircle size={14} /> : i + 1}
              </div>
              <div className="step-label">{step.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="order-detail-grid">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Details */}
          <div className="card">
            <div className="card-header"><div className="card-title">Order Details</div></div>
            <div className="order-meta-grid">
              <div className="order-meta-item">
                <label><Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />Deadline</label>
                <span style={{ color: deadlineDays < 0 ? 'var(--accent-red)' : deadlineDays <= 2 ? 'var(--accent-amber)' : 'var(--text-primary)' }}>
                  {new Date(order.deadline).toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                  {deadlineDays >= 0 ? ` (${deadlineDays}d left)` : ` (${Math.abs(deadlineDays)}d overdue)`}
                </span>
              </div>
              <div className="order-meta-item">
                <label><Package size={12} style={{ display: 'inline', marginRight: 4 }} />Package</label>
                <span>{pkg?.name ?? '—'}</span>
              </div>
              <div className="order-meta-item">
                <label><User size={12} style={{ display: 'inline', marginRight: 4 }} />Assigned To</label>
                <span>{employee?.name ?? 'Unassigned'}</span>
              </div>
              <div className="order-meta-item">
                <label><Clock size={12} style={{ display: 'inline', marginRight: 4 }} />Created</label>
                <span>{new Date(order.createdAt).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
            </div>

            {order.notes && (
              <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 6 }}>Notes</div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{order.notes}</div>
              </div>
            )}
          </div>

          {/* File Uploads */}
          <div className="card">
            <div className="card-header"><div className="card-title">Files</div></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <FileUpload
                orderId={order.id}
                category="reference"
                label="Reference Files"
                files={filesByCategory('reference') as any}
                onAdd={handleAddFile('reference') as any}
                onRemove={handleRemoveFile}
              />
              <div className="divider" />
              <FileUpload
                orderId={order.id}
                category="work"
                label="Work Files"
                files={filesByCategory('work') as any}
                onAdd={handleAddFile('work') as any}
                onRemove={handleRemoveFile}
              />
              <div className="divider" />
              <FileUpload
                orderId={order.id}
                category="final"
                label="Final Delivery"
                files={filesByCategory('final') as any}
                onAdd={handleAddFile('final') as any}
                onRemove={handleRemoveFile}
              />
            </div>
          </div>
        </div>

        {/* Right Column — Finance */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">{isAdmin ? 'Revenue Breakdown' : 'Payment Info'}</div>
              <DollarSign size={16} style={{ color: 'var(--accent-green)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {financeItems.map(({ label, value, color }) => (
                <div key={label} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 14px', background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)',
                }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, color }}>Rs.{value.toLocaleString()}</span>
                </div>
              ))}

              {!isAdmin && (
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', color: 'var(--text-secondary)', fontSize: 13 }}>
                  Financial details such as order amount and profit are only visible to admins.
                </div>
              )}

              {isAdmin && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    <span>Profit Margin</span>
                    <span>{order.orderAmount > 0 ? Math.round((order.profit / order.orderAmount) * 100) : 0}%</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: 'var(--bg-hover)', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${order.orderAmount > 0 ? (order.profit / order.orderAmount) * 100 : 0}%`,
                      background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-green))',
                      borderRadius: 3,
                      transition: 'width 0.5s ease',
                    }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Employee Info */}
          {employee && (
            <div className="card">
              <div className="card-header"><div className="card-title">Assigned Employee</div></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="user-avatar purple" style={{ width: 48, height: 48, borderRadius: 12, fontSize: 18 }}>
                  {employee.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{employee.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{employee.email}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{employee.phone}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
