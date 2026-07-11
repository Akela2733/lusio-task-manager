import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag, Clock, Activity, CheckCircle,
  DollarSign, Users, TrendingUp, ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import { useStore } from '../lib/store';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';

function StatCard({ label, value, icon: Icon, color, prefix = '' }: {
  label: string; value: number | string; icon: React.ElementType;
  color: string; prefix?: string;
}) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-top">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value">{prefix}{value}</div>
        </div>
        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function buildMonthlyData(orders: ReturnType<typeof useStore>['state']['orders']) {
  const months: Record<string, { name: string; revenue: number; orders: number }> = {};
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const name = d.toLocaleString('default', { month: 'short' });
    months[key] = { name, revenue: 0, orders: 0 };
  }

  orders.forEach(o => {
    const d = new Date(o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (months[key]) {
      months[key].revenue += o.orderAmount;
      months[key].orders += 1;
    }
  });

  return Object.values(months);
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 14px',
        fontSize: 13,
      }}>
        <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
        <div style={{ color: 'var(--accent-purple-light)', fontWeight: 700 }}>Rs.{payload[0]?.value?.toLocaleString()}</div>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { state } = useStore();
  const navigate = useNavigate();
  const { orders, users } = state;

  const total = orders.length;
  const pending = orders.filter(o => o.status === 'Pending').length;
  const inProgress = orders.filter(o => o.status === 'InProgress').length;
  const completed = orders.filter(o => o.status === 'Completed').length;
  const activeEmployees = users.filter(u => u.role === 'employee' && u.active).length;

  const now = new Date();
  const monthRevenue = orders
    .filter(o => {
      const d = new Date(o.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, o) => sum + o.orderAmount, 0);

  const recentOrders = [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  ).slice(0, 5);

  const monthlyData = buildMonthlyData(orders);

  const getEmployeeName = (id: string | null) => {
    if (!id) return '—';
    return users.find(u => u.id === id)?.name ?? '—';
  };

  return (
    <AppLayout title="Dashboard">
      {/* Stats */}
      <div className="stat-grid">
        <StatCard label="Total Orders" value={total} icon={ShoppingBag} color="purple" />
        <StatCard label="Pending" value={pending} icon={Clock} color="amber" />
        <StatCard label="In Progress" value={inProgress} icon={Activity} color="blue" />
        <StatCard label="Completed" value={completed} icon={CheckCircle} color="green" />
        <StatCard label="Revenue This Month" value={monthRevenue.toLocaleString()} icon={DollarSign} color="cyan" prefix="Rs." />
        <StatCard label="Active Employees" value={activeEmployees} icon={Users} color="red" />
      </div>

      {/* Charts + Recent Orders */}
      <div className="dashboard-grid">
        {/* Revenue Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Revenue Overview</div>
              <div className="card-subtitle">Last 6 months</div>
            </div>
            <TrendingUp size={18} style={{ color: 'var(--accent-purple-light)' }} />
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v / 1000}k`} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(139,92,246,0.07)' }} />
                <Bar dataKey="revenue" fill="url(#barGrad)" radius={[4, 4, 0, 0]} />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Orders</div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/orders')}
              style={{ fontSize: 12 }}
            >
              View all <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentOrders.map(order => (
              <div
                key={order.id}
                onClick={() => navigate(`/orders/${order.id}`)}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border-color)')}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {order.title}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {order.clientName} · {order.platform}
                    </div>
                  </div>
                  <Badge status={order.status} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{getEmployeeName(order.assignedEmployeeId)}</span>
                  <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>Rs.{order.orderAmount.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
