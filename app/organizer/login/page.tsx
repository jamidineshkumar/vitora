"use client";
import {useEffect} from "react";
import {useRouter} from "next/navigation";
export default function PortalRedirect(){const router=useRouter();useEffect(()=>{router.replace("/login");},[router]);return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#091321",color:"#f5f1e9"}}>Opening VITORA sign in…</main>;}