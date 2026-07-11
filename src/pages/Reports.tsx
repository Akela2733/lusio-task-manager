import React, { useState } from 'react';
import { TrendingUp, DollarSign, ShoppingBag, Percent } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useStore } from '../lib/store';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from 'recharts';

function buildMonthlyData(orders: any[]) {
  const months: Record<string, { name: string; revenue: number; profit: number; orders: number }> = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months[key] = { name: d.toLocaleString('default', { month: 'short' }), revenue: 0, profit: 0, orders: 0 };
  }
  orders.forEach(o => {
    const d = new Date(o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (months[key]) {
      months[key].revenue += o.orderAmount;
      months[key].profit += o.profit;
      months[key].orders += 1;
    }
  });
  return Object.values(months);
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-color)',
      borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: 13,
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ color: p.color, fontWeight: 700, marginBottom: 2 }}>
          {p.name}: Rs.{p.value?.toLocaleString()}
        </div>
      ))}
    </div>
  );
};

export default function Reports() {
  const { state } = useStore();
  const { orders, users } = state;

  const totalRevenue = orders.reduce((s, o) => s + o.orderAmount, 0);
  const totalProfit = orders.reduce((s, o) => s + o.profit, 0);
  const totalPaid = orders.reduce((s, o) => s + o.employeePayment, 0);
  const completedOrders = orders.filter(o => o.status === 'Completed').length;
  const profitMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

  const now = new Date();
  const thisMonthOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const monthRevenue = thisMonthOrders.reduce((s, o) => s + o.orderAmount, 0);

  const monthlyData = buildMonthlyData(orders);

  // Employee earnings table
  const employeeEarnings = users
    .filter(u => u.role === 'employee')
    .map(emp => {
      const empOrders = orders.filter(o => o.assignedEmployeeId === emp.id);
      const earned = empOrders.reduce((s, o) => s + o.employeePayment, 0);
      const completed = empOrders.filter(o => o.status === 'Completed').length;
      const active = empOrders.filter(o => o.status !== 'Completed').length;
      return { ...emp, earned, completed, active, totalOrders: empOrders.length };
    })
    .sort((a, b) => b.earned - a.earned);

  return (
    <AppLayout title="Reports">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Reports & Analytics</h1>
          <p>Business performance overview</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="report-grid">
        {[
          { label: 'Total Revenue', value: `Rs.${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'var(--accent-purple-light)' },
          { label: 'Total Profit', value: `Rs.${totalProfit.toLocaleString()}`, icon: TrendingUp, color: 'var(--accent-green)' },
          { label: 'Employee Payments', value: `Rs.${totalPaid.toLocaleString()}`, icon: DollarSign, color: 'var(--accent-amber)' },
          { label: 'Profit Margin', value: `${profitMargin}%`, icon: Percent, color: 'var(--accent-cyan)' },
          { label: 'Total Orders', value: orders.length, icon: ShoppingBag, color: 'var(--accent-blue)' },
          { label: 'Completed Orders', value: completedOrders, icon: ShoppingBag, color: 'var(--accent-green)' },
          { label: 'This Month Revenue', value: `Rs.${monthRevenue.toLocaleString()}`, icon: TrendingUp, color: 'var(--accent-orange)' },
          { label: 'This Month Orders', value: thisMonthOrders.length, icon: ShoppingBag, color: 'var(--accent-purple-light)' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="report-card">
            <Icon size={20} style={{ color, margin: '0 auto 8px', display: 'block' }} />
            <div className="report-card-value" style={{ color }}>{value}</div>
            <div className="report-card-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="dashboard-grid" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Revenue vs Profit (6 months)</div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} barSize={20} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v / 1000}k`} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Monthly Orders</div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 8 }} labelStyle={{ color: 'var(--text-secondary)' }} />
                <Line type="monotone" dataKey="orders" stroke="#3b82f6" strokeWidth={2.5} dot={{ fill: '#3b82f6', r: 4 }} name="Orders" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Employee Earnings Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Employee Earnings</div>
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Total Orders</th>
                <th>Completed</th>
                <th>Active</th>
                <th>Total Earned</th>
              </tr>
            </thead>
            <tbody>
              {employeeEarnings.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No employee data</td>
                </tr>
              ) : employeeEarnings.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        className="user-avatar purple"
                        style={{ width: 32, height: 32, borderRadius: 8, fontSize: 12 }}
                      >
                        {emp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>{emp.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{emp.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{emp.totalOrders}</td>
                  <td><span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>{emp.completed}</span></td>
                  <td><span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{emp.active}</span></td>
                  <td><span className="money-green">Rs.{emp.earned.toLocaleString()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
