function advise(mode, [a,b,c,d]) {
  const format = (n, digits = 1) => n.toLocaleString('nl-NL', {maximumFractionDigits:digits});
  switch (mode) {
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
    case 'size': {
      const ratio = [21/9,16/9,16/10,32/9,4/3][b];
      const height = a * 2.54 / Math.hypot(1,ratio);
      return format(height*ratio) + ' cm breed en ' + format(height) + ' cm hoog, zonder rand.';
    }
    case 'wifi': return 'Ten opzichte van de kabel meet je op de werkplek ' + format(100*a/c,0) + '% en bij de router ' + format(100*b/c,0) + '%. Een uitkomst boven 100% kan bij wisselende metingen voorkomen.';
  }
}

const widget = document.querySelector('[data-calculator]');
if (widget) {
  const fields = [...widget.querySelectorAll('input,select')];
  const result = widget.querySelector('output');
  function update() {
    const values = fields.map(field => Number(field.value));
    const valid = fields.every((field,i) => field.value !== '' && Number.isFinite(values[i]) && field.validity.valid);
    result.textContent = valid ? advise(widget.dataset.calculator,values) : 'Controleer de gemarkeerde waarden en vul alle velden in.';
  }
  widget.addEventListener('input',update);
  widget.addEventListener('change',update);
  window.addEventListener('pageshow',update);
  update();
  widget.hidden = false;
}
