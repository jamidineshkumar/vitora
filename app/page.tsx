"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Compass,
  ExternalLink, Flame, Headphones, Heart, Instagram, MapPin, Menu,
  Plus, Search, ShieldCheck, Sparkles, Ticket, Users, X,
  Zap, Volume2, Mail, LogOut, UserRound, SlidersHorizontal
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

type EventItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  starts_at: string;
  cover_image_url?: string | null;
  capacity?: number | null;
  registrations?: number;
  campus_id?: string | null;
  featured?: boolean;
};

const demoEvents: EventItem[] = [
  {
    id: "demo-vitopia",
    title: "VITOPIA ’27",
    category: "CULTURE · FESTIVAL",
    description: "Three days. One campus. A thousand stories waiting to happen. The flagship campus celebration is back.",
    venue: "VIT-AP University · Main Grounds",
    starts_at: "2027-02-12T09:00:00+05:30",
    registrations: 1240,
    featured: true
  },
  {
    id: "demo-techspark",
    title: "TechSpark Hackathon",
    category: "TECH · HACKATHON",
    description: "Build something that matters. A campus-wide sprint for makers, thinkers and problem solvers.",
    venue: "Academic Block · Innovation Lab",
    starts_at: "2027-01-24T10:00:00+05:30",
    registrations: 186
  },
  {
    id: "demo-kinetic",
    title: "Kinetic Crew Night",
    category: "DANCE · PERFORMANCE",
    description: "A night of movement, music and unapologetic campus energy.",
    venue: "VIT-AP Open Air Theatre",
    starts_at: "2027-01-30T18:30:00+05:30",
    registrations: 92
  }
];

const categories = ["All events", "Cultural", "Technology", "Music", "Dance", "Sports", "Workshop"];

function dateParts(value: string) {
  const date = new Date(value);
  return {
    month: date.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    day: date.toLocaleDateString("en-IN", { day: "2-digit" }),
    full: date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
  };
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}

