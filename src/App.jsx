// Firebase config inserted by assistant from user-provided values
const firebaseConfig = {
  apiKey: "AIzaSyBsz73xcUCVPowCIazcfk9maPFfckbdLH0",
  authDomain: "hundepasning-62e80.firebaseapp.com",
  projectId: "hundepasning-62e80",
  storageBucket: "hundepasning-62e80.firebasestorage.app",
  messagingSenderId: "1079808847623",
  appId: "1:1079808847623:web:d8bfeec9840d7185e59fa2",
  measurementId: "G-PPHH9ENPKV"
};


import React, {useEffect, useState} from 'react'
import { initializeApp } from 'firebase/app'
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameDay, isSameMonth } from 'date-fns'

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

export default function App(){
  const [role, setRole] = useState(localStorage.getItem('role') || '')
  const [name, setName] = useState(localStorage.getItem('name') || '')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [entries, setEntries] = useState([])
  const [proposals, setProposals] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)

  useEffect(()=>{
    localStorage.setItem('role', role || '')
    localStorage.setItem('name', name || '')
  },[role,name])

  useEffect(()=>{
    const q = query(collection(db,'entries'), orderBy('createdAt','desc'))
    const unsub = onSnapshot(q, snap=>{
      setEntries(snap.docs.map(d=>({id:d.id, ...d.data()})))
    })
    return ()=>unsub()
  },[])

  useEffect(()=>{
    if(role !== 'owner' || !name) return
    const q = query(collection(db,'proposals'), where('toOwnerName','==',name), where('status','==','pending'), orderBy('createdAt','desc'))
    const unsub = onSnapshot(q, snap=>{
      setProposals(snap.docs.map(d=>({id:d.id, ...d.data()})))
    })
    return ()=>unsub()
  },[role,name])

  function goNextMonth(){ setCurrentMonth(addDays(currentMonth, 30)) }
  function goPrevMonth(){ setCurrentMonth(addDays(currentMonth, -30)) }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(monthStart)
  const startDate = startOfWeek(monthStart)
  const endDate = endOfWeek(monthEnd)

  const rows = []
  let day = startDate
  while(day <= endDate) {
    rows.push(day)
    day = addDays(day,1)
  }

  function entriesForDay(d) {
    return entries.filter(e => e.date && isSameDay(new Date(e.date), d))
  }

  async function createEntry(date, type) {
    if(!role || !name) return alert('Vælg venligst rolle og navn først')
    await addDoc(collection(db,'entries'), {
      date: date.toISOString(),
      type,
      byName: name,
      byRole: role,
      createdAt: serverTimestamp()
    })
  }

  async function proposeToTake(entry) {
    if(role !== 'passer') return alert('Kun passere kan foreslå at tage en opgave')
    await addDoc(collection(db,'proposals'), {
      entryId: entry.id,
      date: entry.date,
      fromPasserName: name,
      toOwnerName: entry.byName,
      status: 'pending',
      createdAt: serverTimestamp()
    })
    alert('Forslag sendt til ejeren')
  }

  async function acceptProposal(p) {
    const propRef = doc(db,'proposals', p.id)
    await updateDoc(propRef, { status: 'accepted', handledAt: serverTimestamp() })
    await addDoc(collection(db,'bookings'), {
      entryId: p.entryId,
      date: p.date,
      ownerName: p.toOwnerName,
      passerName: p.fromPasserName,
      createdAt: serverTimestamp()
    })
    alert('Forslag accepteret — booking oprettet')
  }

  async function declineProposal(p) {
    const propRef = doc(db,'proposals', p.id)
    await updateDoc(propRef, { status: 'declined', handledAt: serverTimestamp() })
    alert('Forslag afvist')
  }

  return (
    <div className="container">
      <div className="header">
        <h1>Hundepasning</h1>
        <div className="header-controls">
          <div className="inputs">
            <select value={role} onChange={e=>setRole(e.target.value)}>
              <option value="">Vælg rolle</option>
              <option value="owner">Ejer</option>
              <option value="passer">Passer</option>
            </select>
            <input placeholder="Dit navn" value={name} onChange={e=>setName(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="layout">
        <div style={{flex:1}}>
          <div className="card">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <div className="monthNav">
                <button className="button" onClick={goPrevMonth}>‹</button>
                <div style={{minWidth:200, textAlign:'center'}}><strong>{format(monthStart,'MMMM yyyy')}</strong></div>
                <button className="button" onClick={goNextMonth}>›</button>
              </div>
              <div>
                <button className="button" onClick={() => {
                  if(!selectedDate) return alert('Vælg en dato i kalenderen først')
                  createEntry(selectedDate, role==='owner' ? 'need' : 'offer')
                }}>Opret for valgt dato</button>
              </div>
            </div>

            <div className="calendar" style={{marginTop:12}}>
              {['Søn','Man','Tir','Ons','Tor','Fre','Lør'].map((d,i)=>(
                <div key={i} style={{textAlign:'center', fontWeight:600}} className="small">{d}</div>
              ))}
              {rows.map((d, idx)=> {
                const dayEntries = entriesForDay(d)
                const inactive = !isSameMonth(d, monthStart)
                return (
                  <div key={idx} className={"day " + (inactive ? 'inactive' : '')} onClick={() => setSelectedDate(d)}>
                    <div style={{fontWeight:700}}>{format(d,'d')}</div>
                    <div>
                      {dayEntries.map(en=>(
                        <div key={en.id} className={"entry " + (en.type==='need' ? 'need' : 'offer')}>
                          <div style={{fontWeight:600}}>{en.type==='need' ? 'Ejer:' : 'Passer:'} {en.byName}</div>
                          {role==='passer' && en.type === 'need' && (
                            <div style={{marginTop:6}}>
                              <button className="button" onClick={(ev)=>{ ev.stopPropagation(); proposeToTake(en) }}>Foreslå at tage</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div style={{marginTop:12}} className="card">
            <h3>Bekræftede bookinger</h3>
            <BookingsList />
          </div>
        </div>

        <aside className="sidebar">
          <div className="card">
            <h3>Handlingspanel</h3>
            <p className="small">Valgt dato: {selectedDate ? format(selectedDate,'yyyy-MM-dd') : 'ingen'}</p>
            <div style={{marginTop:8}}>
              <button className="button" onClick={() => { if(!selectedDate) return alert('Vælg en dato'); createEntry(selectedDate, role==='owner' ? 'need' : 'offer') }}>Opret</button>
            </div>
          </div>

          <div style={{marginTop:12}} className="card">
            <h3>Indkomne forslag (kun ejere)</h3>
            {role !== 'owner' && <div className="small">Log ind som Ejer for at se forslag.</div>}
            {role === 'owner' && (
              <div style={{marginTop:8}}>
                {proposals.length === 0 && <div className="small">Ingen forslag</div>}
                {proposals.map(p=>(
                  <div key={p.id} className="proposal">
                    <div>Forslag fra <strong>{p.fromPasserName}</strong> for dato <strong>{p.date ? (new Date(p.date)).toISOString().slice(0,10) : ''}</strong></div>
                    <div style={{marginTop:8, display:'flex', gap:8}}>
                      <button className="button" onClick={() => acceptProposal(p)}>Accepter</button>
                      <button onClick={() => declineProposal(p)}>Afvis</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

function BookingsList() {
  const [bookings, setBookings] = useState([])
  useEffect(()=>{
    const q = query(collection(db,'bookings'), orderBy('createdAt','desc'))
    const unsub = onSnapshot(q, snap=>{
      setBookings(snap.docs.map(d=>({id:d.id, ...d.data()})))
    })
    return ()=>unsub()
  },[])
  return (
    <div style={{marginTop:8}}>
      {bookings.length === 0 && <div className="small">Ingen bookinger endnu.</div>}
      {bookings.map(b=>(
        <div key={b.id} style={{padding:8, border:'1px solid #eef2ff', borderRadius:6, marginTop:6}}>
          <div><strong>{b.date ? (new Date(b.date)).toISOString().slice(0,10) : ''}</strong></div>
          <div className="small">Ejer: {b.ownerName} — Passer: {b.passerName}</div>
        </div>
      ))}
    </div>
  )
}
