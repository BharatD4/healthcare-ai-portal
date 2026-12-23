require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// --- Seeded Doctors Data ---
const SEED_DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Ananya Sharma',
    specialty: 'General Physician',
    experience: '10 years',
    rating: 4.9,
    fee: 500,
    slots: ['10:00 AM', '11:30 AM', '04:00 PM', '06:00 PM'],
    hospital: 'Apollo Care Clinic'
  },
  {
    id: 'doc-2',
    name: 'Dr. Rajesh Verma',
    specialty: 'Cardiologist',
    experience: '15 years',
    rating: 4.8,
    fee: 1200,
    slots: ['09:30 AM', '12:00 PM', '03:30 PM'],
    hospital: 'HeartBeat Specialty Center'
  },
  {
    id: 'doc-3',
    name: 'Dr. Priya Nair',
    specialty: 'Dermatologist',
    experience: '8 years',
    rating: 4.7,
    fee: 700,
    slots: ['10:30 AM', '01:00 PM', '05:00 PM'],
    hospital: 'Skin & Glow Clinic'
  },
  {
    id: 'doc-4',
    name: 'Dr. Vikram Mehta',
    specialty: 'Neurologist',
    experience: '12 years',
    rating: 4.9,
    fee: 1100,
    slots: ['11:00 AM', '02:30 PM', '05:30 PM'],
    hospital: 'NeuroCare Institute'
  },
  {
    id: 'doc-5',
    name: 'Dr. Sneha Kulkarni',
    specialty: 'Orthopedic',
    experience: '9 years',
    rating: 4.8,
    fee: 800,
    slots: ['09:00 AM', '01:30 PM', '04:30 PM'],
    hospital: 'Bone & Joint Center'
  }
];

// --- Optional MongoDB Connection + In-Memory Fallback ---
let useMongo = false;
let appointmentsMemory = [
  {
    id: 'appt-demo-1',
    patientName: 'Rahul Verma',
    patientEmail: 'patient@demo.com',
    doctorId: 'doc-1',
    doctorName: 'Dr. Ananya Sharma',
    specialty: 'General Physician',
    date: '2026-12-24',
    slot: '10:00 AM',
    symptoms: 'Mild fever and headache since 2 days',
    status: 'Completed',
    prescription: {
      diagnosis: 'Viral Fever',
      medicines: 'Paracetamol 500mg - 1 tab twice daily\nORS Solution - 1 glass after meals',
      notes: 'Take adequate rest and stay hydrated.',
      issuedAt: '23/12/2026'
    },
    createdAt: new Date().toISOString()
  },
  {
    id: 'appt-demo-2',
    patientName: 'Priya Singh',
    patientEmail: 'priya@demo.com',
    doctorId: 'doc-2',
    doctorName: 'Dr. Rajesh Verma',
    specialty: 'Cardiologist',
    date: '2026-12-25',
    slot: '09:30 AM',
    symptoms: 'Occasional chest tightness and fatigue',
    status: 'Confirmed',
    createdAt: new Date().toISOString()
  }
];
const usersMemory = [
  {
    id: 'user-patient-1',
    name: 'Rahul Verma',
    email: 'patient@demo.com',
    passwordHash: crypto.createHash('sha256').update('123456').digest('hex'),
    role: 'patient'
  },
  {
    id: 'user-doc-1',
    name: 'Dr. Ananya Sharma',
    email: 'doctor@demo.com',
    passwordHash: crypto.createHash('sha256').update('123456').digest('hex'),
    role: 'doctor',
    doctorId: 'doc-1'
  }
];
const sessionsMemory = new Map();

const hashPassword = (pw) => crypto.createHash('sha256').update(pw).digest('hex');

const appointmentSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  patientEmail: { type: String, required: true },
  doctorId: { type: String, required: true },
  doctorName: { type: String, required: true },
  specialty: { type: String, required: true },
  date: { type: String, required: true },
  slot: { type: String, required: true },
  symptoms: { type: String, default: '' },
  status: { type: String, default: 'Confirmed' },
  prescription: {
    diagnosis: { type: String, default: '' },
    medicines: { type: String, default: '' },
    notes: { type: String, default: '' },
    issuedAt: { type: String, default: '' }
  },
  createdAt: { type: Date, default: Date.now }
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

if (process.env.MONGO_URI) {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
      useMongo = true;
      console.log('Connected to MongoDB');
    })
    .catch((err) => {
      console.warn('MongoDB connection failed, using in-memory store:', err.message);
    });
} else {
  console.log('No MONGO_URI set. Running with in-memory store.');
}

// --- Smart Symptom Analysis Helper ---
function fallbackSymptomAnalysis(symptomsText) {
  const text = symptomsText.toLowerCase();

  if (text.includes('chest') || text.includes('heart') || text.includes('palpitation') || text.includes('breath')) {
    return {
      recommendedSpecialty: 'Cardiologist',
      urgency: 'High',
      possibleCauses: ['Cardiac strain', 'Blood pressure fluctuation', 'Respiratory/cardiac overlap'],
      selfCareTips: ['Avoid physical exertion', 'Sit upright and rest', 'Seek emergency care if pain radiates to arm or jaw'],
      disclaimer: 'AI triage is for guidance only and not a medical diagnosis.'
    };
  }
  if (text.includes('skin') || text.includes('rash') || text.includes('itch') || text.includes('acne') || text.includes('allergy')) {
    return {
      recommendedSpecialty: 'Dermatologist',
      urgency: 'Low',
      possibleCauses: ['Contact dermatitis', 'Allergic reaction', 'Fungal or bacterial skin irritation'],
      selfCareTips: ['Keep the area clean and dry', 'Avoid scratching', 'Use mild, fragrance-free moisturizer'],
      disclaimer: 'AI triage is for guidance only and not a medical diagnosis.'
    };
  }
  if (text.includes('migraine') || text.includes('dizzy') || text.includes('numbness') || text.includes('seizure') || text.includes('severe headache')) {
    return {
      recommendedSpecialty: 'Neurologist',
      urgency: 'Medium',
      possibleCauses: ['Migraine', 'Tension headache', 'Vertigo or nerve-related issue'],
      selfCareTips: ['Rest in a quiet, dark room', 'Stay hydrated', 'Avoid bright screens'],
      disclaimer: 'AI triage is for guidance only and not a medical diagnosis.'
    };
  }
  if (text.includes('joint') || text.includes('knee') || text.includes('back pain') || text.includes('fracture') || text.includes('sprain')) {
    return {
      recommendedSpecialty: 'Orthopedic',
      urgency: 'Medium',
      possibleCauses: ['Muscle strain', 'Ligament sprain', 'Joint inflammation'],
      selfCareTips: ['Apply ice pack for 15 minutes', 'Avoid heavy lifting', 'Keep the joint elevated if swollen'],
      disclaimer: 'AI triage is for guidance only and not a medical diagnosis.'
    };
  }

  return {
    recommendedSpecialty: 'General Physician',
    urgency: text.includes('high fever') ? 'Medium' : 'Low',
    possibleCauses: ['Viral infection', 'Seasonal flu', 'Fatigue or dehydration'],
    selfCareTips: ['Drink plenty of fluids', 'Get adequate rest', 'Monitor temperature regularly'],
    disclaimer: 'AI triage is for guidance only and not a medical diagnosis.'
  };
}

