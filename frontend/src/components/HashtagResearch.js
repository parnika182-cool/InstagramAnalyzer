import React, { useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981'];

function HashtagResearch() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!input.trim()) {
      setError('Enter at least one hashtag');
      return;
    }

    const hashtags = input.split(/[,\s]+/).filter(Boolean).map(t => t.replace(/^#/, '').trim()).filter(Boolean);
    if (hashtags.length === 0) {
      setError('Enter valid hashtags');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/hashtag-research', { hashtags, resultsLimit: 20 });
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to research hashtags');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Researching hashtags...</p>
        <p style={{ color: '#999', fontSize: '0.9em', marginTop: 10 }}>Scraping top posts for each hashtag (1-2 min per hashtag)</p>
      </div>
    );
  }

  const tagKeys = results ? Object.keys(results) : [];

  return (
    <div>
      <form onSubmit={handleSearch} className="input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter hashtags: travel, foodie, fashion (comma or space separated)"
        />
        <button type="submit">🔍 Research Hashtags</button>
      </form>

      {error && <div className="error-msg">{error}</div>}

      <p style={{ color: '#aaa', fontSize: '0.85em', marginTop: 8 }}>
        Uses the generic Instagram scraper to find top posts for each hashtag. Max 5 hashtags per search, 20 posts per hashtag.
      </p>

      {results && tagKeys.length > 0 && (
        <div style={{ marginTop: 20 }}>
          {tagKeys.map((tag) => {
            const data = results[tag];
            if (data.error) {
              return (
                <div key={tag} className="card" style={{ marginBottom: 20 }}>
                  <h3>#{tag}</h3>
                  <p className="error-msg">Error: {data.error}</p>
                </div>
              );
            }

            const coHashtagChart = (data.topCoHashtags || []).slice(0, 10).map(h => ({
              name: h.hashtag,
              count: h.count
            }));

            const pieData = data.contentMix ? [
              { name: 'Reels', value: data.contentMix.reels },
              { name: 'Images', value: data.contentMix.images }
            ].filter(d => d.value > 0) : [];

            return (
              <div key={tag} style={{ marginBottom: 40 }}>
                <h2 style={{ color: '#a855f7', borderBottom: '2px solid #a855f7', paddingBottom: 8 }}>
                  #{tag}
                </h2>
                <p style={{ color: '#aaa' }}>{data.postsAnalyzed} posts analyzed</p>

                {/* Metrics Cards */}
                <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 15, margin: '15px 0' }}>
                  <div className="card">
                    <h4>Avg Likes</h4>
                    <p className="metric-value">{data.metrics?.avgLikes?.toLocaleString()}</p>
                  </div>
                  <div className="card">
                    <h4>Avg Comments</h4>
                    <p className="metric-value">{data.metrics?.avgComments?.toLocaleString()}</p>
                  </div>
                  <div className="card">
                    <h4>Avg Reel Views</h4>
                    <p className="metric-value">{data.metrics?.avgReelViews?.toLocaleString()}</p>
                  </div>
                  <div className="card">
                    <h4>Reel %</h4>
                    <p className="metric-value">{data.contentMix?.reelPercentage}%</p>
                  </div>
                </div>

                {/* Content Mix Pie + Co-Hashtags Bar side by side */}
                <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, margin: '20px 0' }}>
                  {/* Pie Chart */}
                  {pieData.length > 0 && (
                    <div className="card">
                      <h4>Content Mix</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                            {pieData.map((_, i) => (
                              <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Co-Hashtags Bar Chart */}
                  {coHashtagChart.length > 0 && (
                    <div className="card">
                      <h4>Top Co-occurring Hashtags</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={coHashtagChart} layout="vertical" margin={{ left: 80 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                          <XAxis type="number" stroke="#aaa" />
                          <YAxis type="category" dataKey="name" stroke="#aaa" tick={{ fontSize: 11 }} width={75} />
                          <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #333' }} />
                          <Bar dataKey="count" fill="#a855f7" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Top Posts */}
                {data.topPosts && data.topPosts.length > 0 && (
                  <div className="card" style={{ marginTop: 15 }}>
                    <h4>🏆 Top Posts by Engagement</h4>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9em' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #444', textAlign: 'left' }}>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>#</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Creator</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Type</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Likes</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Comments</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Views</th>
                            <th style={{ padding: '8px 12px', color: '#a855f7' }}>Caption</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.topPosts.map((post, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid #333' }}>
                              <td style={{ padding: '8px 12px' }}>{i + 1}</td>
                              <td style={{ padding: '8px 12px' }}>
                                {post.url ? (
                                  <a href={post.url} target="_blank" rel="noopener noreferrer" style={{ color: '#ec4899' }}>
                                    @{post.owner}
                                  </a>
                                ) : `@${post.owner}`}
                              </td>
                              <td style={{ padding: '8px 12px' }}>{post.type === 'Video' ? '🎥' : '📷'} {post.type}</td>
                              <td style={{ padding: '8px 12px' }}>{post.likes.toLocaleString()}</td>
                              <td style={{ padding: '8px 12px' }}>{post.comments.toLocaleString()}</td>
                              <td style={{ padding: '8px 12px' }}>{post.views > 0 ? post.views.toLocaleString() : '—'}</td>
                              <td style={{ padding: '8px 12px', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {post.caption || '(no caption)'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* All Co-Hashtags as tags */}
                {data.topCoHashtags && data.topCoHashtags.length > 0 && (
                  <div className="card" style={{ marginTop: 15 }}>
                    <h4>🏷️ Related Hashtags (copy-paste ready)</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      {data.topCoHashtags.map((h, i) => (
                        <span key={i} style={{
                          background: 'rgba(168, 85, 247, 0.15)',
                          border: '1px solid rgba(168, 85, 247, 0.3)',
                          borderRadius: 20,
                          padding: '4px 12px',
                          fontSize: '0.85em',
                          color: '#c084fc',
                          cursor: 'pointer'
                        }}
                          title={`Used ${h.count} times`}
                          onClick={() => navigator.clipboard.writeText(h.hashtag)}
                        >
                          {h.hashtag} <span style={{ opacity: 0.6 }}>({h.count})</span>
                        </span>
                      ))}
                    </div>
                    <p style={{ color: '#666', fontSize: '0.8em', marginTop: 8 }}>Click any hashtag to copy it</p>
                  </div>
                )}
              </div>
            );
          })}

          {/* Cross-hashtag comparison if multiple */}
          {tagKeys.length > 1 && (
            <div className="card" style={{ marginTop: 20 }}>
              <h3>📊 Hashtag Comparison</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={tagKeys.filter(t => !results[t].error).map(t => ({
                  name: `#${t}`,
                  avgLikes: results[t].metrics?.avgLikes || 0,
                  avgComments: results[t].metrics?.avgComments || 0,
                  avgViews: results[t].metrics?.avgReelViews || 0
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="name" stroke="#aaa" />
                  <YAxis stroke="#aaa" />
                  <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #333' }} />
                  <Legend />
                  <Bar dataKey="avgLikes" fill="#ec4899" name="Avg Likes" />
                  <Bar dataKey="avgComments" fill="#06b6d4" name="Avg Comments" />
                  <Bar dataKey="avgViews" fill="#a855f7" name="Avg Reel Views" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default HashtagResearch;
