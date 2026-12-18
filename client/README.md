# 📦 ParcelGo — Parcel Delivery & Live Tracking

A full-stack parcel delivery app inspired by DPD, with three roles: **admin**, **driver** and **customer**.
Admins plan daily routes, drivers scan parcels from van loading to doorstep, and customers watch their driver live on a map.

🔗 **Live app:** https://client-dg7l.vercel.app
🔗 **API:** https://parcelgo-4xq2.onrender.com/api

> ⏳ The API runs on Render's free plan, so the first request after a while can take up to a minute while the server wakes up.

![Customer tracking](docs/screenshots/track.png)

---

## ✨ Features

### 🛠️ Admin
- Create **deliveries** and **collections** with a printable shipping label and QR code
- **Routes page:** pick a date, see every driver's route (parcels, stops, loaded, delivered, collections, failed) and a live progress bar
- **Bulk assign** waiting parcels to a driver. Stops are numbered automatically, and several parcels to the same address share **one stop**
- Add drivers, and enable or disable accounts
- **Live map** of every driver's van, updated in real time

### 🚚 Driver (phone-first)
- **Load the van** at the depot by scanning each parcel. *Start route* stays locked until every delivery is loaded
- **Handover scan:** the parcel must be scanned at the door before it can be delivered
- **Proof of delivery:** a photo taken on the phone (compressed in the browser, stored on Cloudinary) and where the parcel was left
- **Collections:** check the parcel, scan it, and it goes into the van
- **Failed delivery** with a reason, then **unload at the depot** by scanning
- Shares live GPS location while on the road

### 📬 Customer
- **Public tracking page:** progress steps, history, "N stops away" ETA and the live van on a map
- **My Parcels:** see deliveries and collections, and choose a **safe place** or **neighbour**
- Privacy: the public page hides the full address, and the van is only shown while the parcel is out for delivery

---

## 🧰 Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Axios |
| Maps & scanning | Leaflet + React-Leaflet, html5-qrcode, react-qr-code |
| Real-time | Socket.io (rooms for admins, drivers and each tracking number) |
| Backend | Node.js, Express 5 (ES modules) |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT + bcryptjs, role-based route protection |
| Uploads | Multer (memory storage) + Cloudinary |
| Location | postcodes.io (every UK postcode → map coordinates) |
| Deploy | Render (API) + Vercel (client) |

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
    └── src/
        ├── components/  # Navbar, LiveMap, ShippingLabel, StatusBadge...
        ├── context/     # AuthContext
        ├── pages/       # Admin, Driver and Customer pages
        └── utils/
```

---

## 💡 What I learned

- Designing **role-based** APIs where the server enforces every business rule
- **Real-time** updates with Socket.io rooms (live van location, instant status changes)
- Using the phone's **camera** (QR scanning and photos) and **GPS** from a web app
- Compressing images in the browser before upload
- Protecting customer privacy on a public tracking page
- Deploying a full-stack app with WebSockets on Render and Vercel

---

## 👩‍💻 Author

**Khushi Patel**: [GitHub](https://github.com/khushi898) · [LinkedIn](https://linkedin.com/in/khushi-patel-1831121a5) · [Portfolio](https://khushi898.vercel.app)