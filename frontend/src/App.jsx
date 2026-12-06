import { useEffect, useState } from 'react';
import { api, authHeader } from './lib/api';
import DisplayView from './components/DisplayView';
import AdminView from './components/AdminView';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldAlert, Monitor, LayoutDashboard, LogIn, LogOut, X } from 'lucide-react';


export default function App(){
  const [tab,setTab]=useState('display'); const [token,setToken]=useState(()=>sessionStorage.getItem('notice_token')||'');
  const [user,setUser]=useState(null); const [loginOpen,setLoginOpen]=useState(false); const [login,setLogin]=useState({email:'',password:''}); const [loginError,setLoginError]=useState('');
  const logout=()=>{sessionStorage.removeItem('notice_token');setToken('');setUser(null);setTab('display');};
  useEffect(()=>{if(!token)return;api.get('/auth/me',{headers:authHeader(token)}).then(r=>setUser(r.data)).catch(logout);},[token]);
  const doLogin=async e=>{e.preventDefault();setLoginError('');try{const {data}=await api.post('/auth/login',login);sessionStorage.setItem('notice_token',data.token);setToken(data.token);setUser(data.user);setLoginOpen(false);setLogin({email:'',password:''});setTab('admin');}catch(err){setLoginError(err.response?.data?.message||'Unable to sign in.');}};
  return <div className="min-h-screen bg-slate-950 text-white">
    <nav className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur md:px-6">
      <span className="text-xs font-bold tracking-wide text-slate-300">SMART DIGITAL NOTICE BOARD SYSTEM</span>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={()=>setTab('display')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${tab==='display'?'bg-blue-600':'bg-slate-800 text-slate-300 hover:text-white'}`}><Monitor size={16}/> Display Screen</button>
        {user ? <><button onClick={()=>setTab('admin')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${tab==='admin'?'bg-blue-600':'bg-slate-800 text-slate-300'}`}><LayoutDashboard size={16}/> Admin Console</button><span className="hidden text-xs text-slate-400 sm:inline">{user.name} · {user.role}</span><button onClick={logout} title="Sign out" className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"><LogOut size={16}/></button></> : <button onClick={()=>setLoginOpen(true)} className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold hover:bg-slate-700"><LogIn size={16}/> Staff Login</button>}
      </div>
    </nav>
    {tab==='display'?<DisplayView/>:user?<AdminView token={token} user={user}/>:<div className="mx-auto max-w-xl p-8 text-center"><ShieldAlert className="mx-auto mb-3 text-blue-400" size={42}/><h2 className="text-xl font-bold">Staff authentication required</h2><p className="mt-2 text-sm text-slate-400">Sign in with an authorized Admin or Faculty account to manage notices.</p><button onClick={()=>setLoginOpen(true)} className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold">Staff Login</button></div>}
    <AnimatePresence>{loginOpen&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"><motion.form onSubmit={doLogin} initial={{scale:.96,y:10}} animate={{scale:1,y:0}} className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">Staff Login</h2><p className="mt-1 text-xs text-slate-400">Authorized Admin / Faculty access</p></div><button type="button" onClick={()=>setLoginOpen(false)} className="text-slate-400"><X/></button></div><label className="mb-1 block text-xs text-slate-300">Email</label><input required type="email" autoComplete="username" value={login.email} onChange={e=>setLogin({...login,email:e.target.value})} className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm"/><label className="mb-1 block text-xs text-slate-300">Password</label><input required type="password" autoComplete="current-password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm"/>{loginError&&<p className="mt-3 text-sm text-red-400">{loginError}</p>}<button className="mt-5 w-full rounded-lg bg-blue-600 py-3 text-sm font-bold hover:bg-blue-500">Sign In</button></motion.form></motion.div>}</AnimatePresence>
  </div>;
}
