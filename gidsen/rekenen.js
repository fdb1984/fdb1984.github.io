function monitorSize(diagonal,kind){
  const ratio = [21/9,16/9,16/10,32/9,4/3][kind];
  const height = diagonal * 2.54 / Math.hypot(1,ratio);
  return [height * ratio, height];
}
function sizeDifference(first,second) {
  const format = n => Math.abs(n).toLocaleString('nl-NL',{maximumFractionDigits:1});
  const describe=(n,positive,negative,same)=>Math.abs(n)<.05?same:format(n)+' cm '+(n>0?positive:negative);
  const [w,h]=first,[newW,newH]=second;
  return 'Scherm A is '+format(w)+' × '+format(h)+' cm. Scherm B is '+format(newW)+' × '+format(newH)+' cm. Scherm B is '+describe(newW-w,'breder','smaller','even breed')+' en '+describe(newH-h,'hoger','lager','even hoog')+'.';
}
const locale = document.documentElement?.lang || 'nl';
const local = (nl,en,de) => locale==='en'?en:locale==='de'?de:nl;
const chairs = [["Interstuhl JOYCEis3 JC112",42,53,46,46],["SmartSit Brazil NPR",46,56,38,48],["Euroseats Vigo",47,56,44.5,49.5]];
function matchingChairs(height, depth) {
  return chairs.filter(([,a,b,c,d]) => height>=a && height<=b && depth>=c && depth<=d);
}
const controls = [
  ['TCA Sidestick Airbus Edition',19.5,19.5,[0]],
  ['TCA Sidestick X Airbus Edition',19.5,19.5,[0,1]],
  ['T.Flight Hotas One MSFS Edition',35,20,[0,1]]
];
function deskFit([platform,width,depth],index) {
  const [,w,d,platforms] = controls[index];
  if (platform === 2) return local('Controleer eerst ondersteuning voor cloudgaming.','Check cloud gaming support first.','Prüfe zuerst die Cloud-Gaming-Unterstützung.');
  if (!platforms.includes(platform)) return local('Geen Xbox-ondersteuning voor deze uitvoering.','This model does not support Xbox.','Diese Version unterstützt die Xbox nicht.');
  const cm = n => Math.abs(n).toLocaleString(locale,{maximumFractionDigits:1})+' cm';
  const issues = [];
  if (width<w) issues.push(cm(width-w)+local(' te smal',' too narrow',' zu schmal'));
  if (depth<d) issues.push(cm(depth-d)+local(' te ondiep',' too shallow',' zu wenig Tiefe'));
  if (issues.length) return issues.join(local(' en ',' and ',' und '))+'.';
  if (width===w || depth===d) return local('Past precies in minstens één richting. Geen speling.','Exact fit on at least one side. No clearance.','Exakte Passform in mindestens einer Richtung. Kein Spielraum.');
  return local('Over in de breedte ','Spare width ','Freie Breite ')+cm(width-w)+local(', in de diepte ',', spare depth ',', freie Tiefe ')+cm(depth-d)+'.';
}
function advise(mode, [a,b,c,d]) {
  const format = (n, digits = 1) => n.toLocaleString('nl-NL', {maximumFractionDigits:digits});
  switch (mode) {
    case 'chair': {
      const match = matchingChairs(a,b);
      return match.length ? 'Beide maten vallen binnen het bereik van '+match.map(c=>c[0]).join(' en ')+'.' : 'Geen van deze modellen komt op beide maten overeen. Vraag naar andere uitvoeringen.';
    }
    case 'clearance': {
      const gap = Math.round((a-b)*10)/10;
      return gap>0 ? format(gap)+' cm ruimte boven de armleuning. Controleer ook de breedte.' : gap===0 ? 'Precies even hoog. Er is geen speling.' : 'De armleuning is '+format(-gap)+' cm te hoog om eronder te schuiven.';
    }
    case 'planner': {
      if (a===2) return local('Cloudgaming kan andere invoerapparaten ondersteunen dan een lokale installatie. Koop geen stick op basis van deze maattabel alleen.','Streaming support varies. Check your cloud service before choosing a controller.','Die Unterstützung beim Streaming variiert. Prüfe deinen Cloud-Dienst vor dem Kauf.');
      const fit = controls.filter(([,w,d,p])=>p.includes(a) && w<=b && d<=c);
      return fit.length ? fit.length+(fit.length===1?local(' uitvoering past',' model fits',' Modell passt'):local(' uitvoeringen passen',' models fit',' Modelle passen'))+local(' op papier. Houd extra ruimte vrij voor handen en kabels.',' on paper. Leave room for your hands and cables.',' rechnerisch. Lass Platz für Hände und Kabel.') : local('Geen van deze drie past op jouw platform én in deze ruimte. Probeer je huidige controller.','No match for your platform and space. Try your existing controller.','Kein passendes Modell für deine Plattform und Fläche. Probiere deinen bisherigen Controller.');
    }
    case 'nas': {
      if ((c===0 && a!==2)||(c===1 && a<3)||(c===2 && a<4)||(c===3 && (a<4||a%2))) return ['Kies twee schijven voor deze spiegel.','Kies minstens drie schijven.','Kies minstens vier schijven.','Kies een even aantal van minimaal vier schijven.'][c];
      const usable = [1,a-1,a-2,a/2][c]*b;
      return format(usable)+' TB voor data van '+format(a*b)+' TB totaal, vóór formattering en systeemruimte.';
    }
    case 'poe': {
      const total = a*b+c*d;
      const issues = [];
      if (a+c>4) issues.push('te weinig PoE-poorten');
      if (total>=52) issues.push('geen ruimte binnen het stroombudget');
      if (a && b>25.5 || c && d>25.5) issues.push('meer dan 25,5 W aan één apparaat');
      return (a+c)+' van 4 PoE-poorten, '+format(total)+' W van 52 W. '+(issues.length?'Let op, '+issues.join(' en ')+'.':format(52-total)+' W over. Controleer ook de PoE-standaard en kabelverliezen.');
    }
    case 'power': return 'Naar schatting '+format(a*b/100/c,2)+' uur bij '+format(c)+' W. Dat is '+format(a*b/100,2)+' Wh bruikbare energie.';
    case 'cloud': return 'Eerste upload circa '+format(a*8000/c/3600,2)+' uur. Na één jaar circa '+format(a+12*b,2)+' GB zonder extra versies.';
    case 'wheel': return ['Op Windows kun je alle drie de genoemde varianten vergelijken. Controleer ook je game.','Kies de MOZA R3 Xbox & PC of de T598 Xbox / PC.','Kijk naar de T598 PlayStation / PC. De Xbox-uitvoering valt af.'][a];
    case 'race': return format(360/Math.PI*Math.atan(a/(2*c)))+'° horizontaal en '+format(360/Math.PI*Math.atan(b/(2*c)))+'° verticaal.';
    case 'mat': {
      const space = Math.min(a,b,c);
      const gap = Math.round((space-d)*10)/10;
      return 'Kleinste gemeten kier '+format(space)+' mm. '+(gap>0 ? format(gap)+' mm over bij deze mat. Controleer ook de rest van de draaicirkel.' : gap===0 ? 'Geen speling. Kies een dunnere mat.' : 'Deze mat is '+format(-gap)+' mm te dik.');
    }
    case 'box': {
      const normal = Math.floor(Math.round(a*10)/Math.round(c*10))*Math.floor(Math.round(b*10)/Math.round(d*10));
      const rotated = Math.floor(Math.round(a*10)/Math.round(d*10))*Math.floor(Math.round(b*10)/Math.round(c*10));
      return 'Per laag '+normal+' in de gekozen richting en '+rotated+' als je alle bakken een kwartslag draait.'+(!normal&&!rotated?' Kies een kleinere buitenmaat.':'');
    }
    case 'card': {
      const rate = [150,130,100][a];
      const gb = rate*b*60/8000;
      const sizes = a===2 ? [64,128,256] : [64,128,256,512];
      const choose = size => a===2?'Kingston Canvas Go! Plus '+size+' GB V30 A2 microSDXC':'Lexar 1066x '+size+' GB V30 U3 A2 microSDXC';
      const size = sizes.find(s=>s*.85>=gb);
      const pair = sizes.find(s=>s*.85>=gb/2);
      return format(gb,2)+' GB video bij '+rate+' Mbit/s. '+(size?'Met 15% reserve past dit op één '+choose(size)+'.':'Geen enkele kaart uit deze selectie biedt genoeg ruimte met reserve.')+(pair && (!size || pair<size)?' Bij twee even lange sessies kun je ook twee kaarten van elk '+pair+' GB uit die serie gebruiken.':'');
    }
    case 'mount': return a===0?'Probeer een tafelvoet met een verzwaarde basis.':a===2?'Controleer een wandhouder met ruimte voor de stekker.':b>=10&&b<=34?'Je plank valt binnen de opgegeven 10–34 mm van de HoverBar Duo. Controleer ook de diepte en rand.':'Je plank valt buiten het bereik van 10–34 mm van de HoverBar Duo.';
    case 'stick':
      if (b === 2) return 'Vergelijk een yoke met gashendels, bijvoorbeeld de VelocityOne Flight. Meet ook de vrije ruimte onder de bureaurand.';
      if (b === 1) return 'Kijk naar de T.Flight Hotas One MSFS Edition met aparte gashendel. Reserveer ruimte aan beide kanten van je toetsenbord.';
      return a === 0 ? 'Een stick met ingebouwde gashendel, zoals de TCA Sidestick Airbus Edition voor pc, is een compact vertrekpunt.' : 'Begin op Xbox met de controller die je al hebt. Controleer bij een losse stick expliciet de Xbox-ondersteuning van de gekozen uitvoering.';
    case 'angle': return format(360 / Math.PI * Math.atan(a / (2*b))) + '° horizontale beeldhoek.';
    case 'speed': return a < 10 ? 'Onder de minimale 10 Mbit/s.' : a < 50 ? 'Vanaf het minimum, onder de aanbevolen 50 Mbit/s.' : a < 100 ? 'Je haalt de aanbevolen 50 Mbit/s. De ideale waarde is 100 Mbit/s.' : 'Je haalt de ideale bandbreedte van 100 Mbit/s of meer.';
    case 'budget': {
      const total = Math.round(b*100) + Math.round(c*100);
      const delta = Math.round(a*100) - total;
      return 'Totaal € ' + format(total/100,2) + '. ' + (delta === 0 ? 'Precies binnen je budget.' : '€ ' + format(Math.abs(delta)/100,2) + (delta > 0 ? ' over.' : ' boven budget.'));
    }
    case 'storage': {
      const left = Math.round((a-b-c-d)*100)/100;
      return left >= 0 ? format(left,2) + ' GB extra ruimte boven je reserve.' : format(-left,2) + ' GB tekort om je reserve te behouden.';
    }
    case 'video': return 'Ongeveer ' + format(a * 8000 / b / 60) + ' minuten bij constante bitrate.';
    case 'archive': return format(a*b*c,2) + ' GB per locatie. Twee kopieën vragen samen ' + format(a*b*c*2,2) + ' GB.';
    case 'hue': return a <= 50 && b <= 12 ? 'Binnen de opgegeven aantallen. Nog ruimte voor ' + (50-a) + ' lampen en ' + (12-b) + ' accessoires.' : 'Boven de opgegeven capaciteit met ' + [a>50 ? (a-50)+' lamp(en)' : '', b>12 ? (b-12)+' accessoire(s)' : ''].filter(Boolean).join(' en ') + '.';
    case 'size': return sizeDifference(monitorSize(a,b),monitorSize(c,d));
    case 'wifi': return 'Ten opzichte van de kabel meet je op de werkplek ' + format(100*a/c,0) + '% en bij de router ' + format(100*b/c,0) + '%. Een uitkomst boven 100% kan bij wisselende metingen voorkomen.';
  }
}

