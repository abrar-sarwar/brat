import { Route, Routes, Link } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import Overview from '@/pages/Overview'
import Departures from '@/pages/Departures'
import DepartureDetail from '@/pages/DepartureDetail'
import ReadinessPage from '@/pages/Readiness'
import WaiverReview from '@/pages/WaiverReview'
import Reservations from '@/pages/Reservations'
import Manifest from '@/pages/Manifest'
import Monitoring from '@/pages/Monitoring'
import { EmptyState, Card } from '@/components/ui'

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Overview />} />
        <Route path="departures" element={<Departures />} />
        <Route path="departures/:id" element={<DepartureDetail />} />
        <Route path="readiness" element={<ReadinessPage />} />
        <Route path="waiver-review" element={<WaiverReview />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="manifest" element={<Manifest />} />
        <Route path="monitoring" element={<Monitoring />} />
        <Route path="*" element={<Card><EmptyState title="Page not found" action={<Link className="underline" to="/">Back to overview</Link>}>That address does not exist in this prototype.</EmptyState></Card>} />
      </Route>
    </Routes>
  )
}
