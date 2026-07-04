import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { AuthProvider } from "@/context/AuthContext";
import "./index.css";

// This is the single entry point of the app. It mounts <App /> into the
// <div id="root"> from index.html. BrowserRouter enables client-side routing;
// AuthProvider makes the current user available everywhere via useAuth().
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