for (const widget of document.querySelectorAll('[data-calculator]')) {
  const mode = widget.dataset.calculator;
  const fields = [...widget.querySelectorAll('input,select')];
  const result = widget.querySelector('output');
  function update() {
    const values = fields.map(field => Number(field.value));
    const valid = fields.every((field,i) => field.value !== '' && Number.isFinite(values[i]) && field.validity.valid);
    result.textContent = valid ? advise(mode,values) : local('Controleer de gemarkeerde waarden en vul alle velden in.','Please check the highlighted fields.','Bitte überprüfe die markierten Felder.');
    if(mode==='size'){
      const preview = widget.querySelector('.screens');
      preview.hidden = !valid;
      if(valid){
        const sizes=[monitorSize(values[0],values[1]),monitorSize(values[2],values[3])];
        const maxW=Math.max(...sizes.map(s=>s[0])),maxH=Math.max(...sizes.map(s=>s[1]));
        const scale=Math.min(470/maxW,240/maxH);
        preview.querySelectorAll('rect').forEach((el,i)=>{
          const [w,h]=sizes[i];
          el.setAttribute('x',245-w*scale/2);
          el.setAttribute('y',252-h*scale);
          el.setAttribute('width',w*scale);
          el.setAttribute('height',h*scale);
        });
      }
    }
    if (mode==='chair') {
      const matches = valid ? matchingChairs(...values) : [];
      document.querySelectorAll('[data-match]').forEach((el,i)=>{
        const [,lo,hi,dmin,dmax] = chairs[i];
        const [h,d] = values;
        const miss = [h<lo||h>hi?'zithoogte':'',d<dmin||d>dmax?'zitdiepte':''].filter(Boolean);
        el.textContent = !valid?'':matches.includes(chairs[i])?'Beide maten kloppen':'Buiten bereik op '+miss.join(' en ');
        el.closest('.model').classList.toggle('fits',valid && !miss.length);
      });
    }
    if (mode==='planner') {
      const [platform,width,depth] = values;
      document.querySelectorAll('[data-fit]').forEach((el,i)=>{
        el.textContent = valid ? deskFit(values,i) : '';
        const [,w,d,platforms] = controls[i];
        el.closest('.model').classList.toggle('fits',valid && platforms.includes(platform) && w<=width && d<=depth);
      });
      const diagram = widget.querySelector('.plan');
      diagram.hidden = !valid;
      if (valid) {
        const scale = Math.min(290/Math.max(35,width),134/Math.max(20,depth));
        for (const [i,el] of [...diagram.querySelectorAll('rect')].entries()) {
          el.setAttribute('width',(i===0?width:i===1?35:19.5)*scale);
          el.setAttribute('height',(i===0?depth:i===1?20:19.5)*scale);
        }
      }
    }
  }
  if (mode==='planner'||mode==='size') {
    // Only the explicit copy action shares a fragment, never a request parameter.
    const from = location.hash.slice(1).split(',');
    if(from.length === fields.length+1 && from.shift()===mode &&
      from.every((v,i)=>{
        if(!/^\d{1,4}(?:\.\d{1,2})?$/.test(v)) return false;
        const clone=fields[i].cloneNode(true);
        clone.value=v;
        return clone.value!=='' && clone.validity.valid;
      })) fields.forEach((f,i)=>{f.value=from[i]});
    const save=document.createElement('button');
    save.type='button';
    save.className='copylink';
    save.textContent=local('Kopieer link met deze maten','Copy link with these dimensions','Link mit diesen Maßen kopieren');
    const note=document.createElement('span');
    note.setAttribute('role','status');
    note.className='copied';
    widget.append(save,note);
    widget.addEventListener('input',()=>{note.replaceChildren()});
    save.addEventListener('click',async()=>{
      if(!fields.every(field=>field.reportValidity())) return;
      const link=location.origin+location.pathname+'#'+[mode,...fields.map(f=>f.value)].join(',');
      try {
        await navigator.clipboard.writeText(link);
        note.textContent=local('Link gekopieerd','Link copied','Link kopiert');
      } catch {
        const a=document.createElement('a');
        a.href=link;
        a.textContent=local('Kopieer deze link','Copy this link','Diesen Link kopieren');
        note.replaceChildren(a);
      }
    });
  }
  widget.addEventListener('input',update);
  widget.addEventListener('change',update);
  window.addEventListener('pageshow',update);
  update();
  widget.hidden = false;
}
