import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createNodeClient } from "./api";
import { App } from "./App";
import "./styles/index.css";

// One client for the page's lifetime: it owns the connection to the node.
const client = createNodeClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App client={client} />
  </StrictMode>,
);
