import React, { useState } from 'react';
import axios from 'axios';

function ContentIdeas({ myData, competitorData }) {
  const [direction, setDirection] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [strategy, setStrategy] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!direction.trim()) {
      setError('Please describe your content direction');
      return;
    }
    if (!myData) {
      setError('Please scrape your account first (My Reels tab)');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/content-strategy', {
        myData,
        competitorData,
        direction
      });
      setStrategy(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate strategy');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Gemini is building your content strategy...</p>
        <p style={{ color: '#999', fontSize: '0.9em', marginTop: 10 }}>Analyzing your reels{competitorData ? ' + competitor data' : ''} + your direction (30-60s)</p>
      </div>
    );
  }

  const s = strategy;

  return (
    <div>
      <h2>💡 Content Ideas</h2>
      <p>Gemini reads your actual reel data{competitorData ? ', competitor data,' : ''} and your desired direction to generate a full content strategy with ready-to-film reel ideas.</p>
      
      <form onSubmit={handleGenerate}>
        <div className="form-group">
          <label>What direction do you want to build your profile in?</label>
          <textarea
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            placeholder="E.g., 'Travel content focused on budget Southeast Asia tips for young professionals' or 'Office fashion and corporate styling for women in tech'"
            rows={4}
          />
        </div>
        <button type="submit" className="button">
          {strategy ? '🔄 Regenerate Strategy' : '🧠 Generate Content Strategy'}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      {!strategy && !loading && (
        <div className="idea-card">
          <p><strong>How it works:</strong> Scrape your reels first (My Reels tab), optionally add a competitor (Competitors tab), then describe your direction here. Gemini will analyze everything and generate a complete strategy.</p>
        </div>
      )}

      {s && !s.rawResponse && (
        <div style={{ marginTop: 20 }}>
          <h3>🎯 Your AI Content Strategy</h3>

          {/* Strategy Overview */}
          {s.strategyOverview && (
            <div className="idea-card" style={{ borderLeftColor: '#667eea', borderLeftWidth: 5, background: 'rgba(102, 126, 234, 0.05)' }}>
              <h4>📋 Strategy Overview</h4>
              <p style={{ fontSize: '1.05em', lineHeight: 1.7 }}>{s.strategyOverview}</p>
            </div>
          )}

          {/* Content Pillars */}
          {s.contentPillars && s.contentPillars.length > 0 && (
            <>
              <h3>🏛️ Content Pillars</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 15 }}>
                {s.contentPillars.map((p, i) => (
                  <div key={i} className="idea-card" style={{ borderLeftColor: ['#667eea', '#764ba2', '#f093fb', '#4cd964'][i % 4], borderLeftWidth: 5 }}>
                    <h4>Pillar {i + 1}: {p.pillar}</h4>
                    <p style={{ lineHeight: 1.6 }}>{p.description}</p>
                    {p.exampleTopics && (
                      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {p.exampleTopics.map((t, j) => (
                          <span key={j} style={{ background: 'rgba(102,126,234,0.1)', padding: '3px 10px', borderRadius: 12, fontSize: '0.85em' }}>{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Double Down */}
          {s.whatToDouble && s.whatToDouble.length > 0 && (
            <div className="idea-card" style={{ borderLeftColor: '#4cd964', borderLeftWidth: 5 }}>
              <h4>🔥 Double Down On (What's Already Working)</h4>
              <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                {s.whatToDouble.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}

          {/* What to Stop */}
          {s.whatToStop && s.whatToStop.length > 0 && (
            <div className="idea-card" style={{ borderLeftColor: '#ff3b30', borderLeftWidth: 5 }}>
              <h4>🛑 Stop Doing</h4>
              <ul style={{ marginLeft: 20, lineHeight: 1.8 }}>
                {s.whatToStop.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}

          {/* Reel Ideas */}
          {s.reelIdeas && s.reelIdeas.length > 0 && (
            <>
              <h3>🎬 Ready-to-Film Reel Ideas</h3>
              {s.reelIdeas.map((idea, i) => (
                <div key={i} className="idea-card" style={{ borderLeftColor: ['#667eea', '#764ba2', '#f093fb', '#ff9500', '#4cd964', '#007aff', '#5856d6'][i % 7], borderLeftWidth: 5, marginBottom: 12 }}>
                  <h4>💡 Idea {i + 1}: {idea.title}</h4>
                  <div style={{ marginTop: 8, lineHeight: 1.8 }}>
                    <p><strong>🎣 Hook (first 3s):</strong> <span style={{ background: 'rgba(102,126,234,0.1)', padding: '2px 8px', borderRadius: 6 }}>"{idea.hook}"</span></p>
                    <p><strong>🎥 Format:</strong> {idea.format}</p>
                    {idea.caption && (
                      <details style={{ marginTop: 8 }}>
                        <summary style={{ cursor: 'pointer', color: '#667eea', fontWeight: 600 }}>📝 Full Caption (click to expand)</summary>
                        <p style={{ background: 'rgba(0,0,0,0.03)', padding: 12, borderRadius: 8, marginTop: 6, whiteSpace: 'pre-wrap', fontSize: '0.9em' }}>{idea.caption}</p>
                      </details>
                    )}
                    {idea.whyItWorks && <p style={{ color: '#888', fontSize: '0.9em', marginTop: 6 }}>💡 <em>{idea.whyItWorks}</em></p>}
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Weekly Schedule */}
          {s.weeklySchedule && (
            <div className="idea-card" style={{ borderLeftColor: '#f5a623', borderLeftWidth: 5 }}>
              <h4>📅 Recommended Weekly Schedule</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 10 }}>
                {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                  const content = s.weeklySchedule[day];
                  if (!content) return null;
                  return (
                    <div key={day} style={{ background: 'rgba(245,166,35,0.1)', padding: '10px 14px', borderRadius: 10, textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, textTransform: 'capitalize', fontSize: '0.85em', color: '#f5a623' }}>{day}</div>
                      <div style={{ marginTop: 4, fontSize: '0.9em' }}>{content}</div>
                    </div>
                  );
                })}
              </div>
              {s.weeklySchedule.notes && <p style={{ color: '#888', fontSize: '0.85em', marginTop: 10 }}>{s.weeklySchedule.notes}</p>}
            </div>
          )}

          {/* Hook Formulas */}
          {s.hookFormulas && s.hookFormulas.length > 0 && (
            <div className="idea-card" style={{ borderLeftColor: '#ff9500', borderLeftWidth: 5 }}>
              <h4>🎣 Hook Formulas</h4>
              <ol style={{ marginLeft: 20, lineHeight: 2 }}>
                {s.hookFormulas.map((h, i) => <li key={i} style={{ fontWeight: 500 }}>{h}</li>)}
              </ol>
            </div>
          )}

          {/* Caption Formulas */}
          {s.captionFormulas && s.captionFormulas.length > 0 && (
            <div className="idea-card" style={{ borderLeftColor: '#007aff', borderLeftWidth: 5 }}>
              <h4>✍️ Caption Templates</h4>
              <ol style={{ marginLeft: 20, lineHeight: 2 }}>
                {s.captionFormulas.map((c, i) => <li key={i}>{c}</li>)}
              </ol>
            </div>
          )}

          {/* Hashtag Strategy */}
          {s.hashtagStrategy && (
            <div className="idea-card" style={{ borderLeftColor: '#5856d6', borderLeftWidth: 5 }}>
              <h4>#️⃣ Hashtag Strategy</h4>
              {s.hashtagStrategy.primary && (
                <div style={{ marginBottom: 10 }}>
                  <strong>Primary (use every post):</strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {s.hashtagStrategy.primary.map((h, i) => (
                      <span key={i} onClick={() => navigator.clipboard.writeText(h)} style={{ background: 'rgba(88,86,214,0.12)', border: '1px solid rgba(88,86,214,0.3)', padding: '3px 10px', borderRadius: 14, fontSize: '0.85em', color: '#5856d6', cursor: 'pointer' }}>{h.startsWith('#') ? h : `#${h}`}</span>
                    ))}
                  </div>
                </div>
              )}
              {s.hashtagStrategy.secondary && (
                <div style={{ marginBottom: 10 }}>
                  <strong>Rotation (mix these in):</strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {s.hashtagStrategy.secondary.map((h, i) => (
                      <span key={i} onClick={() => navigator.clipboard.writeText(h)} style={{ background: 'rgba(102,126,234,0.1)', padding: '3px 10px', borderRadius: 14, fontSize: '0.85em', color: '#667eea', cursor: 'pointer' }}>{h.startsWith('#') ? h : `#${h}`}</span>
                    ))}
                  </div>
                </div>
              )}
              {s.hashtagStrategy.avoid && s.hashtagStrategy.avoid.length > 0 && (
                <div>
                  <strong style={{ color: '#ff3b30' }}>Avoid:</strong>
                  <ul style={{ marginLeft: 20, lineHeight: 1.7, color: '#888' }}>
                    {s.hashtagStrategy.avoid.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}
              <p style={{ color: '#999', fontSize: '0.8em', marginTop: 6 }}>Click any hashtag to copy</p>
            </div>
          )}

          {/* Growth Tactics */}
          {s.growthTactics && s.growthTactics.length > 0 && (
            <div className="idea-card" style={{ borderLeftColor: '#4cd964', borderLeftWidth: 5, background: 'rgba(76, 217, 100, 0.05)' }}>
              <h4>🚀 Growth Tactics</h4>
              <ol style={{ marginLeft: 20, lineHeight: 1.9 }}>
                {s.growthTactics.map((t, i) => <li key={i} style={{ marginBottom: 6 }}>{t}</li>)}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Raw response fallback */}
      {s && s.rawResponse && (
        <div className="idea-card" style={{ marginTop: 20 }}>
          <h4>🧠 AI Strategy</h4>
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{s.strategyOverview}</p>
        </div>
      )}
    </div>
  );
}

export default ContentIdeas;
