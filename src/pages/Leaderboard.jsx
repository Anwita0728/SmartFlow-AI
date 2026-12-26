import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { formatIndianNumber } from '../data/indianCities.js'
import { leaderboardService } from '../services/leaderboardService.js'

export default function Leaderboard() {
  const { city } = useCity()
  const [period, setPeriod] = useState('This week')
  const [category, setCategory] = useState('All')
  const [rankings, setRankings] = useState(city.contributors)
  useEffect(() => {
    let active = true
    leaderboardService.getLeaderboard(city.id, period)
      .then((result) => {
        if (active && Array.isArray(result.rankings)) setRankings(result.rankings)
        else if (active && Array.isArray(result)) setRankings(result)
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [city.id, period])
  const listed = category === 'Teams' ? rankings.filter((person) => person.role.toLowerCase().includes('team') || person.role.toLowerCase().includes('operations')) : category === 'People' ? rankings.filter((person) => !person.role.toLowerCase().includes('team') && !person.role.toLowerCase().includes('operations')) : rankings

  return (
    <PageFrame eyebrow="COMMUNITY / DEMO CITY IMPACT" title="Leaderboard" description="Fictional Indian contributors demonstrate the existing reputation, XP, and ranking system.">
      <section className="leaderboard-hero panel">
        <div><div className="section-kicker">{period.toUpperCase()} · {city.name.toUpperCase()} · SIMULATED</div><h2>Small actions move a whole city.</h2><p>Sample reports and achievements demonstrate community impact scoring.</p></div>
        <div className="leaderboard-trophy"><Icon name="trophy" size={30} /><strong>TOP 8%</strong><small>DEMO CITY TEAM</small></div>
      </section>
      <PagePanel eyebrow="DEMONSTRATION CONTRIBUTIONS" title="Top contributors" action={<div className="workspace-segmented">{['This week', 'This month'].map((item) => <button key={item} className={period === item ? 'selected' : ''} onClick={() => setPeriod(item)}>{item}</button>)}</div>}>
        <div className="workspace-toolbar"><span className="list-help">Fictional demo rankings · verification and XP remain interactive</span><div className="workspace-segmented">{['All', 'Teams', 'People'].map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div></div>
        <div className="leaderboard-table"><div className="leaderboard-row leaderboard-head"><span>RANK</span><span>CONTRIBUTOR</span><span>REPORTS</span><span>IMPACT POINTS</span></div>{listed.map((person) => <div className="leaderboard-row" key={person.name}><span className={`rank-position ${person.style}`}>{rankings.indexOf(person) + 1}</span><span className="leader-person"><span className="report-avatar avatar-blue">{person.initials}</span><span><strong>{person.name}</strong><small>{person.role}</small></span></span><span>{formatIndianNumber(person.reports)}</span><strong className="leader-points">{formatIndianNumber(person.points)} <Icon name="arrow" size={12} /></strong></div>)}</div>
      </PagePanel>
    </PageFrame>
  )
}
