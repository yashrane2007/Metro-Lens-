import assert from 'node:assert/strict';
process.env.GOOGLE_MAPS_API_KEY="mock-only";
process.env.GEMINI_API_KEY="mock-only";
globalThis.fetch=async url=>{
 if(String(url).includes(':autocomplete'))return Response.json({suggestions:[{placePrediction:{placeId:'abc',text:{text:'Deccan'}}}]});
 if(String(url).includes('/places/abc'))return Response.json({id:'abc',displayName:{text:'Deccan'},location:{latitude:18.51,longitude:73.84}});
 throw Error('Unexpected provider request');
};
for(const name of ['status','places','photo','autocomplete','routes','scan','meet','detour','suggest','places/[id]']){
 const handler=(await import('./api/'+name+'.js')).default;
 const path=name.replace('[id]','abc');
 const get=['status','places','photo','places/[id]'].includes(name);
 const r=await handler.fetch(new Request('https://example.org/api/'+path,get?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(name==='autocomplete'?{query:'decc'}:{})}));
 const body=await r.json();
 assert(!JSON.stringify(body).includes('mock-only'));
 if(name==='status')assert.equal(body.places,true);
 else if(name==='autocomplete')assert.equal(body.places[0].name,'Deccan');
 else if(path==='places/abc')assert.equal(body.place.location.lat,18.51);
 else assert([400,404].includes(r.status),name+' '+r.status);
}
console.log('10 function handlers checked with mock data and invalid inputs.');
const {planRides}=await import('./server/rides.js');
const walk=distanceMeters=>({mode:'WALK',distanceMeters});
const bus={mode:'TRANSIT',line:'PMPML',from:'A',to:'B'};
for(const [meters,paise] of [[999,0],[1000,0],[1001,1902],[1500,2850],[2000,3800]]){
 const r=planRides([walk(meters)]);
 assert.equal(r.ridePaise,paise);
 assert.equal(r.walkingMeters,paise?0:meters);
}
assert.equal(planRides([walk(600),bus,walk(600)]).walkingMeters,1200);
const combo=planRides([walk(600),walk(600),bus,walk(2000)]);
assert.equal(combo.ridePaise,6080);
assert.equal(combo.segments[1],bus);
assert.equal(combo.segments[0].to,'A');
assert.equal(combo.segments[2].from,'B');
console.log('Fare checks passed');
