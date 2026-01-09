import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useState, useEffect, useRef } from 'react';

// Dummy data for demonstration
const COMPETENCES = [
  { id: 'c1', title: 'Injecteren (IM/SC)', category: 'Hard Skill', level: 95, required: 80, lastValidated: '2023-11-15' },
  { id: 'c2', title: 'Empathisch Vermogen', category: 'Soft Skill', level: 80, required: 85, lastValidated: '2023-10-01' },
  { id: 'c3', title: 'Wondzorg Complex', category: 'Hard Skill', level: 60, required: 75, lastValidated: '2022-05-20' },
  { id: 'c4', title: 'Medicatie Beheer', category: 'Hard Skill', level: 88, required: 90, lastValidated: '2023-09-10' },
  { id: 'c5', title: 'Communicatie', category: 'Soft Skill', level: 90, required: 80, lastValidated: '2023-08-20' },
  { id: 'c6', title: 'IC Monitoring', category: 'Domein', level: 75, required: 85, lastValidated: '2023-06-15' },
];

const EVIDENCE = [
  { id: 'e1', title: 'Diploma HBO-V', type: 'PDF', date: '2019-06-25', status: 'verified', validator: 'DUO Register' },
  { id: 'e2', title: 'Video Toetsing Injecteren', type: 'Video', date: '2023-11-14', status: 'pending', validator: 'Peer Review' },
  { id: 'e3', title: 'Certificaat BHV', type: 'Certificate', date: '2021-01-10', status: 'expired', validator: 'NIBHV' },
  { id: 'e4', title: 'Protocol Wondzorg', type: 'PDF', date: '2023-03-22', status: 'verified', validator: 'V&VN' },
];

