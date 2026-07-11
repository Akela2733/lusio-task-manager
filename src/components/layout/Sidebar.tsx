import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Palette,
  MessageSquare,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const adminLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/orders', icon: ShoppingBag, label: 'Orders' },
  { to: '/employees', icon: Users, label: 'Employees' },
  { to: '/packages', icon: Package, label: 'Packages' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/messages', icon: MessageSquare, label: 'Messages' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const employeeLinks = [
  { to: '/my-tasks', icon: ShoppingBag, label: 'My Tasks' },
  { to: '/messages', icon: MessageSquare, label: 'Messages' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const avatarColors = ['purple', 'blue', 'green', 'amber'];

function getAvatarColor(name: string) {
  const idx = name.charCodeAt(0) % avatarColors.length;
  return avatarColors[idx];
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const user = state.currentUser;

  if (!user) return null;

  const links = user.role === 'admin' ? adminLinks : employeeLinks;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    dispatch({ type: 'SET_CURRENT_USER', payload: null });
    navigate('/login');
  };

  const color = getAvatarColor(user.name);

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'visible' : ''}`} onClick={onClose} />
      <nav className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Palette size={20} color="white" />
          </div>
          <div>
            <div className="sidebar-logo-text">Lusio</div>
            <div className="sidebar-logo-sub">Work Manager</div>
          </div>
        </div>

        {/* Navigation */}
        <div className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-link-icon">
                <Icon size={17} />
              </span>
              {label}
            </NavLink>
          ))}
        </div>

        {/* User Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={handleLogout} title="Logout">
            <div className={`user-avatar ${color}`}>
              {getInitials(user.name)}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-role">{user.role}</div>
            </div>
            <LogOut size={15} color="var(--text-muted)" />
          </div>
        </div>
      </nav>
    </>
  );
}
