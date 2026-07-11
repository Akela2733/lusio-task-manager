import React, { createContext, useContext, useReducer, useEffect, useState } from 'react';
import type { AppState, User, Package, Order, FileAttachment, OrderStatus, Message } from './types';
import { toast } from 'sonner';
import { supabase } from './supabase';

// ── Initial State ──────────────────────────────────────────────────────────────

const initialState: AppState = {
  users: [],
  packages: [],
  orders: [],
  messages: [],
  currentUser: null,
};

// ── Actions ───────────────────────────────────────────────────────────────────

type Action =
  | { type: 'INIT_DATA'; payload: { users: User[], packages: Package[], orders: Order[], messages: Message[] } }
  | { type: 'SET_CURRENT_USER'; payload: User | null }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'ADD_PACKAGE'; payload: Package }
  | { type: 'UPDATE_PACKAGE'; payload: Package }
  | { type: 'DELETE_PACKAGE'; payload: string }
  | { type: 'ADD_ORDER'; payload: Order }
  | { type: 'UPDATE_ORDER'; payload: Order }
  | { type: 'DELETE_ORDER'; payload: string }
  | { type: 'UPDATE_ORDER_STATUS'; payload: { id: string; status: OrderStatus } }
  | { type: 'ADD_FILE_TO_ORDER'; payload: { orderId: string; file: FileAttachment } }
  | { type: 'REMOVE_FILE_FROM_ORDER'; payload: { orderId: string; fileId: string } }
  | { type: 'ADD_MESSAGE'; payload: Message };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'INIT_DATA':
      return { ...state, ...action.payload };
    case 'SET_CURRENT_USER':
      return { ...state, currentUser: action.payload };
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_USER':
      return { ...state, users: state.users.map(u => u.id === action.payload.id ? action.payload : u) };
    case 'DELETE_USER':
      return { ...state, users: state.users.filter(u => u.id !== action.payload) };
    case 'ADD_PACKAGE':
      return { ...state, packages: [...state.packages, action.payload] };
    case 'UPDATE_PACKAGE':
      return { ...state, packages: state.packages.map(p => p.id === action.payload.id ? action.payload : p) };
    case 'DELETE_PACKAGE':
      return { ...state, packages: state.packages.filter(p => p.id !== action.payload) };
    case 'ADD_ORDER':
      return { ...state, orders: [...state.orders, action.payload] };
    case 'UPDATE_ORDER':
      return { ...state, orders: state.orders.map(o => o.id === action.payload.id ? action.payload : o) };
    case 'DELETE_ORDER':
      return { ...state, orders: state.orders.filter(o => o.id !== action.payload) };
    case 'UPDATE_ORDER_STATUS':
      return {
        ...state,
        orders: state.orders.map(o =>
          o.id === action.payload.id ? { ...o, status: action.payload.status } : o
        ),
      };
    case 'ADD_FILE_TO_ORDER':
      return {
        ...state,
        orders: state.orders.map(o =>
          o.id === action.payload.orderId
            ? { ...o, files: [...o.files, action.payload.file] }
            : o
        ),
      };
    case 'REMOVE_FILE_FROM_ORDER':
      return {
        ...state,
        orders: state.orders.map(o =>
          o.id === action.payload.orderId
            ? { ...o, files: o.files.filter(f => f.id !== action.payload.fileId) }
            : o
        ),
      };
    case 'ADD_MESSAGE':
      // Prevent duplicates from optimistic updates vs realtime subscription
      if (state.messages.some(m => m.id === action.payload.id)) return state;
      return { ...state, messages: [...state.messages, action.payload] };
    default:
      return state;
  }
}

// ── Mappers ───────────────────────────────────────────────────────────────────

function mapUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    joinDate: row.join_date || '',
    active: row.active,
  };
}

function mapPackage(row: any): Package {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    description: row.description || '',
  };
}

