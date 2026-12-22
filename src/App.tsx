import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import gsap from 'gsap'
import { FLOORS, area, emi, flatsOn, inr, types, type Flat } from './data'
import { calm, createTower } from './tower'

const clock = (h: number) => { const m = Math.round(h * 60 / 5) * 5, H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}` }

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null), api = useRef<ReturnType<typeof createTower> | null>(null)
  const [hour, setHour] = useState(calm ? 17 : 7), [floor, setFloor] = useState(14), [opened, setOpened] = useState(false)
  const flats = useMemo(() => flatsOn(floor), [floor])
  const [pos, setPos] = useState(2), [flatFloor, setFlatFloor] = useState(14)
  const flat = flatsOn(flatFloor)[pos]
  const [failed, setFailed] = useState(false)
  const intro = useRef<gsap.core.Tween | null>(null)

  const go = (f: number) => { const n = Math.min(FLOORS, Math.max(1, f)); setFloor(n); setOpened(true) }
  // Keep the chosen flat valid whenever the floor changes
  useEffect(() => { const same = flats[pos]; const next = same.sold ? flats.find(x => !x.sold) : same; if (next) { setPos(next.pos); setFlatFloor(floor) } }, [flats]) // eslint-disable-line

  useEffect(() => {
    let raf = 0, live = true
    try { api.current = createTower(canvas.current!, f => { go(f); document.querySelector('#homes')!.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }) }) } catch { setFailed(true); return }
    const after = document.querySelector('#plan')!, homes = document.querySelector('#homes')!
    const loop = (t: number) => { if (!live) return; raf = requestAnimationFrame(loop); if (after.getBoundingClientRect().top <= 0) return; const e = homes.getBoundingClientRect().top < innerHeight * .55; api.current!.st.explore = e; api.current!.frame(t) }
    raf = requestAnimationFrame(loop)
    if (!calm) { const o = { h: 7 }; intro.current = gsap.to(o, { h: 17, duration: 4.5, ease: 'power2.inOut', onUpdate: () => setHour(o.h) }) }
    return () => { live = false; cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => { if (!api.current) return; Object.assign(api.current.st, { hour, floor, flat: flat.id }) }, [hour, floor, flat.id])

  return <>
    <canvas ref={canvas} id="view" aria-label="3D model of the tower. Drag to turn it, tap a floor to open it." role="img" hidden={failed} />
    <header className={hour > 18.3 ? 'nav lite' : 'nav'}><a href="#top" className="brand">Skyline Residences</a><nav aria-label="Main"><a href="#homes">Homes</a><a href="#plan">Floor plan</a><a href="#cost">Cost</a></nav><a href="#visit" className="btn">Book a visit</a></header>
    <main id="top">
      <section className={hour > 18.3 ? 'hero lite' : 'hero'}>
        <div className="intro"><h1>Ninety-six homes, open on every side</h1><p>Three and four bedroom homes across 24 floors, four to a floor, every one a corner. Turn the tower, then open it up.</p><div className="row"><a href="#homes" className="btn big" onClick={() => setOpened(true)}>Open a floor</a></div></div>
        <div className="time"><label htmlFor="hour">See it at <b>{clock(hour)}</b></label><input id="hour" type="range" min="6" max="22" step=".05" value={hour} onChange={e => { intro.current?.kill(); setHour(+e.target.value) }} aria-valuetext={clock(hour)} /><p>Drag to change the light</p></div>
      </section>
      <section id="homes"><div className="panel">
        <div className="floorhead"><h2>Floor {floor}</h2><div className="step"><button onClick={() => go(floor - 1)} disabled={floor === 1} aria-label="One floor down">↓</button><button onClick={() => go(floor + 1)} disabled={floor === FLOORS} aria-label="One floor up">↑</button></div></div>
        <input type="range" id="floor" aria-label="Floor" min="1" max={FLOORS} value={floor} onChange={e => go(+e.target.value)} />
        <div className="flats" role="radiogroup" aria-label="Homes on this floor">{flats.map(f => <button key={f.pos} role="radio" aria-checked={f.id === flat.id} disabled={f.sold} onClick={() => { setPos(f.pos); setFlatFloor(floor) }}><b>{f.id}</b><span>{types[f.type].name}</span><span>{f.sold ? 'Sold' : f.facing}</span></button>)}</div>
        {flat.floor === floor ? <dl><div><dt>Carpet area</dt><dd>{area(types[flat.type]).toLocaleString('en-IN')} sq ft</dd></div><div><dt>Price</dt><dd className="price">{inr(flat.price)}</dd></div></dl> : <p className="none">Every home on this floor is sold. Try the next one up.</p>}
        <a className="btn" href="#plan">See the plan of {flat.id}</a>
        <p className="hint">{opened ? 'Drag the tower to turn it. Tap another floor to open it.' : 'Tap any floor on the tower to open it.'}</p>
      </div></section>
      <Plan flat={flat} />
      <Cost flat={flat} />
      <Visit flat={flat} />
    </main>
    <footer><p className="big">Skyline Residences</p><p>This is a design concept. The building, prices and availability are samples, and nothing here is an offer for sale.</p><p>Designed and built by <a href="https://github.com/manmith7">Manmith Gopari</a></p></footer>
  </>
}

function Plan({ flat }: { flat: Flat }) {
  const [kind, setKind] = useState(flat.type), [room, setRoom] = useState('Living room'), svg = useRef<SVGSVGElement>(null)
  useEffect(() => setKind(flat.type), [flat])
  const t = types[kind], now = t.rooms.find(r => r.n === room) ?? t.rooms[0]
  useEffect(() => {
    if (calm) return
    const draw = () => { gsap.fromTo(svg.current!.querySelectorAll('.wall'), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, stagger: .05, ease: 'power2.inOut', overwrite: true }); gsap.fromTo(svg.current!.querySelectorAll('.furn'), { opacity: 0 }, { opacity: 1, duration: .5, delay: 1, overwrite: true }) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { draw(); io.disconnect() } }, { threshold: .3 }); io.observe(svg.current!); return () => io.disconnect()
  }, [kind])
  return <section id="plan"><div className="wrap plan">
    <div className="txt"><h2>Walk through it</h2>
      <div className="seg" role="group" aria-label="Home type">{(['3', '4'] as const).map(k => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{types[k].name}</button>)}</div>
      <p className="roomname" aria-live="polite"><b>{now.n}</b><span>{now.w} × {now.h} ft, {now.w * now.h} sq ft</span></p>
      <ul>{t.rooms.map(r => <li key={r.n}><button aria-pressed={r.n === now.n} onClick={() => setRoom(r.n)} onMouseEnter={() => setRoom(r.n)}>{r.n}</button></li>)}</ul>
      <p className="tot">{area(t).toLocaleString('en-IN')} sq ft carpet area, plus a 16 ft balcony</p></div>
    <svg ref={svg} viewBox={`-2 -9 ${t.w + 4} ${t.h + 13}`} role="img" aria-label={`Floor plan of the ${t.name} home`}>
      <rect x="0" y="-6" width="16" height="6" fill="#d9c3a6" /><path d="M0 0V-6H16V0" fill="none" stroke="#2a1a17" strokeWidth=".35" />
      {t.rooms.map(r => <rect key={r.n} className="room" x={r.x} y={r.y} width={r.w} height={r.h} fill={r.n === now.n ? '#f0a27c' : /Bath|bath|Utility|Kitchen/.test(r.n) ? '#d5e6ea' : /Passage|Entry/.test(r.n) ? '#efe7dc' : '#fbf6ee'} onMouseEnter={() => setRoom(r.n)} onClick={() => setRoom(r.n)} />)}
      <g className="furn" pointerEvents="none">{t.rooms.map(r => /[Bb]edroom/.test(r.n) ? <g key={r.n}><rect x={r.x + r.w / 2 - 3} y={r.y + r.h - 8} width="6" height="7" rx=".4" fill="#fff" stroke="#8d7467" strokeWidth=".2" /><path d={`M${r.x + r.w / 2 - 3} ${r.y + r.h - 3.4}h6`} stroke="#8d7467" strokeWidth=".2" /></g> : r.n === 'Living room' ? <g key={r.n} fill="#c9ab8c"><rect x="1.4" y="6" width="3" height="10" rx=".6" /><rect x="7" y="9" width="4" height="4" rx="2" /></g> : r.n === 'Dining' ? <rect key={r.n} x="4" y="25.6" width="8" height="3.4" rx=".5" fill="#c9ab8c" /> : null)}</g>
      {t.rooms.map(r => <rect key={r.n} className="wall" pathLength="1" x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#2a1a17" strokeWidth=".5" />)}
      <rect className="wall" pathLength="1" x="0" y="0" width={t.w} height={t.h} fill="none" stroke="#2a1a17" strokeWidth=".9" />
      {t.gaps.map(([x, y, l, d], i) => <path key={i} d={d === 'h' ? `M${x} ${y}h${l}` : `M${x} ${y}v${l}`} stroke="#fbf6ee" strokeWidth="1" />)}<path d="M3 0h10" stroke="#8fbccb" strokeWidth=".9" />
      <text x="8" y="-2.4" textAnchor="middle" fontSize="1.7">Balcony</text>
      {t.rooms.filter(r => r.w * r.h > 90).map(r => <text key={r.n} x={r.x + r.w / 2} y={r.n === 'Dining' ? r.y + 2.4 : r.y + 3} textAnchor="middle" fontSize="1.55" pointerEvents="none">{r.n}</text>)}
    </svg></div></section>
}

function Slide({ id, label, value, show, ...p }: { id: string; label: string; value: number; show: string; min: number; max: number; step: number; on: (n: number) => void }) {
  const { on, ...rest } = p
  return <div className="slide"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output><input id={id} type="range" value={value} {...rest} onChange={e => on(+e.target.value)} aria-valuetext={show} /></div>
}
function Cost({ flat }: { flat: Flat }) {
  const [down, setDown] = useState(20), [rate, setRate] = useState(8.5), [years, setYears] = useState(20)
  const own = flat.price * down / 100, loan = flat.price - own, e = emi(loan, rate, years), sum = flat.price + e.interest, pc = (n: number) => n / sum * 100 + '%'
  return <section id="cost"><div className="wrap cost"><div><h2>{inr(e.month)}<small> a month for home {flat.id}</small></h2>
    <div className="bar" role="img" aria-label={`Down payment ${inr(own)}, loan ${inr(loan)}, interest ${inr(e.interest)}`}><i style={{ width: pc(own) }} /><i style={{ width: pc(loan) }} /><i style={{ width: pc(e.interest) }} /></div>
    <dl><div><dt><i />Down payment</dt><dd>{inr(own)}</dd></div><div><dt><i />Loan</dt><dd>{inr(loan)}</dd></div><div><dt><i />Interest</dt><dd>{inr(e.interest)}</dd></div><div><dt>Total paid</dt><dd>{inr(sum)}</dd></div></dl></div>
    <div><Slide id="down" label="Down payment" show={down + '%'} value={down} min={10} max={80} step={5} on={setDown} /><Slide id="rate" label="Interest rate" show={rate.toFixed(2) + '%'} value={rate} min={6} max={14} step={.05} on={setRate} /><Slide id="years" label="Loan term" show={years + ' years'} value={years} min={5} max={30} step={1} on={setYears} /><p className="hint">An estimate for planning. Taxes, registration and bank fees are extra.</p></div></div></section>
}

function Visit({ flat }: { flat: Flat }) {
  const days = useMemo(() => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d }), [])
  const [day, setDay] = useState(0), [slot, setSlot] = useState('11:00 am'), [name, setName] = useState(''), [phone, setPhone] = useState(''), [err, setErr] = useState<Record<string, string>>({}), [ok, setOk] = useState(false)
  const done = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ok) { done.current?.focus(); if (!calm) gsap.from(done.current, { y: 40, rotate: -2, opacity: 0, duration: .7, ease: 'back.out(1.6)' }) } }, [ok])
  const send = (e: FormEvent) => { e.preventDefault(); const x: Record<string, string> = {}; if (name.trim().length < 2) x.name = 'Enter your name'; if (!/^(\+?91)?[6-9]\d{9}$/.test(phone.replace(/[\s-]/g, ''))) x.phone = 'Enter a 10 digit mobile number'; setErr(x); if (x.name || x.phone) document.getElementById(x.name ? 'name' : 'phone')?.focus(); else setOk(true) }
  const label = days[day].toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  return <section id="visit"><div className="wrap visit"><div><h2>Come and stand in it</h2><p>Pick a day and we will keep {flat.id} open for you. A visit takes about 40 minutes.</p></div>
    {ok ? <div className="ticket" ref={done} tabIndex={-1} role="status"><h3>{label}, {slot}</h3><p>{name.trim()}, home {flat.id} on floor {flat.floor}</p><p>This is a design concept, so nothing was sent or booked.</p><button className="btn" onClick={() => setOk(false)}>Change the visit</button></div> :
      <form onSubmit={send} noValidate><fieldset><legend>Day</legend><div className="chips">{days.map((d, i) => <button type="button" key={i} aria-pressed={day === i} onClick={() => setDay(i)}><span>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>{d.getDate()}</b></button>)}</div></fieldset>
        <fieldset><legend>Time</legend><div className="chips t">{['11:00 am', '1:30 pm', '4:00 pm', '6:00 pm'].map(s => <button type="button" key={s} aria-pressed={slot === s} onClick={() => setSlot(s)}>{s}</button>)}</div></fieldset>
        <div className="two">{([['name', 'Your name', name, setName, 'name'], ['phone', 'Mobile number', phone, setPhone, 'tel']] as const).map(([id, l, v, set, ac]) => <div key={id}><label htmlFor={id}>{l}</label><input id={id} value={v} onChange={e => { set(e.target.value); setErr({ ...err, [id]: '' }) }} autoComplete={ac} inputMode={id === 'phone' ? 'tel' : undefined} aria-invalid={!!err[id]} aria-describedby={id + 'E'} /><p className="err" id={id + 'E'}>{err[id]}</p></div>)}</div>
        <button className="btn big">Book {label}</button></form>}</div></section>
}
