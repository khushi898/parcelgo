# 📦 ParcelGo — Parcel Delivery & Live Tracking

A full-stack parcel delivery platform inspired by DPD, with three roles — **admin**, **driver** and **customer** — available as a **website**, an **Android app** and an **installable iPhone app**.
Admins plan daily routes, drivers scan parcels from van loading to doorstep, and customers watch their driver live on a map.

| | Link |
|---|---|
| 🌐 Web app | https://client-dg7l.vercel.app |
| 🤖 Android app | [Download ParcelGo.apk](https://github.com/khushi898/parcelgo/releases/latest/download/ParcelGo.apk) |
| 📱 iPhone | Open the web app in Safari → Share → **Add to Home Screen** |
| ⚙️ API | https://parcelgo-4xq2.onrender.com/api |

> ⏳ The API runs on Render's free plan, so the first request after a while can take up to a minute while the server wakes up.

![Customer tracking](docs/screenshots/track.png)

---

## ✨ Features

### 🛠️ Admin
- Create **deliveries** and **collections** with a printable shipping label and QR code
- **Routes page:** pick a date and see every driver's route (parcels, stops, loaded, delivered, collections, failed) with a live progress bar
- **Bulk assign** waiting parcels to a driver. Stops are numbered automatically, and several parcels to the same address share **one stop**
- Add drivers, and enable or disable accounts
- **Live map** of every driver's van, updated in real time

### 🚚 Driver (phone-first)
- **Load the van** at the depot by scanning each parcel. *Start route* stays locked until every delivery is loaded
- **Handover scan:** the parcel must be scanned at the door before it can be delivered
- **Proof of delivery:** a photo from the phone camera (compressed in the browser, stored on Cloudinary) plus where it was left
- **Collections:** check the parcel, scan it, and it goes into the van
- **Failed delivery** with a reason, then **unload at the depot** by scanning
- Live GPS sharing. In the **Android app it keeps working with the screen off**, with a "ParcelGo — on the road" notification

### 📬 Customer
- **Public tracking page:** progress steps, history, "N stops away" ETA and the live van on a map
- **My Parcels:** deliveries and collections, plus a **safe place** or **neighbour** choice
- Privacy: the public page hides the full address, and the van is only shown while the parcel is out for delivery

---

## 📱 One codebase, three platforms

The same React code runs everywhere. The login decides what each person sees.

| Platform | How | Extra |
|---|---|---|
| Website | Vite build on Vercel | Works on any browser |
| Android app | **Capacitor** wraps the React build into a native app | Native camera and location permissions, **background GPS** (foreground service), app icon and splash screen |
| iPhone | **Installable web app** (web manifest + Apple meta tags) | Home-screen icon, opens full screen |

The location code checks `Capacitor.isNativePlatform()`: inside the Android app it uses a native background-location plugin, and on the web it uses the browser's `watchPosition`. Both send to the server through the same Socket.io event.

![](docs/screenshots/android-route.png)

---

## 🧰 Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Axios |
| Mobile | Capacitor (Android), @capacitor-community/background-geolocation, @capacitor/local-notifications |
| Maps & scanning | Leaflet + React-Leaflet, html5-qrcode, react-qr-code |
| Real-time | Socket.io (rooms for admins, drivers and each tracking number) |
| Backend | Node.js, Express 5 (ES modules) |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT + bcryptjs, role-based route protection |
| Uploads | Multer (memory storage) + Cloudinary |
| Location | postcodes.io (every UK postcode → map coordinates) |
| Deploy | Render (API) + Vercel (web) + GitHub Releases (APK) |

---

## 🔄 A driver's day

```
Admin assigns parcels → Driver scans to load van → Start route (unlocks when all loaded)
→ Live GPS shared → Scan at the door → Photo + where left → Delivered ✅
→ Collections scanned into the van → Back at depot: unload collections & failed parcels
```

| Admin routes | Driver route | Scanner |
|---|---|---|
| ![](docs/screenshots/admin-routes.png) | ![](docs/screenshots/driver-route.png) | ![](docs/screenshots/scanner.png) |

| Proof of delivery | Live map | My Parcels |
|---|---|---|
| ![](docs/screenshots/deliver.png) | ![](docs/screenshots/admin-map.png) | ![](docs/screenshots/my-parcels.png) |

---

## 🔐 Rules enforced on the server

The UI hides buttons, but **every rule is checked by the API**, so it can't be skipped:
- Drivers can only see and scan **their own** parcels ("Not on your route")
- A route can't start until all of today's deliveries are loaded
- A delivery needs a **matching scan**, a **photo** and where it was left
- Customers can only change instructions before the van leaves
- Only admins can create parcels, book collections and assign routes
- CORS only allows the website and the Android app

---

## 📡 API overview

| Method | Endpoint | Who |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Public |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/track/:trackingNumber` | Public |
| POST / GET | `/api/parcels` | Admin |
| GET | `/api/parcels/routes?date=YYYY-MM-DD` | Admin |
| POST | `/api/parcels/bulk-assign` | Admin |
| PATCH | `/api/parcels/:id/assign` | Admin |
| GET | `/api/driver/parcels` | Driver |
| POST | `/api/driver/scan` (load / collect / unload) | Driver |
| POST | `/api/driver/start-route` | Driver |
| PATCH | `/api/driver/parcels/:id/status` | Driver |
| PATCH | `/api/driver/parcels/:id/deliver` (photo upload) | Driver |
| GET | `/api/customer/parcels` | Customer |
| PATCH | `/api/customer/parcels/:id/preference` | Customer |

A full Postman collection is in [`docs/ParcelGo.postman_collection.json`](docs/ParcelGo.postman_collection.json).

---

## 🚀 Run it locally

```bash
git clone https://github.com/khushi898/parcelgo.git
cd parcelgo
```

**Server**
```bash
cd server
npm install
npm run dev
```

`server/.env`
```
PORT=5000
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

**Client**
```bash
cd client
npm install
npm run dev
```

`client/.env`
```
VITE_API_URL=http://localhost:5000/api
```

**Android app** (needs Android Studio with JDK 21)
```bash
cd client
npm run build
npx cap sync android
npx cap open android   # then ▶ Run, or Build → Generate APKs
```

---

## 📁 Project structure

```
parcelgo/
├── server/
│   ├── config/        # database connection
│   ├── controllers/   # auth, parcels, driver, track, customer, users
│   ├── middleware/    # JWT protect, roles, upload
│   ├── models/        # User, Parcel
│   ├── routes/
│   ├── socket/        # Socket.io rooms and events
│   └── utils/         # postcode lookup, stop numbers, Cloudinary upload
└── client/
    ├── src/
    │   ├── components/  # Navbar, LiveMap, LocationSharer, ShippingLabel...
    │   ├── context/     # AuthContext
    │   ├── pages/       # Admin, Driver and Customer pages
    │   └── utils/
    ├── public/          # web manifest + home-screen icons
    ├── assets/          # app icon + splash source images
    └── android/         # Capacitor Android project
```

---

## 💡 What I learned

- Designing **role-based** APIs where the server enforces every business rule
- **Real-time** updates with Socket.io rooms (live van location, instant status changes)
- Using the phone's **camera** (QR scanning and photos) and **GPS** from a web app
- Turning one React codebase into an **Android app with Capacitor**, including native permissions and a **background location service**
- Making the website **installable** on iPhone and Android
- Compressing images in the browser before upload
- Protecting customer privacy on a public tracking page
- Deploying a full-stack app with WebSockets on Render and Vercel

---

## 👩‍💻 Author

**Khushi Patel**: [GitHub](https://github.com/khushi898) · [LinkedIn](https://linkedin.com/in/khushi-patel-1831121a5) · [Portfolio](https://khushi898.vercel.app)