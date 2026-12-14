(() => {
  'use strict';
  const PROTOCOL = 'eb2-hand-audit-v1';
  const hex32 = /^[a-f0-9]{64}$/;
  const supported = () => Boolean(globalThis.crypto?.subtle && globalThis.crypto.getRandomValues);
  const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
  const digest = async (room, seat, round, turn, cards, nonce) => hex(new Uint8Array(
    await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(
      JSON.stringify([PROTOCOL, room, seat, round, turn, cards, nonce])
    ))
  ));
  const keyOf = (r,t) => r + ':' + t;
  const equalCards = (a,b) => a.length === b.length && a.every((card,i) => card === b[i]);

  function make({room,seat,handSize,maxTurns,roundsPerGame,validCard,send,onChange,waitMs=8000}) {
    const group = r => Math.floor((r-1)/roundsPerGame);
    const validRound = r => Number.isSafeInteger(r) && r>=1;
    const validTurn = t => Number.isInteger(t) && t>=0 && t<=maxTurns;
    const handOK = cards => Array.isArray(cards) && cards.length===handSize && cards.every(validCard);
    const validKey = (r,t,g) => validRound(r) && validTurn(t) && group(r)===g;
    const games = new Map();
    let currentRound=0,closed=false;
    function state(which) {
      if (!games.has(which)) games.set(which,{
        own:new Map(), peer:new Map(), publicSlots:new Map(), expected:new Set(),
        ownReady:false, peerReady:false, sent:false, mismatch:false, timer:null, status:'idle',
        latest:new Map()
      });
      return games.get(which);
    }
    function setStatus(b,status) {
      if (b.status===status) return;
      b.status=status;
      if (status!=='waiting') clearTimeout(b.timer);
      onChange();
    }
    function fault(b) {
      b.mismatch=true;
      if (b.ownReady) setStatus(b,'mismatch');
    }
    function maybeReveal(b,g) {
      if (closed || !b.ownReady || !b.peerReady || b.sent || b.mismatch ||
          b.status!=='waiting') return;
      // No secret material is sent until each peer has announced match completion.
      b.sent=true;
      send({type:'hand-audit-reveal',match:g,entries:[...b.own.values()].map(
        ({round,turn,cards,nonce})=>({round,turn,cards,nonce}))});
    }
    async function observe(view,authoritativeOther=null) {
      const r=view?.round,t=view?.turns?.you,u=view?.turns?.cpu;
      if (closed || !validRound(r) || r<currentRound || r>currentRound+1 ||
          !validTurn(t) || !validTurn(u) || !handOK(view.hand)) return;
      currentRound=r;
      const g=group(r);
      for (const [old,b] of games) if (old<g) {clearTimeout(b.timer);games.delete(old);}
      const b=state(g),ownKey=keyOf(r,t),peerKey=keyOf(r,u), prior=b.latest.get(r);
      if (prior&&(t<prior[0]||u<prior[1])) {fault(b);return;}
      b.latest.set(r,[t,u]);
      for (let i=0;i<=u;i++) b.expected.add(keyOf(r,i));
      const slots=b.publicSlots.get(peerKey)??Array(handSize).fill(null);
      const disclosed=handOK(authoritativeOther)?authoritativeOther:view.opponent;
      if (Array.isArray(disclosed)&&disclosed.length===handSize) {
        for (let i=0;i<handSize;i++) {
          if (disclosed[i]==null||!validCard(disclosed[i])) continue;
          if (slots[i]!=null&&slots[i]!==disclosed[i]) fault(b);
          slots[i]=disclosed[i];
        }
      }
      b.publicSlots.set(peerKey,slots);
      // A host commitment must precede the corresponding view on the ordered channel.
      if (seat===1&&!b.peer.has(peerKey)) fault(b);
      if (b.own.has(ownKey)) {
        if (!equalCards(b.own.get(ownKey).cards,view.hand)) fault(b);
        return;
      }
      if (b.ownReady) {fault(b);return;}
      const cards=view.hand.slice(),nonce=hex(globalThis.crypto.getRandomValues(new Uint8Array(32)));
      const hash=await digest(room,seat,r,t,cards,nonce);
      if (closed) return;
      b.own.set(ownKey,{round:r,turn:t,cards,nonce});
      send({type:'hand-audit-commit',match:g,round:r,turn:t,hash});
    }
    function finish(view) {
      if (closed || view?.phase!=='result' || !validRound(view.round) ||
          view.round!==currentRound || view.round%roundsPerGame!==0 ||
          view.rounds?.length!==roundsPerGame) return;
      const g=group(view.round),b=state(g);
      if (b.ownReady) return;
      b.ownReady=true;
      if (b.mismatch) {setStatus(b,'mismatch');return;}
      // Missing rounds or snapshots cannot be passed off as a successful check.
      for (let r=view.round-roundsPerGame+1;r<=view.round;r++) {
        if (!b.latest.has(r)) {setStatus(b,'incomplete');return;}
        for (let i=0;i<=b.latest.get(r)[0];i++) {
          if (!b.own.has(keyOf(r,i))) {setStatus(b,'incomplete');return;}
        }
      }
      setStatus(b,'waiting');
      b.timer=setTimeout(()=>{if (b.status==='waiting')setStatus(b,'incomplete');},waitMs);
      send({type:'hand-audit-ready',match:g});
      maybeReveal(b,g);
    }
    async function receive(m) {
      if (closed || !m || !Number.isInteger(m.match) || m.match<0) return;
      const active=group(Math.max(1,currentRound));
      if (m.match!==active && !(m.type==='hand-audit-commit' && validRound(m.round) &&
            m.round===currentRound+1 && m.match===group(m.round))) return;
      const g=m.match,b=state(g);
      if (m.type==='hand-audit-commit') {
        if (!validKey(m.round,m.turn,g)||m.round>currentRound+1||typeof m.hash!=='string'||!hex32.test(m.hash)) {
          fault(b);return;
        }
        const key=keyOf(m.round,m.turn),have=b.peer.get(key);
        if (have!==undefined) {if (have!==m.hash)fault(b);return;}
        if (b.peerReady || b.ownReady&&b.status!=='waiting') {fault(b);return;}
        b.peer.set(key,m.hash);
      } else if (m.type==='hand-audit-ready') {
        if (!currentRound || currentRound%roundsPerGame!==0 || !b.ownReady) {fault(b);return;}
        b.peerReady=true;
        maybeReveal(b,g);
      } else if (m.type==='hand-audit-reveal') {
        if (!b.ownReady || !b.peerReady) {fault(b);return;}
        if (b.status!=='waiting') return;
        if (!Array.isArray(m.entries)||m.entries.length>roundsPerGame*(maxTurns+1)) {fault(b);return;}
        const rows=new Map();
        for (const row of m.entries) {
          if (!row||!validKey(row.round,row.turn,g)||!handOK(row.cards)||
              typeof row.nonce!=='string'||!hex32.test(row.nonce)) {fault(b);return;}
          const key=keyOf(row.round,row.turn);
          if (rows.has(key)||!b.expected.has(key)) {fault(b);return;}
          rows.set(key,row);
        }
        if (rows.size!==b.expected.size||b.peer.size!==b.expected.size||
            [...b.expected].some(key=>!rows.has(key)||!b.peer.has(key))) {setStatus(b,'incomplete');return;}
        const checks=await Promise.all([...rows].map(async ([key,r])=>
          (b.publicSlots.get(key)??[]).every((card,i)=>card==null||r.cards[i]===card) &&
          await digest(room,1-seat,r.round,r.turn,r.cards,r.nonce)===b.peer.get(key)
        ));
        if (!closed&&b.status==='waiting') setStatus(b,checks.every(Boolean)?'verified':'mismatch');
      }
    }
    function status(round) {
      return validRound(round)?games.get(group(round))?.status??'idle':'idle';
    }
    function close() {closed=true;for (const b of games.values())clearTimeout(b.timer);games.clear();}
    function requireCommit(round,turn) {
      const b=state(group(round));
      if (b.peer.has(keyOf(round,turn))) return true;
      fault(b);return false;
    }
    return {observe,finish,receive,status,requireCommit,close};
  }
  globalThis.ElementBattleHandAudit={supported,make};
})();
