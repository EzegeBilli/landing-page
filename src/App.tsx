import "./App.css";
import AppRoutes from "./AppRoutes";
import { AuthProvider } from "./context/auth/AuthContext";
import RouteMetadata from "./seo/RouteMetadata";

function App() {
  return (
    <AuthProvider>
      <RouteMetadata />
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
