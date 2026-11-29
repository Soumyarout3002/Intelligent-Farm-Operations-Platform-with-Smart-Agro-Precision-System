
import FarmResourcePlanning from './pages/FarmResourcePlanning';
import EquipmentBookings from './pages/EquipmentBookings';
import EquipmentManagement from './pages/EquipmentManagement';
import InventoryManagement from './pages/InventoryManagement';

import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { can } from './config/permissions';

import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import AcceptInvitation from './pages/auth/AcceptInvitation';

import Overview from './pages/Overview';
import UserManagement from './pages/UserManagement';
import FarmManagement from './pages/FarmManagement';
import FarmDetails from './pages/FarmDetails';
import Profile from './pages/Profile';
import AccessDenied from './pages/AccessDenied';
import ActivityHistory from './pages/ActivityHistory';
import WeatherMonitoring from './pages/WeatherMonitoring';
import AIAssistant from './pages/aiAssistant';
import Notifications from './pages/Notifications';
import IrrigationScheduling from './pages/IrrigationScheduling';
import AgriculturalAnalytics from './pages/AgriculturalAnalytics';

// GIS Farm Mapping and Crop Lifecycle modules
import GISFarmMapping from './pages/GISFarmMapping';
import CropLifecycleTracking from './pages/CropLifecycleTracking';

// Protected route permission checking
function Guard({ perm, children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return can(user.role, perm) ? children : <AccessDenied />;
}

// Prevent logged-in users from accessing public auth pages
function PublicOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/overview" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      {/* Public authentication routes */}
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />

      <Route
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <PublicOnly>
            <ForgotPassword />
          </PublicOnly>
        }
      />

      <Route
        path="/reset-password"
        element={
          <PublicOnly>
            <ResetPassword />
          </PublicOnly>
        }
      />

      {/* Invitation acceptance route */}
      <Route
        path="/accept-invitation"
        element={
          <PublicOnly>
            <AcceptInvitation />
          </PublicOnly>
        }
      />

      {/* Protected dashboard routes */}
      <Route element={<DashboardLayout />}>
        {/* Overview */}
        <Route
          path="/overview"
          element={
            <Guard perm="overview">
              <Overview />
            </Guard>
          }
        />

        {/* User Management */}
        <Route
          path="/users"
          element={
            <Guard perm="users">
              <UserManagement />
            </Guard>
          }
        />

        {/* Farm Management */}
        <Route
          path="/farms"
          element={
            <Guard perm="farms">
              <FarmManagement />
            </Guard>
          }
        />

        <Route
          path="/farms/:id"
          element={
            <Guard perm="farms">
              <FarmDetails />
            </Guard>
          }
        />

        {/* GIS Farm Mapping */}
        <Route
          path="/gis-farm-mapping"
          element={
            <Guard perm="gisMapping">
              <GISFarmMapping />
            </Guard>
          }
        />

        {/* Crop Lifecycle Tracking */}
        <Route
          path="/crop-lifecycle-tracking"
          element={
            <Guard perm="cropLifecycle">
              <CropLifecycleTracking />
            </Guard>
          }
        />

        {/* User Profile */}
        <Route
          path="/profile"
          element={
            <Guard perm="profile">
              <Profile />
            </Guard>
          }
        />

        {/* Inventory Management */}
        <Route
          path="/inventory"
          element={
            <Guard perm="inventory">
              <InventoryManagement />
            </Guard>
          }
        />

        {/* Equipment Management */}
        <Route
          path="/equipment"
          element={
            <Guard perm="equipment">
              <EquipmentManagement />
            </Guard>
          }
        />

        {/* Equipment Bookings */}
        <Route
          path="/equipment/bookings"
          element={
            <Guard perm="equipment">
              <EquipmentBookings />
            </Guard>
          }
        />

        {/* Farm Resource Planning */}
        <Route
          path="/resources"
          element={
            <Guard perm="resources">
              <FarmResourcePlanning />
            </Guard>
          }
        />

        {/* Weather Monitoring */}
        <Route
          path="/weather"
          element={
            <Guard perm="weather">
              <WeatherMonitoring />
            </Guard>
          }
        />

        {/* Irrigation Scheduling */}
        <Route
          path="/irrigation"
          element={
            <Guard perm="irrigation">
              <IrrigationScheduling />
            </Guard>
          }
        />

        {/* Agricultural Analytics */}
        <Route
          path="/analytics"
          element={
            <Guard perm="analytics">
              <AgriculturalAnalytics />
            </Guard>
          }
        />

        {/* AI Assistant */}
        <Route
          path="/ai-assistant"
          element={<AIAssistant />}
        />

        {/* Notifications */}
        <Route
          path="/notifications"
          element={
            <Guard perm="notifications">
              <Notifications />
            </Guard>
          }
        />
      </Route>

      {/* Activity History */}
      <Route
        path="/activity-history"
        element={
          <Guard perm="users">
            <ActivityHistory />
          </Guard>
        }
      />

      {/* Default routes */}
      <Route
        path="/"
        element={<Navigate to="/overview" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/overview" replace />}
      />
    </Routes>
  );
}
