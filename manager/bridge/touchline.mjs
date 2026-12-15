// Original standalone engine using the same protocol as external adapters.
import {play} from '../match.mjs';
let input='';
process.stdin.setEncoding('utf8');
for await(const chunk of process.stdin){
 input+=chunk;
 if(Buffer.byteLength(input)>100000)throw Error('Match request too large');
}
console.log(JSON.stringify(play(JSON.parse(input)).result));
