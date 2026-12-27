"use client";

import "../../access.css";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {getSupabase} from "@/lib/supabase";

type EventRow={id:string;title:string;description:string;category:string;venue:string;starts_at:string;ends_at:string;capacity:number|null;status:string;created_at:string;cover_image_url?:string|null};
type Ticket={id:string;ticket_code:string;status:string;registered_at:string;checked_in_at:string|null;user_id:string;event_id:string;profile?:{full_name:string|null;email:string|null}|null};

const panel:React.CSSProperties={background:"#111d2d",border:"1px solid #2a3a50",borderRadius:16,padding:20};
const field:React.CSSProperties={width:"100%",background:"#0a1422",border:"1px solid #34445b",borderRadius:9,padding:"11px 12px",color:"#f7f3ec",marginTop:6};
const action:React.CSSProperties={border:0,borderRadius:9,padding:"10px 14px",background:"#f2a06b",color:"#171923",fontWeight:700,cursor:"pointer"};
const subtle:React.CSSProperties={color:"#9aa8ba",fontSize:13};

export default function OrganizerDashboard(){
 const [email,setEmail]=useState("");const [orgName,setOrgName]=useState("");const [events,setEvents]=useState<EventRow[]>([]);const [tickets,setTickets]=useState<Ticket[]>([]);
 const [tab,setTab]=useState<"overview"|"events"|"passes">("overview");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("Checking organiser access…");const [ready,setReady]=useState(false);
 const [editing,setEditing]=useState<EventRow|null>(null);const [showForm,setShowForm]=useState(false);const [search,setSearch]=useState("");const [eventFilter,setEventFilter]=useState("all");const [ticketFilter,setTicketFilter]=useState("all");
 const [title,setTitle]=useState("");const [description,setDescription]=useState("");const [coverFile,setCoverFile]=useState<File|null>(null);const [category,setCategory]=useState("Cultural");const [venue,setVenue]=useState("");const [starts,setStarts]=useState("");const [ends,setEnds]=useState("");const [capacity,setCapacity]=useState("100");
 const [userId,setUserId]=useState("");const [providerId,setProviderId]=useState("");const router=useRouter();

 const load=useCallback(async()=>{
  const s=getSupabase();if(!s||!userId||!providerId)return;setBusy(true);
  const [ev,regs]=await Promise.all([
   s.from("events").select("id,title,description,category,venue,starts_at,ends_at,capacity,status,created_at").eq("provider_application_id",providerId).order("starts_at",{ascending:false}).limit(200),
   s.from("registrations").select("id,ticket_code,status,registered_at,checked_in_at,user_id,event_id,profiles(full_name,email),events!inner(provider_application_id)").eq("events.provider_application_id",providerId).order("registered_at",{ascending:false}).limit(1000)
  ]);
  if(ev.error||regs.error)setMessage(ev.error?.message||regs.error?.message||"Could not load organiser data.");
  setEvents((ev.data??[]) as EventRow[]);
  setTickets(((regs.data??[]) as any[]).map(x=>({...x,profile:Array.isArray(x.profiles)?x.profiles[0]:x.profiles})));
  setBusy(false);setReady(true);
 },[userId,providerId]);

 useEffect(()=>{
  const s=getSupabase();if(!s){setMessage("Authentication unavailable.");return;}let active=true;
  s.auth.getUser().then(async({data})=>{
   if(!active)return;const user=data.user;
   if(!user){router.replace("/login");return;}
   if(user.app_metadata?.role==="admin"){router.replace("/admin/dashboard");return;}
   const {data:app,error}=await s.from("provider_applications").select("id,organization_name").eq("applicant_id",user.id).eq("status","approved").maybeSingle();
   if(!active)return;
   if(error||!app){setMessage("This account does not have approved organiser access.");return;}
   setEmail(user.email??"");setOrgName(app.organization_name);setUserId(user.id);setProviderId(app.id);
  });
  return()=>{active=false;};
 },[router]);
 useEffect(()=>{if(userId&&providerId)void load();},[userId,providerId,load]);

 function clearForm(){setEditing(null);setTitle("");setDescription("");setCategory("Cultural");setVenue("");setStarts("");setEnds("");setCapacity("100");setCoverFile(null);setShowForm(false);}
 function editEvent(e:EventRow){setEditing(e);setTitle(e.title);setDescription(e.description??"");setCategory(e.category??"Cultural");setVenue(e.venue);setStarts(e.starts_at?new Date(e.starts_at).toISOString().slice(0,16):"");setEnds(e.ends_at?new Date(e.ends_at).toISOString().slice(0,16):"");setCapacity(String(e.capacity??100));setShowForm(true);setTab("events");}
 async function saveEvent(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const s=getSupabase();if(!s)return;
  if(new Date(ends)<=new Date(starts)){setMessage("End time must be after start time.");return;}
  setBusy(true);setMessage("");
  let cover_image_url=editing?.cover_image_url??null;
  if(coverFile){const path=`${userId}/${Date.now()}-${coverFile.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const {error:uploadError}=await s.storage.from("event-covers").upload(path,coverFile,{upsert:true,contentType:coverFile.type});if(uploadError){setMessage("Poster upload failed: "+uploadError.message);setBusy(false);return;}cover_image_url=s.storage.from("event-covers").getPublicUrl(path).data.publicUrl;}
  const values={title:title.trim(),description:description.trim(),category,venue:venue.trim(),starts_at:new Date(starts).toISOString(),ends_at:new Date(ends).toISOString(),capacity:Number(capacity)||null,cover_image_url};
  let error;
  if(editing){({error}=await s.from("events").update({...values,updated_at:new Date().toISOString()}).eq("id",editing.id).eq("provider_application_id",providerId));}
  else{
   const slug=title.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString(36);
   ({error}=await s.from("events").insert({...values,slug,campus_id:(await s.from("provider_applications").select("campus_id").eq("id",providerId).single()).data?.campus_id,provider_application_id:providerId,status:"draft"}));
  }
  if(error)setMessage(error.message);else{setMessage(editing?"Event updated.":"Event saved as draft and submitted for admin review.");clearForm();}
  await load();
 }
 async function requestPublish(id:string){const s=getSupabase();if(!s)return;setBusy(true);const {error}=await s.from("events").update({status:"pending",updated_at:new Date().toISOString()}).eq("id",id).eq("provider_application_id",providerId);setMessage(error?.message??"Event submitted for admin approval.");await load();}
 async function checkIn(id:string){const s=getSupabase();if(!s)return;setBusy(true);const {error}=await s.from("registrations").update({status:"checked_in",checked_in_at:new Date().toISOString()}).eq("id",id);setMessage(error?.message??"Pass checked in.");await load();}
 function exportTickets(){
  const rows=[["Ticket code","Student name","Student email","Event","Status","Registered at","Checked in at"],...filteredTickets.map(t=>[t.ticket_code,t.profile?.full_name??"",t.profile?.email??"",events.find(e=>e.id===t.event_id)?.title??"",t.status,t.registered_at,t.checked_in_at??""])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="vitora-attendee-passes.csv";a.click();URL.revokeObjectURL(url);
 }
 const filteredEvents=events.filter(e=>(eventFilter==="all"||e.status===eventFilter)&&[e.title,e.venue,e.category].some(v=>v?.toLowerCase().includes(search.toLowerCase())));
 const filteredTickets=tickets.filter(t=>(ticketFilter==="all"||t.status===ticketFilter)&&[t.ticket_code,t.profile?.full_name??"",t.profile?.email??"",events.find(e=>e.id===t.event_id)?.title??""].some(v=>v.toLowerCase().includes(search.toLowerCase())));
 const confirmed=tickets.filter(t=>t.status==="confirmed").length;const checked=tickets.filter(t=>t.status==="checked_in").length;
 const fmt=(v:string)=>new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"});
 async function signOut(){await getSupabase()?.auth.signOut();router.replace("/login");}
 return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 80% 0%,#322331,transparent 34%),#081321",color:"#f6f2eb",padding:"26px clamp(15px,4vw,55px) 60px",fontFamily:"Arial,sans-serif"}}>
  <header style={{maxWidth:1320,margin:"0 auto 34px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}><a href="/" style={{fontSize:22,fontWeight:900,letterSpacing:2}}>V<span style={{color:"#f2a06b"}}>.</span> VITORA <small style={{display:"block",fontSize:9,letterSpacing:2,color:"#9aa8ba",fontWeight:400}}>ORGANISER STUDIO</small></a><div style={{...subtle,display:"flex",alignItems:"center",gap:14}}>{email}<button style={{...action,background:"#26364b",color:"#fff"}} onClick={signOut}>Sign out</button></div></header>
  <div style={{maxWidth:1320,margin:"0 auto"}}><div style={{...subtle,letterSpacing:2,fontSize:10}}>ORGANISER WORKSPACE / {orgName.toUpperCase()}</div><h1 style={{fontSize:"clamp(34px,5vw,55px)",letterSpacing:-2,margin:"12px 0 7px"}}>Make it <span style={{color:"#f2a06b"}}>happen.</span></h1><p style={subtle}>Create campus events, manage registrations and handle entry passes.</p>
   <nav style={{display:"flex",gap:8,flexWrap:"wrap",margin:"26px 0",borderBottom:"1px solid #29384b",paddingBottom:14}}>{(["overview","events","passes"] as const).map(x=><button key={x} onClick={()=>setTab(x)} style={{...action,background:tab===x?"#f2a06b":"#17263a",color:tab===x?"#171923":"#e1e6ed"}}>{x==="passes"?"Registrations & passes":x[0].toUpperCase()+x.slice(1)}</button>)}</nav>
   {message&&<div role="status" style={{...panel,marginBottom:18,padding:13,color:"#c7d8e8"}}>{message}</div>}
   {tab==="overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:13,marginBottom:20}}>{[["My events",events.length],["Published",events.filter(e=>e.status==="approved").length],["Awaiting review",events.filter(e=>["draft","pending"].includes(e.status)).length],["Confirmed passes",confirmed],["Checked in",checked]].map(([k,v])=><div key={String(k)} style={panel}><div style={subtle}>{k}</div><strong style={{display:"block",fontSize:32,marginTop:10}}>{v}</strong></div>)}</div><div style={{...panel,display:"flex",justifyContent:"space-between",alignItems:"center",gap:20,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 7px"}}>Ready to host something?</h2><p style={subtle}>Add your event details and send it to the VITORA admin team for approval.</p></div><button style={action} onClick={()=>{clearForm();setShowForm(true);setTab("events");}}>＋ Create event</button></div></>}
   {tab==="events"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px"}}>Your events</h2><p style={subtle}>Edit your event information and submit drafts for publication approval.</p></div><button style={action} onClick={()=>{clearForm();setShowForm(true);}}>＋ New event</button></div>
    {showForm&&<form onSubmit={saveEvent} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,background:"#0a1422",padding:18,borderRadius:12,marginTop:20}}><h3 style={{gridColumn:"1/-1",margin:0}}>{editing?"Edit event":"Create event"}</h3><label style={subtle}>Event title<input required style={field} value={title} onChange={e=>setTitle(e.target.value)}/></label><label style={subtle}>Category<select style={field} value={category} onChange={e=>setCategory(e.target.value)}>{["Cultural","Technology","Music","Dance","Sports","Workshop","Entertainment","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label style={subtle}>Venue<input required style={field} value={venue} onChange={e=>setVenue(e.target.value)}/></label><label style={subtle}>Capacity<input type="number" min="1" style={field} value={capacity} onChange={e=>setCapacity(e.target.value)}/></label><label style={subtle}>Starts at<input required type="datetime-local" style={field} value={starts} onChange={e=>setStarts(e.target.value)}/></label><label style={subtle}>Ends at<input required type="datetime-local" style={field} value={ends} onChange={e=>setEnds(e.target.value)}/></label><label style={subtle}>Event poster (JPG, PNG or WebP)<input type="file" accept="image/jpeg,image/png,image/webp" style={field} onChange={e=>setCoverFile(e.target.files?.[0]??null)}/></label><label style={{...subtle,gridColumn:"1/-1"}}>Description<textarea style={{...field,minHeight:100}} value={description} onChange={e=>setDescription(e.target.value)}/></label><div style={{gridColumn:"1/-1",display:"flex",gap:8}}><button disabled={busy} style={action}>{busy?"Saving…":editing?"Save changes":"Save draft"}</button><button type="button" style={{...action,background:"#29384b",color:"#fff"}} onClick={clearForm}>Close</button></div></form>}
    <div style={{display:"flex",gap:10,marginTop:18,flexWrap:"wrap"}}><input placeholder="Search events…" style={{...field,maxWidth:300,margin:0}} value={search} onChange={e=>setSearch(e.target.value)}/><select style={{...field,maxWidth:190,margin:0}} value={eventFilter} onChange={e=>setEventFilter(e.target.value)}><option value="all">All statuses</option>{["draft","pending","approved","rejected","cancelled","completed"].map(x=><option key={x}>{x}</option>)}</select></div>
    <div style={{display:"grid",gap:10,marginTop:16}}>{filteredEvents.map(e=><div key={e.id} style={{background:"#0b1625",border:"1px solid #29394d",borderRadius:12,padding:16,display:"flex",justifyContent:"space-between",alignItems:"center",gap:15,flexWrap:"wrap"}}><div><strong>{e.title}</strong><div style={subtle}>{e.category} · {e.venue} · {fmt(e.starts_at)}</div><small style={{color:e.status==="approved"?"#9bd7ad":"#f0bd84"}}>{e.status.toUpperCase()}</small></div><div style={{display:"flex",gap:7,flexWrap:"wrap"}}><button style={{...action,background:"#29384b",color:"#fff"}} onClick={()=>editEvent(e)}>Edit</button>{["draft","rejected"].includes(e.status)&&<button style={action} onClick={()=>requestPublish(e.id)}>Submit for approval</button>}</div></div>)}{!filteredEvents.length&&<p style={subtle}>No events match this filter.</p>}</div>
   </section>}
   {tab==="passes"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px"}}>Registrations & entry passes</h2><p style={subtle}>Each confirmed registration receives a unique VITORA ticket code.</p></div><button style={action} onClick={exportTickets}>Export attendee CSV</button></div><div style={{display:"flex",gap:10,marginTop:18,flexWrap:"wrap"}}><input style={{...field,maxWidth:300,margin:0}} placeholder="Search ticket, student or event…" value={search} onChange={e=>setSearch(e.target.value)}/><select style={{...field,maxWidth:180,margin:0}} value={ticketFilter} onChange={e=>setTicketFilter(e.target.value)}><option value="all">All pass statuses</option><option value="confirmed">Confirmed</option><option value="checked_in">Checked in</option><option value="cancelled">Cancelled</option></select></div><div style={{overflowX:"auto",marginTop:16}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:780,textAlign:"left"}}><thead><tr>{["Ticket code","Student","Event","Registered","Status","Check-in"].map(x=><th key={x} style={{padding:11,color:"#9aa8ba",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{filteredTickets.map(t=><tr key={t.id} style={{borderTop:"1px solid #29384b"}}><td style={{padding:11,fontFamily:"monospace"}}>{t.ticket_code}</td><td style={{padding:11}}>{t.profile?.full_name||t.profile?.email||t.user_id}</td><td style={{padding:11}}>{events.find(e=>e.id===t.event_id)?.title??"Event"}</td><td style={{padding:11,...subtle}}>{fmt(t.registered_at)}</td><td style={{padding:11}}>{t.status}</td><td style={{padding:11}}>{t.status==="confirmed"?<button style={action} onClick={()=>checkIn(t.id)}>Mark present</button>:t.checked_in_at?fmt(t.checked_in_at):"—"}</td></tr>)}</tbody></table>{!filteredTickets.length&&<p style={subtle}>No registrations found.</p>}</div></section>}
   <footer style={{...subtle,display:"flex",justifyContent:"space-between",marginTop:20}}><span>{ready?"Live data from VITORA":"Loading organiser data…"}</span><button style={{...action,background:"#29384b",color:"#fff"}} disabled={busy} onClick={load}>{busy?"Refreshing…":"↻ Refresh"}</button></footer>
  </div>
 </main>;
}
