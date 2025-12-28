import './App.css';
import MatchForm from './components/MatchForm';

export  function App() {
  return (
    <div className="relative min-h-screen">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: "url('/background.jpg')" }}
      ></div>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black opacity-60 z-10"></div>

      {/* Content */}
      <div className="relative z-20 flex justify-center items-center min-h-screen p-4">
        <MatchForm />
      </div>
    </div>
  );
}

export default App;



