import { StrictMode }           from "react";
import { createRoot }            from "react-dom/client";
import { WhistleChainProvider }  from "./context/WhistleChainContext.jsx";
import App                       from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <WhistleChainProvider>
      <App />
    </WhistleChainProvider>
  </StrictMode>
);