export default function Home() {
  const [intro, setIntro] = useState(false);
  const [introTime, setIntroTime] = useState(0);
  const [activeTab, setActiveTab] = useState("Discover");
  const [activeCategory, setActiveCategory] = useState("All events");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<EventItem[]>(demoEvents);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstTime, setFirstTime] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [accountRole, setAccountRole] = useState<"admin" | "organiser" | "student" | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [myPasses, setMyPasses] = useState<string[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [orgDescription, setOrgDescription] = useState("");
  const [orgSubmitting, setOrgSubmitting] = useState(false);
  const [orgStatus, setOrgStatus] = useState("");
  const [approvedProvider, setApprovedProvider] = useState<{ id: string; campus_id: string } | null>(null);
  const [eventDraft, setEventDraft] = useState({ title: "", category: "Cultural", description: "", venue: "", starts_at: "", capacity: "" });
  const [eventStatus, setEventStatus] = useState("");
  const [helpName,setHelpName]=useState("");
  const [helpEmail,setHelpEmail]=useState("");
  const [helpCategory,setHelpCategory]=useState("Registration & passes");
  const [helpSubject,setHelpSubject]=useState("");
  const [helpMessage,setHelpMessage]=useState("");
  const [helpStatus,setHelpStatus]=useState("");
  const [helpBusy,setHelpBusy]=useState(false);

  const supabase = useMemo(() => getSupabase(), []);

  useEffect(() => {
    if (!intro) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.min(4.8, (Date.now() - started) / 1000);
      setIntroTime(elapsed);
      if (elapsed >= 4.8) {
        window.clearInterval(timer);
        window.setTimeout(() => setIntro(false), 250);
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, [intro]);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const client = supabase;
    async function syncAccount(user: any) {
      if (!alive) return;
      const accountEmail = user?.email ?? null;
      setUserEmail(accountEmail);
      if (!user) { setAccountRole(null); setApprovedProvider(null); return; }
      if (user.app_metadata?.role === "admin") {
        setAccountRole("admin");
        setApprovedProvider(null);
        setMyPasses([]);
        setActiveTab("Discover");
        return;
      }
      const { data: application } = await client.from("provider_applications")
        .select("id,campus_id").eq("applicant_id", user.id).eq("status", "approved").maybeSingle();
      if (!alive) return;
      if (application) {
        setAccountRole("organiser");
        setApprovedProvider(application);
      } else {
        setAccountRole(accountEmail?.toLowerCase().endsWith("@vitapstudent.ac.in") ? "student" : null);
        setApprovedProvider(null);
      }
    }
    supabase.auth.getSession().then(({ data }) => syncAccount(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncAccount(session?.user ?? null);
    });
    supabase.from("events").select("id,title,category,description,venue,starts_at,cover_image_url,capacity,campus_id")
      .eq("status", "approved").order("starts_at", { ascending: true }).then(({ data, error }) => {
        if (!alive || error || !data?.length) return;
        setEvents(data.map((event) => ({ ...event, registrations: 0 } as EventItem)));
      });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const visibleEvents = useMemo(() => events.filter((event) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [event.title, event.category, event.venue, event.description]
      .some((value) => value?.toLowerCase().includes(term));
    const categoryTerms: Record<string, string[]> = {
      Cultural: ["culture", "cultural", "festival"], Technology: ["tech", "technology", "hackathon"],
      Music: ["music", "concert"], Dance: ["dance", "performance"], Sports: ["sport", "game"],
      Workshop: ["workshop", "learning"]
    };
    const matchesCategory = activeCategory === "All events" ||
      (categoryTerms[activeCategory] ?? [activeCategory.toLowerCase()])
        .some((term) => event.category.toLowerCase().includes(term));
    return matchesSearch && matchesCategory;
  }), [events, search, activeCategory]);

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const studentEmail = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@vitapstudent\\.ac\\.in$/.test(studentEmail)) { setAuthMessage("This is the student sign-in page. Use your @vitapstudent.ac.in email. Administrators must sign in through the Admin portal."); return; }
    if (!supabase) { setAuthMessage("Sign-in is temporarily unavailable. Please try again later."); return; }
    setLoading(true); setAuthMessage("");
    if (firstTime) {
      const preflight = await fetch("/api/email-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: studentEmail }) });
      const check = await preflight.json();
      if (!preflight.ok || !check.valid) { setAuthMessage(check.message || "This email could not be validated."); setLoading(false); return; }
      const { error } = await supabase.auth.signInWithOtp({ email: studentEmail, options: { emailRedirectTo: "https://vitora-vitap.vercel.app/auth/callback", shouldCreateUser: true } });
      setAuthMessage(error ? error.message : `First-time verification email sent to ${studentEmail}. Verify your email, then create your VITORA password on the Student portal.`);
      setLoading(false); return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: studentEmail, password });
    if (error || !data.user) { setAuthMessage("Sign-in failed. Check your email and password. First-time users must verify their email first."); setLoading(false); return; }
    if (data.user.app_metadata?.role === "admin") { await supabase.auth.signOut(); setAuthMessage("This is the student sign-in page. Please use the Admin portal."); setLoading(false); return; }
    const { data: application } = await supabase.from("provider_applications").select("id").eq("applicant_id", data.user.id).eq("status", "approved").maybeSingle();
    if (application) { window.location.href = "/organizer/dashboard"; return; }
    if (!data.user.user_metadata?.vitora_password_set) { window.location.href = "/student"; return; }
    setAuthOpen(false); setAuthMessage("");
  }

  async function reservePass(event: EventItem) {
    if (!userEmail || !supabase) {
      setSelectedEvent(null);
      setAuthOpen(true);
      setAuthMessage("Sign in with your student email to reserve a pass.");
      return;
    }
    if (event.id.startsWith("demo-")) {
      setNotice("This is a preview event. Live reservations will appear when the event is published.");
      setSelectedEvent(null);
      return;
    }
    setLoading(true);
    const { data: profile } = await supabase.from("profiles").select("id,campus_id").single();
    const { error } = await supabase.from("registrations").insert({
      event_id: event.id,
      user_id: (await supabase.auth.getUser()).data.user?.id,
      campus_id: profile?.campus_id ?? event.campus_id
    });
    if (error) setNotice(error.message);
    else {
      setMyPasses((current) => [...current, event.id]);
      setNotice("Your pass request has been recorded.");
    }
    setLoading(false);
    setSelectedEvent(null);
  }

  async function submitProviderApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !userEmail) {
      setAuthOpen(true);
      setAuthMessage("Sign in before submitting an organiser application.");
      return;
    }
    setOrgSubmitting(true);
    setOrgStatus("");
    const { data: userData } = await supabase.auth.getUser();
    const { data: campus, error: campusError } = await supabase.from("campuses")
      .select("id").eq("slug", "vit-ap").single();
    if (campusError || !campus || !userData.user) {
      setOrgStatus("We could not verify the VIT-AP campus. Please try again later.");
      setOrgSubmitting(false);
      return;
    }
    const { error } = await supabase.from("provider_applications").insert({
      campus_id: campus.id,
      applicant_id: userData.user.id,
      organization_name: orgName.trim(),
      contact_email: userEmail,
      description: orgDescription.trim()
    });
    setOrgStatus(error ? error.message : "Application submitted. The VITORA campus team will review it.");
    if (!error) { setOrgName(""); setOrgDescription(""); }
    setOrgSubmitting(false);
  }

  async function submitEventDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !approvedProvider) return;
    setLoading(true);
    setEventStatus("");
    const slug = eventDraft.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-6);
    const { error } = await supabase.from("events").insert({
      campus_id: approvedProvider.campus_id,
      provider_application_id: approvedProvider.id,
      title: eventDraft.title.trim(),
      slug,
      description: eventDraft.description.trim(),
      category: eventDraft.category,
      venue: eventDraft.venue.trim(),
      starts_at: new Date(eventDraft.starts_at).toISOString(),
      capacity: eventDraft.capacity ? Number(eventDraft.capacity) : null,
      status: "pending"
    });
    setEventStatus(error ? error.message : "Event submitted for campus approval. It will appear in Discover once approved.");
    if (!error) setEventDraft({ title: "", category: "Cultural", description: "", venue: "", starts_at: "", capacity: "" });
    setLoading(false);
  }

  async function submitHelpRequest(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!supabase){setHelpStatus("Support is temporarily unavailable. Please try again.");return;}
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setAuthOpen(true);setAuthMessage("Sign in with your VIT-AP student account before submitting a support request.");return;}
    const senderEmail=(user.email??"").toLowerCase();
    if(!senderEmail.endsWith("@vitapstudent.ac.in")){setHelpStatus("Please use your VIT-AP student account.");return;}
    setHelpBusy(true);setHelpStatus("");
    const {error}=await supabase.from("support_tickets").insert({
      user_id:user.id,requester_name:helpName.trim()||user.user_metadata?.full_name||senderEmail.split("@")[0],
      requester_email:senderEmail,category:helpCategory,subject:helpSubject.trim(),message:helpMessage.trim()
    });
    if(error)setHelpStatus(error.message);
    else{setHelpStatus("Your request has been sent to the VITORA support desk. You can expect a response by email.");setHelpSubject("");setHelpMessage("");}
    setHelpBusy(false);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setUserEmail(null);
    setActiveTab("Discover");
  }

  return (
    <main className="app-shell">
      {intro && (
        <section className="cinema-intro" aria-label="VITORA cinematic opening">
          <div className="cinema-bloom" style={{ opacity: Math.min(1, introTime / 1.8), transform: `translateX(-50%) translateY(${Math.max(0, 90 - introTime * 45)}px)` }} />
          <div className="cinema-grain" />
          <div className="cinema-bars cinema-bar-top" style={{ transform: `translateY(-${Math.min(106, introTime * 85)}%)` }} />
          <div className="cinema-bars cinema-bar-bottom" style={{ transform: `translateY(${Math.min(106, introTime * 85)}%)` }} />
          <div className="cinema-flare" style={{ opacity: introTime < .8 ? Math.max(0, 1 - Math.abs(introTime - .42) / .42) : 0, transform: `translate(-50%,-50%) scaleX(${introTime < .8 ? Math.min(1, introTime * 2.7) : .08})` }} />
          <div className="cinema-v-stage" style={{ opacity: introTime < .58 ? 0 : Math.min(1, (introTime - .58) / .22), transform: `translateY(${-34 * Math.min(1, Math.max(0, (introTime - 1.38) / .9))}px) scale(${introTime < .94 ? 2.8 - 1.8 * Math.min(1, Math.max(0, (introTime - .58) / .36)) : introTime < 2.28 ? 1 - .22 * Math.min(1, (introTime - 1.38) / .9) : .78})`, filter: `blur(${introTime < .94 ? 16 * (1 - Math.min(1, Math.max(0, (introTime - .58) / .36))) : 0}px)` }}>
            <svg viewBox="0 0 120 120" className="cinema-v" aria-label="VITORA V symbol">
              <defs><linearGradient id="vleft" x1="10" y1="8" x2="60" y2="112"><stop stopColor="#f8fafc"/><stop offset=".55" stopColor="#71717a"/><stop offset="1" stopColor="#09090b"/></linearGradient><linearGradient id="vright" x1="112" y1="12" x2="60" y2="114"><stop stopColor="#52525b"/><stop offset=".55" stopColor="#18181b"/><stop offset="1" stopColor="#050507"/></linearGradient><linearGradient id="vrim"><stop stopColor="#fda4af"/><stop offset=".5" stopColor="#e11d48"/><stop offset="1" stopColor="#881337"/></linearGradient></defs>
              <polygon points="10,14 31,14 60,84 60,112" fill="url(#vleft)"/><polygon points="31,14 40,14 60,64 60,84" fill="#d4d4d8"/><polygon points="110,14 89,14 60,84 60,112" fill="url(#vright)"/><polygon points="89,14 80,14 60,64 60,84" fill="#27272a"/><line x1="110" y1="14" x2="60" y2="112" stroke="url(#vrim)" strokeWidth="1.8"/><line x1="89" y1="14" x2="60" y2="84" stroke="url(#vrim)" strokeWidth="1.2"/><line x1="60" y1="64" x2="60" y2="112" stroke="#fff" opacity=".55"/>
            </svg>
          </div>
          <div className="cinema-wordmark">
            <div className="cinema-letters">{ "VITORA".split("").map((letter, index) => <span key={index} style={{ opacity: Math.max(0, Math.min(1, (introTime - (2.2 + index * .085)) / .52)), transform: `translateY(${introTime > 2.2 + index * .085 ? Math.max(0, 36 - (introTime - (2.2 + index * .085)) * 70) : 36}px)` }}>{letter}</span>) }</div>
            <div className="cinema-underline" style={{ opacity: Math.min(1, Math.max(0, (introTime - 2.58) / .7)), transform: `scaleX(${Math.min(1, Math.max(0, (introTime - 2.58) / .7))})` }} />
            <p style={{ opacity: Math.min(1, Math.max(0, (introTime - 2.82) / .66)) }}>VIT-AP EVENTS</p>
          </div>
          <div className="cinema-progress" aria-hidden="true"><span style={{ transform: `scaleX(${introTime / 4.8})` }} /></div>
        </section>
      )}
      <div className="ambient ambient-a" /><div className="ambient ambient-b" />
      <header className="site-header">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setActiveTab("Discover"); }}>
          <span className="brand-mark">V<span>.</span></span><span className="brand-name">VITORA<small>VIT-AP CAMPUS EVENTS</small></span>
        </a>
        <nav className={mobileMenu ? "main-nav nav-open" : "main-nav"}>
          {(accountRole === "admin" ? ["Discover"] : ["Discover", "My passes"]).map((tab) => (
            <button key={tab} className={activeTab === tab ? "nav-link active" : "nav-link"} onClick={() => { setActiveTab(tab); setMobileMenu(false); }}>
              {tab}{tab === "My passes" && myPasses.length > 0 && <span className="nav-count">{myPasses.length}</span>}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          
          {userEmail ? <div className="profile-area"><button className="profile-chip" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}><span className="avatar">{userEmail.slice(0,1).toUpperCase()}</span><span className="profile-email">{accountRole === "admin" ? "Admin account" : accountRole === "organiser" ? "Organiser account" : userEmail.split("@")[0]}</span><UserRound size={15}/><ChevronDown size={13}/></button>{profileOpen&&<div className="profile-menu"><div className="profile-menu-head"><span className="avatar">{userEmail.slice(0,1).toUpperCase()}</span><div><strong>{accountRole === "admin" ? "VITORA administrator" : accountRole === "organiser" ? "Verified organiser" : "Student account"}</strong><small>{userEmail}</small></div></div>{accountRole === "admin" && <button onClick={()=>{window.location.href="/admin/dashboard"}}><ShieldCheck size={15}/> Admin control room</button>}{accountRole === "organiser" && <button onClick={()=>{window.location.href="/organizer/dashboard"}}><CalendarDays size={15}/> Organiser workspace</button>}{accountRole === "student" && <button onClick={()=>{setActiveTab("My passes");setProfileOpen(false)}}><Ticket size={15}/> My passes</button>}<button onClick={()=>{setProfileOpen(false);signOut()}}><LogOut size={15}/> Sign out</button></div>}</div> : <button className="sign-in-button" onClick={() => setAuthOpen(true)}>Sign in / Register <ArrowUpRight size={15} /></button>}
          <button className="mobile-menu-button" aria-label="Toggle menu" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X /> : <Menu />}</button>
        </div>
      </header>

      {activeTab === "Discover" && (
        <>
          <section className="hero-section">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> VIT-AP UNIVERSITY · CAMPUS EVENTS</div>
              <h1>Campus life,<br /><span>all in one place.</span></h1>
              <p className="hero-description">Discover VIT-AP events, register for experiences and keep every event pass together.</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={() => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })}>Explore events <ArrowUpRight size={16} /></button>
                {accountRole === "admin" && <button className="text-button" onClick={() => { window.location.href = "/admin/dashboard"; }}>Admin control room <ArrowRight size={15} /></button>}
              </div>
              <div className="hero-proof"><span><strong>VIT-AP Amaravati</strong> · Student-led campus event discovery</span></div>
            </div>
            <div className="hero-visual">
              <div className="visual-glow" />
              <div className="hero-ring ring-a" /><div className="hero-ring ring-b" />
              <div className="hero-poster">
                <div className="poster-top"><span>VITORA PRESENTS</span><span>NO. 001</span></div>
                <div className="poster-art"><div className="poster-sun" /><div className="poster-shape shape-one" /><div className="poster-shape shape-two" /><div className="poster-shape shape-three" /><span className="poster-vertical">CAMPUS CULTURE / 2027</span></div>
                <div className="poster-bottom"><div><small>THE BIGGEST CAMPUS FEST</small><strong>VITOPIA <em>’27</em></strong></div><span className="poster-arrow"><ArrowUpRight size={22} /></span></div>
              </div>
              <div className="floating-note note-top"><Sparkles size={14} /><span>Something is happening</span></div>
              <div className="floating-note note-bottom"><span className="note-dot" /><span>Made for campus life</span></div>
              <div className="visual-caption">FIG. 01 — A NEW CAMPUS CHAPTER</div>
            </div>
            <div className="hero-index"><span>01</span><span className="index-line" /><span>03</span></div>
          </section>

          <section className="featured-strip">
            <div className="strip-label"><span className="live-dot" /> ON THE RADAR</div>
            <div className="strip-content"><strong>VITOPIA ’27</strong><span>Three days of music, culture and memories.</span></div>
            <button onClick={() => setSelectedEvent(events.find((event) => event.id === "demo-vitopia") ?? demoEvents[0])}>Explore the festival <ArrowUpRight size={15} /></button>
          </section>

          <section className="events-section" id="events">
            <div className="section-heading">
              <div><div className="eyebrow"><span className="eyebrow-line" /> WHAT’S HAPPENING</div><h2>Find your <span>next thing.</span></h2></div>
              <p>Good things happen when you show up.<br />Here’s where to start.</p>
            </div>
            <div className="event-toolbar">
              <div className="category-tabs">{categories.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={activeCategory === category ? "category active" : "category"}>{category}</button>)}</div>
              <label className="search-box"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an event..." /><SlidersHorizontal size={15} /></label>
            </div>
            <div className="event-grid">
              {visibleEvents.map((event, index) => {
                const date = dateParts(event.starts_at);
                return (
                  <article className={event.featured ? "event-card featured-card" : "event-card"} key={event.id}>
                    <button className={`event-art event-art-${index % 3}`} style={{ backgroundImage: `linear-gradient(180deg,rgba(9,14,25,.04),rgba(9,14,25,.72)), url(${event.cover_image_url || ["https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1100&q=85","https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1100&q=85","https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1100&q=85"][index % 3]})` }} onClick={() => setSelectedEvent(event)} aria-label={`View ${event.title}`}>
                      <span className="art-index">0{index + 1} / EVENT</span>
                      <span className="art-orb" /><span className="art-lines" />
                      <span className="art-word">{event.title.split(" ")[0]}</span>
                      <span className="art-bottom-label">{event.category}</span>
                      {event.featured && <span className="featured-tag"><Flame size={12} /> FEATURED</span>}
                    </button>
                    <div className="event-card-info">
                      <div className="event-meta"><span>{event.category}</span><span className="event-date">{date.month} <b>{date.day}</b></span></div>
                      <button className="event-title-button" onClick={() => setSelectedEvent(event)}>{event.title}<ArrowUpRight size={17} /></button>
                      <p>{event.venue}</p>
                      <div className="event-card-bottom"><span><Users size={14} /> {event.registrations?.toLocaleString("en-IN") ?? "—"} interested</span><button onClick={() => setSelectedEvent(event)}>View event <ArrowRight size={14} /></button></div>
                    </div>
                  </article>
                );
              })}
              {visibleEvents.length === 0 && <div className="empty-state"><Search size={25} /><strong>No events found</strong><span>Try another search or category.</span></div>}
            </div>
            <div className="events-footer"><span>SHOWING {visibleEvents.length} OF {events.length} EVENTS</span><button onClick={() => { setActiveCategory("All events"); setSearch(""); }}>Clear filters <X size={14} /></button></div>
          </section>


        </>
      )}

      {accountRole !== "admin" && accountRole !== "organiser" && activeTab === "My passes" && (
        <section className="workspace-section">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR VITORA</div><h1>All your <span>moments.</span></h1>
          <p className="workspace-lead">Your event registrations and passes, together in one place.</p>
          {!userEmail ? <div className="empty-panel"><Ticket size={30} /><h3>Your passes live here.</h3><p>Sign in with your student email to see your event registrations.</p><button className="primary-button" onClick={() => setAuthOpen(true)}>Sign in to continue <ArrowRight size={15} /></button></div> :
            myPasses.length === 0 ? <div className="empty-panel"><Ticket size={30} /><h3>No passes yet.</h3><p>Your next campus story is one event away.</p><button className="primary-button" onClick={() => setActiveTab("Discover")}>Discover events <ArrowRight size={15} /></button></div> :
            <div className="pass-list">{events.filter((event) => myPasses.includes(event.id)).map((event) => <div className="pass-row" key={event.id}><div className="pass-date">{dateParts(event.starts_at).month}<b>{dateParts(event.starts_at).day}</b></div><div><strong>{event.title}</strong><span>{event.venue}</span></div><span className="pass-status"><Check size={14} /> REQUESTED</span></div>)}</div>}
        </section>
      )}



          <section className="support-section" id="get-in-touch">
            <div className="support-heading"><div className="eyebrow"><span className="eyebrow-line" /> VITORA HELP DESK</div><h2>Need a hand?<br/><span>We’re listening.</span></h2><p>Ask about event registration, passes, account access or anything related to VITORA. The campus support team will review your request.</p></div>
            <form className="support-form" onSubmit={submitHelpRequest}>
              <div className="support-form-grid">
                <label>Your name<input value={helpName} onChange={e=>setHelpName(e.target.value)} placeholder="Full name"/></label>
                <label>Topic<select value={helpCategory} onChange={e=>setHelpCategory(e.target.value)}>{["Registration & passes","Account & sign-in","Event information","Organiser support","Accessibility","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
              </div>
              <label>Subject<input required value={helpSubject} onChange={e=>setHelpSubject(e.target.value)} placeholder="What do you need help with?"/></label>
              <label>Describe your issue<textarea required rows={5} value={helpMessage} onChange={e=>setHelpMessage(e.target.value)} placeholder="Include the event name or pass code if relevant. Please do not share your password."/></label>
              <div className="support-submit"><span>{helpStatus||"Sign in with your VIT-AP student account to submit a request."}</span><button className="primary-button" disabled={helpBusy}>{helpBusy?"Sending…":"Send request"} <ArrowUpRight size={15}/></button></div>
            </form>
          </section>
      <footer className="site-footer"><div className="footer-brand"><span className="brand-mark">V<span>.</span></span><div><strong>VITORA</strong><small>CAMPUS, IN MOTION</small></div></div><span>STUDENT-LED EVENT DISCOVERY FOR VIT-AP</span><div className="footer-links"><a href="#events">Discover</a><a href="#get-in-touch">Get in touch</a><a href="https://www.instagram.com/dinuvox/" target="_blank" rel="noreferrer" aria-label="DinuVoX Instagram"><Instagram size={15} /> DinuVoX</a><a href="/admin/login">Admin</a></div><span className="copyright">© 2027 VITORA</span></footer>

      {selectedEvent && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedEvent(null); }}>
          <section className="event-modal">
            <button className="modal-close" onClick={() => setSelectedEvent(null)} aria-label="Close"><X /></button>
            <div className="modal-art"><span>VITORA EVENT / {selectedEvent.featured ? "FEATURED" : "CAMPUS"}</span><div className="modal-art-word">{selectedEvent.title.split(" ")[0]}</div><span className="modal-art-foot">MAKE THIS MOMENT YOURS</span></div>
            <div className="modal-content"><span className="eyebrow">{selectedEvent.category}</span><h2>{selectedEvent.title}</h2><p>{selectedEvent.description}</p><div className="modal-details"><div><CalendarDays size={17} /><span>{formatDate(selectedEvent.starts_at)}</span></div><div><MapPin size={17} /><span>{selectedEvent.venue}</span></div><div><Users size={17} /><span>{selectedEvent.registrations?.toLocaleString("en-IN") ?? "—"} people interested</span></div></div>{accountRole === "admin" ? <button className="primary-button modal-cta" onClick={() => { setSelectedEvent(null); window.location.href = "/admin/dashboard"; }}>Open admin control room <ArrowUpRight size={16} /></button> : accountRole === "organiser" ? <button className="primary-button modal-cta" onClick={() => { setSelectedEvent(null); window.location.href = "/organizer/dashboard"; }}>Open organiser workspace <ArrowUpRight size={16} /></button> : <button className="primary-button modal-cta" disabled={loading} onClick={() => reservePass(selectedEvent)}>{loading ? "Please wait..." : "Reserve your pass"} <ArrowUpRight size={16} /></button>}<small className="modal-note">Pass availability and final event details are confirmed by the organiser.</small></div>
          </section>
        </div>
      )}

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAuthOpen(false); }}>
          <section className="auth-modal">
            <button className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Close"><X /></button>
            <div className="auth-mark">V<span>.</span></div>
            <span className="eyebrow">WELCOME TO YOUR CAMPUS</span>
            <h2>Good to have<br /><span>you here.</span></h2>
            <p>One secure sign-in page for every VITORA account. You’ll be taken to the correct portal automatically.</p>
            <a className="primary-button" href="/login">Continue to sign in <ArrowUpRight size={16} /></a>
            <small>New student? You can create an account and verify your VIT-AP email on the same page. Admin and organiser accounts are issued by VITORA.</small>
          </section>
        </div>
      )}

      {notice && <div className="toast"><Check size={16} /><span>{notice}</span><button onClick={() => setNotice("")}><X size={15} /></button></div>}
    </main>
  );
}