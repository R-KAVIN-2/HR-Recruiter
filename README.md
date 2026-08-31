# AegisHealth OS / Hospital Management System

A full-stack Healthcare & Hospital Management System built with **React**, **Node.js/Express**, **Socket.IO**, and **MySQL**.

## 🚀 Features

- **Authentication & Role-based Access**: Secure JWT-based authentication for Doctors, Patients, Staff, and Admins.
- **Patient & Doctor Management**: Comprehensive directory for patient records, doctor profiles, and specialty allocations.
- **Appointments & Telemedicine**: Real-time appointment scheduling, status tracking, and video consultations.
- **Emergency Triage & Bed Allocation**: Live triage scoring, emergency queues, and ward/bed availability tracking.
- **AI-Powered Diagnostics**:
  - **AI Clinical Summarizer**: Automated patient summary and clinical notes generation.
  - **AI Medical Imaging**: Chest X-ray and CT scan abnormality detection with heatmap visualization.
  - **Medical Coding Assistant**: Automated ICD-10 & CPT code suggestions.
- **Clinical Operations**:
  - **Pharmacy & Prescriptions**: Drug inventory, dispense tracking, and prescription management.
  - **Laboratory**: Diagnostic test ordering, specimen tracking, and digital result reporting.
  - **Billing & Invoices**: Itemized bills, insurance claims, payment gateway statuses, and invoice generation.
  - **Supply Chain & Inventory**: Real-time medication and equipment stock alerts with automatic re-order triggers.
- **Real-Time Updates**: Socket.IO integration for instant triage alerts, live queue changes, and notifications.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19 + Vite
- **Styling**: Tailwind CSS, Framer Motion
- **Icons**: Lucide React
- **Data Visualization**: Recharts
- **Communication**: Axios, Socket.io-client

### Backend
- **Runtime**: Node.js & Express
- **Database**: MySQL 8.0 (Dockerized or Local)
- **Real-time**: Socket.IO
- **Security**: bcrypt, jsonwebtoken, CORS
- **File Uploads**: Multer

---

## 📦 Getting Started

### 1. Prerequisites
- [Node.js (v18+)](https://nodejs.org/)
- [Docker & Docker Compose](https://www.docker.com/) (Optional, for MySQL container)

---

### 2. Database Setup (Docker)

Start the MySQL container using Docker Compose:

```bash
docker-compose up -d
```

Initialize the database schema:
```bash
cd backend
node src/db/init.js
```

---

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory (refer to `.env.example`):
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=hams
JWT_SECRET=your_jwt_secret_key_here
```

Start the backend development server:
```bash
npm run dev
# or
npm start
```

---

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will run at `http://localhost:5173`.

---

## 📄 License
This project is open-source and available under the [ISC License](LICENSE).
