"use client";

import { useState, useEffect } from "react";
import { Navigation, ChevronLeft, ChevronRight, Plus, Sparkles, ArrowUp, X, CalendarDays, Clock, ListChecks } from "lucide-react";

type EventBlock = { date: string; hour: number; title: string; category: string };
const colors = ["Work", "Focus", "Personal"];
const hours = Array.from({ length: 10 }, (_, i) => i + 8);
function time(h: number) { return (h % 12 || 12) + (h < 12 ? " AM" : " PM"); }
function shift(day: Date, n: number) {
  const copy = new Date(day);
  copy.setDate(copy.getDate() + n);
  return copy;
}
function label(day: Date) {
  return day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

// The week starts Monday. Use local dates so events don't shift at UTC midnight.
export default function Home() {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setToday(new Date()), 0);
    return () => clearTimeout(timer);
  }, []);
  return today ? <Planner today={today}/> : <main>Loading DayPilot…</main>;
}

function Planner({today}: {today: Date}) {
  const monday = shift(today, -((today.getDay()+6)%7));
  const [offset, setOffset] = useState(0);
  const days = Array.from({length:7}, (_,i) => shift(monday, offset*7+i));
  const [events, setEvents] = useState<EventBlock[]>(() =>
    ["Team sync","Deep work","Design review","Gym","Weekly recap","Coffee"].map((title,i) => ({
      date:shift(monday,i).toDateString(), hour:[9,11,10,15,13,9][i], title, category:colors[[0,1,0,2,1,2][i]]
    }))
  );
  const [draft, setDraft] = useState<EventBlock|null>(null);
  const [question,setQuestion] = useState("");
  const [answer,setAnswer] = useState("");
  const [hidden,setHidden] = useState<string[]>([]);
  const [dayOnly,setDayOnly] = useState(false);
  const [index,setIndex] = useState((today.getDay()+6)%7);
  const visible = dayOnly ? [days[index]] : days;
  const weekEvents = events.filter(e => days.some(d => d.toDateString()===e.date));
  const find = (date:string,hour:number) => events.find(e=>e.date===date && e.hour===hour);
  const open = (date:string,hour:number) => setDraft(find(date,hour) ?? {date,hour,title:"",category:"Work"});
  const remove = (item:EventBlock) => events.filter(e=>e.date!==item.date || e.hour!==item.hour);
  const free = visible.flatMap(d => hours.filter(h=>!find(d.toDateString(),h)).map(hour=>({d,hour})));
  function ask(text:string) {
    if(!text.trim()) return;
    const next = free.find(({d,hour})=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),hour)>new Date());
    setAnswer(/free|available|opening/i.test(text)
      ? next ? "First upcoming free hour in view: "+label(next.d)+" at "+time(next.hour)+". Select that slot to book it." : "No upcoming openings in this view. Try another week."
      : /summary|summarize|how many/i.test(text)
      ? "This week has "+weekEvents.length+" booked hours, including "+weekEvents.filter(e=>e.category==="Focus").length+" for focus."
      : "Demo mode supports “Find a free hour” and “Weekly summary”. AI chat isn't connected yet.");
    setQuestion("");
  }
  function move(n:number) {
    if(dayOnly) {
      const target=index+n;
      setIndex((target+7)%7);
      if(target>=0 && target<7) return;
    }
    setOffset(offset+n);
  }
  return <main>
    <header><strong><Navigation size={22} fill="currentColor"/> DayPilot</strong>
      <span>Workspace preview · Sample events · Changes reset on refresh</span><b className="avatar">S</b>
    </header>
    <div className="workspace">
      <aside>
        <button className="primary" disabled={!free.length} onClick={()=>{
          const slot=free.find(s=>s.d.toDateString()===days[index].toDateString()) ?? free[0];
          if(slot) open(slot.d.toDateString(),slot.hour);
        }}><Plus size={18}/> New event</button>
        <h3>Workspace</h3>
        <p><CalendarDays size={17}/> Calendar</p>
        <h3>My calendars</h3>
        {colors.map(c=><label key={c} className={c}><input type="checkbox" checked={!hidden.includes(c)}
          onChange={()=>setHidden(hidden.includes(c)?hidden.filter(x=>x!==c):[...hidden,c])}/>{c}</label>)}
        <h3><ListChecks size={17}/> This week</h3>
        <strong>{weekEvents.length}h</strong> booked
        {weekEvents.slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.hour-b.hour).map(e=>
          <button className="entry" key={e.date+e.hour} onClick={()=>open(e.date,e.hour)}>{e.title}<small>{e.date.slice(0,3)} · {time(e.hour)}</small></button>)}
      </aside>
      <section>
        <nav><h2>{dayOnly?label(days[index]):days[0].toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h2>
          <button onClick={()=>{setOffset(0);setIndex((today.getDay()+6)%7)}}>Today</button>
          <button aria-label="Previous" onClick={()=>move(-1)}><ChevronLeft size={16}/></button>
          <button aria-label="Next" onClick={()=>move(1)}><ChevronRight size={16}/></button>
          <button onClick={()=>setDayOnly(!dayOnly)}>{dayOnly?"Show week":"Day view"}</button>
        </nav>
        <div className="scroll"><div className={dayOnly?"grid single":"grid"}>
          <div><div className="date"><Clock size={15}/></div>{hours.map(h=><div className="hour" key={h}>{time(h)}</div>)}</div>
          {visible.map(d=>{
            const date=d.toDateString();
            return <div key={date}>
              <button className="date" onClick={()=>{setIndex((d.getDay()+6)%7);setDayOnly(true)}}>{date.slice(0,3)}
                <b className={date===today.toDateString()?"today":""}>{d.getDate()}</b></button>
              {hours.map(h=>{
                const e=find(date,h);
                const hide=e && hidden.includes(e.category);
                return <button key={h} className="slot" disabled={hide} aria-label={label(d)+" "+time(h)+" "+(hide?"Busy":e?.title??"Add event")} onClick={()=>open(date,h)}>
                  {e && <span className={hide?"busy":e.category}>{hide?"Busy":e.title}<small>{time(h)}</small></span>}
                </button>
              })}
            </div>
          })}
        </div></div>
      </section>
      <aside className="assistant">
        <p><Sparkles size={19}/> DayPilot Assistant</p>
        <h3>Local demo</h3>
        <h2>How can I help?</h2>
        <span>Check your calendar for an opening or review your week.</span>
        {["Find a free hour","Weekly summary"].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}
        <div aria-live="polite">{answer}</div>
        <form onSubmit={e=>{e.preventDefault();ask(question)}}>
          <input aria-label="Message" placeholder="Ask DayPilot…" value={question} onChange={e=>setQuestion(e.target.value)}/>
          <button className="primary" aria-label="Send"><ArrowUp size={17}/></button>
        </form>
      </aside>
    </div>
    {draft && <dialog open aria-label="Event editor" onKeyDown={e=>{if(e.key==="Escape")setDraft(null)}}>
      <form onSubmit={e=>{
        e.preventDefault();
        if(!draft.title.trim())return;
        setEvents([...remove(draft),{...draft,title:draft.title.trim()}]);
        setDraft(null);
      }}>
        <nav><h2>{find(draft.date,draft.hour)?"Edit event":"New event"}</h2>
          <button type="button" aria-label="Close" onClick={()=>setDraft(null)}><X size={18}/></button></nav>
        <span>{draft.date} · {time(draft.hour)} – {time(draft.hour+1)}</span>
        <input autoFocus required maxLength={48} aria-label="Event title" placeholder="Event title" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
        <select aria-label="Calendar" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{colors.map(c=><option key={c}>{c}</option>)}</select>
        <button className="primary" disabled={!draft.title.trim()}>Save event</button>
        {find(draft.date,draft.hour)&&<button type="button" onClick={()=>{setEvents(remove(draft));setDraft(null)}}>Delete event</button>}
      </form>
    </dialog>}
  </main>
}
