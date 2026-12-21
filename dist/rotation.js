// Calendar days are viewer-local. Use civil day numbers so DST never skips a pair.
const dayMs=86400000;
const start=Date.UTC(2026,11,21)/dayMs;
const original=[16,15, 1,9, 17,27, 6,3, 13,14, 18,19, 26,25,
                0,2, 5,12, 21,22, 4,10, 24,23, 20,11, 7,8];
const at=(list,n)=>list[((n%list.length)+list.length)%list.length];

function round(day,ids,debuts=[],features=new Map()){
  const left=ids.filter((_,i)=>i%2===0);
  const right=ids.filter((_,i)=>i%2===1);
  const links=ids.map(id=>features.get(id));
  return {day,debuts,features,length:left.length,
    episode(n){return links[2*(n-day)]??links[2*(n-day)+1]},
    pair(n){
      const i=n-day;
      const shift=left.length===right.length?Math.floor(i/left.length):0;
      return [at(left,i),at(right,i+shift)];
    }
  };
}

// Each update changes only its own date and later. Keep the order of the
// regulars already in line, including a partner skipped at a round boundary.
export function makeRotation(episodes){
  const history=[round(start,original)];
  const batches=new Map();
  for(const episode of episodes){
    const day=Date.parse(episode.homeDate)/dayMs;
    if(!batches.has(day))batches.set(day,[]);
    batches.get(day).unshift(episode);
  }
  for(const [day,batch] of batches){
    const last=history.at(-1);
    const yesterday=last.pair(day-1);
    const upcoming=Array.from({length:2*last.length},(_,i)=>last.pair(day+i)).flat();
    const added=batch.flatMap(r=>r.cards.filter(c=>c.sect!=='特別').map(c=>c.id));
    const eligible=new Set([...added,...upcoming]);

    // Give the newest episode the first spot. Save a spot for as-yet unseen
    // newcomers if the next episode arrives before their turn.
    const waiting=last.debuts.slice(2*(day-last.day));
    const debuts=[...added.slice(0,1),...waiting,...added.slice(1)];
    const features=new Map(waiting.map(id=>[id,last.features.get(id)]));
    for(const r of batch)for(const card of r.cards){
      if(eligible.has(card.id))features.set(card.id,r.ep);
    }
    // Use up to three days for the featured cast. All debuts get a turn,
    // even when there are more than six of them.
    for(const r of batch){
      for(const id of [r.featured,...r.clips.flatMap(c=>c.cast)]){
        if(features.size>=6)break;
        if(eligible.has(id)&&!features.has(id))features.set(id,r.ep);
      }
    }
    if(!added.length&&!batch.some(r=>r.clips.some(c=>c.cast.some(id=>eligible.has(id)))))continue;
    const order=[...new Set([...debuts,...features.keys(),...upcoming])];
    const today=order.filter(id=>!yesterday.includes(id)).slice(0,2);
    const ids=[...today,...order.filter(id=>!today.includes(id))];
    history.push(round(day,ids,debuts,features));
  }

  return date=>{
    const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/dayMs;
    const active=history.findLast(r=>r.day<=day)??history[0];
    return {ids:active.pair(day),episode:active.episode(day)};
  };
}
