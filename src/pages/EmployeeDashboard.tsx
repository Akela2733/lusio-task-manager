import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Upload, CheckCircle, Clock, Activity, ClipboardList, Coins, Paperclip, Calendar } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import FileUpload from '../components/ui/FileUpload';
import Modal from '../components/ui/Modal';
import { useStore } from '../lib/store';
import type { OrderStatus, FileAttachment, FileCategory } from '../lib/types';

const STATUS_FLOW: OrderStatus[] = ['Pending', 'Assigned', 'InProgress', 'Review', 'Completed'];

export default function EmployeeDashboard() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const user = state.currentUser!;

  const myOrders = state.orders.filter(o => o.assignedEmployeeId === user.id);
  const pending = myOrders.filter(o => o.status === 'Assigned' || o.status === 'Pending').length;
  const inProgress = myOrders.filter(o => o.status === 'InProgress').length;
  const completed = myOrders.filter(o => o.status === 'Completed').length;

  const [uploadOrderId, setUploadOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');

  const uploadOrder = uploadOrderId ? state.orders.find(o => o.id === uploadOrderId) : null;

  const handleStatusUpdate = (orderId: string, current: OrderStatus) => {
    const idx = STATUS_FLOW.indexOf(current);
    if (idx < STATUS_FLOW.length - 1) {
      const next = STATUS_FLOW[idx + 1];
      dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { id: orderId, status: next } });
    }
  };

  const handleAddFile = (category: FileCategory) => (file: Omit<FileAttachment, 'uploadedAt'>) => {
    if (!uploadOrderId) return;
    dispatch({
      type: 'ADD_FILE_TO_ORDER',
      payload: {
        orderId: uploadOrderId,
        file: { ...file, uploadedAt: new Date().toISOString() },
      },
    });
  };

  const handleRemoveFile = (fileId: string) => {
    if (!uploadOrderId) return;
    dispatch({ type: 'REMOVE_FILE_FROM_ORDER', payload: { orderId: uploadOrderId, fileId } });
  };

  const filesByCategory = (cat: FileCategory) =>
    uploadOrder?.files.filter(f => f.category === cat) ?? [];

  const activeOrders = myOrders.filter(o => o.status !== 'Completed');
  const completedOrders = myOrders.filter(o => o.status === 'Completed');
  const displayOrders = activeTab === 'active' ? activeOrders : completedOrders;

  const getPackageName = (id: string) =>
    state.packages.find(p => p.id === id)?.name ?? '—';

  const deadlineColor = (deadline: string) => {
    const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
    if (days < 0) return 'var(--accent-red)';
    if (days <= 2) return 'var(--accent-amber)';
    return 'var(--text-muted)';
  };

  const nextStatus: Record<OrderStatus, string> = {
    Pending: '',
    Assigned: 'Start Working',
    InProgress: 'Send for Review',
    Review: 'Mark Completed',
    Completed: '',
  };

  return (
    <AppLayout title="My Tasks">
      {/* Welcome bar */}
      <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(59,130,246,0.08))', borderColor: 'var(--border-accent)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
              Welcome back, {user.name.split(' ')[0]}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
              You have <strong style={{ color: 'var(--accent-purple-light)' }}>{activeOrders.length}</strong> active task{activeOrders.length !== 1 ? 's' : ''} to work on
            </p>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            {[
              { label: 'Pending', value: pending, color: 'var(--accent-amber)', icon: Clock },
              { label: 'In Progress', value: inProgress, color: 'var(--accent-purple-light)', icon: Activity },
              { label: 'Completed', value: completed, color: 'var(--accent-green)', icon: CheckCircle },
            ].map(({ label, value, color, icon: Icon }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
                  <Icon size={10} />{label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {(['active', 'completed'] as const).map(tab => (
          <button
            key={tab}
            className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab(tab)}
            id={`tab-${tab}`}
          >
            {tab === 'active' ? `Active (${activeOrders.length})` : `Completed (${completedOrders.length})`}
          </button>
        ))}
      </div>

      {/* Task List */}
      {displayOrders.length === 0 ? (
        <div className="empty-state">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            {activeTab === 'active' ? (
              <CheckCircle size={48} style={{ opacity: 0.3 }} />
            ) : (
              <ClipboardList size={48} style={{ opacity: 0.3 }} />
            )}
          </div>
          <h3>{activeTab === 'active' ? 'No active tasks' : 'No completed tasks yet'}</h3>
          <p>{activeTab === 'active' ? 'All caught up! Check back later.' : 'Complete tasks to see them here.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {displayOrders.map(order => {
            const deadlineDays = Math.ceil((new Date(order.deadline).getTime() - Date.now()) / 86400000);
            const canAdvance = order.status !== 'Completed' && order.status !== 'Pending';
            const actionLabel = nextStatus[order.status];

            return (
              <div
                key={order.id}
                className="card"
                style={{ padding: '18px 20px' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                      <span className="td-mono" style={{ fontSize: 12 }}>{order.id}</span>
                      <Badge status={order.status} />
                      <span className="platform-pill">{order.platform}</span>
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {order.title}
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                      Client: <strong style={{ color: 'var(--text-secondary)' }}>{order.clientName}</strong>
                      &nbsp;·&nbsp; Package: {getPackageName(order.packageId)}
                    </div>

                    {order.notes && (
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
                        {order.notes}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 12, fontSize: 12, flexWrap: 'wrap' }}>
                      <span style={{ color: deadlineColor(order.deadline), display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={13} /> Due: {new Date(order.deadline).toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short' })}
                        {deadlineDays >= 0 ? ` (${deadlineDays}d)` : ` (${Math.abs(deadlineDays)}d overdue)`}
                      </span>
                      <span style={{ color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Coins size={13} /> Your payment: Rs.{order.employeePayment.toLocaleString()}
                      </span>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Paperclip size={13} /> {order.files.length} file{order.files.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigate(`/orders/${order.id}`)}
                      id={`view-task-${order.id}`}
                    >
                      <Eye size={13} /> View
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setUploadOrderId(order.id)}
                      id={`upload-task-${order.id}`}
                    >
                      <Upload size={13} /> Files
                    </button>
                    {canAdvance && actionLabel && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleStatusUpdate(order.id, order.status)}
                        id={`advance-task-${order.id}`}
                      >
                        {actionLabel}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* File Upload Modal */}
      <Modal
        isOpen={!!uploadOrderId}
        onClose={() => setUploadOrderId(null)}
        title={`Upload Files — ${uploadOrder?.title ?? ''}`}
        size="lg"
      >
        {uploadOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <FileUpload
              orderId={uploadOrder.id}
              category="work"
              label="Work Files (in-progress)"
              files={filesByCategory('work') as any}
              onAdd={handleAddFile('work') as any}
              onRemove={handleRemoveFile}
            />
            <div className="divider" />
            <FileUpload
              orderId={uploadOrder.id}
              category="final"
              label="Final Delivery Files"
              files={filesByCategory('final') as any}
              onAdd={handleAddFile('final') as any}
              onRemove={handleRemoveFile}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setUploadOrderId(null)}>
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
