const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const bcrypt = require('bcrypt');

let dbInstance = null;

// Mock MySQL wrapper over SQLite
const db = {
  query: async (sql, params = []) => {
    if (!dbInstance) throw new Error("Database not initialized yet");
    
    // SQLite uses ? just like MySQL, but returning structure is different
    const isSelect = sql.trim().toUpperCase().startsWith('SELECT');
    try {
      if (isSelect) {
        const rows = await dbInstance.all(sql, params);
        return [rows, []]; // Return MySQL-like [rows, fields]
      } else {
        const result = await dbInstance.run(sql, params);
        return [{ insertId: result.lastID, affectedRows: result.changes }]; // Return MySQL-like [result]
      }
    } catch (e) {
      console.error('SQL Error:', e.message, '\\nQuery:', sql);
      throw e;
    }
  }
};

async function init() {
  dbInstance = await open({
    filename: ':memory:',
    driver: sqlite3.Database
  });

  // Create Schema using SQLite syntax
  await dbInstance.exec(`
    CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE departments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE doctors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        department_id INTEGER NOT NULL,
        qualification TEXT NOT NULL,
        specialization TEXT NOT NULL,
        experience INTEGER NOT NULL,
        contact TEXT NOT NULL,
        consultation_fee REAL NOT NULL,
        availability TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        doctor_id INTEGER,
        name TEXT NOT NULL,
        contact TEXT NOT NULL,
        dob DATE NOT NULL,
        gender TEXT NOT NULL,
        address TEXT,
        medical_history TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    );

    CREATE TABLE appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER NOT NULL,
        department_id INTEGER NOT NULL,
        appointment_date DATE NOT NULL,
        time_slot TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE beds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room TEXT NOT NULL,
        bed_number TEXT NOT NULL,
        bed_type TEXT NOT NULL,
        isolation TEXT DEFAULT 'None',
        status TEXT DEFAULT 'Available',
        unit TEXT,
        UNIQUE(room, bed_number)
    );

    CREATE TABLE bed_assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        bed_id INTEGER NOT NULL,
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        released_at DATETIME,
        FOREIGN KEY (patient_id) REFERENCES patients(id),
        FOREIGN KEY (bed_id) REFERENCES beds(id)
    );

    CREATE TABLE inventory_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        unit TEXT NOT NULL,
        stock_quantity INTEGER NOT NULL DEFAULT 0,
        reorder_level INTEGER NOT NULL DEFAULT 10,
        expiry_date TEXT,
        batch_number TEXT,
        price REAL DEFAULT 0
    );

    CREATE TABLE reorder_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (item_id) REFERENCES inventory_items(id)
    );

    CREATE TABLE triage_encounters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        chief_complaint TEXT NOT NULL,
        vitals TEXT,
        age INTEGER,
        conditions TEXT,
        priority_score REAL,
        esi_level INTEGER,
        bed_recommendation TEXT,
        status TEXT DEFAULT 'waiting',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE summary_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        clinical_text TEXT NOT NULL,
        result TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE imaging_screenings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        modality TEXT,
        body_part TEXT,
        report_text TEXT,
        findings TEXT,
        severity TEXT,
        escalated INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE coding_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        document TEXT NOT NULL,
        result TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE telemedicine_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER,
        doctor_id INTEGER,
        token TEXT NOT NULL,
        meeting_url TEXT,
        status TEXT DEFAULT 'scheduled',
        transcript TEXT,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id),
        FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    );

    CREATE TABLE bills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bill_number TEXT UNIQUE NOT NULL,
        patient_id INTEGER NOT NULL,
        appointment_id INTEGER,
        description TEXT,
        total_amount REAL NOT NULL DEFAULT 0,
        status TEXT DEFAULT 'unpaid',
        payment_method TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id),
        FOREIGN KEY (appointment_id) REFERENCES appointments(id)
    );

    CREATE TABLE medicines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        stock_quantity INTEGER NOT NULL DEFAULT 0,
        reorder_level INTEGER NOT NULL DEFAULT 10,
        expiry_date TEXT,
        batch_number TEXT,
        price REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE prescriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doctor_id INTEGER NOT NULL,
        patient_id INTEGER NOT NULL,
        bill_number TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id),
        FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE prescription_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prescription_id INTEGER NOT NULL,
        medicine_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        dosage TEXT,
        frequency TEXT,
        duration TEXT,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id),
        FOREIGN KEY (medicine_id) REFERENCES medicines(id)
    );

    CREATE TABLE laboratory_tests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        cost REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE laboratory_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        doctor_id INTEGER,
        test_id INTEGER NOT NULL,
        bill_number TEXT,
        sample_type TEXT,
        result_text TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id),
        FOREIGN KEY (doctor_id) REFERENCES doctors(id),
        FOREIGN KEY (test_id) REFERENCES laboratory_tests(id)
    );
  `);

  // Seed sample data
  const hash = await bcrypt.hash('password123', 10);
  
  // 1. Admin
  await dbInstance.run(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('System Admin', 'admin@hams.com', ?, 'admin')",
    [hash]
  );
  
  // 2. Departments
  await dbInstance.run("INSERT INTO departments (name, description) VALUES ('Cardiology', 'Heart related issues'), ('Neurology', 'Brain and nerves'), ('Orthopedics', 'Bones and muscles')");
  
  // 3. Doctors
  await dbInstance.run(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Dr. Sarah Connor', 'sarah@hams.com', ?, 'doctor')",
    [hash]
  );
  await dbInstance.run(
    "INSERT INTO doctors (user_id, department_id, qualification, specialization, experience, contact, consultation_fee, availability) VALUES (2, 1, 'MD Cardiology', 'Heart Specialist', 12, '1234567890', 150.00, '[]')"
  );

  // 4. Patients
  await dbInstance.run(
    "INSERT INTO patients (doctor_id, name, contact, dob, gender, address, medical_history) VALUES (1, 'John Doe', '0987654321', '1985-06-15', 'Male', '123 Main St', 'None')"
  );
  
  // 5. Appointments
  await dbInstance.run(
    "INSERT INTO appointments (patient_id, doctor_id, department_id, appointment_date, time_slot, status) VALUES (1, 1, 1, '2026-06-15', '10:00 AM', 'confirmed')"
  );

  // 6. Beds (Module D)
  const beds = [
    ['ICU-01', 'B1', 'ICU', 'Negative Pressure', 'Occupied', 'Critical Care'],
    ['ICU-01', 'B2', 'ICU', 'Negative Pressure', 'Available', 'Critical Care'],
    ['ICU-02', 'B1', 'ICU', 'Isolation', 'Cleaning In Progress', 'Critical Care'],
    ['ICU-02', 'B2', 'ICU', 'Positive Pressure', 'Reserved', 'Critical Care'],
    ['TL-01', 'B1', 'Telemetry', 'None', 'Occupied', 'Cardiology'],
    ['TL-01', 'B2', 'Telemetry', 'None', 'Available', 'Cardiology'],
    ['TL-02', 'B1', 'Telemetry', 'Isolation', 'Available', 'Neurology'],
    ['MS-01', 'B1', 'Med-Surg', 'None', 'Occupied', 'Orthopedics'],
    ['MS-01', 'B2', 'Med-Surg', 'None', 'Available', 'Orthopedics'],
    ['MS-02', 'B1', 'Med-Surg', 'None', 'Available', 'General Medicine'],
    ['MS-02', 'B2', 'Med-Surg', 'Isolation', 'Available', 'General Medicine'],
    ['OB-01', 'B1', 'Observation', 'None', 'Occupied', 'Emergency'],
    ['OB-01', 'B2', 'Observation', 'None', 'Available', 'Emergency'],
    ['ED-01', 'B1', 'ED Bay', 'None', 'Available', 'Emergency'],
    ['ED-01', 'B2', 'ED Bay', 'Resuscitation', 'Available', 'Emergency']
  ];
  for (const b of beds) {
    await dbInstance.run(
      "INSERT INTO beds (room, bed_number, bed_type, isolation, status, unit) VALUES (?, ?, ?, ?, ?, ?)",
      b
    );
  }

  // 7. Inventory (Module F)
  const items = [
    ['Paracetamol 500mg', 'pharmacy', 'tablet', 240, 100, '2027-05-01', 'PAR-2401', 2.5],
    ['Amoxicillin 250mg', 'pharmacy', 'capsule', 30, 80, '2027-03-10', 'AMX-2302', 4.0],
    ['Insulin Glargine', 'pharmacy', 'vial', 8, 15, '2027-01-15', 'INS-8821', 42.0],
    ['Atorvastatin 20mg', 'pharmacy', 'tablet', 140, 60, '2027-06-20', 'ATV-1204', 3.2],
    ['Metformin 500mg', 'pharmacy', 'tablet', 12, 40, '2027-02-11', 'MET-3301', 2.8],
    ['Salbutamol Inhaler', 'pharmacy', 'puff', 25, 20, '2026-09-15', 'SAL-7705', 9.5],
    ['Morphine 10mg', 'pharmacy', 'ampoule', 6, 20, '2027-04-05', 'MOR-0901', 15.0],
    ['Ciprofloxacin 500mg', 'pharmacy', 'tablet', 0, 50, '2027-01-30', 'CIP-5503', 5.5],
    ['CBC Reagent Kit', 'lab', 'kit', 45, 20, '2026-12-01', 'CBC-1001', 120.0],
    ['Glucose Reagent', 'lab', 'vial', 9, 15, '2026-09-30', 'GLU-2201', 30.0],
    ['PT/INR Reagent', 'lab', 'kit', 22, 10, '2027-02-18', 'PTI-3302', 95.0],
    ['Blood Culture Media', 'lab', 'bottle', 35, 25, '2026-10-05', 'BCM-1204', 45.0],
    ['Chemistry Panel Reagent', 'lab', 'kit', 3, 8, '2026-09-12', 'CMP-6601', 210.0]
  ];
  for (const it of items) {
    await dbInstance.run(
      "INSERT INTO inventory_items (name, category, unit, stock_quantity, reorder_level, expiry_date, batch_number, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      it
    );
  }

  // 8. Triage encounters (Module C)
  await dbInstance.run(
    "INSERT INTO triage_encounters (patient_id, chief_complaint, vitals, age, conditions, priority_score, esi_level, bed_recommendation, status) VALUES (1, 'Chest pain radiating to left arm with diaphoresis', '{\"hr\":118,\"rr\":26,\"spo2\":92,\"sbp\":88,\"dbp\":60,\"temp\":37.2}', 39, 'hypertension', 92, 1, 'ICU', 'waiting')"
  );

  // 9. Medicines (Pharmacy - Module H)
  const medicines = [
    ['Paracetamol 500mg', 240, 100, '2027-05-01', 'PAR-2401', 2.5],
    ['Amoxicillin 250mg', 30, 80, '2027-03-10', 'AMX-2302', 4.0],
    ['Insulin Glargine', 8, 15, '2027-01-15', 'INS-8821', 42.0],
    ['Atorvastatin 20mg', 140, 60, '2027-06-20', 'ATV-1204', 3.2],
    ['Metformin 500mg', 12, 40, '2027-02-11', 'MET-3301', 2.8],
    ['Salbutamol Inhaler', 25, 20, '2026-09-15', 'SAL-7705', 9.5],
    ['Morphine 10mg', 6, 20, '2027-04-05', 'MOR-0901', 15.0],
    ['Ciprofloxacin 500mg', 0, 50, '2027-01-30', 'CIP-5503', 5.5]
  ];
  for (const m of medicines) {
    await dbInstance.run(
      "INSERT INTO medicines (name, stock_quantity, reorder_level, expiry_date, batch_number, price) VALUES (?, ?, ?, ?, ?, ?)",
      m
    );
  }

  // 10. Bills (Billing - Module H)
  await dbInstance.run(
    "INSERT INTO bills (bill_number, patient_id, appointment_id, description, total_amount, status, payment_method) VALUES ('BILL-0001', 1, 1, 'Medication prescription - Atorvastatin, Paracetamol', 146.00, 'paid', 'Card')"
  );
  await dbInstance.run(
    "INSERT INTO bills (bill_number, patient_id, appointment_id, description, total_amount, status) VALUES ('BILL-0002', 1, NULL, 'Lab panel - CBC & PT/INR', 225.00, 'unpaid')"
  );

  // 11. Prescriptions (Pharmacy - Module H)
  await dbInstance.run(
    "INSERT INTO prescriptions (doctor_id, patient_id, bill_number, notes) VALUES (1, 1, 'BILL-0001', 'Statin therapy for hyperlipidemia; paracetamol PRN for pain')"
  );
  await dbInstance.run(
    "INSERT INTO prescription_items (prescription_id, medicine_id, quantity, dosage, frequency, duration) VALUES (1, 4, 30, '20mg', '1 OD', '30 days'), (1, 1, 20, '500mg', '1 PRN', '10 days')"
  );

  // 12. Laboratory tests + orders (Lab - Module H)
  const labTests = [
    ['CBC', 'Complete Blood Count', 45.0],
    ['BMP', 'Basic Metabolic Panel', 60.0],
    ['Lipid Panel', 'Cholesterol and triglycerides', 55.0],
    ['Urinalysis', 'Urine routine and microscopy', 25.0],
    ['PT/INR', 'Prothrombin time / INR', 180.0],
    ['Blood Culture', 'Aerobic and anaerobic culture', 120.0],
    ['LFT', 'Liver function tests', 70.0],
    ['CRP', 'C-reactive protein', 40.0]
  ];
  for (const t of labTests) {
    await dbInstance.run(
      "INSERT INTO laboratory_tests (name, description, cost) VALUES (?, ?, ?)",
      t
    );
  }
  await dbInstance.run(
    "INSERT INTO laboratory_orders (patient_id, doctor_id, test_id, bill_number, sample_type, result_text, status) VALUES (1, 1, 5, 'BILL-0002', 'Blood', 'INR 2.1, PT 21.5s - within therapeutic range', 'completed')"
  );
  await dbInstance.run(
    "INSERT INTO laboratory_orders (patient_id, doctor_id, test_id, bill_number, sample_type, status) VALUES (1, 1, 1, 'BILL-0002', 'Blood', 'pending')"
  );

  console.log("✅ In-memory Sample Database initialized with mock data!");
}

init();

module.exports = db;
