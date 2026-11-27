import React from 'react';

export default function Fletushke({ titulli, onMbyll, children }) {
  return (
    <div className="fletushka" onClick={onMbyll}>
      <div className="fletushka-permbajtje" onClick={e => e.stopPropagation()}>
        <div className="fletushka-titull">{titulli}</div>
        {children}
      </div>
    </div>
  );
}
