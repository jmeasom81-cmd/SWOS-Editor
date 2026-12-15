import {play} from './match.mjs';
self.onmessage=({data})=>{
 try{self.postMessage(play(data))}
 catch(e){self.postMessage({error:e.message})}
};
