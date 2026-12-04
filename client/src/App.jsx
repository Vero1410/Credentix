import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardLayout from './layouts/DashboardLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Certificates from './pages/Certificates'
import CreateCertificate from './pages/CreateCertificate'
import CertificateDetails from './pages/CertificateDetails'
import VerificationHistory from './pages/VerificationHistory'
import Verification from './pages/Verification'
import DocumentVerification from './pages/DocumentVerification'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify/:certificateId" element={<Verification />} />
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/certificates" element={<Certificates />} />
        <Route path="/certificates/create" element={<CreateCertificate />} />
        <Route path="/certificates/:id" element={<CertificateDetails />} />
        <Route path="/verification-history" element={<VerificationHistory />} />
        <Route path="/document-verification" element={<DocumentVerification />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
