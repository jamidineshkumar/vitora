"use client";

import "../../access.css";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {getSupabase} from "@/lib/supabase";

type Tab="overview"|"events"|"organisers"|"registrations"|"announcements"|"support"|"audit";
type EventRow={id:string;title:string;description:string;category:string;venue:string;starts_at:string;ends_at:string;capacity:number|null;status:string;created_at:string;provider_application_id:string|null};
type Application={id:string;organization_name:string;contact_email:string;description:string;status:string;created_at:string;applicant_id:string};
type Audit={id:number;actor_id:string|null;action:string;entity_type:string;entity_id:string|null;details:any;created_at:string};
type Announcement={id:string;event_id:string;title:string;body:string;published:boolean;created_at:string};
type SupportTicket={id:string;requester_name:string;requester_email:string;category:string;subject:string;message:string;status:string;admin_reply:string|null;created_at:string};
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
 const [registrations,setRegistrations]=useState<Registration[]>([]);const [tickets,setTickets]=useState<SupportTicket[]>([]);const [ticketReplies,setTicketReplies]=useState<Record<string,string>>({});const [ticketFilter,setTicketFilter]=useState("open");const [audit,setAudit]=useState<Audit[]>([]);const [announcements,setAnnouncements]=useState<Announcement[]>([]);const [announcementEvent,setAnnouncementEvent]=useState("");const [announcementTitle,setAnnouncementTitle]=useState("");const [announcementBody,setAnnouncementBody]=useState("");const [passCode,setPassCode]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("Checking administrator access…");
 const [loaded,setLoaded]=useState(false);
 const [showCreate,setShowCreate]=useState(false);const [editingEvent,setEditingEvent]=useState<EventRow|null>(null);const [eventSearch,setEventSearch]=useState("");const [eventStatusFilter,setEventStatusFilter]=useState("all");
 const [title,setTitle]=useState("");const [category,setCategory]=useState("Campus");const [venue,setVenue]=useState("");const [description,setDescription]=useState("");const [starts,setStarts]=useState("");const [ends,setEnds]=useState("");const [capacity,setCapacity]=useState("100");
 const router=useRouter();

 const load=useCallback(async()=>{
   const s=getSupabase();if(!s)return;
   setBusy(true);
   const [ev,apps,regs,logs,news,ticketRows]=await Promise.all([
     s.from("events").select("id,title,description,category,venue,starts_at,ends_at,capacity,status,created_at,provider_application_id").order("created_at",{ascending:false}).limit(200),
     s.from("provider_applications").select("id,organization_name,contact_email,description,status,created_at,applicant_id").order("created_at",{ascending:false}).limit(200),
     s.from("registrations").select("id,ticket_code,status,registered_at,checked_in_at,event_id,user_id,events(title),profiles(full_name,email)").order("registered_at",{ascending:false}).limit(500),
     s.from("audit_logs").select("id,actor_id,action,entity_type,entity_id,details,created_at").order("created_at",{ascending:false}).limit(200),
     s.from("event_announcements").select("id,event_id,title,body,published,created_at").order("created_at",{ascending:false}).limit(200),
     s.from("support_tickets").select("id,requester_name,requester_email,category,subject,message,status,admin_reply,created_at").order("created_at",{ascending:false}).limit(300),
     s.from("support_tickets").select("id,requester_name,requester_email,category,subject,message,status,admin_reply,created_at").order("created_at",{ascending:false}).limit(300)
   ]);
   if(ev.error||apps.error||regs.error){setMessage(ev.error?.message||apps.error?.message||regs.error?.message||"Could not load control-room data.");}
   setEvents((ev.data??[]) as EventRow[]);
   setApplications((apps.data??[]) as Application[]);
   setRegistrations(((regs.data??[]) as any[]).map(x=>({...x,event:Array.isArray(x.events)?x.events[0]:x.events,profile:Array.isArray(x.profiles)?x.profiles[0]:x.profiles})));setAudit((logs.data??[]) as Audit[]);setAnnouncements((news.data??[]) as Announcement[]);setTickets((ticketsResult.data??[]) as SupportTicket[]);\n   setAudit((logs.data??[]) as Audit[]);setAnnouncements((news.data??[]) as Announcement[]);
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
 async function checkInByCode(){
   const code=passCode.trim().toUpperCase();if(!code){setMessage("Enter or scan a ticket code first.");return;}
   const row=registrations.find(r=>r.ticket_code.toUpperCase()===code);
   if(!row){setMessage("No matching pass found.");return;}
   if(row.status!=="confirmed"){setMessage("This pass is already "+row.status+".");return;}
   await checkIn(row.id);setPassCode("");
 }
 async function cancelPass(id:string){
   if(!window.confirm("Cancel this registration and invalidate the pass?"))return;
   const s=getSupabase();if(!s)return;setBusy(true);
   const {error}=await s.from("registrations").update({status:"cancelled"}).eq("id",id);
   setMessage(error?.message??"Pass cancelled.");await load();
 }

 async function saveTicketReply(t:SupportTicket){const reply=(ticketReplies[t.id]??t.admin_reply??"").trim();if(!reply){setMessage("Write a response before saving.");return;}const s=getSupabase();if(!s)return;setBusy(true);const {data:user}=await s.auth.getUser();const {error}=await s.from("support_tickets").update({admin_reply:reply,status:"resolved",replied_at:new Date().toISOString(),replied_by:user.user?.id,updated_at:new Date().toISOString()}).eq("id",t.id);setMessage(error?.message??"Response saved. Open the email draft to send it.");await load();}
 function openTicketEmail(t:SupportTicket){const reply=(ticketReplies[t.id]??t.admin_reply??"").trim();if(!reply){setMessage("Write and save a response first.");return;}const subject=encodeURIComponent("Re: VITORA support — "+t.subject);const body=encodeURIComponent("Hi "+t.requester_name+",\n\n"+reply+"\n\nRegards,\nVITORA Student Support");window.location.href="mailto:"+encodeURIComponent(t.requester_email)+"?subject="+subject+"&body="+body;}
 async function updateTicketStatus(t:SupportTicket,status:string){const s=getSupabase();if(!s)return;const {error}=await s.from("support_tickets").update({status,updated_at:new Date().toISOString()}).eq("id",t.id);setMessage(error?.message??"Support ticket updated.");await load();}
 async function saveAnnouncement(e:React.FormEvent<HTMLFormElement>){
   e.preventDefault();const s=getSupabase();if(!s)return;
   if(!announcementEvent||!announcementTitle.trim()||!announcementBody.trim()){setMessage("Choose an event and enter announcement details.");return;}
   setBusy(true);const {data:user}=await s.auth.getUser();
   const {error}=await s.from("event_announcements").insert({event_id:announcementEvent,author_id:user.user?.id,title:announcementTitle.trim(),body:announcementBody.trim(),published:true});
   setMessage(error?.message??"Announcement published.");if(!error){setAnnouncementTitle("");setAnnouncementBody("");}await load();
 }
 async function toggleAnnouncement(a:Announcement){
   const s=getSupabase();if(!s)return;const {error}=await s.from("event_announcements").update({published:!a.published,updated_at:new Date().toISOString()}).eq("id",a.id);
   setMessage(error?.message??(a.published?"Announcement unpublished.":"Announcement published."));await load();
 }
 async function deleteAnnouncement(id:string){
   if(!window.confirm("Delete this announcement?"))return;const s=getSupabase();if(!s)return;
   const {error}=await s.from("event_announcements").delete().eq("id",id);setMessage(error?.message??"Announcement deleted.");await load();
 }
 function exportRegistrations(){
   const rows=[["Ticket code","Student","Email","Event","Status","Registered at","Checked in at"],...registrations.map(r=>[r.ticket_code,r.profile?.full_name??"",r.profile?.email??"",r.event?.title??"",r.status,r.registered_at,r.checked_in_at??""])];
   const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("
");
   const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="vitora-registrations.csv";a.click();URL.revokeObjectURL(url);
 }

 const pending=applications.filter(a=>a.status==="pending").length;
 const published=events.filter(e=>e.status==="approved").length;
 const checked=registrations.filter(r=>r.status==="checked_in").length;
 const tabs:[Tab,string][]=[["overview","Overview"],["events","Events"],["organisers","Organisers"],["registrations","Registrations & passes"],["announcements","Announcements"],["support","Help desk"],["audit","Audit history"]];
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
   {tab==="registrations"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h2 style={{marginTop:0}}>Registrations & passes</h2><p style={muted}>Validate ticket codes, cancel passes and export attendance records.</p></div><button style={button} onClick={exportRegistrations}>Export CSV</button></div><div style={{display:"flex",gap:8,margin:"14px 0"}}><input style={{...input,maxWidth:320}} placeholder="Enter ticket code to check in" value={passCode} onChange={e=>setPassCode(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")void checkInByCode();}}/><button style={button} onClick={checkInByCode}>Validate & check in</button></div><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:760,textAlign:"left"}}><thead><tr>{["Pass","Student","Event","Registered","Status","Action"].map(x=><th key={x} style={{padding:12,color:"#9aa7b8",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{registrations.map(r=><tr key={r.id} style={{borderTop:"1px solid #293649"}}><td style={{padding:12,fontFamily:"monospace"}}>{r.ticket_code}</td><td style={{padding:12}}>{r.profile?.full_name||r.profile?.email||r.user_id}</td><td style={{padding:12}}>{r.event?.title||r.event_id}</td><td style={{padding:12,...muted}}>{date(r.registered_at)}</td><td style={{padding:12}}>{r.status}</td><td style={{padding:12}}>{r.status==="confirmed"&&<div style={{display:"flex",gap:6}}><button style={button} onClick={()=>checkIn(r.id)}>Check in</button><button style={{...button,background:"#6b3940",color:"#fff"}} onClick={()=>cancelPass(r.id)}>Cancel</button></div>}</td></tr>)}</tbody></table>{!registrations.length&&<p style={muted}>No registrations found.</p>}</div></section>}
   {tab==="announcements"&&<section style={panel}><h2 style={{marginTop:0}}>Event announcements</h2><p style={muted}>Publish updates associated with a specific event. Published notices are visible to visitors.</p><form onSubmit={saveAnnouncement} style={{display:"grid",gap:12,maxWidth:720,margin:"18px 0"}}><label style={muted}>Event<select required style={input} value={announcementEvent} onChange={e=>setAnnouncementEvent(e.target.value)}><option value="">Select event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label><label style={muted}>Title<input required style={input} value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)}/></label><label style={muted}>Message<textarea required style={{...input,minHeight:100}} value={announcementBody} onChange={e=>setAnnouncementBody(e.target.value)}/></label><button style={{...button,justifySelf:"start"}} disabled={busy}>Publish announcement</button></form>{announcements.map(a=><div key={a.id} style={{borderTop:"1px solid #293649",padding:"14px 0"}}><strong>{a.title}</strong><p style={muted}>{a.body}</p><small style={muted}>{events.find(e=>e.id===a.event_id)?.title??"Event"} · {a.published?"Published":"Unpublished"}</small><div style={{display:"flex",gap:8,marginTop:8}}><button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>toggleAnnouncement(a)}>{a.published?"Unpublish":"Publish"}</button><button style={{...button,background:"#6b3940",color:"#fff"}} onClick={()=>deleteAnnouncement(a.id)}>Delete</button></div></div>)}</section>}

   {tab==="support"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:"center"}}><div><h2 style={{margin:"0 0 5px"}}>Student help desk</h2><p style={muted}>Review queries, prepare a response and resolve support requests.</p></div><select style={{...input,maxWidth:190}} value={ticketFilter} onChange={e=>setTicketFilter(e.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option><option value="all">All tickets</option></select></div>{tickets.filter(t=>ticketFilter==="all"||t.status===ticketFilter).map(t=><article key={t.id} style={{borderTop:"1px solid #293649",padding:"18px 0",display:"grid",gap:10}}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{t.subject}</strong><div style={muted}>{t.requester_name} · {t.requester_email} · {t.category}</div></div><span style={{...muted,textTransform:"uppercase"}}>{t.status.replace("_"," ")}</span></div><p style={{margin:0,whiteSpace:"pre-wrap",lineHeight:1.6}}>{t.message}</p><label style={muted}>Admin response<textarea style={{...input,minHeight:100,marginTop:6}} value={ticketReplies[t.id]??t.admin_reply??""} onChange={e=>setTicketReplies(v=>({...v,[t.id]:e.target.value}))} placeholder="Write a reply to the student…"/></label><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button style={button} disabled={busy} onClick={()=>saveTicketReply(t)}>Save response</button><button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>openTicketEmail(t)}>Open email draft</button><button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>updateTicketStatus(t,"in_progress")}>Mark in progress</button><button style={{...button,background:"#34445b",color:"#fff"}} onClick={()=>updateTicketStatus(t,"closed")}>Close ticket</button></div><small style={muted}>Received {date(t.created_at)} · Email opens in your mail app for final sending.</small></article>)}{!tickets.filter(t=>ticketFilter==="all"||t.status===ticketFilter).length&&<p style={muted}>No tickets in this view.</p>}</section>}
   {tab==="audit"&&<section style={panel}><h2 style={{marginTop:0}}>Audit history</h2><p style={muted}>Recent changes to events and organiser applications.</p><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:700,textAlign:"left"}}><thead><tr>{["Time","Actor","Action","Record","Details"].map(x=><th key={x} style={{padding:11,color:"#9aa7b8",fontSize:11}}>{x}</th>)}</tr></thead><tbody>{audit.map(a=><tr key={a.id} style={{borderTop:"1px solid #293649"}}><td style={{padding:11,...muted}}>{date(a.created_at)}</td><td style={{padding:11,...muted}}>{a.actor_id??"System"}</td><td style={{padding:11}}>{a.action}</td><td style={{padding:11}}>{a.entity_type} · {a.entity_id}</td><td style={{padding:11,...muted}}>{a.details?.after?.title??a.details?.after?.organization_name??a.details?.before?.title??"—"}</td></tr>)}</tbody></table>{!audit.length&&<p style={muted}>No audit activity recorded yet.</p>}</div></section>}
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:22,...muted}}><span>{loaded?"Data loaded from VITORA database":"Loading control-room data…"}</span><button onClick={load} disabled={busy} style={{...button,background:"#263449",color:"#fff"}}>{busy?"Refreshing…":"↻ Refresh data"}</button></div>
  </div>
 </main>;
}
