import "../../access.css";
import Link from "next/link";

export default function AdminLogin() {
  return <main className="access-shell"><div className="access-card">
    <Link href="/" className="access-back">← VITORA</Link>
    <div className="access-kicker">RESTRICTED ACCESS</div><h1>Admin <span>portal.</span></h1>
    <p>Admin accounts are provisioned by the VITORA owner. Public admin registration is disabled. Only explicitly authorised administrators will be able to sign in.</p>
    <div className="access-message">Admin sign-in is not enabled until the administrator allowlist and database role policies are configured.</div>
    <div className="access-links"><Link href="/student">Student sign in</Link><Link href="/organizer/register">Organiser registration</Link></div>
  </div></main>;
}