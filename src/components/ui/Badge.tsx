import React from 'react';
import type { OrderStatus } from '../../lib/types';

interface BadgeProps {
  status: OrderStatus | 'active' | 'inactive';
}

const labelMap: Record<string, string> = {
  Pending: 'Pending',
  Assigned: 'Assigned',
  InProgress: 'In Progress',
  Review: 'Review',
  Completed: 'Completed',
  active: 'Active',
  inactive: 'Inactive',
};

const classMap: Record<string, string> = {
  Pending: 'badge-pending',
  Assigned: 'badge-assigned',
  InProgress: 'badge-inprogress',
  Review: 'badge-review',
  Completed: 'badge-completed',
  active: 'badge-active',
  inactive: 'badge-inactive',
};

export default function Badge({ status }: BadgeProps) {
  return (
    <span className={`badge ${classMap[status] ?? ''}`}>
      {labelMap[status] ?? status}
    </span>
  );
}
