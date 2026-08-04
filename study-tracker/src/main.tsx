import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import App from "./App";
import { ensureDefaultSettings } from "@/lib/db";
import "./index.css";

// Seed the singleton settings row before first render so pages never
// have to handle "settings not loaded yet" as a distinct state.
ensureDefaultSettings();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        theme="dark"
        toastOptions={{
          style: {
            background: "#141A28",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "#E8EAED",
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);

// Remove the static splash (see index.html) now that React has
// painted real content into #root.
document.getElementById("splash")?.remove();
