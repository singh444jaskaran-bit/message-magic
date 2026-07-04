import { Routes, Route } from "react-router-dom";

import AuthPage from "@/pages/AuthPage";
import CoachPickerPage from "@/pages/CoachPickerPage";
import CategoryPickerPage from "@/pages/CategoryPickerPage";
import CategoryPage from "@/pages/CategoryPage";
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
            <CategoryPickerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coach/:coachId/category/:categoryId"
        element={
          <ProtectedRoute>
            <CategoryPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
