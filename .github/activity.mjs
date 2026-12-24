import {readFileSync,writeFileSync} from 'node:fs'
export function render(days, sample=false) {
  if(days.length!==182 || days.some(n=>!Number.isInteger(n)||n<0)) throw Error('Expected 26 weeks of daily counts')
  let streak=0,best=0
  for(const n of days) { streak=n?streak+1:0; best=Math.max(best,streak) }
  const stats=[[days.reduce((a,b)=>a+b),'Contributions'],[days.filter(Boolean).length,'Active days'],[best,'Best streak · days']]
  const colors=['#292b28','#485629','#778e32','#a8c946','#d6f45a']
  const tile=(x,y,c)=>`<rect x="${x}" y="${y}" width="23" height="23" rx="5" fill="${colors[c]}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="390" viewBox="0 0 820 390">
  <rect width="820" height="390" rx="14" fill="#111"/>
  <g font-family="Arial,sans-serif" fill="#f7f7f2">
  <text x="33" y="36" font-family="monospace" font-size="16" fill="#d6f45a">${sample?'SAMPLE DATA  /  ':''}LAST 26 WEEKS</text>
  ${stats.map(([v,l],i)=>`<g transform="translate(${33+i*262},0)"><text y="92" font-size="44" font-weight="bold">${v}</text><text y="120" font-size="19">${l}</text></g>`).join('')}
  ${days.map((n,i)=>tile(33+29*Math.floor(i/7),145+29*(i%7),n===0?0:n<3?1:n<6?2:n<10?3:4)).join('')}
  <text x="33" y="373" font-size="16" fill="#bebeb8">Oldest → newest</text>
  <text x="542" y="373" font-size="16">Less</text>
  ${colors.map((_,i)=>tile(587+29*i,356,i)).join('')}
  <text x="740" y="373" font-size="16">More</text></g></svg>`
}
export function recent(readme, nodes, now) {
  const names=nodes.filter(r=>!r.isFork&&!r.isArchived&&r.name!=='ssidmay7-ai'&&now-Date.parse(r.pushedAt)<30*86400000&&/^[a-zA-Z0-9._-]+$/.test(r.name)).slice(0,2).map(r=>`<a href="https://github.com/ssidmay7-ai/${r.name}">${r.name}</a>`)
  const date=now.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
  const line=names.length?`<p>Recently pushed to &nbsp; ${names.join(' · ')} &nbsp; · &nbsp; Updated ${date}</p>`:''
  return readme.replace(/<!-- recent:start -->[\s\S]*?<!-- recent:end -->/,`<!-- recent:start -->\n${line}\n<!-- recent:end -->`)
}
if(process.env.GITHUB_ACTIONS==='true'){
  const query='query { user(login:"ssidmay7-ai") { repositories(first:12,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:PUSHED_AT,direction:DESC}) { nodes { name pushedAt isFork isArchived } } contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }'
  const response=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query})})
  const result=await response.json()
  if(!response.ok||result.errors) throw Error(JSON.stringify(result.errors||response.status))
  const days=result.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays).sort((a,b)=>a.date.localeCompare(b.date)).slice(-182)
  writeFileSync('README.md',recent(readFileSync('README.md','utf8'),result.data.user.repositories.nodes,new Date()))
  writeFileSync('activity.svg',render(days.map(d=>d.contributionCount)))
}
