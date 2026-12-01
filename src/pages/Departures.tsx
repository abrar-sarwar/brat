import { useApp } from '@/store/store'
import { Card, PageHeader } from '@/components/ui'
import { DepartureTable } from '@/components/DepartureTable'

export default function Departures() {
  const app = useApp((s) => s.app)
  const sorted = [...app.departures].sort((a, b) => a.start_at.localeCompare(b.start_at))
  return (
    <div>
      <PageHeader title="Departures" description="All scheduled and recent departures. Select one to open its readiness, reservations and manifest." />
      <Card><DepartureTable app={app} departures={sorted} /></Card>
    </div>
  )
}
