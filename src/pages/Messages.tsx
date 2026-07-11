import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useStore, generateId } from '../lib/store';
import type { User, Message } from '../lib/types';

export default function Messages() {
  const { state, dispatch } = useStore();
  const { users, messages, currentUser } = state;
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  if (!currentUser) return null;

  // Other users (admins and employees, except self)
  const otherUsers = users.filter(u => u.id !== currentUser.id && u.active);

  const selectedUser = otherUsers.find(u => u.id === selectedUserId);

  const chatMessages = messages.filter(m => 
    (m.senderId === currentUser.id && m.receiverId === selectedUserId) ||
    (m.senderId === selectedUserId && m.receiverId === currentUser.id)
  );

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedUserId) return;

    const msg: Message = {
      id: generateId('msg'),
      senderId: currentUser.id,
      receiverId: selectedUserId,
      content: draft.trim(),
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_MESSAGE', payload: msg });
    setDraft('');
  };

  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <AppLayout title="Messages">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Messages</h1>
          <p>Internal team communication</p>
        </div>
      </div>

      <div style={{ display: 'flex', height: 'calc(100vh - 200px)', gap: 24 }}>
        {/* Users List */}
        <div style={{
          width: 300,
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>
            Directory
          </div>
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {otherUsers.map(u => {
              const isActive = u.id === selectedUserId;
              return (
                <div
                  key={u.id}
                  onClick={() => setSelectedUserId(u.id)}
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    background: isActive ? 'rgba(255,255,255,0.05)' : 'transparent',
                    borderLeft: isActive ? '3px solid var(--accent-cyan)' : '3px solid transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ fontWeight: 500, color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {u.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.role}</div>
                </div>
              );
            })}
            {otherUsers.length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                No other users found.
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div style={{
          flex: 1,
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-purple)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: 'white'
                }}>
                  {selectedUser.name.charAt(0)}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{selectedUser.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{selectedUser.role}</div>
                </div>
              </div>

              {/* Messages List */}
              <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {chatMessages.length === 0 ? (
                  <div style={{ margin: 'auto', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <MessageSquare size={32} style={{ opacity: 0.5 }} />
                    <p>Start a conversation with {selectedUser.name}</p>
                  </div>
                ) : (
                  chatMessages.map(m => {
                    const isMe = m.senderId === currentUser.id;
                    return (
                      <div key={m.id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                          maxWidth: '70%',
                          background: isMe ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)',
                          color: isMe ? '#000' : 'var(--text-primary)',
                          padding: '10px 16px',
                          borderRadius: 'var(--radius-lg)',
                          borderBottomRightRadius: isMe ? 4 : undefined,
                          borderBottomLeftRadius: !isMe ? 4 : undefined,
                        }}>
                          <div style={{ lineHeight: 1.4 }}>{m.content}</div>
                          <div style={{ fontSize: 10, marginTop: 4, opacity: 0.7, textAlign: 'right' }}>
                            {formatTime(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <form onSubmit={handleSend} style={{ padding: 16, borderTop: '1px solid var(--border-color)', display: 'flex', gap: 12 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  placeholder="Type a message..."
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-icon" disabled={!draft.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : (
            <div style={{ margin: 'auto', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <MessageSquare size={32} style={{ opacity: 0.5 }} />
              <p>Select a user from the directory to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
