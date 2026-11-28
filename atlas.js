/* Dublin atlas. The display uses study coordinates throughout, with north up. */
(() => {
  'use strict';

  const byId = name => document.getElementById('atlas-' + name);
  const number = (value, places = 0) => value == null ? 'No data' : value.toLocaleString('en-IE', {
    minimumFractionDigits: places, maximumFractionDigits: places
  });
  const metres = value => value == null ? 'No data' : number(value, 1) + ' m';
  const ratio = value => value == null ? 'No data' : number(value, 2) + '×';
  const index = value => value == null ? 'No data' : number(value, 1) + ' / 100';
  const share = value => value == null ? 'No data' : number(value, 1) + '%';
  const flag = value => value == null ? 'No data' : value ? 'Flagged' : 'Other';
  const colours = ['#e7eedb', '#b7d3bc', '#76ac9e', '#3f817f', '#164f59'];
  const amber = ['#e8eae3', '#aa5522'];
  const distanceBins = [200, 300, 400, 800];
  const distanceNote = 'Distance from a Small Area representative point to the nearest stop with scheduled bus service on 6 August 2026.';
  const numeric = (title, units, format, cuts, note, palette = colours) => ({
    title, units, format, note, colours: palette, cuts,
    labels: cuts.map((cut, i) => i ? number(cuts[i - 1]) + '–<' + number(cut) : '<' + number(cut)).concat('≥' + number(cuts[cuts.length - 1])),
    category(value) { const bin = cuts.findIndex(cut => value < cut); return bin < 0 ? cuts.length : bin; }
  });
  const categories = (title, units, format, labels, values, palette, note) => ({
    title, units, format, note, labels, colours: palette, category: value => values.indexOf(value)
  });
  const walking = numeric('Walking-network distance', 'metres', metres, distanceBins, distanceNote + ' The model includes point-to-network connectors.');
  const euclidean = numeric('Straight-line distance', 'metres', metres, distanceBins, distanceNote);
  const ratioMetric = numeric('Network-to-straight-line ratio', 'distance ratio', ratio, [1.5, 2, 2.5, 3], 'The network distance divided by the straight-line distance for the same origin.');
  ratioMetric.labels = ['<1.5', '1.5–<2', '2–<2.5', '2.5–<3', '≥3'];
  const indexLayer = (title, note) => numeric(title, 'index points, 0–100', index, [20, 40, 60, 80], note+' Map colours use 20-point intervals.');
  const localLayers = {
    network: indexLayer('Network-based service disadvantage', 'Mean of two Dublin-wide percentile ranks: walking-network distance and the scarcity of trips in an 800 m straight-line radius. Higher scores indicate greater disadvantage.'),
    need: indexLayer('Transport need', 'Mean percentile rank of no-car households, residents aged 65+ and the disability indicator. At least two components are required. Higher scores indicate greater potential need.'),
    physical: indexLayer('Physical stop-access disadvantage', 'Mean percentile rank of straight-line distance to the nearest active physical stop and scarcity of physical stops in an 800 m radius.'),
    scheduled: indexLayer('Scheduled-service disadvantage', 'Mean percentile rank of straight-line distance to an active scheduled stop and scarcity of distinct scheduled trips in an 800 m radius.'),
    walking, euclidean, ratio: ratioMetric,
    trips800: numeric('Scheduled trips within 800 m', 'distinct weekday trips', number, [100, 300, 600, 1200], 'Distinct bus trips serving at least one stop within an 800 m straight-line radius on the selected weekday.'),
    priority: categories('High need / low network service', 'network-based priority', flag, ['Other Small Area', 'Priority'], [0, 1], amber, 'Priority requires transport need and network-based service disadvantage to both reach their Dublin-wide upper quartiles.'),
    stability: {
      title:'Priority stability', units:'baseline scenarios', format:v => number(v) + ' / 8', labels:['0', '1–3', '4–5', '6–7', '8'], colours,
      category:v => v === 0 ? 0 : v <= 3 ? 1 : v <= 5 ? 2 : v <= 7 ? 3 : 4,
      note:'Selections in eight baseline physical-stop sensitivity scenarios. Six or more selections meet the study’s stability criterion.'
    },
    lisa: categories('Joint-priority LISA clusters', 'FDR-adjusted class', v => v || 'No data',
      ['Not significant','High–High','Low–Low','High–Low','Low–High'],
      ['Not significant','High-High','Low-Low','High-Low','Low-High'], ['#e3e7e3','#ab402a','#21648a','#eeaa66','#8fc5d7'],
      'Local Moran classification of the continuous joint-priority score, with Benjamini–Hochberg adjustment. Each pair describes the area and its neighbours.'),
    barrier: categories('Potential pedestrian barriers', 'diagnostic flag', flag, ['Other Small Area','Potential barrier'], [0,1], amber,
      'Flagged where the modelled network distance is at least 1.5× the straight-line distance and at least 200 m longer. Field inspection is needed to identify any barrier.')
  };
  const authorityLayers = {
    walking:numeric('Median walking-network distance','metres',metres,[150,200,275,350],'Median modelled walking distance from Small Area representative points in each authority to their nearest active scheduled stop.'),
    euclidean:numeric('Median straight-line distance','metres',metres,[150,200,275,350],'Median straight-line distance from Small Area representative points in each authority to their nearest active scheduled stop.'),
    ratio:numeric('Median distance ratio','distance ratio',ratio,[1.65,1.70,1.75,1.80],'Median of the network-to-straight-line ratios for individual Small Area representative points within each authority.'),
    priority:numeric('Network priority share', '% of Small Areas', share, [2,3,4,5], 'Percentage of the authority’s Small Areas in the upper quartile of both transport need and network-based service disadvantage.'),
    barrier:numeric('Potential barrier share', '% of Small Areas', share, [20,25,30,35], 'Percentage of Small Areas meeting both modelled detour criteria: at least 1.5× the straight-line distance and at least 200 m longer.'),
    stability:numeric('Stable priority share', '% of Small Areas', share, [1,2,3,4], 'Percentage of Small Areas selected in at least six of eight baseline physical-stop sensitivity scenarios.'),
    universal:numeric('Priority in all eight scenarios', '% of Small Areas', share, [0.5,1,1.5,2], 'Percentage of Small Areas selected in all eight baseline physical-stop sensitivity scenarios.')
  };
  authorityLayers.universal.labels = ['<0.5','0.5–<1','1–<1.5','1.5–<2','≥2'];
  authorityLayers.ratio.labels = ['<1.65','1.65–<1.70','1.70–<1.75','1.75–<1.80','≥1.80'];

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, action) {
    const el = node('button', text);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  }
  async function loadJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Could not load ' + path);
    return response.json();
  }
  function projectedFeature(record) {
    const points = record.path.match(/-?(?:\d+(?:\.\d*)?|\.\d+)/g);
    const bounds = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i=0; i<points.length; i+=2) {
      const x = Number(points[i]), y = Number(points[i+1]);
      bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y);
    }
    return {...record, path:new Path2D(record.path), bounds};
  }
  function percent(record, key) {
    if (record[key] == null || !record.areas) return null;
    return record[key] * 100 / record.areas;
  }
  const canvas = byId('canvas');
  const stage = byId('stage');
  const ctx = canvas.getContext('2d');
  const hitContext = document.createElement('canvas').getContext('2d');
  let local = false, layers, extent, authorities, features, stops, stopRequest;
  let active, authority = null, selected = null, compare = false;
  let activeClass = null, contextData, contextRequest;
  let displayWidth, displayHeight, pixelRatio, scale, offsetX, offsetY, minimumScale;
  let opacity = 1, frame, dragged = false, drag, pinch, pointerStart;
  const pointers = new Map();
  const viewport = () => [(-offsetX)/scale, (-offsetY)/scale, (displayWidth-offsetX)/scale, (displayHeight-offsetY)/scale];
  const intersects = (a,b) => a[0]<=b[2] && a[2]>=b[0] && a[1]<=b[3] && a[3]>=b[1];
  const screen = (x,y) => [x*scale+offsetX, y*scale+offsetY];
  const world = (x,y) => [(x-offsetX)/scale, (y-offsetY)/scale];
  const filtered = item => authority === null || item.authority === authority;
  const getValue = (record,key) => !local && ['priority','barrier','stability','universal'].includes(key) ? percent(record,key) : record[key];
  const getClass = (record,key) => getValue(record,key)==null ? -1 : layers[key].category(getValue(record,key));
  const matchesClass = item => activeClass===null || getClass(item,active)===activeClass;
  function swatch(record, key) {
    const value = getValue(record, key);
    return value == null ? '#c9cdcc' : layers[key].colours[layers[key].category(value)] || '#c9cdcc';
  }
  function requestDraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }
  function fit(bounds, maxScale = Infinity) {
    const padding = Math.min(30,displayWidth*.065);
    scale = Math.min((displayWidth-padding*2)/Math.max(bounds[2]-bounds[0],1),
                     (displayHeight-padding*2)/Math.max(bounds[3]-bounds[1],1), maxScale);
    offsetX = (displayWidth-(bounds[0]+bounds[2])*scale)/2;
    offsetY = (displayHeight-(bounds[1]+bounds[3])*scale)/2;
    requestDraw();
  }
  function fitSelection() { fit(authority === null ? extent.bounds : authorities[authority].bounds); }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h || (displayWidth===w && displayHeight===h && pixelRatio === Math.min(window.devicePixelRatio||1,2))) return;
    const centre = scale ? world(displayWidth/2, displayHeight/2) : null;
    const factor = scale ? scale/minimumScale : 1;
    displayWidth=w; displayHeight=h; pixelRatio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*pixelRatio); canvas.height=Math.round(h*pixelRatio);
    minimumScale=Math.min((w-40)/extent.width,(h-40)/extent.height);
    if (centre && factor>1.3) {
      scale=minimumScale*factor; offsetX=w/2-centre[0]*scale; offsetY=h/2-centre[1]*scale;
      requestDraw();
    } else fitSelection();
  }
  function zoomAt(x,y,multiplier) {
    const [wx,wy] = world(x,y);
    scale=Math.max(minimumScale*.7,Math.min(minimumScale*160,scale*multiplier));
    offsetX=x-wx*scale; offsetY=y-wy*scale;
    requestDraw();
  }
  function fillFeatures(key, visible, clip) {
    ctx.save();
    if (clip) { ctx.beginPath(); ctx.rect(...clip); ctx.clip(); }
    ctx.translate(offsetX,offsetY); ctx.scale(scale,scale);
    ctx.globalAlpha=opacity;
    for (const f of visible) {
      ctx.fillStyle=matchesClass(f)?swatch(f,key):'#d8dfd9'; ctx.fill(f.path,'evenodd');
      if (local && scale>minimumScale*3) {
        ctx.strokeStyle='#f9f9ec99'; ctx.lineWidth=.5/scale; ctx.stroke(f.path);
      }
    }
    ctx.restore();
  }
  function anchor(f) {
    const [a,b,c,d]=f.bounds, mx=(a+c)/2, my=(b+d)/2;
    let best=Infinity, point=[mx,my];
    for(let i=0;i<17;i++) for(let j=0;j<17;j++) {
      const x=a+(i+.5)*(c-a)/17, y=b+(j+.5)*(d-b)/17, distance=(x-mx)**2+(y-my)**2;
      if (distance<best && hitContext.isPointInPath(f.path,x,y,'evenodd')) {best=distance; point=[x,y];}
    }
    return point;
  }
  function draw() {
    if (!scale) return;
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    ctx.clearRect(0,0,displayWidth,displayHeight);
    const bounds=viewport(), visible=features.filter(f=>filtered(f)&&intersects(f.bounds,bounds));
    const split=displayWidth*Number(byId('divider').value)/100;
    if(compare) {
      fillFeatures('euclidean',visible,[0,0,split,displayHeight]);
      fillFeatures('walking',visible,[split,0,displayWidth-split,displayHeight]);
    } else fillFeatures(active,visible);
    ctx.save(); ctx.translate(offsetX,offsetY); ctx.scale(scale,scale);
    for (const a of authorities) {
      ctx.strokeStyle=filtered(a)?'#486966':'#9dada6';
      ctx.lineWidth=(filtered(a)?1.05:.7)/scale; ctx.stroke(a.path);
    }
    if(local && contextData && byId('context').checked) {
      ctx.save();
      if(authority!==null) ctx.clip(authorities[authority].path,'evenodd');
      function stroke(path,color,width){
        ctx.strokeStyle=color;ctx.lineWidth=width/scale;ctx.lineJoin='round';ctx.stroke(path);
      }
      if(scale>minimumScale*6) stroke(contextData.paths.localWays,'#635e577d',.8);
      if(scale>minimumScale*1.65) stroke(contextData.paths.secondary,'#fff7e5d6',1.4);
      stroke(contextData.paths.major,'#72533c',1.6);stroke(contextData.paths.major,'#fff2cc',.85);
      stroke(contextData.paths.water,'#286d94',scale>minimumScale*4?1.8:1.15);
      ctx.restore();
    }
    if (local && stops && byId('stops').checked) {
      ctx.save();
      if (authority!==null) ctx.clip(authorities[authority].path,'evenodd');
      ctx.fillStyle='#472741'; ctx.beginPath(); const radius=(scale>minimumScale*4?2.1:1.1)/scale;
      for(const [x,y] of stops) if(x>=bounds[0] && x<=bounds[2] && y>=bounds[1] && y<=bounds[3]) {
        ctx.moveTo(x+radius,y); ctx.arc(x,y,radius,0,Math.PI*2);
      }
      ctx.fill(); ctx.restore();
    }
    if(selected && filtered(selected)){
      ctx.lineJoin='round'; ctx.lineWidth=4/scale; ctx.strokeStyle='#fffdf6'; ctx.stroke(selected.path);
      ctx.lineWidth=2/scale; ctx.strokeStyle='#152e37'; ctx.stroke(selected.path);
    }
    ctx.restore();
    if(local && contextData && byId('context').checked) {
      const boxes=[];
      ctx.font='600 11px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      for(const [name,kind,px,py] of contextData.places){
        if(kind!=='city' && scale<minimumScale*(kind==='town'?1.5:3)) continue;
        if(authority!==null && !hitContext.isPointInPath(authorities[authority].path,px,py,'evenodd')) continue;
        const [x,y]=screen(px,py),w=ctx.measureText(name).width;
        const box=[x-w/2-4,y-8,x+w/2+4,y+8];
        if(box[0]<4 || box[2]>displayWidth-4 || box[1]<4 || box[3]>displayHeight-4 || boxes.some(b=>intersects(b,box)))continue;
        ctx.lineWidth=3;ctx.strokeStyle='#fffdf2';ctx.strokeText(name,x,y);ctx.fillStyle='#344043';ctx.fillText(name,x,y);boxes.push(box);
      }
    }
    if(!local) {
      ctx.font='600 11px Arial, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      const placed=[];
      for(const a of authorities.filter(filtered).sort((a,b)=>a.anchor[1]-b.anchor[1])){
        let [x,y]=screen(...a.anchor); const text=a.name, w=ctx.measureText(text).width;
        if(x < -w || x > displayWidth+w || y<0 || y>displayHeight) continue;
        const left=x-w/2-4, right=x+w/2+4;
        for(const prev of placed) if(left<prev.right+2 && right>prev.left-2 && Math.abs(y-prev.y)<18) y=prev.y+18;
        placed.push({left,right,y});
        ctx.fillStyle='#f7faf1ed'; ctx.fillRect(x-w/2-4,y-8,w+8,16);
        ctx.fillStyle='#183b39'; ctx.fillText(text,x,y);
      }
    }
    const target=67*extent.metresPerUnit/scale;
    const magnitude=10**Math.floor(Math.log10(target));
    const step=[5,2,1].find(v=>v*magnitude<=target) || 1;
    const length=step*magnitude;
    byId('scale-line').style.width=(length/extent.metresPerUnit*scale)+'px';
    byId('scale-text').textContent=length>=1000?number(length/1000)+' km':number(length)+' m';
  }

  function buildLegend() {
    const layer=layers[compare?'walking':active];
    byId('legend-title').textContent=(compare?'Straight-line and walking-network distance':layer.title)+' · '+layer.units;
    const list=byId('legend'); list.replaceChildren();
    const base=features.filter(filtered);
    const counts=base.reduce((out,f)=>{const key=getClass(f,active);out[key]=(out[key]||0)+1;return out;},{});
    function item(colour,label,i) {
      const entry=node('li'), chip=node('i');chip.style.background=colour;chip.setAttribute('aria-hidden','true');
      if(compare || i===undefined) entry.append(chip,document.createTextNode(label));
      else {
        const control=button('',()=>applyClass(activeClass===i?null:i));
        control.append(chip,node('span',label),node('small',number(counts[i]||0)));
        control.setAttribute('aria-pressed',String(activeClass===i));
        control.setAttribute('aria-label',label+', '+number(counts[i]||0)+(local?' Small Areas':' authorities')+'. Filter this class.');
        control.disabled=!counts[i];entry.append(control);
      }
      list.append(entry);
    }
    layer.labels.forEach((label,i)=>item(layer.colours[i],label,i));
    if(!compare && features.some(f=>getValue(f,active)==null)) item('#c9cdcc','No data',-1);
    if(local && byId('stops').checked) item('#472741','Scheduled stop');
    byId('clear').hidden=activeClass===null;
    byId('class-note').textContent=compare?'':activeClass===null?'Select a class to filter the map and distance chart. Counts refer to the selected geography.':number(counts[activeClass]||0)+' of '+number(base.length)+(local?' Small Areas':' authorities')+' match this class. Other areas are muted.';
    byId('layer-note').textContent=compare
      ? 'Slide the divider to compare the same study units using a common distance scale. The left side shows straight-line distance and the right side shows walking-network distance.'
      : layer.note;
    canvas.setAttribute('aria-label',byId('legend-title').textContent+'. '+(local?'Small Area':'Local authority')+' map of Dublin. Use the area inspector to read the underlying values.');
  }
  function applyClass(i) {
    activeClass=i;
    if(selected && !matchesClass(selected)) selected=null;
    byId('matches').replaceChildren();byId('hover').hidden=true;
    buildLegend();updateDetails();requestDraw();
    if(i!==null) byId('legend').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  function statList(pairs) {
    const list=node('dl');
    for(const [term,value] of pairs) {
      const row=node('div'); row.append(node('dt',term),node('dd',value)); list.append(row);
    }
    return list;
  }
  function chooseAuthority(i) {
    authority=i; byId('authority').value=i==null?'':String(i);
    selected=!local && i!=null?authorities[i]:null;
    byId('search').value=''; byId('matches').replaceChildren(); byId('hover').hidden=true;
    activeClass=null;fitSelection();buildLegend();updateDetails();
  }
  function chooseFeature(f, locate=false) {
    if(!local) { chooseAuthority(f.authority); return; }
    selected=f; byId('matches').replaceChildren(); byId('hover').hidden=true;
    if(locate) { byId('search').value=f.id; fit(f.bounds,minimumScale*36); }
    updateDetails(); requestDraw();
    if(!contextData && f.ed.toLowerCase()==='terenure c') loadContext().then(()=>{if(selected===f)updateDetails();}).catch(()=>{});
  }
  function median(items,key) {
    const vals=items.map(f=>f[key]).filter(Number.isFinite).sort((a,b)=>a-b);
    if(!vals.length) return null;
    const middle=Math.floor(vals.length/2);
    return vals.length%2 ? vals[middle] : (vals[middle-1]+vals[middle])/2;
  }
  function distanceChart(group,isArea) {
    const panel=byId('chart');panel.replaceChildren();
    const heading=node('h3',local?'Distance profile':'Median walking distance');
    heading.id='atlas-chart-title';panel.append(heading);
    const drawBar=(label,value,max,fill)=>{
      const row=node('div',null,'atlas-chart-row'),line=node('span',null,'atlas-chart-track');
      const bar=node('i');bar.style.width=Math.min(100,100*value/max)+'%';bar.style.background=fill;line.append(bar);
      row.append(node('span',label),node('strong',metres(value)),line);return row;
    };
    if(local) {
      const values=isArea?[selected]:group, a=median(values,'euclidean'), b=median(values,'walking');
      panel.append(node('p',isArea?'Selected Small Area representative point.':'Medians across '+number(values.length)+' matching Small Areas.'));
      if(a!=null && b!=null){
        const max=Math.max(a,b,1);
        panel.append(drawBar('Straight-line',a,max,'#b2723b'),drawBar('Walking network',b,max,'#276b69'));
      }
    } else {
      panel.append(node('p','Select a bar to inspect its authority. Distances are in metres.'));
      const max=Math.max(...authorities.map(a=>a.walking));
      for(const a of group){
        const entry=button('',()=>chooseAuthority(a.authority));entry.classList.add('atlas-chart-choice');
        entry.append(drawBar(a.name,a.walking,max,'#276b69'));panel.append(entry);
      }
    }
  }
  function updateDetails() {
    const panel=byId('detail'); panel.replaceChildren();
    const authorityRecord=authority!==null?authorities[authority]:null;
    const current=selected || authorityRecord;
    const detail=Boolean(selected);
    const isArea=local && detail;
    const group=features.filter(f=>filtered(f)&&matchesClass(f));
    byId('pick').hidden=!selected;
    if(selected) byId('pick').textContent=(isArea?selected.id:selected.name)+' · View details ↓';
    panel.append(node('span',isArea?'Small Area':current?'Local authority':local?'Small Area view':'Local authority view','atlas-detail-kicker'));
    panel.append(node('h2',isArea?selected.id:current?current.name:'All Dublin'));
    if(isArea) panel.append(node('p',selected.ed+' electoral division · '+authorities[selected.authority].name,'atlas-detail-note'));
    if(detail && !compare) {
      const value=node('div',null,'atlas-detail-value');
      value.append(node('span',layers[active].title),node('strong',layers[active].format(getValue(selected,active))));
      panel.append(value);
    }
    if(isArea) {
      panel.append(statList([
        ['Straight-line distance',metres(current.euclidean)],['Walking-network distance',metres(current.walking)],
        ['Distance ratio',ratio(current.ratio)],['Trips within 800 m',number(current.trips800)],
        ['Network priority',current.priority?'Priority':'Other'],['Baseline selections',number(current.stability)+' / 8']
      ]));
      if(contextData?.cases.terenure.id===current.id){
        const route=node('a','Inspect the two routes in Methods ↗','atlas-case-link');route.href='methods.html#route-example';panel.append(route);
      }
    } else {
      const total=key=>local?group.reduce((sum,a)=>sum+(key==='areas'?1:key==='stability'?Number(a.stability>=6):a[key]),0):group.reduce((sum,a)=>sum+a[key],0);
      const pairs=[['Small Areas',number(total('areas'))]];
      if(current && activeClass===null) pairs.push(['Median straight-line',metres(current.euclidean)],['Median network',metres(current.walking)],['Median ratio',ratio(current.ratio)]);
      pairs.push(['Network priority areas',number(total('priority'))],['Potential barrier flags',number(total('barrier'))],['Stable in ≥6 scenarios',number(total('stability'))]);
      panel.append(statList(pairs));
      panel.append(node('p',local?'Select a polygon or search for a public code to inspect an individual Small Area.':'Select an authority to inspect its distance measures and priority counts.','atlas-detail-note'));
      if(authorityRecord && !local){const links=node('div',null,'atlas-authorities');links.append(button('Return to all Dublin',()=>chooseAuthority(null)));panel.append(links);}
    }
    distanceChart(group,isArea);
  }
  function compareMode(enabled) {
    compare=enabled;activeClass=null;
    byId('compare').setAttribute('aria-pressed',String(compare));
    byId('layer').disabled=compare;
    byId('divide').hidden=!compare; byId('swipe').hidden=!compare;
    buildLegend(); updateDetails(); requestDraw();
  }
  function search() {
    const list=byId('matches'); list.replaceChildren();
    const query=byId('search').value.trim().toLocaleLowerCase();
    if(!query) return;
    const matches=features.filter(f=>filtered(f) && matchesClass(f) && (f.id.toLowerCase().includes(query) || (f.ed || '').toLowerCase().includes(query)));
    if(!matches.length) {list.append(node('p','No matching Small Areas in this extent.')); return;}
    if(matches.length>6) list.append(node('p','First 6 of '+number(matches.length)+' matches.'));
    for(const f of matches.slice(0,6)) list.append(button(f.id+' · '+f.ed,()=>chooseFeature(f,true)));
  }
  function buildTable() {
    const tbody=byId('table-body'); tbody.replaceChildren();
    for(const a of authorities){
      const row=node('tr'), label=node('th',a.name); label.scope='row';
      row.append(label,node('td',number(a.areas)),node('td',metres(a.euclidean)),node('td',metres(a.walking)),node('td',ratio(a.ratio)));
      tbody.append(row);
    }
    byId('tables').hidden=false;
  }
  function position(event) {
    const box=canvas.getBoundingClientRect();
    return [event.clientX-box.left,event.clientY-box.top];
  }
  function featureAt(point) {
    const [x,y]=world(...point);
    for(let i=features.length-1;i>=0;i--){
      const f=features[i], b=f.bounds;
      if(filtered(f) && matchesClass(f) && x>=b[0] && x<=b[2] && y>=b[1] && y<=b[3] && hitContext.isPointInPath(f.path,x,y,'evenodd')) return f;
    }
    return null;
  }
  function hover(point) {
    const tip=byId('hover'), f=featureAt(point);
    if(!f) {tip.hidden=true; return;}
    const key=compare?(point[0]<displayWidth*Number(byId('divider').value)/100?'euclidean':'walking'):active;
    tip.textContent=(local?f.id:f.name)+' · '+layers[key].format(getValue(f,key));
    tip.hidden=false;
    tip.style.left=Math.max(3,Math.min(point[0]+12,displayWidth-tip.offsetWidth-4))+'px';
    tip.style.top=Math.max(4,Math.min(point[1]-tip.offsetHeight-7,displayHeight-tip.offsetHeight-4))+'px';
  }
  function pinchState() {
    const [p,q]=[...pointers.values()];
    return {x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,distance:Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1]))};
  }
  function pointerDown(event) {
    if(event.button!==0 || pointers.size>=2) return;
    const point=position(event);
    byId('hover').hidden=true;
    canvas.setPointerCapture(event.pointerId); pointers.set(event.pointerId,point);
    if(pointers.size===2) {pinch=pinchState(); dragged=true;}
    else {pointerStart=point; drag=point; dragged=false;}
  }
  function pointerMove(event) {
    const point=position(event);
    if(!pointers.has(event.pointerId)) {if(event.pointerType==='mouse') hover(point); return;}
    pointers.set(event.pointerId,point);
    if(pointers.size===2) {
      const next=pinchState(); zoomAt(pinch.x,pinch.y,next.distance/pinch.distance);
      offsetX+=next.x-pinch.x; offsetY+=next.y-pinch.y; pinch=next; requestDraw(); return;
    }
    if(!dragged && Math.hypot(point[0]-pointerStart[0],point[1]-pointerStart[1])>4) dragged=true;
    if(dragged) {offsetX+=point[0]-drag[0]; offsetY+=point[1]-drag[1]; drag=point; requestDraw();}
  }
  function pointerEnd(event) {
    if(!pointers.has(event.pointerId)) return;
    if(event.type==='pointerup' && !dragged) {
      const feature=featureAt(position(event)); if(feature) chooseFeature(feature);
    }
    pointers.delete(event.pointerId);
    if(pointers.size) {drag=[...pointers.values()][0]; dragged=true;} else drag=null;
  }
  async function loadContext(){
    if(!local) return;
    if(contextData) return contextData;
    contextRequest ||= loadJSON(window.ATLAS_INPUTS.context).then(data=>{
      contextData={...data,paths:Object.fromEntries(Object.entries(data.paths).map(([key,path])=>[key,new Path2D(path)]))};
      return contextData;
    }).catch(error=>{contextRequest=null;throw error;});
    return contextRequest;
  }
  function layerChange(key) {
    if(!Object.hasOwn(layers,key)) return;
    active=key;activeClass=null;byId('layer').value=key;
    compareMode(false);
  }
  async function terenure() {
    if(!local) return;
    try {
      const context=await loadContext(), f=features.find(area=>area.id===context.cases.terenure.id);
      if(!f) throw new Error('Unmatched case');
      layerChange('walking');chooseAuthority(f.authority);
      byId('context').checked=true;byId('context-key').hidden=false;
      if(!byId('stops').checked) byId('stops').click();
      chooseFeature(f,true);
    } catch {byId('status').textContent='The Terenure case could not be loaded.';}
  }
  function presets() {
    const links=byId('presets');
    function areaPreset(code,layer) {
      chooseAuthority(code);layerChange(layer);
    }
    if(local) {
      links.append(button('Terenure C walk',terenure),button('High-need priority areas',()=>{
        chooseAuthority(null);layerChange('priority');applyClass(1);
      }));
    } else {
      links.append(button('Fingal walking distances',()=>areaPreset(2,'walking')),
        button('Dublin City priority share',()=>areaPreset(0,'priority')));
    }
  }
  function applyQuery() {
    const params=new URLSearchParams(location.search);
    const unit=['dublin-city','dun-laoghaire-rathdown','fingal','south-dublin'].indexOf(params.get('authority'));
    if(unit>=0) chooseAuthority(unit);
    if(params.has('layer')) layerChange(params.get('layer'));
    if(local && params.get('case')==='terenure') terenure();
  }
  function expandMap() {
    const room=byId('room'), work=byId('workspace'), home=work.parentElement;
    const marker=document.createComment('Atlas workspace position');home.insertBefore(marker,work);
    const toggle=byId('expand');
    toggle.addEventListener('click',()=>{
      if(room.open){room.close();return;}
      room.append(work);room.showModal();toggle.textContent='Close expanded view';
      toggle.focus({preventScroll:true});resize();
    });
    room.addEventListener('close',()=>{
      marker.after(work);toggle.textContent='⛶ Expand map';resize();toggle.focus({preventScroll:true});
    });
  }
  function wire() {
    byId('authority').addEventListener('change',e=>chooseAuthority(e.target.value===''?null:Number(e.target.value)));
    byId('layer').addEventListener('change',e=>layerChange(e.target.value));
    byId('clear').addEventListener('click',()=>{applyClass(null);byId('legend').querySelector('button:not(:disabled)')?.focus({preventScroll:true});});
    byId('context').addEventListener('change',async e=>{
      try {if(e.target.checked) await loadContext();}
      catch {e.target.checked=false;byId('status').textContent='The offline map context could not be loaded.';}
      byId('context-key').hidden=!e.target.checked;requestDraw();
    });
    expandMap();presets();
    byId('compare').addEventListener('click',()=>compareMode(!compare));
    byId('divider').addEventListener('input',e=>{byId('divide').style.left=e.target.value+'%';requestDraw();});
    byId('opacity').addEventListener('input',e=>{opacity=Number(e.target.value)/100;byId('opacity-value').value=e.target.value+'%';requestDraw();});
    byId('in').addEventListener('click',()=>zoomAt(displayWidth/2,displayHeight/2,1.6));
    byId('out').addEventListener('click',()=>zoomAt(displayWidth/2,displayHeight/2,1/1.6));
    byId('fit').addEventListener('click',fitSelection);
    byId('search').addEventListener('input',search);
    byId('search').addEventListener('keydown',e=>{
      if(e.key==='Enter') byId('matches').querySelector('button')?.click();
      if(e.key==='Escape') {byId('search').value='';byId('matches').replaceChildren();}
    });
    byId('stops').addEventListener('change',async e=>{
      if(e.target.checked && !stops) {
        try {stopRequest ||= loadJSON(window.ATLAS_INPUTS.stops); stops=await stopRequest;}
        catch {stopRequest=null;e.target.checked=false;byId('status').textContent='The scheduled-stop overlay could not be loaded.';}
      }
      buildLegend();requestDraw();
    });
    canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);
    canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);
    canvas.addEventListener('pointerleave',()=>{byId('hover').hidden=true;});
    canvas.addEventListener('wheel',e=>{
      if(!e.ctrlKey && document.activeElement!==canvas) return;
      e.preventDefault();zoomAt(...position(e),Math.exp(-Math.max(-250,Math.min(250,e.deltaY))*.0022));
    },{passive:false});
    canvas.addEventListener('keydown',e=>{
      if(e.key==='Home') fitSelection();
      else if(['+','=','-','_'].includes(e.key)) zoomAt(displayWidth/2,displayHeight/2,['+','='].includes(e.key)?1.4:1/1.4);
      else if(e.key.startsWith('Arrow')){
        const delta={ArrowLeft:[55,0],ArrowRight:[-55,0],ArrowUp:[0,55],ArrowDown:[0,-55]}[e.key];
        if(!delta) return;
        offsetX+=delta[0];offsetY+=delta[1];requestDraw();
      } else return;
      e.preventDefault();
    });
  }
  async function start() {
    const publicData=await loadJSON('assets/authorities.json');
    let data=publicData;
    if(window.PORTFOLIO_LOCAL===true) {
      try {data=await loadJSON(window.ATLAS_INPUTS.areas);local=true;}
      catch {byId('message').textContent='Small Area data could not be loaded. Showing the local-authority map.';}
    }
    extent={width:data.width,height:data.height,metresPerUnit:data.metresPerUnit,bounds:[0,0,data.width,data.height]};
    authorities=data.authorities.map((a,i)=>{
      const f=projectedFeature({...a,authority:i}); f.anchor=anchor(f);
      byId('authority').append(new Option(a.name,String(i))); return f;
    });
    if(local) {
      features=data.areas.map(row=>projectedFeature(Object.fromEntries(data.fields.map((field,i)=>[field,row[i]]))));
      byId('search-wrap').hidden=false;byId('stops-wrap').hidden=false;byId('context-wrap').hidden=false;
    } else features=authorities;
    layers=local?localLayers:authorityLayers; active=local?'network':'walking';
    for(const [key,layer] of Object.entries(layers)) byId('layer').append(new Option(layer.title,key));
    byId('layer').value=active;
    byId('workspace').hidden=false;
    byId('message').hidden=window.PORTFOLIO_LOCAL!==true || local;
    buildLegend();updateDetails();buildTable();wire();resize();applyQuery();
    new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize',resize);
  }
  start().catch(()=>{
    byId('message').hidden=false;
    byId('message').textContent='The map could not load its boundary data. Open the portfolio using its local web server or reload the page.';
  });
})();
