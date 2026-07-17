import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import FraudCorrelationDashboard from "./FraudCorrelationDashboard.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <FraudCorrelationDashboard />
  </StrictMode>
);
