<div align="center">

# Rasd+ (رصد بلس)
### Geolocated Platform for Reporting & Tracking Local Urban Issues in Municipalities

**Developed by:** **[Ghrib Ala Eddine] [Baffi Sad Eddine] [Feguri Abderrahmane]**  
**Department of Computer Science — Faculty of Exact Sciences**  
**University of Echahid Hamma Lakhdar, El Oued, Algeria**  
**Academic Year:** 2026 / 2027


<br>

<p align="center">
  <a href="https://laravel.com" target="_blank">
    <img src="https://githubusercontent.com" alt="Laravel" width="42" height="42"/>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://react.dev" target="_blank">
    <img src="https://githubusercontent.com" alt="React" width="42" height="42"/>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://flutter.dev" target="_blank">
    <img src="https://githubusercontent.com" alt="Flutter" width="42" height="42"/>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://mysql.com" target="_blank">
    <img src="https://githubusercontent.com" alt="MySQL" width="42" height="42"/>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://openstreetmap.org" target="_blank">
    <img src="https://githubusercontent.com" alt="OpenStreetMap" width="42" height="42"/>
  </a>
</p>

</div>

---

## Executive Summary
**Rasd+** is an end-to-end civic-tech solution engineered to modernize municipal maintenance and strengthen citizen engagement. By combining **real-time GPS geolocation**, **photographic reporting**, and **interactive spatial dashboards**, the platform eliminates communication bottlenecks between residents and local authorities—transforming scattered citizen complaints into structured, trackable municipal workflows.

---

## Core Features & Capabilities

### For Citizens (Mobile App & Responsive Web)
* **One-Tap Geolocation Reporting:** Automatically captures user GPS coordinates or allows manual pin placement on an interactive **OpenStreetMap** interface.
* **Visual Evidence & Categorization:** Supports instant camera capture and photo upload categorized by municipal domain (*Public Lighting, Roads & Pavements, Waste Management, Water & Sanitation*).
* **Real-Time Status Tracking:** Citizens receive live status updates (`Received` -> `In Progress` -> `Resolved`) with full transparency.
* **Bilingual Accessibility:** Full support for **Arabic (RTL)** and **French** interfaces.

### For Municipal Authorities (Web Back-Office)
* **Centralized Spatial Command Map:** Color-coded interactive map displaying all active, in-progress, and resolved urban incidents across neighborhoods.
* **Automated Service Routing:** Intelligently assigns incoming reports to the responsible municipal department based on issue category.
* **Duplicate Incident Detection:** Identifies and groups redundant reports submitted within a configurable spatial radius (e.g., 30–50 meters).
* **Analytics & Performance Metrics:** Generates actionable insights on resolution times, high-density issue zones, and departmental efficiency.

---

## System Architecture
**Rasd+** is built on a decoupled **API-First Architecture**, ensuring a single secure backend serves both the web portal and native mobile application seamlessly:

```text
rasdplus/
├── backend/    # Laravel RESTful API, Sanctum Auth, Image Storage & Spatial Logic
├── web/        # React (Vite) + Leaflet.js Citizen Portal & Municipal Dashboard
└── mobile/     # Flutter Native Android Application (GPS & Camera Integration)
```

---

## Quick Start Guide

### 1. Prerequisites
* **Laragon** (PHP 8.3+, MySQL 8+, Composer)
* **Node.js** (LTS) & **npm**
* **Flutter SDK** (3.x+)

### 2. Local Execution
```bash
# 1. Start MySQL via Laragon (Click "Start All")

# 2. Run Backend Server (http://127.0.0.1:8000)
cd backend
php artisan serve

# 3. Run Web Portal (http://localhost:5173)
cd web
npm run dev

# 4. Run Mobile Application
cd mobile
flutter run
```

---

## License & Academic Context
This project is developed as a Bachelor's Graduation Thesis (Licence en Informatique) at the **University of El Oued**. All rights reserved to **Ghrib Ala Eddine**.
