import React, { useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function Competitors({ setCompetitorData, setCompetitorUsername, competitorData }) {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async (e, forceRefresh = false) => {
    if (e) e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/competitor-reels', { username, forceRefresh });
      setCompetitorData(response.data);
      setCompetitorUsername(username);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch competitor reels');
    } finally {
      setLoading(false);
    }
  };

  const chartData = competitorData?.metrics?.reelBreakdown?.map((r, i) => ({
    name: `R${i + 1}`,
    views: r.views,
    likes: r.likes,
    comments: r.comments,
    caption: r.caption?.substring(0, 40) || ''
  })) || [];

  // Extract all hashtags from competitor reels
  const hashtagMap = {};
  (competitorData?.metrics?.reelBreakdown || []).forEach(r => {
    (r.hashtags || []).forEach(h => {
      const clean = h.toLowerCase();
      hashtagMap[clean] = (hashtagMap[clean] || 0) + 1;
    });
  });
  const topHashtags = Object.entries(hashtagMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Scraping competitor reels...</p>
        <p style={{ color: '#999', fontSize: '0.9em', marginTop: 10 }}>This takes 1-2 minutes</p>
      </div>
    );
  }

  const m = competitorData?.metrics;

  return (
    <div>
      <h2>🔍 Competitors</h2>
      <form onSubmit={handleFetch}>
        <div className="form-group">
          <label>Competitor Instagram Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter competitor username"
          />
        </div>
        <button type="submit" className="button">Analyze Competitor</button>
      </form>

      {error && <div className="error">{error}</div>}

      {competitorData && m && (
        <div>
          {competitorData.fromCache && (
            <div className="cached-indicator">
              📦 Loaded from cache — <button onClick={() => handleFetch(null, true)} className="button" style={{ padding: '6px 14px', fontSize: '0.85em', marginLeft: 8 }}>🔄 Force Fresh Scrape</button>
            </div>
          )}
          
          <h3>@{competitorData.username} Performance (Last 30 Days)</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <h3>Total Reels</h3>
              <div className="value">{m.totalPosts}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Views</h3>
              <div className="value">{m.avgViews.toLocaleString()}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Likes</h3>
              <div className="value">{m.avgLikes.toLocaleString()}</div>
            </div>
            <div className="metric-card">
              <h3>Avg Comments</h3>
              <div className="value">{m.avgComments}</div>
            </div>
            <div className="metric-card">
              <h3>Engagement Rate</h3>
              <div className="value">{m.avgEngagementRate}%</div>
            </div>
          </div>

          {/* Per-Reel Bar Chart */}
          {chartData.length > 0 && (
            <>
              <h3>Per-Reel Performance</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div style={{ background: 'white', padding: '12px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                              <p style={{ fontWeight: 'bold', marginBottom: 6 }}>{data.caption}...</p>
                              <p>Views: {data.views?.toLocaleString()}</p>
                              <p>Likes: {data.likes?.toLocaleString()}</p>
                              <p>Comments: {data.comments}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="views" fill="#667eea" name="Views" />
                    <Bar dataKey="likes" fill="#764ba2" name="Likes" />
                    <Bar dataKey="comments" fill="#f093fb" name="Comments" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {/* Top vs Bottom */}
          <h3>Top Performer vs Underperformer</h3>
          <div className="comparison-grid">
            <div className="comparison-card">
              <h3>🏆 Their Best Reel</h3>
              {m.topPost && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Likes:</span>
                    <span className="stat-value">{m.topPost.likesCount?.toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Comments:</span>
                    <span className="stat-value">{m.topPost.commentsCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Views:</span>
                    <span className="stat-value">{(m.topPost.videoPlayCount || m.topPost.videoViewCount || 0).toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Caption:</span>
                    <span className="stat-value" style={{ fontSize: '0.85em' }}>{m.topPost.caption?.substring(0, 100)}...</span>
                  </div>
                </>
              )}
            </div>
            <div className="comparison-card">
              <h3>📉 Their Worst Reel</h3>
              {m.bottomPost && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Likes:</span>
                    <span className="stat-value">{m.bottomPost.likesCount?.toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Comments:</span>
                    <span className="stat-value">{m.bottomPost.commentsCount}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Views:</span>
                    <span className="stat-value">{(m.bottomPost.videoPlayCount || m.bottomPost.videoViewCount || 0).toLocaleString()}</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Caption:</span>
                    <span className="stat-value" style={{ fontSize: '0.85em' }}>{m.bottomPost.caption?.substring(0, 100)}...</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Reel-by-Reel Table */}
          {m.reelBreakdown && m.reelBreakdown.length > 0 && (
            <>
              <h3>📋 Reel-by-Reel Breakdown</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9em' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ddd', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>#</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Caption</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Views</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Likes</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Comments</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Engagement</th>
                      <th style={{ padding: '10px 12px', color: '#667eea' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.reelBreakdown.map((r, i) => {
                      const isTop = i === 0 || (r.likes + r.comments) >= (m.reelBreakdown[0].likes + m.reelBreakdown[0].comments) * 0.8;
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid #eee', background: isTop && i === 0 ? 'rgba(102, 126, 234, 0.05)' : 'transparent' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 'bold' }}>
                            {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ color: '#667eea', textDecoration: 'none' }}>R{i + 1}</a> : `R${i + 1}`}
                          </td>
                          <td style={{ padding: '10px 12px', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {r.caption || '(no caption)'}
                          </td>
                          <td style={{ padding: '10px 12px' }}>{r.views.toLocaleString()}</td>
                          <td style={{ padding: '10px 12px' }}>{r.likes.toLocaleString()}</td>
                          <td style={{ padding: '10px 12px' }}>{r.comments}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{
                              background: parseFloat(r.engagement) >= parseFloat(m.avgEngagementRate) ? 'rgba(76, 217, 100, 0.15)' : 'rgba(255, 59, 48, 0.1)',
                              color: parseFloat(r.engagement) >= parseFloat(m.avgEngagementRate) ? '#4cd964' : '#ff3b30',
                              padding: '2px 8px',
                              borderRadius: 12,
                              fontSize: '0.85em',
                              fontWeight: 600
                            }}>
                              {r.engagement}%
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', fontSize: '0.85em', color: '#888' }}>
                            {r.date ? new Date(r.date).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Hashtag Strategy */}
          {topHashtags.length > 0 && (
            <>
              <h3>#️⃣ Their Hashtag Strategy</h3>
              <div className="idea-card" style={{ borderLeftColor: '#667eea', borderLeftWidth: 5 }}>
                <p style={{ marginBottom: 12 }}>Hashtags they use most across their reels:</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {topHashtags.map(([tag, count], i) => (
                    <span key={i} style={{
                      background: 'rgba(102, 126, 234, 0.12)',
                      border: '1px solid rgba(102, 126, 234, 0.3)',
                      borderRadius: 20,
                      padding: '4px 12px',
                      fontSize: '0.85em',
                      color: '#667eea',
                      cursor: 'pointer'
                    }}
                      onClick={() => navigator.clipboard.writeText(tag)}
                      title={`Used ${count}x — click to copy`}
                    >
                      {tag} <span style={{ opacity: 0.6 }}>({count})</span>
                    </span>
                  ))}
                </div>
                <p style={{ color: '#999', fontSize: '0.8em', marginTop: 8 }}>Click to copy</p>
              </div>
            </>
          )}

          {/* Quick Insights */}
          <h3>💡 Quick Insights</h3>
          <div className="idea-card" style={{ borderLeftColor: '#f5a623', borderLeftWidth: 5 }}>
            <h4>📊 Posting Frequency</h4>
            <p>{m.totalPosts} reels in the last 30 days = roughly <strong>{(m.totalPosts / 4).toFixed(1)} reels/week</strong></p>
          </div>
          <div className="idea-card" style={{ borderLeftColor: '#4cd964', borderLeftWidth: 5 }}>
            <h4>🔥 Engagement Quality</h4>
            <p>
              {parseFloat(m.avgEngagementRate) >= 3 
                ? `Strong engagement at ${m.avgEngagementRate}% — this account has a loyal audience that actively interacts.`
                : parseFloat(m.avgEngagementRate) >= 1 
                  ? `Moderate engagement at ${m.avgEngagementRate}% — decent interaction but there's room for growth.`
                  : `Low engagement at ${m.avgEngagementRate}% — high views but people aren't stopping to like/comment. Likely reach-driven, not community-driven.`
              }
            </p>
          </div>
          <div className="idea-card" style={{ borderLeftColor: '#ff3b30', borderLeftWidth: 5 }}>
            <h4>📈 Views vs Engagement Gap</h4>
            <p>
              They average <strong>{m.avgViews.toLocaleString()} views</strong> but only <strong>{m.avgLikes.toLocaleString()} likes</strong> per reel.
              That's a <strong>{m.avgViews > 0 ? ((m.avgLikes / m.avgViews) * 100).toFixed(1) : 0}% like-to-view ratio</strong>.
              {m.avgViews > 0 && (m.avgLikes / m.avgViews) < 0.02 
                ? ' Most viewers scroll past without engaging — their hooks grab attention but content doesn\'t hold.'
                : m.avgViews > 0 && (m.avgLikes / m.avgViews) >= 0.05
                  ? ' Great ratio — viewers who watch also engage. Strong content-audience fit.'
                  : ' Typical ratio for this niche.'}
            </p>
          </div>
          {m.topPost && m.bottomPost && (
            <div className="idea-card" style={{ borderLeftColor: '#5856d6', borderLeftWidth: 5 }}>
              <h4>🎯 Performance Spread</h4>
              <p>
                Their best reel got <strong>{m.topPost.likesCount?.toLocaleString()} likes</strong> and their worst got <strong>{m.bottomPost.likesCount?.toLocaleString()}</strong>.
                That's a <strong>{m.bottomPost.likesCount > 0 ? (m.topPost.likesCount / m.bottomPost.likesCount).toFixed(1) : '∞'}x</strong> difference.
                {m.topPost.likesCount > m.bottomPost.likesCount * 5
                  ? ' Huge variance — they\'re inconsistent. Some content hits, most doesn\'t. Look at what made the top reel different.'
                  : ' Relatively consistent performance across reels.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Competitors;
