import "./App.css";
import TopBar from "./components/TopBar/TopBar";
import TransportBar from "./components/TransportBar/TransportBar";
import TracksContainer from "./components/TracksContainer/TracksContainer";
import { TransportProvider } from "./state/TransportContext";

function App() {
  return (
    <TransportProvider>
      <main className="container">
        <TopBar />
        <TransportBar />
        <TracksContainer />
      </main>
    </TransportProvider>
  );
}

export default App;
