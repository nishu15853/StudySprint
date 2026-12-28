const select = selector => document.querySelector(selector);
const form = select('form');
const [topic, subject] = form.querySelectorAll('input');
const filters = [...document.querySelectorAll('nav button')];
const key = 'studySprint.v1';
let active = 0;
let tasks = [
  {title:'Trace Dijkstra’s algorithm', course:'DAA', done:false},
  {title:'Practice Hasse diagrams', course:'Discrete Mathematics', done:false},
  {title:'Review boundary value analysis', course:'Software Testing', done:true}
];
function warn() {
  select('footer').textContent = 'Storage unavailable. Changes may be lost on reload.';
}
try {
  const saved = localStorage.getItem(key);
  if (saved) tasks = JSON.parse(saved);
} catch { warn(); }

function save() {
  try { localStorage.setItem(key, JSON.stringify(tasks)); }
  catch { warn(); }
  render();
}

function render() {
  const count = tasks.filter(t => t.done).length;
  const progress = Math.round(100 * count / (tasks.length || 1));
  select('#summary').textContent = count + ' of ' + tasks.length + ' topics completed';
  select('#percent').textContent = progress + '%';
  select('#ring').style.background = 'conic-gradient(#cefc86 '+progress+'%,#387067 0)';
  filters.forEach((button,i) => button.setAttribute('aria-pressed',i === active));
  const list = select('ul');
  list.replaceChildren();
  tasks.forEach((task,index) => {
    if (active && task.done !== (active === 2)) return;
    const row = document.createElement('li');
    row.innerHTML = '<input type="checkbox"><div><small></small><span></span></div><button>Delete</button>';
    row.querySelector('small').textContent = task.course;
    row.querySelector('span').textContent = task.title;
    const box = row.querySelector('input');
    box.checked = task.done;
    box.setAttribute('aria-label',task.title);
    box.onchange = () => { task.done = box.checked; save(); };
    row.querySelector('button').onclick = () => {
      if (confirm('Delete “'+task.title+'”?')) {
        tasks.splice(index,1);
        save();
      }
    };
    list.append(row);
  });
  select('#notice').textContent = list.children.length ? '' :
    ['Add a topic to start your list.', 'No topics left to revise.', 'No completed topics yet.'][active];
}

filters.forEach((button,i) => button.onclick = () => { active = i; render(); });
form.onsubmit = event => {
  event.preventDefault();
  if (!topic.value.trim() || !subject.value.trim()) {
    select('#notice').textContent = 'Enter both a topic and a subject.';
    return;
  }
  tasks.unshift({title:topic.value.trim(), course:subject.value.trim(), done:false});
  active = 0;
  form.reset();
  topic.focus();
  save();
};
select('time').textContent = new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
render();
