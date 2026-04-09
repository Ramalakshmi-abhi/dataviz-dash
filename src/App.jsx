import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import DashboardPage from './pages/DashboardPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/dashboard/:id" element={<DashboardPage />} />
      <Route path="/share/:id" element={<DashboardPage isSharedView={true} />} />
    </Routes>
  );
}

export default App;

