import { Routes, Route } from "react-router-dom";

import AuthPage from "@/pages/AuthPage";
import CoachPickerPage from "@/pages/CoachPickerPage";
import WorkshopPickerPage from "@/pages/WorkshopPickerPage";
import WorkshopPage from "@/pages/WorkshopPage";
import { ProtectedRoute } from "@/components/ProtectedRoute";

// The router maps URL paths to page components. /login is public; everything
// else is wrapped in <ProtectedRoute> so only signed-in users can reach it.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <CoachPickerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/:coachId"
        element={
          <ProtectedRoute>
            <WorkshopPickerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/:coachId/workshop/:workshopId"
        element={
          <ProtectedRoute>
            <WorkshopPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
