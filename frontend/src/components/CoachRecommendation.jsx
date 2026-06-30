import React from 'react';

const CoachRecommendation = () => {
  return (
    <div style={{ padding: '20px', background: '#f9f9f9', borderRadius: '8px', marginTop: '20px' }}>
      <h3>🎾 Recommended Coaches for You</h3>
      <p>Based on your profile, here are top coaches:</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
        <div style={{ background: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h4>Coach Sarah</h4>
          <p>⭐ 4.8/5 | Beginner Specialist</p>
          <button style={{ background: '#667eea', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}>Book</button>
        </div>
        <div style={{ background: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h4>Coach Mike</h4>
          <p>⭐ 4.6/5 | Patient Teacher</p>
          <button style={{ background: '#667eea', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}>Book</button>
        </div>
      </div>
    </div>
  );
};

export default CoachRecommendation;
