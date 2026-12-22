<div align="center">

# Rasd+ 
### Geolocated Platform for Reporting & Tracking Local Urban Issues in Municipalities

**Developed by:** Ghrib Ala Eddine • Baffi Sad Eddine • Feguri Abderrahmane  
**Department of Computer Science — Faculty of Exact Sciences**  
**University of Echahid Hamma Lakhdar, El Oued, Algeria**  
**Academic Year:** 2026 / 2027

**Tech Stack:** [**`Laravel 13`**](https://laravel.com) • [**`React 19`**](https://react.dev) • [**`Flutter 3`**](https://flutter.dev) • [**`MySQL 8`**](https://mysql.com) • [**`Leaflet`**](https://leafletjs.com) & [**`OpenStreetMap`**](https://openstreetmap.org)

</div>

---

## Executive Summary
**Rasd+** is an end-to-end civic-tech solution engineered to modernize municipal maintenance and strengthen citizen engagement. By combining **real-time GPS geolocation**, **photographic reporting**, and **interactive spatial dashboards**, the platform eliminates communication bottlenecks between residents and local authorities—transforming scattered citizen complaints into structured, trackable municipal workflows.

---

## Core Features & Capabilities

### For Citizens (Mobile App & Responsive Web)
* **One-Tap Geolocation Reporting:** Automatically captures user GPS coordinates or allows manual pin placement on an interactive **OpenStreetMap** interface.
* **Visual Evidence & Categorization:** Supports instant camera capture and photo upload categorized by municipal domain (*Public Lighting, Roads & Pavements, Waste Management, Water & Sanitation*).
* **Status Tracking & Notifications:** Citizens follow each step (`Received` -> `In Progress` -> `Resolved` / `Rejected`) and are notified of every change; screens refresh every 15 to 30 seconds.
* **Trilingual Interface:** **Arabic (RTL)**, **French** and **English**, on the web and on mobile.

### For Municipal Authorities (Web Back-Office)
* **Centralized Spatial Command Map:** Color-coded interactive map displaying all active, in-progress, and resolved urban incidents across neighborhoods.
* **Automated Service Routing:** Intelligently assigns incoming reports to the responsible municipal department based on issue category.
* **Duplicate Incident Detection:** Identifies and groups redundant reports submitted within a configurable spatial radius (e.g., 30–50 meters).
* **Analytics & Export:** Resolution rate and time, reports by service and status, 30-day trend, with CSV export and PDF printing.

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
* **Laragon** (PHP 8.3+, MySQL 8+, Composer), **Node.js** 22+, **Flutter SDK** 3.50+
* For Android: Android Studio with its SDK. On Windows, turn on *Developer Mode*, which Flutter plugins need.

### 2. First installation
```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS rasdplus_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

cd backend
composer install
cp .env.example .env          # only if .env does not exist
php artisan key:generate      # only for a new .env
php artisan storage:link
php artisan migrate:fresh --seed   # erases the database and restores the demo data

cd ../web && npm install
cd ../mobile && flutter pub get
```

### 3. Run
```bash
cd backend && php artisan serve    # API: http://localhost:8000, Swagger: http://localhost:8000/docs/index.html
cd web && npm run dev              # Portal: http://localhost:5173
cd mobile && flutter run           # Android emulator, or: flutter run -d chrome
```
For a physical phone, see `mobile/lib/config.dart` and start the API with `php artisan serve --host=0.0.0.0`.

### 4. Demo accounts (password: `password`)
| Role | Email |
|---|---|
| Administrator | `admin@rasdplus.dz` |
| Lighting agent | `agent.lighting@rasdplus.dz` |
| Roads agent | `agent.roads@rasdplus.dz` |
| Citizens | `citizen@rasdplus.dz`, `citizen2@rasdplus.dz` |

### 5. Tests
```bash
cd backend && php artisan test
cd backend && php artisan rasd:evaluate-duplicates
cd mobile && flutter test
cd web && npm run lint && npm run build
```

### 6. Before going online
* `backend/.env`: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, a database user with a password, and `CORS_ALLOWED_ORIGINS` with the address of the portal. Do not seed the demo accounts. Publish only `backend/public`.
* `web/.env`: `VITE_API_URL` and `VITE_ENABLE_DEMO_LOGIN=false`, then `npm run build`. The host must send unknown paths to `index.html`.
* Mobile: `flutter build apk --dart-define=API_URL=https://.../api --dart-define=DEMO_LOGIN=false`, with your own signing key. Release builds only accept https.
* The public OpenStreetMap servers suit a pilot; a large audience needs its own tile provider.

---

## Thesis Requirements

| Requirement of the proposal | Where |
|---|---|
| Report with photo and GPS position | Web `/report/new`, mobile *New report* |
| Routing by category | `ReportWorkflow::submit`, rerouting by the staff |
| Grouping of duplicates by proximity | `DuplicateDetector` (Haversine, 40 m) |
| Status workflow with services, priorities, responsible agents | `ReportStatus`, `ReportWorkflow`, `report_logs` |
| Notifications | In-app on web and mobile, browser alerts on the web. Android push (FCM) needs a Firebase project and is not included |
| Statistics dashboard with export | `/dashboard?tab=analytics`, CSV and PDF printing |
| Arabic / French interfaces | Plus English, with right-to-left layout |
| Token authentication | Laravel Sanctum, in place of the JWT mentioned in the proposal |
| Swagger | `backend/public/docs`, checked against the routes by a test |
| OpenStreetMap tiles and geocoding | Leaflet, flutter_map, Nominatim |
| Size limits, image compression, minimal data | `PhotoStore` (1600 px JPEG, metadata removed), abbreviated public names |
| UML | [docs/UML.md](docs/UML.md) |
| Evaluation | [docs/EVALUATION.md](docs/EVALUATION.md) |
| User guide | [docs/USER_GUIDE.ar.md](docs/USER_GUIDE.ar.md) |

---

## License & Academic Context
This project is developed as a Bachelor's Graduation Thesis (Licence en Informatique) at the **University of El Oued**. All rights reserved to **Ghrib Ala Eddine**.
