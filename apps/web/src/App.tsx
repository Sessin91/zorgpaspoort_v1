import { Routes, Route, Navigate } from 'react-router-dom';

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<div>Login Page - TODO</div>} />
        <Route path="/dashboard" element={<div>Dashboard - TODO</div>} />
        <Route path="/compliance" element={<div>Compliance Matrix - TODO</div>} />
        <Route path="/teams" element={<div>Teams - TODO</div>} />
        <Route path="/profiles" element={<div>Function Profiles - TODO</div>} />
        <Route path="*" element={<div>404 - Page Not Found</div>} />
      </Routes>
    </div>
  );
}

export default App;
