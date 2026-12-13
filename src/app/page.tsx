'use client';

import { useEffect, useState } from 'react';

type Tab = 'home' | 'play' | 'rank' | 'profile';
type Player = {
  telegramId: number;
  username: string | null;
  displayName: string;
  gameNick: string | null;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  elo5v5: number;
  elo2v2: number;
};
type Leader = { telegramId:number; displayName:string; gameNick:string|null; elo5v5:number; elo2v2:number };
declare global {
  interface Window {
    Telegram?: { WebApp?: {
      ready: () => void;
      expand: () => void;
      initData: string;
      initDataUnsafe?: { user?: { id:number; first_name:string; username?:string } };
    } };
  }
}

export default function Home() {
  const [tab,setTab] = useState<Tab>('home');
  const [mode,setMode] = useState<'5v5'|'2v2'>('5v5');
  const [nick,setNick] = useState('');
  const [notice,setNotice] = useState('');
  const [user,setUser] = useState('PLAYER');
  const [initData,setInitData] = useState('');
  const [player,setPlayer] = useState<Player|null>(null);
  const [leaders,setLeaders] = useState<Leader[]>([]);
  const [loading,setLoading] = useState(true);

  async function api(path:string, options:RequestInit = {}) {
    return fetch(path, {
      ...options,
      headers: { 'Content-Type':'application/json', 'x-telegram-init-data':initData, ...(options.headers || {}) },
    });
  }

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();
    const data = tg?.initData || '';
    setInitData(data);
    const u = tg?.initDataUnsafe?.user;
    if (u) setUser(u.username || u.first_name);
    fetch('/api/leaderboard').then(r=>r.json()).then(d=>setLeaders(d.players || [])).catch(()=>{});
    if (data) {
      fetch('/api/me',{headers:{'x-telegram-init-data':data}})
        .then(async r=>r.ok ? r.json() : null)
        .then(d=>{ if(d?.player){setPlayer(d.player);setNick(d.player.gameNick || '');} })
        .catch(()=>{})
        .finally(()=>setLoading(false));
    } else setLoading(false);
  },[]);

  async function verify() {
    if (!initData) { setNotice('Открой FACE-OFF через Telegram-бота, чтобы привязать аккаунт.'); return; }
    if (nick.trim().length < 2) { setNotice('Введите игровой ник (минимум 2 символа).'); return; }
    try {
      const response = await api('/api/me',{method:'POST',body:JSON.stringify({gameNick:nick})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось отправить заявку.');
      setPlayer(data.player);
      setNotice(data.message);
    } catch(e) { setNotice(e instanceof Error ? e.message : 'Ошибка запроса.'); }
  }

  async function queue() {
    if (!initData) { setNotice('Открой Mini App через Telegram-бота.'); return; }
    try {
      const response = await api('/api/queue',{method:'POST',body:JSON.stringify({mode})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось войти в очередь.');
      setNotice(data.message + ' Сейчас в очереди: ' + data.waiting);
    } catch(e) { setNotice(e instanceof Error ? e.message : 'Ошибка очереди.'); }
  }

  const statusLabel = player?.verificationStatus === 'verified' ? 'VERIFIED' : player?.verificationStatus === 'pending' ? 'PENDING REVIEW' : 'UNVERIFIED';
  const elo = mode === '5v5' ? (player?.elo5v5 ?? 1000) : (player?.elo2v2 ?? 1000);

  return <main className="shell">
    <header className="top"><div className="brand"><span className="mark">F</span><div><b>FACE-OFF</b><small>STANDOFF 2 COMPETITIVE</small></div></div><div className="online"><i/> LIVE</div></header>
    <section className="hero"><div className="eyebrow">YOUR COMPETITIVE ARENA</div><h1>PLAY TO<br/><em>DOMINATE.</em></h1><p>Твоя игра. Твой рейтинг. Твоя лига.</p><div className="heroLine"/></section>
    <section className="welcome"><div><small>{loading ? 'LOADING PROFILE' : 'WELCOME'}</small><h2>{user}</h2></div><div className="verified">{statusLabel}</div></section>

    {tab === 'home' && <>
      <section className="stats">
        <div className="stat"><small>{mode} ELO</small><strong>{elo.toLocaleString()}</strong><span>Стартовый рейтинг</span></div>
        <div className="stat"><small>DIVISION</small><strong className="gold">{elo >= 2500 ? 'ELITE' : elo >= 1800 ? 'GOLD' : 'ROOKIE'}</strong><span>Текущий уровень</span></div>
        <div className="stat"><small>STATUS</small><strong>{player?.verificationStatus === 'verified' ? 'OK' : '—'}</strong><span>Верификация</span></div>
      </section>
      <section className="panel"><div className="sectionHead"><div><small>QUICK PLAY</small><h3>Find a match</h3></div><span className="liveTag">RANKED</span></div><div className="modeSwitch"><button className={mode==='5v5'?'selected':''} onClick={()=>setMode('5v5')}>5 <small>VS</small> 5</button><button className={mode==='2v2'?'selected':''} onClick={()=>setMode('2v2')}>2 <small>VS</small> 2</button></div><button className="primary" onClick={queue}>JOIN QUEUE <b>↗</b></button></section>
      <section className="panel"><div className="sectionHead"><div><small>PLAYER IDENTITY</small><h3>Verify your account</h3></div><span className="shield">◇</span></div><p className="muted">Укажи игровой ник Standoff 2. Заявка сохранится в системе и будет ждать проверки модератором.</p><input value={nick} onChange={e=>setNick(e.target.value)} placeholder="Твой ник в Standoff 2" maxLength={32}/><button className="secondary" onClick={verify}>SEND VERIFICATION REQUEST</button></section>
      <section className="panel"><div className="sectionHead"><div><small>TOP PLAYERS</small><h3>Leaderboard</h3></div><button className="textBtn" onClick={()=>setTab('rank')}>VIEW ALL ↗</button></div>{leaders.length ? leaders.slice(0,3).map((p,i)=><div className="player" key={(p.gameNick || p.displayName) + '-' + i}><span className="place">0{i+1}</span><div className="avatar">{(p.gameNick || p.displayName || '?')[0]}</div><div className="playerName"><b>{p.gameNick || p.displayName}</b><small>VERIFIED PLAYER</small></div><strong>{p.elo5v5.toLocaleString()}</strong></div>) : <p className="muted">Пока нет подтверждённых игроков. Будь первым.</p>}</section>
    </>}

    {tab === 'play' && <section className="panel"><small>RANKED QUEUE</small><h3>Choose your mode</h3><div className="modeSwitch"><button className={mode==='5v5'?'selected':''} onClick={()=>setMode('5v5')}>5 VS 5</button><button className={mode==='2v2'?'selected':''} onClick={()=>setMode('2v2')}>2 VS 2</button></div><p className="muted">Очередь принимает только игроков с подтверждённым игровым ником. После подбора капитан создаёт комнату в Standoff 2.</p><button className="primary" onClick={queue}>JOIN QUEUE ↗</button></section>}

    {tab === 'rank' && <section className="panel"><small>GLOBAL RANKING · 5V5</small><h3>Leaderboard</h3>{leaders.length ? leaders.map((p,i)=><div className="player" key={p.telegramId}><span className="place">#{i+1}</span><div className="avatar">{(p.gameNick || p.displayName || '?')[0]}</div><div className="playerName"><b>{p.gameNick || p.displayName}</b><small>5V5 · {p.elo2v2} ELO IN 2V2</small></div><strong>{p.elo5v5.toLocaleString()}</strong></div>) : <p className="muted">Рейтинг появится после регистрации и проверки первых игроков.</p>}</section>}

    {tab === 'profile' && <section className="panel"><small>PLAYER PROFILE</small><h3>{player?.gameNick || user}</h3><p className="muted">{player ? 'Профиль сохранён в защищённом хранилище FACE-OFF.' : 'Открой Mini App из Telegram и отправь игровой ник для создания профиля.'}</p><div className="profileGrid"><div><small>5V5 ELO</small><b>{player?.elo5v5 ?? 1000}</b></div><div><small>2V2 ELO</small><b>{player?.elo2v2 ?? 1000}</b></div><div><small>GAME NICK</small><b>{player?.gameNick || '—'}</b></div><div><small>STATUS</small><b>{statusLabel}</b></div></div></section>}

    {notice && <div className="notice" onClick={()=>setNotice('')}>{notice} <b>×</b></div>}
    <nav className="nav">{([['home','⌂','HOME'],['play','⚔','PLAY'],['rank','♜','RANK'],['profile','◉','PROFILE']] as [Tab,string,string][]).map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>{setTab(id);setNotice('')}}><span>{icon}</span>{label}</button>)}</nav>
  </main>;
}
