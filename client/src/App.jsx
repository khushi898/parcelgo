import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Track from "./pages/Track";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import DriverRoute from "./pages/DriverRoute";
import MyParcels from "./pages/MyParcels";
import NotFound from "./pages/NotFound";
import CreateParcel from "./pages/CreateParcel";
import ParcelDetail from "./pages/ParcelDetail";
import Drivers from "./pages/Drivers";
import ScanParcel from "./pages/ScanParcel";
import DeliverParcel from "./pages/DeliverParcel";
import AdminMap from "./pages/AdminMap";
import RoutePage from "./pages/RoutesPage";
import RoutesPage from "./pages/RoutesPage";

const App = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <Routes>
        {/* public */}
        <Route path="/" element={<Home />} />
        <Route path="/track/:trackingNumber" element={<Track />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* one page per role */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/parcels/new"
          element={
            <ProtectedRoute roles={["admin"]}>
              <CreateParcel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/parcels/:id"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ParcelDetail />
            </ProtectedRoute>
          }
        />
        <Route 
          path="/admin/drivers"
          element={
            <ProtectedRoute roles={["admin"]}>
              <Drivers />
            </ProtectedRoute>
          }
          />
          <Route 
          path="/admin/map"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminMap />
            </ProtectedRoute>
          }
          />

           <Route 
          path="/admin/routes"
          element={
            <ProtectedRoute roles={["admin"]}>
              <RoutesPage />
            </ProtectedRoute>
          }
          />
          
        <Route
          path="/driver"
          element={
            <ProtectedRoute roles={["driver"]}>
              <DriverRoute />
            </ProtectedRoute>
          }
        />
        <Route 
         path="/driver/scan"
         element={
          <ProtectedRoute roles={["driver"]}>
            <ScanParcel />
          </ProtectedRoute>
         }
         />
           <Route 
         path="/driver/deliver/:trackingNumber"
         element={
          <ProtectedRoute roles={["driver"]}>
            <DeliverParcel />
          </ProtectedRoute>
         }
         />
        <Route
          path="/my-parcels"
          element={
            <ProtectedRoute roles={["customer"]}>
              <MyParcels />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

export default App;