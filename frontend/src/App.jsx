import { useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  Stethoscope,
  Sparkles,
  Clock,
  Trash2,
  CheckCircle2,
  LogIn,
  LogOut,
  FileText,
  UserCheck
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [activeTab, setActiveTab] = useState('triage');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('mediai_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'patient' });

  const [symptoms, setSymptoms] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const [doctors, setDoctors] = useState([]);
  const [specialtyFilter, setSpecialtyFilter] = useState('All');

  const [appointments, setAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [rxTarget, setRxTarget] = useState(null);
  const [rxForm, setRxForm] = useState({ diagnosis: '', medicines: '', notes: '' });
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchDoctors = async (spec = 'All') => {
    const res = await fetch(`${API_BASE}/api/doctors?specialty=${encodeURIComponent(spec)}`);
    const data = await res.json();
    setDoctors(data);
  };

  const fetchAppointments = async () => {
    const res = await fetch(`${API_BASE}/api/appointments`);
    const data = await res.json();
    setAppointments(data);
  };

  useEffect(() => {
    fetchDoctors(specialtyFilter);
  }, [specialtyFilter]);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const endpoint = authMode === 'login' ? `${API_BASE}/api/auth/login` : `${API_BASE}/api/auth/register`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authForm)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Authentication failed');
      return;
    }
    localStorage.setItem('mediai_user', JSON.stringify(data.user));
    setUser(data.user);
    setShowAuthModal(false);
    showToast(`Welcome, ${data.user.name}!`);
    if (data.user.role === 'doctor') {
      setActiveTab('doctor');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('mediai_user');
    setUser(null);
    setActiveTab('triage');
    showToast('Logged out.');
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!symptoms.trim()) return;
    setAnalyzing(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai/analyze-symptoms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms })
      });
      const data = await res.json();
      setAnalysis(data);
      if (data.recommendedSpecialty) {
        setSpecialtyFilter(data.recommendedSpecialty);
      }
    } catch {
      showToast('Failed to analyze symptoms.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    const finalName = patientName || user?.name || '';
    const finalEmail = patientEmail || user?.email || '';
    if (!selectedDoctor || !selectedSlot || !finalName || !finalEmail) {
      showToast('Please fill all fields and select a time slot.');
      return;
    }

    const res = await fetch(`${API_BASE}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: finalName,
        patientEmail: finalEmail,
        doctorId: selectedDoctor.id,
        date: appointmentDate,
        slot: selectedSlot,
        symptoms
      })
    });

    if (res.ok) {
      showToast('Appointment confirmed!');
      setSelectedDoctor(null);
      setSelectedSlot('');
      setPatientName('');
      setPatientEmail('');
      fetchAppointments();
      setActiveTab('appointments');
    } else {
      showToast('Could not book appointment.');
    }
  };

  const handleCancel = async (id) => {
    await fetch(`${API_BASE}/api/appointments/${id}`, { method: 'DELETE' });
    showToast('Appointment cancelled.');
    fetchAppointments();
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!rxTarget) return;
    const id = rxTarget.id || rxTarget._id;
    const res = await fetch(`${API_BASE}/api/appointments/${id}/prescription`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rxForm)
    });
    if (res.ok) {
      showToast('Prescription issued & appointment completed!');
      setRxTarget(null);
      setRxForm({ diagnosis: '', medicines: '', notes: '' });
      fetchAppointments();
    }
  };

  const handlePrintPrescription = (appt) => {
    const win = window.open('', '_blank', 'width=750,height=650');
    win.document.write(`
      <html>
        <head>
          <title>Prescription - ${appt.patientName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            .header { border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; }
            .title { color: #0f766e; font-size: 22px; font-weight: bold; }
            .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
            h4 { margin: 0 0 8px 0; color: #0f766e; }
            p { margin: 4px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">MediAI Smart Clinic</div>
              <div>Digital Medical Prescription</div>
            </div>
            <div style="text-align:right">
              <strong>${appt.doctorName}</strong><br/>
              ${appt.specialty}<br/>
              Date: ${appt.prescription?.issuedAt || appt.date}
            </div>
          </div>
          <div class="box">
            <h4>Patient Details</h4>
            <p><strong>Name:</strong> ${appt.patientName}</p>
            <p><strong>Email:</strong> ${appt.patientEmail}</p>
            <p><strong>Appointment:</strong> ${appt.date} at ${appt.slot}</p>
          </div>
          <div class="box">
            <h4>Diagnosis</h4>
            <p>${appt.prescription?.diagnosis || 'N/A'}</p>
          </div>
          <div class="box">
            <h4>Prescribed Medicines</h4>
            <p style="white-space: pre-line;">${appt.prescription?.medicines || 'N/A'}</p>
          </div>
          <div class="box">
            <h4>Doctor Notes</h4>
            <p>${appt.prescription?.notes || 'Follow up if symptoms persist.'}</p>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div>
      <nav className="navbar">
        <div className="brand">
          <Activity size={24} />
          <span>MediAI Portal</span>
        </div>
        <div className="nav-tabs" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className={`tab-btn ${activeTab === 'triage' ? 'active' : ''}`}
            onClick={() => setActiveTab('triage')}
          >
            AI Symptom Checker
          </button>
          <button
            className={`tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveTab('appointments')}
          >
            My Appointments ({appointments.length})
          </button>
          {user?.role === 'doctor' && (
            <button
              className={`tab-btn ${activeTab === 'doctor' ? 'active' : ''}`}
              onClick={() => setActiveTab('doctor')}
            >
              Doctor Dashboard
            </button>
          )}
          {user ? (
            <button className="tab-btn" onClick={handleLogout} title="Logout">
              <LogOut size={14} style={{ verticalAlign: 'middle' }} /> {user.name} ({user.role})
            </button>
          ) : (
            <button className="btn" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowAuthModal(true)}>
              <LogIn size={16} /> Login / Signup
            </button>
          )}
        </div>
      </nav>

      <main className="container">
        <section className="hero">
          <h1>AI Symptom Checker & Smart Doctor Portal</h1>
          <p>
            Describe your symptoms to get instant AI triage guidance, specialist
            recommendations, book appointments, and download digital PDF prescriptions.
          </p>
        </section>

        {activeTab === 'triage' && (
          <>
            <div className="card">
              <h2>
                <Sparkles size={20} color="#0f766e" /> AI Symptom Analyzer
              </h2>
              <form onSubmit={handleAnalyze}>
                <textarea
                  rows={3}
                  placeholder="Describe your symptoms (e.g., 3 days of mild fever and headache, or chest tightness)..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                />
                <button className="btn" type="submit" disabled={analyzing}>
                  {analyzing ? 'Analyzing...' : 'Analyze Symptoms'}
                </button>
              </form>

              {analysis && (
                <div className="analysis-box">
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span className="badge badge-teal">
                      Recommended: {analysis.recommendedSpecialty}
                    </span>
                    <span className={`badge badge-${analysis.urgency}`}>
                      Urgency: {analysis.urgency}
                    </span>
                  </div>
                  <strong>Possible Causes:</strong>
                  <ul>
                    {analysis.possibleCauses?.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                  <strong>Self-Care Tips:</strong>
                  <ul>
                    {analysis.selfCareTips?.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                  <small style={{ color: '#475569' }}>{analysis.disclaimer}</small>
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <h2 style={{ marginBottom: 0 }}>
                  <Stethoscope size={20} color="#0f766e" /> Available Doctors
                </h2>
                <select
                  style={{ width: 'auto', marginBottom: 0 }}
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                >
                  <option value="All">All Specialties</option>
                  <option value="General Physician">General Physician</option>
                  <option value="Cardiologist">Cardiologist</option>
                  <option value="Dermatologist">Dermatologist</option>
                  <option value="Neurologist">Neurologist</option>
                  <option value="Orthopedic">Orthopedic</option>
                </select>
              </div>

              <div className="grid">
                {doctors.map((doc) => (
                  <div key={doc.id} className="doctor-card">
                    <div>
                      <span className="badge badge-teal">{doc.specialty}</span>
                      <h3 style={{ marginTop: '0.5rem' }}>{doc.name}</h3>
                      <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                        {doc.hospital} • {doc.experience}
                      </p>
                      <p style={{ fontWeight: 600, marginTop: '0.4rem' }}>
                        Fee: ₹{doc.fee} • ★ {doc.rating}
                      </p>
                    </div>
                    <button
                      className="btn btn-outline"
                      onClick={() => {
                        setSelectedDoctor(doc);
                        setSelectedSlot(doc.slots[0] || '');
                        if (user) {
                          setPatientName(user.name);
                          setPatientEmail(user.email);
                        }
                      }}
                    >
                      <Calendar size={16} /> Book Appointment
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'appointments' && (
          <div className="card">
            <h2>
              <Calendar size={20} color="#0f766e" /> My Scheduled Appointments
            </h2>
            {appointments.length === 0 ? (
              <p style={{ color: '#64748b' }}>No appointments booked yet.</p>
            ) : (
              <div className="grid">
                {appointments.map((appt) => (
                  <div key={appt.id || appt._id} className="doctor-card">
                    <div>
                      <span className={`badge ${appt.status === 'Completed' ? 'badge-teal' : 'badge-Low'}`}>
                        <CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> {appt.status}
                      </span>
                      <h3 style={{ marginTop: '0.5rem' }}>{appt.doctorName}</h3>
                      <p style={{ color: '#64748b', fontSize: '0.9rem' }}>{appt.specialty}</p>
                      <p style={{ marginTop: '0.5rem', fontSize: '0.92rem' }}>
                        <Clock size={14} style={{ verticalAlign: 'middle' }} /> {appt.date} at{' '}
                        <strong>{appt.slot}</strong>
                      </p>
                      <p style={{ fontSize: '0.88rem', color: '#475569', marginTop: '0.3rem' }}>
                        Patient: {appt.patientName}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {appt.prescription?.diagnosis && (
                        <button className="btn" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }} onClick={() => handlePrintPrescription(appt)}>
                          <FileText size={14} /> PDF Prescription
                        </button>
                      )}
                      <button
                        className="btn btn-danger"
                        onClick={() => handleCancel(appt.id || appt._id)}
                      >
                        <Trash2 size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'doctor' && (
          <div className="card">
            <h2>
              <UserCheck size={20} color="#0f766e" /> Doctor Dashboard — Patient Queue
            </h2>
            {appointments.length === 0 ? (
              <p style={{ color: '#64748b' }}>No patient appointments in queue.</p>
            ) : (
              <div className="grid">
                {appointments.map((appt) => (
                  <div key={appt.id || appt._id} className="doctor-card">
                    <div>
                      <span className={`badge ${appt.status === 'Completed' ? 'badge-teal' : 'badge-Medium'}`}>
                        {appt.status}
                      </span>
                      <h3 style={{ marginTop: '0.5rem' }}>{appt.patientName}</h3>
                      <p style={{ fontSize: '0.88rem', color: '#64748b' }}>{appt.patientEmail}</p>
                      <p style={{ marginTop: '0.4rem', fontSize: '0.9rem' }}>
                        <strong>Slot:</strong> {appt.date} • {appt.slot}
                      </p>
                      {appt.symptoms && (
                        <p style={{ marginTop: '0.4rem', fontSize: '0.88rem', color: '#334155' }}>
                          <strong>Symptoms:</strong> {appt.symptoms}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn"
                        style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem' }}
                        onClick={() => {
                          setRxTarget(appt);
                          setRxForm({
                            diagnosis: appt.prescription?.diagnosis || '',
                            medicines: appt.prescription?.medicines || '',
                            notes: appt.prescription?.notes || ''
                          });
                        }}
                      >
                        <FileText size={14} /> {appt.status === 'Completed' ? 'Edit Prescription' : 'Write Prescription'}
                      </button>
                      {appt.prescription?.diagnosis && (
                        <button className="btn btn-outline" style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem' }} onClick={() => handlePrintPrescription(appt)}>
                          Print PDF
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {selectedDoctor && (
        <div className="modal-backdrop" onClick={() => setSelectedDoctor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.5rem' }}>Book with {selectedDoctor.name}</h2>
            <p style={{ color: '#64748b', marginBottom: '1rem', fontSize: '0.9rem' }}>
              {selectedDoctor.specialty} • Fee: ₹{selectedDoctor.fee}
            </p>
            <form onSubmit={handleBookAppointment}>
              <input
                type="text"
                placeholder="Patient Full Name"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Patient Email"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                required
              />
              <input
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                required
              />
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Select Time Slot:
                </label>
                <div className="slots">
                  {selectedDoctor.slots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      className={`slot-pill ${selectedSlot === slot ? 'selected' : ''}`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setSelectedDoctor(null)}>
                  Close
                </button>
                <button type="submit" className="btn">
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAuthModal && (
        <div className="modal-backdrop" onClick={() => setShowAuthModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.75rem' }}>
              {authMode === 'login' ? 'Login to MediAI' : 'Create Account'}
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <button
                type="button"
                className="slot-pill"
                onClick={() => {
                  setAuthMode('login');
                  setAuthForm({ ...authForm, email: 'patient@demo.com', password: '123456' });
                }}
              >
                Demo Patient
              </button>
              <button
                type="button"
                className="slot-pill"
                onClick={() => {
                  setAuthMode('login');
                  setAuthForm({ ...authForm, email: 'doctor@demo.com', password: '123456' });
                }}
              >
                Demo Doctor
              </button>
            </div>
            <form onSubmit={handleAuthSubmit}>
              {authMode === 'register' && (
                <>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    required
                  />
                  <select
                    value={authForm.role}
                    onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                  >
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                  </select>
                </>
              )}
              <input
                type="email"
                placeholder="Email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#0f766e', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                >
                  {authMode === 'login' ? 'New user? Sign up' : 'Already have an account? Login'}
                </button>
                <button type="submit" className="btn">
                  {authMode === 'login' ? 'Login' : 'Sign Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {rxTarget && (
        <div className="modal-backdrop" onClick={() => setRxTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.5rem' }}>Write Prescription</h2>
            <p style={{ color: '#64748b', marginBottom: '1rem', fontSize: '0.9rem' }}>
              Patient: {rxTarget.patientName} ({rxTarget.date})
            </p>
            <form onSubmit={handleSavePrescription}>
              <input
                type="text"
                placeholder="Diagnosis (e.g., Viral Fever)"
                value={rxForm.diagnosis}
                onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                required
              />
              <textarea
                rows={3}
                placeholder="Medicines & Dosage (e.g., Paracetamol 500mg - 1 tab twice daily)"
                value={rxForm.medicines}
                onChange={(e) => setRxForm({ ...rxForm, medicines: e.target.value })}
                required
              />
              <textarea
                rows={2}
                placeholder="Additional Notes / Rest Advice"
                value={rxForm.notes}
                onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
              />
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setRxTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Save & Issue Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
