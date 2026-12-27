"use client";

import "../../access.css";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabase} from "@/lib/supabase";

type Tab="overview"|"events"|"organisers"|"registrations";
type EventRow={id:string;title:string;category:string;venue:string;starts_at:string;ends_at:string;capacity:number|null;status:string;created_at:string;provider_application_id:string|null};
type Application={id:string;organization_name:string;contact_email:string;description:string;status:string;created_at:string;applicant_id:string};
type Registration={id:string;ticket_code:string;status:string;registered_at:string;checked_in_at:string|null;event_id:string;user_id:string;event?:{title:string}|null;profile?:{full_name:string;email:string}|null};

const panel:React.CSSProperties={background:"rgba(17,24,39,.82)",border:"1px solid rgba(255,255,255,.09)",borderRadius:18,padding:22};
const input:React.CSSProperties={width:"100%",background:"#0b1422",border:"1px solid #344155",borderRadius:10,padding:"12px 13px",color:"#f7f3ec",outline:"none"};
const button:React.CSSProperties={border:0,borderRadius:9,padding:"10px 14px",fontWeight:700,cursor:"pointer",background:"#f2a06b",color:"#171923"};
const muted:React.CSSProperties={color:"#9aa7b8",fontSize:13};

export default function AdminDashboard(){
 const [email,setEmail]=useState("");
 const [tab,setTab]=useState<Tab>("overview");
 const [events,setEvents]=useState<EventRow[]>([]);
 const [applications,setApplications]=useState<Application[]>([]);
 const [registrations,setRegistrations]=useState<Registration[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("Checking administrator access…");
 const [loaded,setLoaded]=useState(false);
 const [showCreate,setShowCreate]=useState(false);const [editingEvent,setEditingEvent]=useState<EventRow|null>(null);const [eventSearch,setEventSearch]=useState("");const [eventStatusFilter,setEventStatusFilter]=useState("all");
 const [title,setTitle]=useState("");const [category,setCategory]=useState("Campus");const [venue,setVenue]=useState("");const [description,setDescription]=useState("");const [starts,setStarts]=useState("");const [ends,setEnds]=useState("");const [capacity,setCapacity]=useState("100");
 const router=useRouter();

 const load=useCallback(async()=>{
   const s=getSupabase();if(!s)return;
   setBusy(true);
   const [ev,apps,regs]=await Promise.all([
     s.from("events").select("id,title,category,venue,starts_at,ends_at,capacity,status,created_at,provider_application_id").order("created_at",{ascending:false}).limit(200),
     s.from("provider_applications").select("id,organization_name,contact_email,description,status,created_at,applicant_id").order("created_at",{ascending:false}).limit(200),
     s.from("registrations").select("id,ticket_code,status,registered_at,checked_in_at,event_id,user_id,events(title),profiles(full_name,email)").order("registered_at",{ascending:false}).limit(500)
   ]);
   if(ev.error||apps.error||regs.error){setMessage(ev.error?.message||apps.error?.message||regs.error?.message||"Could not load control-room data.");}
   setEvents((ev.data??[]) as EventRow[]);
   setApplications((apps.data??[]) as Application[]);
   setRegistrations(((regs.data??[]) as any[]).map(x=>({...x,event:Array.isArray(x.events)?x.events[0]:x.events,profile:Array.isArray(x.profiles)?x.profiles[0]:x.profiles})));
   setBusy(false);setLoaded(true);
 },[]);

 useEffect(()=>{
   const s=getSupabase();if(!s){setMessage("Authentication is not configured.");return;}
   let active=true;
   s.auth.getUser().then(async({data})=>{
     if(!active)return;
     if(data.user?.email?.toLowerCase()!=="jamidinesh77@gmail.com"||data.user?.app_metadata?.role!=="admin"){
       await s.auth.signOut();router.replace("/login");return;
     }
     setEmail(data.user.email??"");setMessage("Administrator access verified.");await load();
   });
   return()=>{active=false;};
 },[router,load]);

 async function signOut(){await getSupabase()?.auth.signOut();router.replace("/login");}
 async function updateApplication(id:string,status:"approved"|"rejected"){
   const s=getSupabase();if(!s)return;setBusy(true);setMessage("");
   const {data:user}=await s.auth.getUser();
   const {error}=await s.from("provider_applications").update({status,reviewed_by:user.user?.id,reviewed_at:new Date().toISOString()}).eq("id",id);
   if(error)setMessage(error.message);else setMessage(`Organiser application ${status}.`);
   await load();
 }
 async function updateEvent(id:string,status:string){
   const s=getSupabase();if(!s)return;setBusy(true);setMessage("");
   const {error}=await s.from("events").update({status,updated_at:new Date().toISOString()}).eq("id",id);
   if(error)setMessage(error.message);else setMessage(`Event marked ${status}.`);
   await load();
 }
 async function deleteEvent(id:string){
   if(!window.confirm("Delete this event? This cannot be undone."))return;
   const s=getSupabase();if(!s)return;setBusy(true);
   const {error}=await s.from("events").delete().eq("id",id);
   if(error)setMessage(error.message);else setMessage("Event deleted.");
   await load();
 }
 async function createEvent(e:React.FormEvent<HTMLFormElement>){
   e.preventDefault();const s=getSupabase();if(!s)return;
   if(!title.trim()||!venue.trim()||!starts||!ends){setMessage("Complete all required event fields.");return;}
   if(new Date(ends)<=new Date(starts)){setMessage("Event end must be after its start.");return;}
   setBusy(true);setMessage("");
   let error;
   const values={title:title.trim(),description:description.trim(),category,venue:venue.trim(),starts_at:new Date(starts).toISOString(),ends_at:new Date(ends).toISOString(),capacity:Number(capacity)||null};
   if(editingEvent){({error}=await s.from("events").update({...values,updated_at:new Date().toISOString()}).eq("id",editingEvent.id));}
   else{
     const {data:campus,error:campusError}=await s.from("campuses").select("id").limit(1).maybeSingle();
     if(campusError||!campus){setMessage(campusError?.message||"No campus is configured.");setBusy(false);return;}
     ({error}=await s.from("events").insert({...values,campus_id:campus.id,slug:title.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString(36),status:"approved"}));
   }
   if(error)setMessage(error.message);else{setMessage(editingEvent?"Event updated.":"Event created and published.");setShowCreate(false);setEditingEvent(null);setTitle("");setVenue("");setDescription("");setStarts("");setEnds("");}
   await load();
 }
 async function checkIn(id:string){
   const s=getSupabase();if(!s)return;setBusy(true);
   const {error}=await s.from("registrations").update({status:"checked_in",checked_in_at:new Date().toISOString()}).eq("id",id);
   if(error)setMessage(error.message);else setMessage("Attendee checked in.");
   await load();
 }
 const pending=applications.filter(a=>a.status==="pending").length;
 const published=events.filter(e=>e.status==="approved").length;
 const checked=registrations.filter(r=>r.status==="checked_in").length;
 const tabs:[Tab,string][]=[["overview","Overview"],["events","Events"],["organisers","Organisers"],["registrations","Registrations & passes"]];
 const date=(v:string)=>new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"});
 return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 80% 0%,#33202b 0,transparent 32%),#080f1b",color:"#f6f2eb",padding:"28px clamp(16px,4vw,58px) 60px",fontFamily:"Arial,sans-serif"}}>
  <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:18,maxWidth:1400,margin:"0 auto 34px",flexWrap:"wrap"}}>
   <a href="/" style={{fontSize:22,fontWeight:900,letterSpacing:2}}>V<span style={{color:"#f3a06d"}}>.</span> VITORA <small style={{display:"block",fontSize:9,letterSpacing:2,color:"#9aa7b8",fontWeight:400}}>ADMIN CONTROL ROOM</small></a>
   <div style={{display:"flex",alignItems:"center",gap:14,...muted}}><span>{email}</span><button onClick={signOut} style={{...button,background:"#263449",color:"#fff"}}>Sign out</button></div>
  </header>
  <div style={{maxWidth:1400,margin:"0 auto"}}>
   <div style={{marginBottom:28}}><div style={{...muted,letterSpacing:3,fontSize:10}}>VITORA / PLATFORM MANAGEMENT</div><h1 style={{fontSize:"clamp(34px,5vw,58px)",letterSpacing:-2,margin:"12px 0 8px"}}>Control <span style={{color:"#f3a06d"}}>everything.</span></h1><p style={muted}>Manage campus events, organiser access, registrations and entry passes from one place.</p></div>
   <nav style={{display:"flex",gap:8,flexWrap:"wrap",borderBottom:"1px solid #293649",paddingBottom:14,marginBottom:24}}>{tabs.map(([id,label])=><button key={id} onClick={()=>setTab(id)} style={{...button,background:tab===id?"#f3a06d":"#172437",color:tab===id?"#171923":"#d5dce6"}}>{label}{id==="organisers"&&pending>0?` · ${pending}`:""}</button>)}</nav>
   {message&&<div role="status" style={{...panel,marginBottom:20,padding:13,color:message.toLowerCase().includes("error")?"#ffaaa5":"#c7d8e8"}}>{message}</div>}
   {tab==="overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:14,marginBottom:22}}>{[["Total events",events.length],["Published events",published],["Organiser requests",pending],["Registrations",registrations.length],["Checked in",checked]].map(([label,value])=><div key={String(label)} style={panel}><div style={muted}>{label}</div><strong style={{display:"block",fontSize:34,marginTop:12}}>{value}</strong></div>)}</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:16}}><section style={panel}><h2 style={{marginTop:0}}>Needs attention</h2>{pending?applications.filter(a=>a.status==="pending").map(a=><div key={a.id} style={{borderTop:"1px solid #2b3a4d",padding:"13px 0"}}><strong>{a.organization_name}</strong><p style={muted}>{a.contact_email}</p><button style={button} onClick={()=>setTab("organisers")}>Review request →</button></div>):<p style={muted}>No pending organiser requests.</p>}</section><section style={panel}><h2 style={{marginTop:0}}>Recent events</h2>{events.slice(0,5).map(e=><div key={e.id} style={{borderTop:"1px solid #2b3a4d",padding:"13px 0",display:"flex",justifyContent:"space-between",gap:12}}><div><strong>{e.title}</strong><div style={muted}>{e.venue} · {date(e.starts_at)}</div></div><span style={{...muted,textTransform:"uppercase"}}>{e.status}</span></div>)}</section></div></>}
   {tab==="events"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px"}}>Event management</h2><p style={muted}>Review, publish, cancel or remove any campus event.</p></div><button style={button} onClick={()=>setShowCreate(!showCreate)}>{showCreate?"Close":"＋ Create event"}</button></div>
    {showCreate&&<form onSubmit={createEvent} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,margin:"22px 0",padding:18,background:"#0c1726",borderRadius:12}}><label style={muted}>Event title<input required style={input} value={title} onChange={e=>setTitle(e.target.value)}/></label><label style={muted}>Category<select style={input} value={category} onChange={e=>setCategory(e.target.value)}>{["Campus","Dance","Music","Workshop","Sports","Culture","Entertainment","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label style={muted}>Venue<input required style={input} value={venue} onChange={e=>setVenue(e.target.value)}/></label><label style={muted}>Capacity<input type="number" min="1" style={input} value={capacity} onChange={e=>setCapacity(e.target.value)}/></label><label style={muted}>Starts at<input required type="datetime-local" style={input} value={starts} onChange={e=>setStarts(e.target.value)}/></label><label style={muted}>Ends at<input required type="datetime-local" style={input} value={ends} onChange={e=>setEnds(e.target.value)}/></label><label style={{...muted,gridColumn:"1/-1"}}>Description<textarea style={{...input,minHeight:90}} value={description} onChange={e=>setDescription(e.target.value)}/></label><button disabled={busy} style={{...button,justifySelf:"start"}}>{editingEvent?"Save event changes":"Create and publish"}</button><button type="button" style={{...button,background:"#26364b",color:"#fff"}} onClick={()=>{setShowCreate(false);setEditingEvent(null);}}>Close</button></form>}
    <div style={{display:"flex",gap:10,marginTop:18,flexWrap:"wrap"}}><input style={{...input,maxWidth:300}} placeholder="Search events…" value={eventSearch} onChange={e=>setEventSearch(e.target.value)}/><select style={{...input,maxWidth:190}} value={eventStatusFilter} onChange={e=>setEventStatusFilter(e.target.value)}><option value="all">All statuses</option>{["draft","pending","approved","rejected","cancelled","completed"].map(x=><option key={x}>{x}</option>)}</select></div>
    <div style={{overflowX:"auto",marginTop:18}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:760,textAlign:"left"}}><thead><tr>{["Event","Date / venue","Status","Actions"].map(x=><th key={x} style={{padding:12,color:"#9aa7b8",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{events.filter(e=>(eventStatusFilter==="all"||e.status===eventStatusFilter)&&[e.title,e.category,e.venue].some(v=>v?.toLowerCase().includes(eventSearch.toLowerCase()))).map(e=><tr key={e.id} style={{borderTop:"1px solid #293649"}}><td style={{padding:12}}><strong>{e.title}</strong><div style={muted}>{e.category}</div></td><td style={{padding:12,...muted}}>{date(e.starts_at)}<br/>{e.venue}</td><td style={{padding:12}}>{e.status}</td><td style={{padding:12}}><div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button style={{...button,background:"#26364b",color:"#fff"}} onClick={()=>{setEditingEvent(e);setTitle(e.title);setCategory(e.category);setVenue(e.venue);setDescription(e.description??"");setStarts(new Date(e.starts_at).toISOString().slice(0,16));setEnds(new Date(e.ends_at).toISOString().slice(0,16));setCapacity(String(e.capacity??100));setShowCreate(true);}}>Edit</button>{e.status!=="approved"&&<button style={button} onClick={()=>updateEvent(e.id,"approved")}>Publish</button>}{e.status!=="rejected"&&<button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>updateEvent(e.id,"rejected")}>Reject</button>}{e.status!=="cancelled"&&<button style={{...button,background:"#6b3940",color:"#fff"}} onClick={()=>updateEvent(e.id,"cancelled")}>Cancel</button>}<button style={{...button,background:"transparent",border:"1px solid #74444b",color:"#ffaaa5"}} onClick={()=>deleteEvent(e.id)}>Delete</button></div></td></tr>)}</tbody></table>{!events.length&&<p style={muted}>No events have been created yet.</p>}</div>
   </section>}
   {tab==="organisers"&&<section style={panel}><h2 style={{marginTop:0}}>Organiser management</h2><p style={muted}>Review organiser applications. Approval grants organiser workspace access to the applicant account.</p><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:720,textAlign:"left"}}><thead><tr>{["Organisation","Contact","Submitted","Status","Actions"].map(x=><th key={x} style={{padding:12,color:"#9aa7b8",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{applications.map(a=><tr key={a.id} style={{borderTop:"1px solid #293649"}}><td style={{padding:12}}><strong>{a.organization_name}</strong><div style={muted}>{a.description}</div></td><td style={{padding:12,...muted}}>{a.contact_email}</td><td style={{padding:12,...muted}}>{date(a.created_at)}</td><td style={{padding:12}}>{a.status}</td><td style={{padding:12}}>{a.status==="pending"?<div style={{display:"flex",gap:7}}><button style={button} onClick={()=>updateApplication(a.id,"approved")}>Approve</button><button style={{...button,background:"#6b3940",color:"#fff"}} onClick={()=>updateApplication(a.id,"rejected")}>Reject</button></div>:<button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>updateApplication(a.id,a.status==="approved"?"rejected":"approved")}>{a.status==="approved"?"Revoke approval":"Approve"}</button>}</td></tr>)}</tbody></table>{!applications.length&&<p style={muted}>No organiser applications found.</p>}</div><p style={{...muted,marginTop:18}}>Note: approval controls portal access for an existing applicant. Secure creation of new organiser login credentials needs a server-side invitation service; no service-role credential is exposed in this dashboard.</p></section>}
   {tab==="registrations"&&<section style={panel}><h2 style={{marginTop:0}}>Registrations & passes</h2><p style={muted}>View all issued ticket codes and record attendee check-in.</p><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:760,textAlign:"left"}}><thead><tr>{["Pass","Student","Event","Registered","Status","Action"].map(x=><th key={x} style={{padding:12,color:"#9aa7b8",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{registrations.map(r=><tr key={r.id} style={{borderTop:"1px solid #293649"}}><td style={{padding:12,fontFamily:"monospace"}}>{r.ticket_code}</td><td style={{padding:12}}>{r.profile?.full_name||r.profile?.email||r.user_id}</td><td style={{padding:12}}>{r.event?.title||r.event_id}</td><td style={{padding:12,...muted}}>{date(r.registered_at)}</td><td style={{padding:12}}>{r.status}</td><td style={{padding:12}}>{r.status==="confirmed"&&<button style={button} onClick={()=>checkIn(r.id)}>Check in</button>}</td></tr>)}</tbody></table>{!registrations.length&&<p style={muted}>No registrations found.</p>}</div></section>}
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:22,...muted}}><span>{loaded?"Data loaded from VITORA database":"Loading control-room data…"}</span><button onClick={load} disabled={busy} style={{...button,background:"#263449",color:"#fff"}}>{busy?"Refreshing…":"↻ Refresh data"}</button></div>
  </div>
 </main>;
}