async function analyzeWithGemini(symptoms) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallbackSymptomAnalysis(symptoms);

  try {
    const prompt = `You are a medical triage assistant. Analyze these patient symptoms: "${symptoms}".
Return ONLY valid JSON with these exact keys:
{
  "recommendedSpecialty": "one of: General Physician, Cardiologist, Dermatologist, Neurologist, Orthopedic",
  "urgency": "Low, Medium, or High",
  "possibleCauses": ["cause 1", "cause 2"],
  "selfCareTips": ["tip 1", "tip 2", "tip 3"],
  "disclaimer": "AI triage is for guidance only and not a medical diagnosis."
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return fallbackSymptomAnalysis(symptoms);
  } catch (error) {
    console.warn('Gemini API fallback triggered:', error.message);
    return fallbackSymptomAnalysis(symptoms);
  }
}

// --- Auth Routes ---
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const existing = usersMemory.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'Email already registered.' });
  }
  const newUser = {
    id: `user-${Date.now()}`,
    name,
    email,
    passwordHash: hashPassword(password),
    role: role === 'doctor' ? 'doctor' : 'patient',
    doctorId: role === 'doctor' ? 'doc-1' : undefined
  };
  usersMemory.push(newUser);
  const token = crypto.randomBytes(24).toString('hex');
  sessionsMemory.set(token, newUser);
  res.status(201).json({
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, doctorId: newUser.doctorId }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = usersMemory.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === hashPassword(password)
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  sessionsMemory.set(token, user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, doctorId: user.doctorId }
  });
});

// --- Routes ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: useMongo ? 'mongodb' : 'in-memory' });
});

app.get('/api/doctors', (req, res) => {
  const { specialty } = req.query;
  if (specialty && specialty !== 'All') {
    const filtered = SEED_DOCTORS.filter(
      (d) => d.specialty.toLowerCase() === specialty.toLowerCase()
    );
    return res.json(filtered);
  }
  res.json(SEED_DOCTORS);
});

app.post('/api/ai/analyze-symptoms', async (req, res) => {
  const { symptoms } = req.body;
  if (!symptoms || !symptoms.trim()) {
    return res.status(400).json({ error: 'Please enter your symptoms.' });
  }
  const analysis = await analyzeWithGemini(symptoms);
  res.json(analysis);
});

app.get('/api/appointments', async (req, res) => {
  try {
    if (useMongo) {
      const list = await Appointment.find().sort({ createdAt: -1 });
      return res.json(list);
    }
    res.json(appointmentsMemory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const { patientName, patientEmail, doctorId, date, slot, symptoms } = req.body;
    if (!patientName || !patientEmail || !doctorId || !date || !slot) {
      return res.status(400).json({ error: 'All required fields must be filled.' });
    }

    const doctor = SEED_DOCTORS.find((d) => d.id === doctorId);
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found.' });
    }

    const newAppt = {
      id: `appt-${Date.now()}`,
      patientName,
      patientEmail,
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      date,
      slot,
      symptoms: symptoms || '',
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    if (useMongo) {
      const saved = await Appointment.create(newAppt);
      return res.status(201).json(saved);
    }

    appointmentsMemory.unshift(newAppt);
    res.status(201).json(newAppt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/appointments/:id/prescription', async (req, res) => {
  try {
    const { id } = req.params;
    const { diagnosis, medicines, notes } = req.body;
    const prescription = {
      diagnosis: diagnosis || '',
      medicines: medicines || '',
      notes: notes || '',
      issuedAt: new Date().toLocaleDateString()
    };

    if (useMongo) {
      const updated = await Appointment.findByIdAndUpdate(
        id,
        { prescription, status: 'Completed' },
        { new: true }
      );
      return res.json(updated);
    }

    const appt = appointmentsMemory.find((a) => a.id === id);
    if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
    appt.prescription = prescription;
    appt.status = 'Completed';
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/appointments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (useMongo) {
      await Appointment.findByIdAndDelete(id);
      return res.json({ message: 'Appointment cancelled' });
    }
    appointmentsMemory = appointmentsMemory.filter((a) => a.id !== id);
    res.json({ message: 'Appointment cancelled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Healthcare AI Backend running on http://localhost:${PORT}`);
});
