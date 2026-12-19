import { StoreProvider } from "./lib/store";
import App from "./components/App";

export default function HomePage() {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
}
