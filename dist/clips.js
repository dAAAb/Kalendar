// Episode and in/out points in seconds. A shared scene is only encoded once.
import {takes,primary,memoryKeys} from './volume2.js';
export const clips = {
  ...Object.fromEntries(Object.entries(takes).map(([key,t])=>[key,t.slice(0,3)])),
  overtime:[1,2.8,10.36], brother:[1,26.25,36.97], gold:[1,75.05,89.68],
  palm:[2,2.35,13.6], rescue:[2,27.1,38.62],
  pilot:[3,16.34,21], letter:[3,39.87,48.9], spies:[3,66.78,76.35],
  flight:[4,52.06,60.17], charge:[4,94.1,104.7],
  principles:[5,5.65,25.16], blade:[5,76.63,89.43],
  weight:[6,6.38,14.75], guard:[6,42.74,59.87], command:[6,61.48,70.63],
  duel:[7,29.61,38.4], tea:[7,96.36,110.24],
  army:[8,14.55,26.75], fist:[8,110.69,118.8], summon:[8,103.27,118.8],
  airstrike:[9,3.94,9.76], cockpit:[9,11.87,22.74], hair:[9,76.69,86.46], storm:[9,86.65,102.7]
};
export const scenesById = {
  take: Object.keys(takes),
  skill: ['letter','duel','charge','command','principles','blade','hair','army',
          'fist','duel','palm','flight','blade','cockpit','summon','gold',...primary],
  memory: ['overtime','brother','rescue','pilot','gold','blade',
           'rescue','palm','weight','principles','duel','airstrike',
           'letter','tea','cockpit','guard','storm','spies',...memoryKeys]
};