const ACTIVITIES = [
  { id: 1, action: 'Competentie bijgewerkt', detail: 'Injecteren niveau verhoogd naar 95%', time: '2 uur geleden' },
  { id: 2, action: 'Evidence geverifieerd', detail: 'Diploma HBO-V gevalideerd door DUO', time: '1 dag geleden' },
  { id: 3, action: 'Nieuwe feedback', detail: 'Dr. van Bergen heeft feedback gegeven', time: '3 dagen geleden' },
];

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'competences' | 'evidence'>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const radarRef = useRef<SVGSVGElement>(null);

  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    logout();
    navigate('/login');
  };

  // Draw radar chart
  useEffect(() => {
    if (radarRef.current && activeTab === 'overview') {
      drawRadarChart(radarRef.current, COMPETENCES.slice(0, 6));
    }
  }, [activeTab]);

  const stats = {
    total: COMPETENCES.length,
    verified: EVIDENCE.filter(e => e.status === 'verified').length,
    pending: EVIDENCE.filter(e => e.status === 'pending').length,
    completeness: Math.round(COMPETENCES.reduce((a, c) => a + c.level, 0) / COMPETENCES.length),
  };

  return (
    <div className="premium-dashboard">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">🏥</span>
            {!sidebarCollapsed && <span className="logo-text">ZorgPaspoort</span>}
          </div>
          <button className="collapse-btn" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="nav-icon">📊</span>
            {!sidebarCollapsed && <span>Dashboard</span>}
          </button>
          <button 
            className={`nav-item ${activeTab === 'competences' ? 'active' : ''}`}
            onClick={() => setActiveTab('competences')}
          >
            <span className="nav-icon">🎯</span>
            {!sidebarCollapsed && <span>Competenties</span>}
          </button>
          <button 
            className={`nav-item ${activeTab === 'evidence' ? 'active' : ''}`}
            onClick={() => setActiveTab('evidence')}
          >
            <span className="nav-icon">📁</span>
            {!sidebarCollapsed && <span>Evidence</span>}
          </button>
          <button className="nav-item" onClick={() => navigate('/profile')}>
            <span className="nav-icon">👤</span>
            {!sidebarCollapsed && <span>Profiel</span>}
          </button>
          <button className="nav-item" onClick={() => navigate('/notifications')}>
            <span className="nav-icon">🔔</span>
            {!sidebarCollapsed && <span>Meldingen</span>}
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{user?.displayName?.[0] || 'U'}</div>
            {!sidebarCollapsed && (
              <div className="user-details">
                <span className="user-name">{user?.displayName || 'Gebruiker'}</span>
                <span className="user-role">{user?.type || 'Professional'}</span>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button className="logout-btn" onClick={handleLogout}>Uitloggen</button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-bar">
          <div className="page-title">
            <h1>{activeTab === 'overview' ? 'Dashboard' : activeTab === 'competences' ? 'Competenties' : 'Evidence Vault'}</h1>
            <p className="breadcrumb">ZorgPaspoort / {activeTab}</p>
          </div>
          <div className="top-actions">
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input type="text" placeholder="Zoeken..." />
            </div>
            <button className="notification-btn">🔔<span className="badge">2</span></button>
          </div>
        </header>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="dashboard-grid">
            {/* Stats Row */}
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-icon blue">📊</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.completeness}%</span>
                  <span className="stat-label">Volledigheid</span>
                </div>
                <div className="stat-trend up">↑ 5%</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.verified}</span>
                  <span className="stat-label">Geverifieerd</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon orange">⏳</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.pending}</span>
                  <span className="stat-label">In afwachting</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon purple">🎯</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.total}</span>
                  <span className="stat-label">Competenties</span>
                </div>
              </div>
            </div>

            {/* Radar Chart Section */}
            <div className="chart-section">
              <div className="section-header">
                <h3>Mijn Vaardigheden</h3>
                <div className="filter-tabs">
                  <button className="filter-tab active">Hard Skills</button>
                  <button className="filter-tab">Soft Skills</button>
                  <button className="filter-tab">Totaal</button>
                </div>
              </div>
              <div className="radar-wrapper">
                <svg ref={radarRef} className="radar-chart" viewBox="0 0 400 400"></svg>
                <div className="radar-legend">
                  <div className="legend-item"><span className="dot current"></span> Huidig niveau</div>
                  <div className="legend-item"><span className="dot required"></span> Vereist niveau</div>
                </div>
              </div>
            </div>

            {/* Quick Access Cards */}
            <div className="quick-cards">
              <div className="quick-card" onClick={() => setActiveTab('competences')}>
                <div className="quick-icon">🎯</div>
                <h4>Competenties bekijken</h4>
                <p>Bekijk je huidige skills en voortgang</p>
                <span className="quick-arrow">→</span>
              </div>
              <div className="quick-card" onClick={() => setActiveTab('evidence')}>
                <div className="quick-icon">📤</div>
                <h4>Evidence uploaden</h4>
                <p>Voeg certificaten en bewijzen toe</p>
                <span className="quick-arrow">→</span>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="activity-section">
              <div className="section-header">
                <h3>Recente Activiteiten</h3>
                <button className="link-btn">Alles bekijken →</button>
              </div>
              <div className="activity-list">
                {ACTIVITIES.map(act => (
                  <div key={act.id} className="activity-item">
                    <div className="activity-dot"></div>
                    <div className="activity-content">
                      <span className="activity-action">{act.action}</span>
                      <span className="activity-detail">{act.detail}</span>
                    </div>
                    <span className="activity-time">{act.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Competences Tab */}
        {activeTab === 'competences' && (
          <div className="competences-view">
            <div className="filter-bar">
              <button className="filter-pill active">Alle</button>
              <button className="filter-pill">Hard Skills</button>
              <button className="filter-pill">Soft Skills</button>
              <button className="filter-pill">Domein</button>
            </div>
            <div className="competence-grid">
              {COMPETENCES.map((comp, i) => (
                <div key={comp.id} className="competence-card" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="card-header">
                    <h4>{comp.title}</h4>
                    <span className={`category-badge ${comp.category.toLowerCase().replace(' ', '-')}`}>
                      {comp.category}
                    </span>
                  </div>
                  <div className="progress-section">
                    <div className="progress-header">
                      <span>Niveau</span>
                      <span className="progress-value">{comp.level}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${comp.level}%` }}></div>
                      <div className="required-marker" style={{ left: `${comp.required}%` }}></div>
                    </div>
                    <div className="progress-labels">
                      <span>0%</span>
                      <span className="required-label" style={{ left: `${comp.required}%` }}>Vereist: {comp.required}%</span>
                      <span>100%</span>
                    </div>
                  </div>
                  <div className="card-footer">
                    <span className="validated-date">✓ Gevalideerd: {formatDate(comp.lastValidated)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evidence Tab */}
        {activeTab === 'evidence' && (
          <div className="evidence-view">
            <div className="dropzone">
              <div className="dropzone-content">
                <span className="dropzone-icon">📤</span>
                <p><strong>Sleep bestanden hierheen</strong> of klik om te uploaden</p>
                <span className="dropzone-hint">PDF, Video, Afbeeldingen (max 10MB)</span>
              </div>
            </div>
            <div className="filter-bar">
              <button className="filter-pill active">Alle</button>
              <button className="filter-pill">📄 PDFs</button>
              <button className="filter-pill">🎬 Videos</button>
              <button className="filter-pill">🏆 Certificaten</button>
            </div>
            <div className="evidence-list">
              {EVIDENCE.map((ev, i) => (
                <div key={ev.id} className="evidence-row" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className={`evidence-icon ${ev.type.toLowerCase()}`}>
                    {ev.type === 'PDF' ? '📄' : ev.type === 'Video' ? '🎬' : '🏆'}
                  </div>
                  <div className="evidence-info">
                    <h4>{ev.title}</h4>
                    <span className="evidence-meta">{ev.type} • {formatDate(ev.date)}</span>
                  </div>
                  <div className="evidence-validator">
                    <span className="validator-label">Gevalideerd door</span>
                    <span className="validator-name">{ev.validator}</span>
                  </div>
                  <div className={`status-badge ${ev.status}`}>
                    {ev.status === 'verified' && '✓ Geverifieerd'}
                    {ev.status === 'pending' && '⏳ In review'}
                    {ev.status === 'expired' && '⚠ Verlopen'}
                  </div>
                  <button className="evidence-action">⋮</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Helper functions
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
}

function drawRadarChart(svg: SVGSVGElement, skills: typeof COMPETENCES) {
  const cx = 200, cy = 200, r = 140;
  const n = skills.length;
  
  // Grid
  let gridHtml = '';
  for (let level = 20; level <= 100; level += 20) {
    let points = '';
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i / n) - Math.PI / 2;
      const x = cx + (r * level / 100) * Math.cos(angle);
      const y = cy + (r * level / 100) * Math.sin(angle);
      points += `${x},${y} `;
    }
    gridHtml += `<polygon points="${points}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`;
  }

  // Axes and labels
  let axesHtml = '';
  skills.forEach((s, i) => {
    const angle = (Math.PI * 2 * i / n) - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    const lx = cx + (r + 25) * Math.cos(angle);
    const ly = cy + (r + 25) * Math.sin(angle);
    axesHtml += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>`;
    axesHtml += `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="11" fill="#64748B">${s.title.split(' ')[0]}</text>`;
  });

  // Required polygon
  let reqPoints = '';
  skills.forEach((s, i) => {
    const angle = (Math.PI * 2 * i / n) - Math.PI / 2;
    const x = cx + (r * s.required / 100) * Math.cos(angle);
    const y = cy + (r * s.required / 100) * Math.sin(angle);
    reqPoints += `${x},${y} `;
  });

  // Current polygon
  let curPoints = '';
  skills.forEach((s, i) => {
    const angle = (Math.PI * 2 * i / n) - Math.PI / 2;
    const x = cx + (r * s.level / 100) * Math.cos(angle);
    const y = cy + (r * s.level / 100) * Math.sin(angle);
    curPoints += `${x},${y} `;
  });

  svg.innerHTML = `
    ${gridHtml}
    ${axesHtml}
    <polygon points="${reqPoints}" fill="rgba(255, 122, 0, 0.15)" stroke="#FF7A00" stroke-width="2" stroke-dasharray="6,3"/>
    <polygon points="${curPoints}" fill="rgba(10, 102, 255, 0.25)" stroke="#0A66FF" stroke-width="3">
      <animate attributeName="opacity" from="0" to="1" dur="0.8s" fill="freeze"/>
    </polygon>
  `;
}

export default DashboardPage;
