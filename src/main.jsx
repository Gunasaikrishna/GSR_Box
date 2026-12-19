// import { StrictMode } from 'react'
// import { createRoot } from 'react-dom/client'
// import './index.css'
// import App from './App.jsx'

// createRoot(document.getElementById('root')).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// )
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './StoreContext.jsx';
import Store from './pages/Store.jsx';
import Admin from './pages/Admin.jsx';
import './styles.css';

// HashRouter keeps /#/admin working on any static host or the Express public folder
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<StoreProvider><Store /></StoreProvider>} />
      </Routes>
    </HashRouter>
  </React.StrictMode>
);
