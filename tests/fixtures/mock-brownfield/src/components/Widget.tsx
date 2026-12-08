import React from 'react';

export function DriftWidget() {
  return (
    <div style={{ backgroundColor: '#111827', color: '#f9fafb', borderRadius: '14px' }}>
      <h2 style={{ color: '#a855f7' }}>Legacy Drift Panel</h2>
      <span style={{ background: 'rgba(99, 102, 241, 0.2)', color: '#4f46e5' }}>Status</span>
      <button style={{ backgroundColor: '#ef4444', color: '#ffffff' }}>Reset</button>
    </div>
  );
}
