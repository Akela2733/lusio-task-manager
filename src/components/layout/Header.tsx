import React from 'react';
import { Bell, Menu } from 'lucide-react';
import { useStore } from '../../lib/store';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function Header({ title, onMenuClick }: HeaderProps) {
  const { state } = useStore();
  const user = state.currentUser;

  return (
    <header className="header">
      <div className="header-left">
        <button className="hamburger header-icon-btn" onClick={onMenuClick} aria-label="Toggle menu">
          <Menu size={18} />
        </button>
        <h1 className="header-title">{title}</h1>
      </div>

      <div className="header-right">
        <button className="header-icon-btn" aria-label="Notifications">
          <Bell size={17} />
        </button>
        {user && (
          <div
            className="user-avatar purple"
            style={{ width: 34, height: 34, cursor: 'default', borderRadius: '50%', fontSize: 13 }}
            title={user.name}
          >
            {getInitials(user.name)}
          </div>
        )}
      </div>
    </header>
  );
}
