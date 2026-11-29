import "./App.css";
import TopBar from "./components/TopBar/TopBar";
import TransportBar from "./components/TransportBar/TransportBar";
import TrackList from "./components/TrackList/TrackList";

function App() {
  return (
    <main className="container">
      <TopBar />
      <TransportBar />
      <TrackList />
    </main>
  );
}

export default App;
