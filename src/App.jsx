import { HashRouter, Routes, Route } from 'react-router-dom'
import { StoreProvider } from './StoreContext.jsx'
import Store from './pages/Store.jsx'
import Admin from './pages/Admin.jsx'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route
          path="*"
          element={
            <StoreProvider>
              <Store />
            </StoreProvider>
          }
        />
      </Routes>
    </HashRouter>
  )
}