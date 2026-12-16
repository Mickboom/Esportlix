import http from 'http';
const ts=Date.parse('2026-12-16T12:00:00+03:00')/1000;
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');r.setHeader('content-type','application/json');
if(u.pathname.startsWith('/af')){const a=u.searchParams.get('action');
 if(a==='get_events'&&u.searchParams.get('from')==='2099-01-01')return r.end('{"error":404,"message":"No event found!"}');
 if(a==='get_events')return r.end(JSON.stringify([{match_id:'1',match_date:'2026-12-16',match_time:'12:00',match_status:'45',match_live:'1',match_hometeam_name:'Arsenal FC',match_awayteam_name:'Chelsea',match_hometeam_score:'2',match_awayteam_score:'1',league_name:'Premier League',country_name:'England'},{match_id:'2',match_date:'2026-12-16',match_time:'12:00',match_status:'',match_live:'0',match_hometeam_name:'Foo',match_awayteam_name:'Bar',league_name:'X',country_name:'Y'}]));
 return r.end('[]')}
if(q.headers['x-api-key']!==process.env.MOCK_SS_KEY){r.statusCode=401;return r.end('{"success":false,"message":"bad key"}')}
const t=u.searchParams.get('type');
if(t==='matches')return r.end(JSON.stringify({success:true,locked_matches:3,data:[{league:{name:'Premier League',country:'England'},matches:[{id:'arsenal-chelsea-abc',timestamp:ts,status:'inprogress',has_stream:true,teams:{home:{name:'Arsenal'},away:{name:'Chelsea'}},score:{current:{home:2,away:1}}}]},{league:{name:'J1',locked:true},matches:[{id:'foo-bar-x',timestamp:ts+60,has_stream:true,teams:{home:{name:'Foo'},away:{name:'Bar'}}}]}]}));
if(t==='detail')return r.end(JSON.stringify({success:true,data:{sources:[{streamNo:1,embedUrl:'https://embed.example.com/?id=1',source:'lola',hd:true},{streamNo:2,embedUrl:''}]}}));
if(t==='account')return r.end('{"success":true,"data":{"plan":"Free","remaining":99}}');r.end('{"success":true,"data":[]}')}).listen(4000);
