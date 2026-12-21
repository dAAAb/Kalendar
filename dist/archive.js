import {clips,scenesById} from './clips.js';
import {takes,moves} from './volume2.js';
// Early episodes reuse existing posters and clip IDs.
const early={
  overtime:['加班到重生',[0]],brother:['水邊遇師兄',[0,13]],gold:['老五出關',[15,4]],
  palm:['山脊伏擊',[2,10]],rescue:['韓長老救場',[2,1]],
  pilot:['空戰由誰負責',[11,13]],letter:['接下密件',[4,0]],spies:['探子回報',[3,10]],
  flight:['空中掩護',[11]],charge:['再遇老對手',[2,10]],
  principles:['金掌開路',[4]],blade:['刀下救駕',[5,3,12]],weight:['刀重百斤',[5]],
  guard:['阿亭斷後',[12,3]],command:['請長老出山',[3]],
  duel:['頭槌對白骨爪',[1,9]],tea:['老友喝茶',[1,9]],army:['網軍再起',[7]],
  fist:['巨拳破土',[8]],summon:['召出機關巨像',[14,8]],airstrike:['空戰掩護',[11]],
  cockpit:['兩人駕駛艙',[13,14,8]],hair:['長髮成陣',[6]],storm:['地脈風暴',[6]]
};
export const entries=Object.entries(clips).map(([key,[ep,start,end]])=>{
  const group=takes[key]?'take':scenesById.skill.includes(key)?'skill':'memory';
  const index=scenesById[group].indexOf(key);
  const [title,ids]=early[key]||takes[key].slice(5);
  const techniques=moves.filter(([,k])=>k===key);
  return {key,ep,start,end,group,index,title,ids,place:takes[key]?.[4],techniques};
}).sort((a,b)=>a.ep-b.ep||a.start-b.start);
export const timecode=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