function mapOrder(row: any, filesRow: any[] = []): Order {
  return {
    id: row.id,
    clientName: row.client_name,
    platform: row.platform || '',
    title: row.title,
    packageId: row.package_id || '',
    deadline: row.deadline || '',
    assignedEmployeeId: row.assigned_employee_id,
    status: row.status,
    notes: row.notes || '',
    orderAmount: row.order_amount || 0,
    employeePayment: row.employee_payment || 0,
    profit: row.profit || 0,
    createdAt: row.created_at,
    files: filesRow.filter(f => f.order_id === row.id).map(mapFile),
  };
}

function mapFile(row: any): FileAttachment {
  return {
    id: row.id,
    name: row.name || '',
    size: row.size || 0,
    type: row.type || '',
    category: row.category,
    dataUrl: row.data_url || '',
    uploadedAt: row.uploaded_at,
  };
}

function mapMessage(row: any): Message {
  return {
    id: row.id,
    senderId: row.sender_id,
    receiverId: row.receiver_id,
    content: row.content,
    createdAt: row.created_at,
  };
}

// ── Context ───────────────────────────────────────────────────────────────────

interface StoreContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  loading: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, initialState);
  const [loading, setLoading] = useState(true);

  // Initial load & Subscriptions
  useEffect(() => {
    let subscription: any = null;

    async function loadData() {
      setLoading(true);
      const [
        { data: users },
        { data: packages },
        { data: orders },
        { data: files },
        { data: messages }
      ] = await Promise.all([
        supabase.from('users').select('*'),
        supabase.from('packages').select('*'),
        supabase.from('orders').select('*'),
        supabase.from('order_files').select('*'),
        supabase.from('messages').select('*').order('created_at', { ascending: true })
      ]);

      const { data: { session } } = await supabase.auth.getSession();
      
      const mappedUsers = (users || []).map(mapUser);
      const mappedPackages = (packages || []).map(mapPackage);
      const mappedOrders = (orders || []).map(o => mapOrder(o, files || []));
      const mappedMessages = (messages || []).map(mapMessage);

      rawDispatch({
        type: 'INIT_DATA',
        payload: { users: mappedUsers, packages: mappedPackages, orders: mappedOrders, messages: mappedMessages }
      });
      
      if (session?.user) {
        const foundUser = mappedUsers.find(u => u.id === session.user.id);
        if (foundUser) rawDispatch({ type: 'SET_CURRENT_USER', payload: foundUser });
      }

      setLoading(false);

      // Subscribe to messages
      const subMessages = supabase
        .channel('public:messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
          rawDispatch({ type: 'ADD_MESSAGE', payload: mapMessage(payload.new) });
          toast.info('New message received');
        })
        .subscribe();

      // Subscribe to orders
      const subOrders = supabase
        .channel('public:orders')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => {
          if (payload.eventType === 'INSERT') {
            rawDispatch({ type: 'ADD_ORDER', payload: mapOrder(payload.new) });
            toast.success('New order created!');
          } else if (payload.eventType === 'UPDATE') {
            rawDispatch({ type: 'UPDATE_ORDER', payload: mapOrder(payload.new) });
            toast('An order was updated');
          } else if (payload.eventType === 'DELETE') {
            rawDispatch({ type: 'DELETE_ORDER', payload: payload.old.id as string });
          }
        })
        .subscribe();

      // Subscribe to files
      const subFiles = supabase
        .channel('public:order_files')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_files' }, payload => {
          const newFile = mapFile(payload.new);
          rawDispatch({ type: 'ADD_FILE_TO_ORDER', payload: { orderId: payload.new.order_id, file: newFile } });
          toast.success(`New ${newFile.category} file uploaded!`);
        })
        .subscribe();

      subscription = [subMessages, subOrders, subFiles];
    }
    loadData();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        // Need to refetch users to ensure we have the logged in user metadata
        supabase.from('users').select('*').then(({ data }) => {
          const user = (data || []).map(mapUser).find(u => u.id === session.user.id);
          rawDispatch({ type: 'SET_CURRENT_USER', payload: user || null });
        });
      } else {
        rawDispatch({ type: 'SET_CURRENT_USER', payload: null });
      }
    });

    return () => {
      if (subscription) subscription.forEach((sub: any) => supabase.removeChannel(sub));
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Async dispatch wrapper (Optimistic UI + Supabase sync)
  const dispatch = async (action: Action) => {
    // 1. Optimistic update
    rawDispatch(action);

    // 2. Sync to Supabase in background
    try {
      switch (action.type) {
        case 'ADD_USER': {
          const u = action.payload;
          await supabase.from('users').insert({
            id: u.id, name: u.name, email: u.email, phone: u.phone,
            role: u.role, join_date: u.joinDate, active: u.active
          });
          break;
        }
        case 'UPDATE_USER': {
          const u = action.payload;
          await supabase.from('users').update({
            name: u.name, email: u.email, phone: u.phone,
            role: u.role, join_date: u.joinDate, active: u.active
          }).eq('id', u.id);
          break;
        }
        case 'DELETE_USER':
          await supabase.from('users').delete().eq('id', action.payload);
          break;

        case 'ADD_PACKAGE': {
          const p = action.payload;
          await supabase.from('packages').insert({
            id: p.id, name: p.name, price: p.price, description: p.description
          });
          break;
        }
        case 'UPDATE_PACKAGE': {
          const p = action.payload;
          await supabase.from('packages').update({
            name: p.name, price: p.price, description: p.description
          }).eq('id', p.id);
          break;
        }
        case 'DELETE_PACKAGE':
          await supabase.from('packages').delete().eq('id', action.payload);
          break;

        case 'ADD_ORDER': {
          const o = action.payload;
          await supabase.from('orders').insert({
            id: o.id, client_name: o.clientName, platform: o.platform, title: o.title,
            package_id: o.packageId, deadline: o.deadline, assigned_employee_id: o.assignedEmployeeId,
            status: o.status, notes: o.notes, order_amount: o.orderAmount,
            employee_payment: o.employeePayment, profit: o.profit, created_at: o.createdAt
          });
          break;
        }
        case 'UPDATE_ORDER': {
          const o = action.payload;
          await supabase.from('orders').update({
            client_name: o.clientName, platform: o.platform, title: o.title,
            package_id: o.packageId, deadline: o.deadline, assigned_employee_id: o.assignedEmployeeId,
            status: o.status, notes: o.notes, order_amount: o.orderAmount,
            employee_payment: o.employeePayment, profit: o.profit
          }).eq('id', o.id);
          break;
        }
        case 'DELETE_ORDER':
          await supabase.from('orders').delete().eq('id', action.payload);
          break;

        case 'UPDATE_ORDER_STATUS':
          await supabase.from('orders').update({ status: action.payload.status }).eq('id', action.payload.id);
          break;

        case 'ADD_FILE_TO_ORDER': {
          const { orderId, file } = action.payload;
          await supabase.from('order_files').insert({
            id: file.id, order_id: orderId, name: file.name, size: file.size,
            type: file.type, category: file.category, data_url: file.dataUrl, uploaded_at: file.uploadedAt
          });
          break;
        }
        case 'REMOVE_FILE_FROM_ORDER':
          await supabase.from('order_files').delete().eq('id', action.payload.fileId);
          break;

        case 'ADD_MESSAGE': {
          const m = action.payload;
          await supabase.from('messages').insert({
            id: m.id, sender_id: m.senderId, receiver_id: m.receiverId,
            content: m.content, created_at: m.createdAt
          });
          break;
        }
      }
    } catch (err) {
      console.error('Supabase sync error:', err);
    }
  };

  return (
    <StoreContext.Provider value={{ state, dispatch: dispatch as any, loading }}>
      {loading ? (
        <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
          Loading...
        </div>
      ) : children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function generateId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
