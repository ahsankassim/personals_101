const { Plugin, ItemView, Modal, Setting, Notice, TFile, MarkdownView, setIcon, Menu } = require('obsidian');

const VIEW = 'task-flow-view';
const LONG = 'Long Tasks/Active';
const SHORT = 'Short Tasks';
const ARCHIVE = 'Long Tasks/Archive';

function now(d=new Date()) { const p=Object.fromEntries(new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'short',day:'2-digit',hour:'numeric',minute:'2-digit',hour12:true}).formatToParts(d).filter(x=>x.type!=='literal').map(x=>[x.type,x.value])); return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()}`; }
function yaml(v) { return String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
function frontmatter(fields, body='') {
  return '---\n' + Object.entries(fields).map(([k,v]) => `${k}: ${typeof v === 'string' && v ? `"${yaml(v)}"` : (v ?? '')}`).join('\n') + '\n---\n\n' + body;
}
// Set (or insert) a single frontmatter field on raw file text.
function setField(data, key, value) {
  const line = typeof value === 'string' ? `${key}: ${value ? `"${yaml(value)}"` : ''}` : `${key}: ${value}`;
  const re = new RegExp(`^${key}:.*$`, 'm');
  if (re.test(data)) return data.replace(re, line);
  return data.replace(/---\n/, `---\n${line}\n`);
}

const PRIORITY_OPTIONS = [
  { value:'',       label:'None',   color:'var(--background-modifier-border)' },
  { value:'low',    label:'Low',    color:'var(--color-green)' },
  { value:'medium', label:'Medium', color:'var(--color-yellow)' },
  { value:'high',   label:'High',   color:'var(--color-red)' },
];
const REPEAT_OPTIONS = [
  { value:'', label:'None' },
  { value:'daily', label:'Daily' },
  { value:'weekly', label:'Weekly' },
];
function priorityColor(pr){ const o = PRIORITY_OPTIONS.find(x=>x.value===(pr||'')); return o ? o.color : PRIORITY_OPTIONS[0].color; }
function modifiedAt(task){ const value=Date.parse(String(task.p.modified||'')); return Number.isFinite(value) ? value : task.f.stat.mtime; }

// ---- Calendar-style date picker (works the same on desktop and mobile) ----
class DatePicker {
  constructor(containerEl, initialValue, onChange) {
    this.onChange = onChange;
    this.value = initialValue || '';
    const init = this.value ? new Date(this.value + 'T00:00:00') : new Date();
    this.viewYear = init.getFullYear();
    this.viewMonth = init.getMonth();

    this.wrap = containerEl.createDiv({ cls: 'task-flow-datepicker' });
    this.display = this.wrap.createDiv({ cls: 'task-flow-date-display', attr: { tabindex: '0' } });
    this.display.onclick = (e) => { e.stopPropagation(); this.toggle(); };

    this.popup = document.body.createDiv({ cls: 'task-flow-date-popup' });
    this.popup.style.display = 'none';

    this.outsideHandler = (e) => { if (!this.wrap.contains(e.target) && !this.popup.contains(e.target)) this.close(); };
    document.addEventListener('click', this.outsideHandler);

    this.updateDisplay();
    this.renderPopup();
  }
  updateDisplay() {
    this.display.empty();
    const span = this.display.createSpan({ text: this.value || 'Select date' });
    if (!this.value) span.addClass('is-placeholder');
    const iconEl = this.display.createSpan({ cls: 'task-flow-date-icon' });
    setIcon(iconEl, 'calendar');
  }
  position() {
    const r = this.display.getBoundingClientRect();
    const width = Math.min(240, window.innerWidth - 16);
    let left = r.left;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    this.popup.style.position = 'fixed';
    this.popup.style.top = (r.bottom + 4) + 'px';
    this.popup.style.left = left + 'px';
  }
  toggle() { if (this.popup.style.display === 'none') { this.position(); this.popup.style.display = 'block'; this.renderPopup(); } else this.close(); }
  close() { this.popup.style.display = 'none'; }
  renderPopup() {
    this.popup.empty();
    const header = this.popup.createDiv({ cls: 'task-flow-date-header' });
    const prev = header.createEl('button', { text: '‹', cls: 'task-flow-date-nav' });
    header.createDiv({ cls: 'task-flow-date-label', text: new Date(this.viewYear, this.viewMonth, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' }) });
    const next = header.createEl('button', { text: '›', cls: 'task-flow-date-nav' });
    prev.onclick = (e) => { e.stopPropagation(); this.viewMonth--; if (this.viewMonth < 0) { this.viewMonth = 11; this.viewYear--; } this.renderPopup(); this.position(); };
    next.onclick = (e) => { e.stopPropagation(); this.viewMonth++; if (this.viewMonth > 11) { this.viewMonth = 0; this.viewYear++; } this.renderPopup(); this.position(); };

    const grid = this.popup.createDiv({ cls: 'task-flow-date-grid' });
    for (const d of ['S','M','T','W','T','F','S']) grid.createDiv({ cls: 'task-flow-date-weekday', text: d });

    const first = new Date(this.viewYear, this.viewMonth, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
    for (let i = 0; i < startDow; i++) grid.createDiv({ cls: 'task-flow-date-cell is-empty' });
    const todayStr = new Date().toISOString().slice(0, 10);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${this.viewYear}-${String(this.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const cell = grid.createDiv({ cls: 'task-flow-date-cell', text: String(day) });
      if (dateStr === this.value) cell.addClass('is-selected');
      if (dateStr === todayStr) cell.addClass('is-today');
      cell.onclick = (e) => { e.stopPropagation(); this.value = dateStr; this.updateDisplay(); this.close(); this.onChange(dateStr); };
    }

    const footer = this.popup.createDiv({ cls: 'task-flow-date-footer' });
    const clearBtn = footer.createEl('button', { text: 'Clear', cls: 'task-flow-date-clear' });
    clearBtn.onclick = (e) => { e.stopPropagation(); this.value = ''; this.updateDisplay(); this.close(); this.onChange(''); };
  }
  destroy() { document.removeEventListener('click', this.outsideHandler); this.popup.remove(); }
}

class TextModal extends Modal {
  constructor(app, title, fields, done) { super(app); this.titleText=title; this.fields=fields; this.done=done; this.values={}; this.pickers=[]; }
  onOpen() {
    this.modalEl.addClass('task-flow-modal');
    this.contentEl.empty(); this.contentEl.createEl('h2', {text:this.titleText});
    for (const f of this.fields) {
      this.values[f.key] = f.value || '';
      if (f.type === 'date') {
        const setting = new Setting(this.contentEl).setName(f.name);
        const picker = new DatePicker(setting.controlEl, this.values[f.key], v => { this.values[f.key] = v; });
        this.pickers.push(picker);
      } else if (f.type === 'select') {
        new Setting(this.contentEl).setName(f.name).addDropdown(d=>{
          for (const opt of f.options) d.addOption(opt.value, opt.label);
          d.setValue(this.values[f.key]);
          d.onChange(v=>this.values[f.key]=v);
        });
      } else if (f.type === 'textarea') {
        new Setting(this.contentEl).setName(f.name).addTextArea(t=>{
          t.setValue(this.values[f.key]); t.onChange(v=>this.values[f.key]=v); if(f.placeholder)t.setPlaceholder(f.placeholder);
          t.inputEl.onfocus=()=>setTimeout(()=>t.inputEl.scrollIntoView({block:'center', behavior:'smooth'}), 150);
        });
      } else {
        new Setting(this.contentEl).setName(f.name).addText(t=>{
          t.setValue(this.values[f.key]); t.onChange(v=>this.values[f.key]=v); if(f.placeholder)t.setPlaceholder(f.placeholder);
          t.inputEl.onfocus=()=>setTimeout(()=>t.inputEl.scrollIntoView({block:'center', behavior:'smooth'}), 150);
        });
      }
    }
    new Setting(this.contentEl).addButton(b=>b.setButtonText('Cancel').onClick(()=>this.close())).addButton(b=>b.setCta().setButtonText('Create').onClick(()=>{this.done(this.values);this.close();}));
  }
  onClose(){ for (const p of this.pickers) p.destroy(); this.pickers = []; this.contentEl.empty(); }
}

class TaskView extends ItemView {
  constructor(leaf, plugin){
    super(leaf);this.plugin=plugin;this.sortMode='due';this.sortDir=1;
    this.allSelected=false; this.visible={short:true,long:true,archive:false};
    this.collapsed={short:false,long:false,archive:false};
    this.searchQuery='';
    this._priorityPopup=null; this._priorityOutside=null; this._longPressFired=false;
  }
  getViewType(){return VIEW;} getDisplayText(){return 'Task Flow';}
  async onOpen(){await this.render();this.registerEvent(this.app.metadataCache.on('changed',()=>this.render()));this.registerEvent(this.app.vault.on('create',()=>this.render()));this.registerEvent(this.app.vault.on('delete',()=>this.render()));this.registerEvent(this.app.vault.on('rename',()=>this.render()));}
  async onClose(){ this.closePriorityPicker(); }

  async render(){
    this.closePriorityPicker();
    const e=this.containerEl.children[1];e.empty();e.addClass('task-flow-view');

    const head=e.createDiv({cls:'task-flow-header'});
    const title=head.createDiv();title.createEl('h1',{text:'Task Flow'});title.createEl('p',{text:'Organize, plan and get things done.'});

    const newBtnWrap = head.createDiv({cls:'task-flow-new-btn'});
    const mainBtn = newBtnWrap.createEl('button',{cls:'task-flow-new-main'});
    setIcon(mainBtn.createSpan({cls:'task-flow-new-icon'}),'plus');
    mainBtn.createSpan({text:'New task'});
    mainBtn.onclick=()=>this.plugin.newLong();
    const chevronBtn = newBtnWrap.createEl('button',{cls:'task-flow-new-chevron'});
    setIcon(chevronBtn,'chevron-down');
    chevronBtn.onclick=(evt)=>{
      const menu=new Menu();
      menu.addItem(i=>i.setTitle('New long task').setIcon('clock').onClick(()=>this.plugin.newLong()));
      menu.addItem(i=>i.setTitle('New short task').setIcon('zap').onClick(()=>this.plugin.newShort()));
      menu.showAtMouseEvent(evt);
    };

    const bar=e.createDiv({cls:'task-flow-toolbar'});
    const filters=bar.createDiv({cls:'task-flow-filters'});
    this.filterButton(filters,'All tasks',this.allSelected,()=>{
      this.allSelected=true;this.visible={short:true,long:true,archive:true};this.render();
    });
    for(const [k,t] of [['short','Short'],['long','Long'],['archive','Archive']]){
      this.filterButton(filters,t,!this.allSelected&&this.visible[k],()=>{
        if(this.allSelected){
          this.allSelected=false;
          this.visible={short:false,long:false,archive:false};
          this.visible[k]=true;
        } else {
          this.visible[k]=!this.visible[k];
          if(!this.visible.short&&!this.visible.long&&!this.visible.archive) this.allSelected=true;
        }
        this.render();
      });
    }

    const sortLabel=bar.createEl('label',{text:'Sort by ',cls:'task-flow-sort-label'});
    const sort=sortLabel.createEl('select',{cls:'task-flow-sort-select'});
    for(const [v,t] of [['due','Due date'],['title','Title'],['modified','Modified'],['priority','Priority'],['tags','Tags']])sort.createEl('option',{value:v,text:t});
    sort.value=this.sortMode;sort.onchange=()=>{this.sortMode=sort.value;this.render();};
    this.btn(bar,this.sortDir===1?'↑':'↓',()=>{this.sortDir*=-1;this.render();},'task-flow-sort-direction');

    const searchWrap = bar.createDiv({cls:'task-flow-search'});
    setIcon(searchWrap.createSpan({cls:'task-flow-search-icon'}),'search');
    const searchInput = searchWrap.createEl('input',{type:'text', attr:{placeholder:'Search tasks…'}});
    searchInput.value = this.searchQuery;
    searchInput.oninput = () => {
      this.searchQuery = searchInput.value;
      const caret = searchInput.selectionStart;
      this.render().then(()=>{
        const el = this.containerEl.querySelector('.task-flow-search input');
        if (el) { el.focus(); try{ el.setSelectionRange(caret, caret); }catch(e){} }
      });
    };
    searchWrap.onclick = () => searchInput.focus();

    const jumpWrap = bar.createDiv({cls:'task-flow-jumpto'});
    setIcon(jumpWrap.createSpan({cls:'task-flow-jumpto-icon'}),'calendar');
    const jump = jumpWrap.createEl('select');
    jump.createEl('option', {value:'', text:'Jump to…'});
    for(const [v,t] of [['short','Short Tasks'],['long','Long Tasks'],['archive','Archives']])jump.createEl('option',{value:v,text:t});
    jump.onchange=()=>{const target=this.containerEl.querySelector(`.task-flow-section[data-section="${jump.value}"]`);if(target)target.scrollIntoView({behavior:'smooth'});jump.value='';};

    if(this.visible.short)this.section(e,'Short tasks','short','zap');
    if(this.visible.long)this.section(e,'Long tasks','long','clock');
    if(this.visible.archive)this.section(e,'Archives','archive','archive');
  }

  btn(parent,text,fn,cls=''){const b=parent.createEl('button',{text,cls});b.onclick=fn;return b;}
  filterButton(parent,text,active,fn){const b=parent.createEl('button',{text,cls:'task-flow-filter'});if(active)b.addClass('is-active');b.onclick=fn;}

  // ---- priority swatch picker ----
  openPriorityPicker(anchorEl, file){
    this.closePriorityPicker();
    const popup = document.body.createDiv({cls:'task-flow-swatch-popup'});
    for (const opt of PRIORITY_OPTIONS){
      const row = popup.createDiv({cls:'task-flow-swatch-row'});
      const dot = row.createSpan({cls:'task-flow-swatch-dot'});
      dot.style.background = opt.color;
      row.createSpan({text: opt.label});
      row.onclick = async (e) => { e.stopPropagation(); await this.plugin.updateField(file,'priority',opt.value); this.closePriorityPicker(); };
    }
    const r = anchorEl.getBoundingClientRect();
    const width = 150;
    let left = r.left;
    if (left+width > window.innerWidth-8) left = Math.max(8, window.innerWidth-width-8);
    popup.style.position='fixed';
    popup.style.top = (r.bottom+4)+'px';
    popup.style.left = left+'px';
    this._priorityPopup = popup;
    setTimeout(()=>{
      this._priorityOutside = (e)=>{ if(!popup.contains(e.target)) this.closePriorityPicker(); };
      document.addEventListener('click', this._priorityOutside);
    }, 0);
  }
  closePriorityPicker(){
    if (this._priorityPopup) { this._priorityPopup.remove(); this._priorityPopup=null; }
    if (this._priorityOutside) { document.removeEventListener('click', this._priorityOutside); this._priorityOutside=null; }
  }

  // ---- right-click (desktop) / long-press (mobile) row menu ----
  attachRowMenu(row, file, mode){
    const open = (x,y) => {
      const menu = new Menu();
      menu.addItem(i=>i.setTitle('Rename').setIcon('pencil').onClick(()=>this.plugin.renameTask(file)));
      menu.addItem(i=>i.setTitle('Duplicate').setIcon('copy').onClick(()=>this.plugin.duplicateTask(file)));
      if (mode!=='short'){
        menu.addItem(i=>i.setTitle('Set due date').setIcon('calendar').onClick(()=>this.plugin.setDueDate(file)));
      }
      menu.addItem(i=>i.setTitle('Set repeat').setIcon('repeat').onClick(()=>this.plugin.setRepeat(file)));
      menu.addSeparator();
      menu.addItem(i=>i.setTitle('Delete').setIcon('trash-2').onClick(()=>this.plugin.deleteTask(file)));
      menu.showAtPosition({x,y});
    };
    row.oncontextmenu = (e) => { e.preventDefault(); open(e.clientX, e.clientY); };
    let timer=null, sx=0, sy=0, moved=false;
    row.addEventListener('touchstart',(e)=>{
      const t=e.touches[0]; sx=t.clientX; sy=t.clientY; moved=false;
      timer=setTimeout(()=>{ if(!moved){ this._longPressFired=true; open(sx,sy); setTimeout(()=>{this._longPressFired=false;},350); } }, 550);
    }, {passive:true});
    const cancel=()=>{ if(timer){clearTimeout(timer); timer=null;} };
    row.addEventListener('touchmove',()=>{ moved=true; cancel(); }, {passive:true});
    row.addEventListener('touchend', cancel);
    row.addEventListener('touchcancel', cancel);
  }

  section(parent,label,mode,iconName){
    const wrap=parent.createDiv({cls:'task-flow-section'});
    wrap.dataset.section=mode;

    const folder=mode==='archive'?ARCHIVE:(mode==='short'?SHORT:LONG);
    let files=this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(folder+'/'));
    const today=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',year:'numeric',month:'short',day:'2-digit'}).format(new Date());
    const baseProps=files.map(f=>({f,p:this.app.metadataCache.getFileCache(f)?.frontmatter||{}})).filter(x=>mode!=='short'||!x.p.completed||String(x.p.completed_at||'').startsWith(today));
    const tags=x=>{const t=x.p.tags||[];return(Array.isArray(t)?t:[t]).map(String).join(', ');};

    const q=(this.searchQuery||'').trim().toLowerCase();
    const props = q ? baseProps.filter(x=>x.f.basename.toLowerCase().includes(q)||tags(x).toLowerCase().includes(q)) : baseProps.slice();

    const headerRow=wrap.createDiv({cls:'task-flow-section-header'});
    const left=headerRow.createDiv({cls:'task-flow-section-title'});
    setIcon(left.createSpan({cls:'task-flow-section-icon'}),iconName);
    left.createEl('h2',{text:label});
    const right=headerRow.createDiv({cls:'task-flow-section-right'});
    right.createSpan({cls:'task-flow-count', text:`${props.length} task${props.length===1?'':'s'}`});
    const chevron=right.createSpan({cls:'task-flow-chevron'});
    setIcon(chevron,'chevron-down');
    if(this.collapsed[mode]) chevron.addClass('is-collapsed');
    headerRow.onclick=()=>{this.collapsed[mode]=!this.collapsed[mode];this.render();};

    if (mode==='long'){
      const archiveFiles=this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(ARCHIVE+'/'));
      const total=baseProps.length+archiveFiles.length;
      const pct= total ? Math.round(archiveFiles.length/total*100) : 0;
      const barWrap=wrap.createDiv({cls:'task-flow-progress', attr:{'aria-label':`${pct}% complete`}});
      const bar=barWrap.createDiv({cls:'task-flow-progress-fill'});
      bar.style.width=pct+'%';
    }

    const body=wrap.createDiv({cls:'task-flow-section-body'});
    if(this.collapsed[mode]){ body.style.display='none'; return; }

    const table=body.createEl('table',{cls:'task-flow-table'});
    const tr=table.createEl('tr');const isShort=mode==='short';
    for(const h of (isShort?['Done','Task','Priority','Modified','Action']:['Done','Task','Due','Priority','Modified','Tags']))tr.createEl('th',{text:h});

    props.sort((a,b)=>{if(this.sortMode==='title')return a.f.basename.localeCompare(b.f.basename);if(this.sortMode==='modified')return modifiedAt(b)-modifiedAt(a);if(this.sortMode==='priority')return PRIORITY_OPTIONS.findIndex(x=>x.value===(a.p.priority||''))-PRIORITY_OPTIONS.findIndex(x=>x.value===(b.p.priority||''))||a.f.basename.localeCompare(b.f.basename);if(this.sortMode==='tags')return tags(a).localeCompare(tags(b))||a.f.basename.localeCompare(b.f.basename);return String(a.p.due||'9999-12-31').localeCompare(String(b.p.due||'9999-12-31'))||modifiedAt(b)-modifiedAt(a);});
    if(this.sortDir===-1)props.reverse();
    if(!props.length){body.createEl('p',{text: q ? 'No matching tasks.' : 'No tasks yet.',cls:'task-flow-empty'});return;}

    const todayISO=new Date().toISOString().slice(0,10);
    for(const {f,p} of props){
      const row=table.createEl('tr');if(p.completed&&isShort)row.addClass('task-flow-completed');

      const c=row.createEl('td');const cb=c.createEl('input',{type:'checkbox'});cb.checked=!!p.completed;cb.onchange=()=>this.plugin.toggle(f,cb.checked,mode);

      const titleCell=row.createEl('td',{cls:'task-title',text:f.basename});
      titleCell.onclick=()=>{ if(this._longPressFired) return; this.plugin.open(f); };

      if(isShort){
        const prCell=row.createEl('td');
        const dotWrap=prCell.createSpan({cls:'task-flow-priority-dot-wrap'});
        const dot=dotWrap.createSpan({cls:'task-flow-priority-dot'});
        dot.style.background=priorityColor(p.priority);
        dotWrap.onclick=(e)=>{e.stopPropagation();this.openPriorityPicker(dotWrap,f);};
        row.createEl('td',{text:p.modified||this.plugin.formatTime(f.stat.mtime)});
        const a=row.createEl('td');const move=a.createEl('button',{text:'→ Long',cls:'task-flow-move-btn'});move.onclick=(e)=>{e.stopPropagation();this.plugin.promote(f);};
      } else {
        const dueCell=row.createEl('td',{text:p.due||'—'});
        if(mode==='long'&&p.due&&!p.completed&&p.due<todayISO) dueCell.addClass('task-flow-overdue');
        const prCell=row.createEl('td');
        const dotWrap=prCell.createSpan({cls:'task-flow-priority-dot-wrap'});
        const dot=dotWrap.createSpan({cls:'task-flow-priority-dot'});
        dot.style.background=priorityColor(p.priority);
        dotWrap.onclick=(e)=>{e.stopPropagation();this.openPriorityPicker(dotWrap,f);};
        row.createEl('td',{text:p.modified||this.plugin.formatTime(f.stat.mtime)});
        const tagCell=row.createEl('td');
        const tagList=Array.isArray(p.tags)?p.tags:(p.tags?[p.tags]:[]);
        if(!tagList.length) tagCell.setText('—'); else for(const t of tagList) tagCell.createSpan({cls:'task-flow-tag-chip',text:String(t)});
      }

      this.attachRowMenu(row, f, mode);
    }
  }
}

module.exports = class TaskFlow extends Plugin {
  async onload(){
    this.taskSignatures=new Map();
    this.registerView(VIEW,l=>new TaskView(l,this));this.addRibbonIcon('check-square','Open Task Flow',()=>this.openView());this.addCommand({id:'open-task-flow',name:'Open Task Flow',callback:()=>this.openView()});this.addCommand({id:'new-short-task',name:'New short task',callback:()=>this.newShort()});this.addCommand({id:'new-long-task',name:'New long task',callback:()=>this.newLong()});this.ensureFolders().catch(()=>{});this.cleanupShortTasks().catch(()=>{});this.registerInterval(window.setInterval(()=>this.cleanupShortTasks().catch(()=>{}),6*60*60*1000));
    this.app.workspace.onLayoutReady(()=>this.seedTaskSignatures());
    this.registerEvent(this.app.metadataCache.on('changed',file=>this.trackTaskModification(file)));
  }
  async ensureFolders(){for(const p of ['Tasks','Long Tasks','Long Tasks/Active','Long Tasks/Archive','Short Tasks']){try{if(!this.app.vault.getAbstractFileByPath(p))await this.app.vault.createFolder(p);}catch(e){if(!(await this.app.vault.adapter.exists(p)))throw e;}}}
  formatTime(ms){return now(new Date(ms));}
  // Short tasks marked complete are auto-cleared 3 days after completion (unchanged).
  async cleanupShortTasks(){const cutoff=Date.now()-72*60*60*1000;let count=0;for(const file of this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(SHORT+'/'))){const p=this.app.metadataCache.getFileCache(file)?.frontmatter||{};if(p.completed&&p.completed_at){const stamp=Date.parse(String(p.completed_at));if(Number.isFinite(stamp)&&stamp<cutoff){await this.app.vault.trash(file,false);count++;}}}if(count)new Notice(`${count} completed short task${count===1?'':'s'} cleaned up.`);}
  async openView(){const leaf=this.app.workspace.getLeaf(true);await leaf.setViewState({type:VIEW,active:true});this.app.workspace.revealLeaf(leaf);}

  async newShort(){
    new TextModal(this.app,'New short task',[
      {key:'title',name:'Task name',placeholder:'Short task name'},
      {key:'priority',name:'Priority',type:'select',options:PRIORITY_OPTIONS.map(o=>({value:o.value,label:o.label}))},
      {key:'repeat',name:'Repeat',type:'select',options:REPEAT_OPTIONS},
      {key:'description',name:'Description',type:'textarea'},
    ],async v=>{
      if(!v.title?.trim())return;const t=now();
      await this.app.vault.create(`${SHORT}/${v.title.trim()}.md`,frontmatter({type:'short',completed:false,priority:v.priority||'',repeat:v.repeat||'',created:t,modified:t},v.description||''));
    }).open();
  }

  async newLong(){
    new TextModal(this.app,'New long task',[
      {key:'title',name:'Task name',placeholder:'Task name'},
      {key:'due',name:'Due date',type:'date'},
      {key:'priority',name:'Priority',type:'select',options:PRIORITY_OPTIONS.map(o=>({value:o.value,label:o.label}))},
      {key:'repeat',name:'Repeat',type:'select',options:REPEAT_OPTIONS},
      {key:'description',name:'Description',type:'textarea'},
    ],async v=>{
      if(!v.title?.trim())return;const t=now();
      await this.app.vault.create(`${LONG}/${v.title.trim()}.md`,frontmatter({type:'long',completed:false,due:v.due||'',priority:v.priority||'',repeat:v.repeat||'',created:t,modified:t},v.description||''));
    }).open();
  }

  async open(file){const leaf=this.app.workspace.getLeaf(true);await leaf.openFile(file);}

  async updateField(file, key, value){
    let data = await this.app.vault.read(file);
    data = setField(data, key, value);
    if(key!=='repeat' && this.isTaskFile(file)) data = setField(data, 'modified', now());
    await this.app.vault.modify(file, data);
  }

  async renameTask(file){
    new TextModal(this.app,'Rename task',[{key:'title',name:'New name',value:file.basename}],async v=>{
      if(!v.title?.trim())return;
      await this.touchModified(file);
      await this.app.fileManager.renameFile(file, `${file.parent.path}/${v.title.trim()}.md`);
    }).open();
  }

  async duplicateTask(file){
    const data = await this.app.vault.read(file);
    const cleaned = data.replace(/^completed:.*$/m,'completed: false').replace(/^completed_at:.*$/m,'');
    let base = `${file.basename} (copy)`, target = `${file.parent.path}/${base}.md`, i = 2;
    while (this.app.vault.getAbstractFileByPath(target)) { target = `${file.parent.path}/${base} ${i}.md`; i++; }
    await this.app.vault.create(target, cleaned);
    new Notice('Task duplicated.');
  }

  async setDueDate(file){
    const existing = this.app.metadataCache.getFileCache(file)?.frontmatter?.due || '';
    new TextModal(this.app,'Set due date',[{key:'due',name:'Due date',type:'date',value:existing}],async v=>{
      await this.updateField(file,'due', v.due||'');
    }).open();
  }

  async setRepeat(file){
    const existing = this.app.metadataCache.getFileCache(file)?.frontmatter?.repeat || '';
    new TextModal(this.app,'Set repeat',[{key:'repeat',name:'Repeat',type:'select',options:REPEAT_OPTIONS,value:existing}],async v=>{
      await this.updateField(file,'repeat', v.repeat||'');
    }).open();
  }

  async deleteTask(file){
    await this.app.vault.trash(file, false);
    new Notice('Task deleted.');
  }

  isLongTask(file){return file.path.startsWith(LONG+'/')||file.path.startsWith(ARCHIVE+'/');}
  isTaskFile(file){return this.isLongTask(file)||file.path.startsWith(SHORT+'/');}
  async touchModified(file){
    if(!this.isTaskFile(file))return;
    const data=await this.app.vault.read(file);
    await this.app.vault.modify(file,setField(data,'modified',now()));
  }
  async seedTaskSignatures(){
    for(const file of this.app.vault.getMarkdownFiles()){
      if(this.isTaskFile(file)) this.taskSignatures.set(file.path,await this.taskSignature(file));
    }
  }
  async taskSignature(file){
    const cache=this.app.metadataCache.getFileCache(file)?.frontmatter||{};
    const raw=await this.app.vault.read(file);
    return JSON.stringify({due:cache.due||'',priority:cache.priority||'',tags:cache.tags||[],description:raw.replace(/^---[\s\S]*?---\n?/, '')});
  }
  async trackTaskModification(file){
    if(!this.isTaskFile(file))return;
    const next=await this.taskSignature(file), previous=this.taskSignatures.get(file.path);
    this.taskSignatures.set(file.path,next);
    if(previous!==undefined&&previous!==next) await this.touchModified(file);
  }

  async toggle(file,checked,mode){
    const cache=this.app.metadataCache.getFileCache(file)?.frontmatter||{};
    let data=await this.app.vault.read(file);
    data=data.replace(/^completed:.*$/m,`completed: ${checked}`);
    const t=now();
    if(checked)data=data.replace(/^completed_at:.*$/m,'').replace(/---\n/,`---\ncompleted_at: "${t}"\n`);

    if(checked && cache.repeat){ await this.createNextOccurrence(file, cache, mode).catch(()=>{}); }

    if(mode==='archive'&&!checked){await this.app.vault.modify(file,data);await this.app.fileManager.renameFile(file,`${LONG}/${file.name}`);new Notice('Task restored to Long Tasks.');return;}
    if(mode==='long'&&checked){await this.app.vault.modify(file,data);await this.app.fileManager.renameFile(file,`${ARCHIVE}/${file.name}`);new Notice('Task archived.');return;}
    await this.app.vault.modify(file,data);
  }

  async createNextOccurrence(file, cache, mode){
    if (mode==='archive') return; // don't spawn from the archive
    const folder = mode==='short' ? SHORT : LONG;
    const title = file.basename;
    const t = now();
    let nextDue = '';
    if (cache.due){
      const d = new Date(cache.due+'T00:00:00');
      d.setDate(d.getDate() + (cache.repeat==='weekly' ? 7 : 1));
      nextDue = d.toISOString().slice(0,10);
    }
    const rawData = await this.app.vault.read(file);
    const bodyText = rawData.replace(/^---[\s\S]*?---\n\n?/,'').trim();
    const fields = mode==='short'
      ? { type:'short', completed:false, priority:cache.priority||'', repeat:cache.repeat||'', created:t, modified:t }
      : { type:'long', completed:false, due:nextDue, priority:cache.priority||'', repeat:cache.repeat||'', created:t, modified:t };
    let targetPath = `${folder}/${title}.md`;
    if (this.app.vault.getAbstractFileByPath(targetPath)) targetPath = `${folder}/${title} (${nextDue || t}).md`;
    await this.app.vault.create(targetPath, frontmatter(fields, bodyText));
    new Notice(`Recurring task created: ${title}`);
  }

  async promote(file){
    const existing = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
    new TextModal(this.app,'Transfer to long task',[
      {key:'description',name:'Description',type:'textarea'},
      {key:'due',name:'Due date',type:'date'},
      {key:'priority',name:'Priority',type:'select',options:PRIORITY_OPTIONS.map(o=>({value:o.value,label:o.label})),value:existing.priority||''},
      {key:'repeat',name:'Repeat',type:'select',options:REPEAT_OPTIONS},
    ],async v=>{
      const data=await this.app.vault.read(file);const title=file.basename;const t=now();
      const body=v.description?.trim()?v.description.trim()+'\n\n'+data.replace(/^---[\s\S]*?---\n\n?/,'').trim():data.replace(/^---[\s\S]*?---\n\n?/,'').trim();
      const next=frontmatter({type:'long',completed:false,due:v.due||'',priority:v.priority||'',repeat:v.repeat||'',created:existing.created||t,modified:t},body);
      const target=`${LONG}/${title}.md`;
      await this.app.vault.create(target,next);
      await this.app.vault.trash(file,false);
      new Notice('Transferred to Long Tasks.');
    }).open();
  }
}
