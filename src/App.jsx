import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { TooltipProvider } from './components/ui/tooltip';
import Layout from './layouts/Layout';
import Home from './pages/Home';
import Applications from './pages/Applications';
import History from './pages/History';

function App() {
  return (
    <TooltipProvider>
      <Router>
        <div className="App w-full max-w-full overflow-x-hidden">
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/applications" element={<Applications />} />
              <Route path="/history" element={<History />} />
            </Route>
          </Routes>
        </div>
      </Router>
    </TooltipProvider>
  );
}

export default App;