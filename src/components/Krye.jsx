import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Krye({ titulli, nentitulli, prapa = '/' }) {
  const navigate = useNavigate();
  return (
    <div className="krye">
      <button className="krye-kthehu" onClick={() => navigate(prapa)} aria-label="Kthehu">←</button>
      <div className="krye-titull">
        <h1>{titulli}</h1>
        {nentitulli ? <small>{nentitulli}</small> : null}
      </div>
      <div id="krye-veprime" className="krye-veprime" />
    </div>
  );
}
