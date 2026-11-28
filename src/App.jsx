import { HashRouter, Route, Routes, Navigate } from 'react-router-dom'
import { DataProvider } from './context/DataContext.jsx'
import Layout from './components/Layout.jsx'
import Overview from './pages/Overview.jsx'
import WasteAnalysis from './pages/WasteAnalysis.jsx'
import DishPerformance from './pages/DishPerformance.jsx'
import TimeAnalysis from './pages/TimeAnalysis.jsx'
import AiRecommendations from './pages/AiRecommendations.jsx'
import CostSavings from './pages/CostSavings.jsx'
import Reports from './pages/Reports.jsx'
import PlateScan from './pages/PlateScan.jsx'
import IntroVideo from './intro/IntroVideo.jsx'

export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <Routes>
          <Route path="tanitim" element={<IntroVideo />} />
          <Route element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="israf" element={<WasteAnalysis />} />
            <Route path="yemekler" element={<DishPerformance />} />
            <Route path="zaman" element={<TimeAnalysis />} />
            <Route path="oneriler" element={<AiRecommendations />} />
            <Route path="maliyet" element={<CostSavings />} />
            <Route path="raporlar" element={<Reports />} />
            <Route path="tarama" element={<PlateScan />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </DataProvider>
  )
}
