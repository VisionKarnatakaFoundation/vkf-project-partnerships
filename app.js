(() => {
  'use strict';
  const {projects,themes} = window.VKFData;
  const icon = window.VKFIcons;
  const config = window.VKFPayments;
  const reports = window.VKFReports;
  const main = document.querySelector('#main');
  const e = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(value);
  const lakh = value => `₹${Number((value/100000).toFixed(2))} lakh`;
  const code = p => `VKF-${String(p.id).padStart(2,'0')}`;
  const projectPath = p => `#project/${p.id}`;
  const reportPath = (p,amount) => `#report/${p.id}${validAmount(amount)?`?amount=${encodeURIComponent(amount)}`:''}`;
  const reportPDF = p => `reports/VKF-${String(p.id).padStart(2,'0')}-project-report.pdf`;
  const photo = p => `assets/projects/project-${String(p.id).padStart(2,'0')}.webp`;
  const themeFor = p => themes.find(t=>t.id===p.theme);
  let state={theme:'all',search:'',sort:'recommended'};
  let amounts={};
  let previousRoute='';
  let toastTimer;
  const splitAllocation = value => {
    const cents=Math.round(Number(value)*100);
    const coord=Math.round(cents*.1),ops=Math.round(cents*.1);
    return [(cents-coord-ops)/100,coord/100,ops/100];
  };
  const MIN_DONATION_INR = 1000;
  const validAmount = value => Number.isFinite(Number(value)) && Number(value)>=MIN_DONATION_INR && Number(value)<=100000000 && Math.abs(Number(value)*100-Math.round(Number(value)*100))<.00001;
  const plannedSplit = () => '<div class="allocation-bar" aria-label="80% project delivery, 10% coordination, 10% VKF shared operations"><span></span><span></span><span></span></div>';
  const allocationRows = amount => {
    const a=splitAllocation(amount);
    return `<div class="mini-allocation"><span>Project delivery · 80%</span><strong>${money(a[0])}</strong></div><div class="mini-allocation"><span>Coordination · 10%</span><strong>${money(a[1])}</strong></div><div class="mini-allocation"><span>VKF shared operations · 10%</span><strong>${money(a[2])}</strong></div>`;
  };
  const mail = (subject,body) => `mailto:contact@vkfoundations.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const whatsapp = message => `https://wa.me/919743003942?text=${encodeURIComponent(message)}`;
  function updateWhatsAppLinks(project,amount){
    let message=project?`Hello VKF, I would like to discuss ${code(project)}: ${project.project}.`:'Hello VKF, I would like to know more about your project partnerships.';
    if(project&&validAmount(amount))message+=` My intended contribution is ${money(Number(amount))}.`;
    document.querySelectorAll('[data-whatsapp]').forEach(link=>{link.href=whatsapp(message);});
  }
  function toast(text){
    const t=document.querySelector('#toast');t.textContent=text;t.classList.add('visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2600);
  }
  async function copyText(text){
    try{await navigator.clipboard.writeText(text);toast('Copied to clipboard');}
    catch{const input=document.createElement('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();const copied=document.execCommand('copy');input.remove();toast(copied?'Copied to clipboard':`Please copy: ${text}`);}
  }
  function journey(current){return `<div class="journey" aria-label="Partnership steps"><span class="${current===1?'active':''}">01 Choose a project</span><b>›</b><span class="${current===2?'active':''}">02 Review the plan</span><b>›</b><span class="${current===3?'active':''}">03 Payment</span></div>`;}
  function renderHome(){
    document.title='VKF | Project Partnerships';
    main.innerHTML=`
      <div class="wrap hero" id="home">
        <div class="hero-copy">
          <div class="eyebrow">Karnataka · Project partnerships</div>
          <h1>Build opportunity.<br><em>Back a project.</em></h1>
          <p class="hero-intro">Put your contribution behind a practical plan. Explore projects that equip women, growers, artisans and young people to create lasting local opportunity.</p>
          <div class="hero-actions"><a class="button" href="#projects">Explore projects ${icon('arrow')}</a><a class="text-link" href="#approach">How it works <span aria-hidden="true">${icon('external')}</span></a></div>
          <div class="hero-facts"><div><strong>50</strong><span>Project options</span></div><div><strong>5</strong><span>Areas of opportunity</span></div><div><strong>6 months</strong><span>Proposed pilot period</span></div></div>
        </div>
        <div class="hero-visual" aria-label="Illustrative project opportunities">
          <div class="visual-stamp">${icon('leaf')}LOCAL ROOTS<br>LASTING VALUE</div>
          <a class="visual-main" href="#project/1"><img src="assets/projects/project-01.webp" alt="Jute bags and products" fetchpriority="high"><div class="visual-caption"><small>Enterprise in the making</small><strong>Skills. Products.<br>New possibilities.</strong></div></a>
          <a class="visual-tile visual-tile-top" href="#project/3"><img src="assets/projects/project-03.webp" alt="Computer learning in a shared digital lab"><span class="visual-label">Digital opportunity ${icon('external')}</span></a>
          <a class="visual-tile visual-tile-bottom" href="#project/8"><img src="assets/projects/project-08.webp" alt="Areca leaf plates and bowls"><span class="visual-label">Local enterprise ${icon('external')}</span></a>
        </div>
      </div>
      <section class="promise-strip" aria-label="Partnership principles"><div class="wrap promise-inner"><p class="promise-title">A clear purpose.<br>A practical route to delivery.</p><div class="promise-item">${icon('box')}Defined project scope</div><div class="promise-item">${icon('chart')}Transparent fund allocation</div><div class="promise-item">${icon('people')}VKF-led coordination</div></div></section>
      <section class="wrap portfolio" id="projects" aria-labelledby="projects-title">
        <div class="section-heading"><div><div class="eyebrow">The project portfolio</div><h2 id="projects-title" tabindex="-1">Find a project you believe in.</h2></div><p>Choose your area of interest. Open any project to see its proposed scope, pilot budget and project report, including fund utilisation and planned results.</p></div>
        <div class="catalogue-controls"><div class="search-sort"><label class="search-box">${icon('search')}<input id="project-search" type="search" placeholder="Search projects, skills or communities…" aria-label="Search projects" value="${e(state.search)}"></label><label class="sort-wrap">Sort projects<select id="project-sort"><option value="recommended">Portfolio order</option><option value="budget-low">Pilot budget: low to high</option><option value="budget-high">Pilot budget: high to low</option><option value="name">Project name: A–Z</option></select></label></div><div class="theme-filters" aria-label="Filter by project theme"><button class="filter" data-theme="all" aria-pressed="${state.theme==='all'}">All projects <span>50</span></button>${themes.map(t=>`<button class="filter" data-theme="${t.id}" aria-pressed="${state.theme===t.id}">${icon(t.icon)}${e(t.label)} <span>${projects.filter(p=>p.theme===t.id).length}</span></button>`).join('')}</div></div>
        <div class="results-line"><span id="result-count" role="status" aria-live="polite"></span><span>Proposed pilot budgets · INR</span><button id="reset-filters" hidden>Clear filters</button></div>
        <div class="project-grid" id="project-grid"></div>
        <p class="catalogue-note">These are proposed pilot opportunities. Budgets and participant numbers are planning estimates; the final location, delivery arrangements and itemised costs will be agreed before commitment. Existing premises and basic utilities are assumed. Images illustrate project concepts.</p>
      </section>
      <section class="approach" id="approach" aria-labelledby="approach-title"><div class="wrap"><div class="section-heading"><div><div class="eyebrow">How partnership works</div><h2 id="approach-title" tabindex="-1">Your purpose. A plan. A next step.</h2></div><p>A project partnership brings the contribution, local delivery and progress review into one agreed plan.</p></div><div class="steps"><article class="step"><span class="step-num">01 / CHOOSE</span><h3>Start with a project.</h3><p>Pick the opportunity that fits your interests. Review the intended participants, funded inputs and proposed results.</p></article><article class="step"><span class="step-num">02 / ALIGN & SUPPORT</span><h3>Make the plan concrete.</h3><p>Confirm the project scope with VKF, choose your contribution and use VKF’s confirmed payment instructions when available.</p></article><article class="step"><span class="step-num">03 / REVIEW & REPEAT</span><h3>Build on what works.</h3><p>Agree progress reporting and review pilot evidence. Expand or renew support when delivery and continued demand justify the next cycle.</p></article></div></div></section>
      <section class="wrap allocation-band" aria-labelledby="allocation-title"><div><div class="eyebrow">Every contribution has a job</div><h2 id="allocation-title">Fund delivery.<br>Enable the work behind it.</h2><p>The proposed pilot allocation supports project inputs as well as the coordination and shared operations needed to deliver them.</p></div><div>${plannedSplit()}<div class="allocation-row"><span><i></i>Project delivery</span><strong>80%</strong></div><div class="allocation-row"><span><i></i>Coordination & monitoring</span><strong>10%</strong></div><div class="allocation-row"><span><i></i>VKF shared operations</span><strong>10%</strong></div><p class="allocation-help">A proposed planning allocation, subject to the final agreed project budget. Each project page shows the rupee amounts.</p></div></section>
      <section class="wrap contact-section" id="contact"><div><div class="eyebrow">Let’s build the next opportunity</div><h2 tabindex="-1">Have a project or a place in mind?</h2><p>Talk with VKF about the scope, location and reporting you would like to support, or explore a portfolio partnership across several projects.</p></div><div class="contact-actions"><a class="button" href="mailto:contact@vkfoundations.org?subject=VKF%20project%20partnership">Connect with VKF <span aria-hidden="true">${icon('external')}</span></a><a class="button button-whatsapp" data-whatsapp href="https://wa.me/919743003942" target="_blank" rel="noopener noreferrer">WhatsApp VKF</a><a class="button button-light" href="tel:+919743003942">Call +91 9743003942</a></div></section>`;
    document.querySelector('#project-sort').value=state.sort;
    document.querySelector('#project-search').addEventListener('input',ev=>{state.search=ev.target.value;renderCards();});
    document.querySelector('#project-sort').addEventListener('change',ev=>{state.sort=ev.target.value;renderCards();});
    document.querySelectorAll('[data-theme]').forEach(button=>button.addEventListener('click',()=>{state.theme=button.dataset.theme;document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===state.theme));renderCards();}));
    document.querySelector('#reset-filters').addEventListener('click',resetFilters);
    renderCards();
  }
  function resetFilters(){state={theme:'all',search:'',sort:'recommended'};document.querySelector('#project-search').value='';document.querySelector('#project-sort').value='recommended';document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme==='all'));renderCards();}
  function renderCards(){
    const terms=state.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let matches=projects.filter(p=>(state.theme==='all'||p.theme===state.theme)&&terms.every(term=>`${p.project} ${p.title} ${p.cause} ${p.unit} ${p.funds} ${themeFor(p).label} ${code(p)}`.toLowerCase().includes(term)));
    if(state.sort==='budget-low')matches.sort((a,b)=>a.ask-b.ask||a.id-b.id);
    if(state.sort==='budget-high')matches.sort((a,b)=>b.ask-a.ask||a.id-b.id);
    if(state.sort==='name')matches.sort((a,b)=>a.title.localeCompare(b.title));
    document.querySelector('#result-count').innerHTML=`<strong>${matches.length}</strong> of 50 projects${state.theme!=='all'?` · ${e(themes.find(t=>t.id===state.theme).label)}`:''}`;
    document.querySelector('#reset-filters').hidden=state.theme==='all'&&!state.search&&state.sort==='recommended';
    document.querySelector('#project-grid').innerHTML=matches.length?matches.map(p=>`<a class="project-card" href="${projectPath(p)}" aria-label="View ${e(p.project)}, proposed pilot budget ${e(lakh(p.ask))}"><div class="card-media"><img src="${photo(p)}" alt="${e(p.imageAlt)}" loading="lazy" width="320" height="200"><span class="card-tag">${e(themeFor(p).label)}</span></div><div class="card-content"><div class="card-heading"><div class="card-icon">${icon(p.icon)}</div><div><h3>${e(p.title)}</h3><p class="card-id">PROJECT ${String(p.id).padStart(2,'0')}</p></div></div><p class="card-cause">${e(p.cause)}</p><div class="card-bottom"><div><small>Proposed pilot budget</small><strong>${lakh(p.ask)}</strong></div><span class="card-action">Project & report</span></div></div></a>`).join(''):`<div class="empty-state"><h3>No projects found.</h3><p>Try a different keyword or explore all five themes.</p><button class="button button-light" id="empty-reset">Show all projects</button></div>`;
    document.querySelector('#empty-reset')?.addEventListener('click',resetFilters);
  }
  function renderProject(p){
    document.title=`${p.title} | VKF Project Partnerships`;
    const theme=themeFor(p),amount=amounts[p.id]||5000;
    const next=projects[(p.id)%projects.length];
    main.innerHTML=`<div class="wrap"><div class="page-top"><a class="back-link" href="#projects">${icon('back')}All projects</a>${journey(2)}</div><div class="detail-layout"><article class="detail-content"><div class="detail-topline"><span class="tag">${icon(theme.icon)}${e(theme.label)}</span><span class="project-code">${code(p)} · PROPOSED PILOT</span></div><h1 tabindex="-1">${e(p.project)}</h1><p class="detail-lede">${e(p.cause)}.</p><figure class="detail-visual"><img src="${photo(p)}" alt="${e(p.imageAlt)}" width="760" height="450"><figcaption>Illustrative project image</figcaption></figure><div class="detail-facts"><div><div class="detail-fact-label">${icon('people')}Planned pilot reach</div><p>${e(p.unit)}</p></div><div><div class="detail-fact-label">${icon('clock')}Pilot period & location</div><p>${p.months} months · Karnataka<br>Local site to be agreed with VKF</p></div></div><section class="report-callout" aria-labelledby="report-preview-title"><div><span class="report-overline">Your project review</span><h2 id="report-preview-title">See the full project report.</h2><p>Review the delivery milestones, detailed planning budget, progress measures and next-cycle plan before contributing.</p></div><div class="report-callout-actions"><a class="button button-light report-review-link" href="${reportPath(p,amount)}">View project report</a><a class="report-download" href="${reportPDF(p)}" download="${code(p)}-project-report.pdf">Download report (PDF)</a></div></section><section class="detail-section"><h2>What your contribution enables</h2><p>${e(p.funds)}.</p><ul class="funds-list"><li>${icon('check')}Shared assets, training or access for the agreed group</li><li>${icon('check')}Delivery coordination and monitoring</li><li>${icon('check')}A defined pilot and documented progress</li><li>${icon('check')}A review before renewal or expansion</li></ul></section><section class="detail-section"><h2>How the pilot budget will be used</h2><p>The proposed full-pilot budget is ${lakh(p.ask)}. Contributions support this agreed project allocation.</p><div class="project-budget">${plannedSplit()}<div class="budget-line"><div>Project delivery<small>Project-specific equipment, inputs, training and delivery activities.</small></div><b>80%</b><strong>${money(p.direct)}</strong></div><div class="budget-line"><div>Coordination & monitoring<small>Participant mobilisation, implementation coordination and progress tracking.</small></div><b>10%</b><strong>${money(p.coordination)}</strong></div><div class="budget-line"><div>VKF shared operations<small>Shared programme staff, administration, finance and organisational support.</small></div><b>10%</b><strong>${money(p.opex)}</strong></div><div class="budget-line budget-total"><div>Total proposed pilot budget</div><b>100%</b><strong>${money(p.ask)}</strong></div></div></section><section class="detail-section"><h2>Planned results & reporting</h2><div class="result-box">${e(p.results)}.</div><p style="margin-top:13px">These are proposed pilot targets. Reporting milestones and evidence will be agreed in the final project plan.</p></section><section class="detail-section"><h2>Preparing for delivery</h2><p>${e(p.launch)}.</p></section><section class="detail-section"><h2>How the next cycle can work</h2><p>${e(p.renewal)}.</p><p style="margin-top:11px">The next cycle depends on actual utilisation, operating costs and demand. Any reinvestment or recovery arrangement will be agreed before launch; donations do not carry a financial return.</p></section><p class="catalogue-note">This is a proposed pilot, with estimated costs and participant targets. Final itemised costs, site arrangements and required approvals will be confirmed before commitment. The budget assumes existing premises and basic utilities.</p><div class="detail-bottom-links"><a href="#projects">${icon('back')}Explore the portfolio</a><a href="${projectPath(next)}">Next project ${icon('arrow')}</a></div></article><aside class="details-summary" aria-label="Choose your contribution"><div class="summary-inner"><p class="summary-kicker">Total proposed pilot budget</p><div class="summary-budget">${lakh(p.ask)}</div><p class="summary-description">Support a share of this pilot or discuss the full project with VKF.</p><div class="summary-divider"></div><form id="contribution-form" novalidate><label class="amount-label" for="contribution-amount">Choose your contribution</label><div class="amount-presets">${[1000,5000,10000,25000].map(v=>`<button type="button" class="amount-button" data-amount="${v}" aria-pressed="${amount===v}">${money(v)}</button>`).join('')}</div><div class="amount-input"><span aria-hidden="true">₹</span><input id="contribution-amount" name="amount" type="number" inputmode="decimal" min="1000" max="100000000" step="0.01" value="${amount}" aria-describedby="amount-help amount-error" autocomplete="off"></div><p class="input-help" id="amount-help">Minimum contribution is ₹1,000. Enter any amount from ₹1,000 upwards.</p><button type="button" class="full-pilot" id="full-pilot">Choose the full pilot budget · ${lakh(p.ask)}</button><div class="your-allocation"><h3>Proposed use of your contribution</h3><div id="live-allocation">${allocationRows(amount)}</div></div><p class="input-error" id="amount-error" aria-live="polite"></p><button class="button button-wide" type="submit">Review report & continue</button><p class="summary-note">Project scope and payment instructions must be confirmed with VKF before transfer.</p></form></div><div class="summary-foot">Planning a larger partnership?<br><a href="${mail(`Partnership discussion: ${code(p)} — ${p.project}`,`Hello VKF,\n\nI would like to discuss ${code(p)}: ${p.project}.\n\nPlease share the final scope, itemised budget and next steps.\n\nName / organisation:\nContact number:\nPreferred location:\n`)}">Discuss this project with VKF ${icon('external')}</a></div></aside></div></div>`;
    const input=document.querySelector('#contribution-amount');
    const update=()=>{
      const value=Number(input.value),valid=input.value.trim()!==''&&validAmount(value);
      if(valid){amounts[p.id]=value;document.querySelectorAll('.report-review-link').forEach(link=>{link.href=reportPath(p,value);});updateWhatsAppLinks(p,value);}
      document.querySelectorAll('[data-amount]').forEach(b=>b.setAttribute('aria-pressed',valid&&Number(b.dataset.amount)===value));
      document.querySelector('#live-allocation').innerHTML=valid?allocationRows(value):'<p class="input-help">Enter ₹1,000 or more to see its proposed allocation.</p>';
      input.removeAttribute('aria-invalid');document.querySelector('#amount-error').textContent='';
    };
    input.addEventListener('input',update);
    document.querySelectorAll('[data-amount]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.amount;update();}));
    document.querySelector('#full-pilot').addEventListener('click',()=>{input.value=p.ask;update();});
    document.querySelector('#contribution-form').addEventListener('submit',ev=>{ev.preventDefault();const value=Number(input.value);if(!input.value.trim()||!validAmount(value)){input.setAttribute('aria-invalid','true');document.querySelector('#amount-error').textContent='Minimum contribution is ₹1,000. Enter an amount from ₹1,000 to ₹10 crore, with up to two decimal places.';input.focus();return;}amounts[p.id]=value;location.hash=`report/${p.id}?amount=${encodeURIComponent(value)}`;});
    const hostedButtonId=config.paymentButtons?.[p.id];
    if(hostedButtonId){
      const summaryInner=document.querySelector('.details-summary .summary-inner');
      if(summaryInner){
        const quickBox=document.createElement('div');
        quickBox.className='hosted-payment-wrap';
        quickBox.innerHTML=`<p class="hosted-payment-label">Or donate directly online · ${code(p)}</p><div class="hosted-payment-slot"></div>`;
        summaryInner.appendChild(quickBox);
        mountHostedPaymentButton(quickBox.querySelector('.hosted-payment-slot'),hostedButtonId);
      }
    }
  }
  function renderReport(p,query){
    const r=reports.projects.find(item=>item.id===p.id),c=reports.common;
    const raw=new URLSearchParams(query).get('amount');
    const amount=raw!==null&&validAmount(raw)?Number(raw):(amounts[p.id]||5000);
    amounts[p.id]=amount;
    document.title=`${code(p)} Project Report | VKF`;
    main.innerHTML=`<div class="wrap report-page"><div class="page-top"><a class="back-link" href="${projectPath(p)}">${icon('back')}Back to project</a>${journey(2)}</div>
      <header class="report-heading"><div><div class="eyebrow">Project report · ${code(p)}</div><h1 tabindex="-1">${e(r.title)}</h1><p>${e(r.overview)}</p><div class="report-meta"><span>${e(r.theme)}</span><span>Proposed ${r.months}-month pilot</span><span>Plan dated ${e(c.version)}</span></div></div><div class="report-heading-actions"><a class="button button-light" href="${reportPDF(p)}" download="${code(p)}-project-report.pdf">Download report (PDF)</a><button type="button" class="report-text-button" data-report-section="report-contribution">Choose contribution</button></div></header>
      <p class="report-status">${e(c.introduction)}</p>
      <nav class="report-nav" aria-label="Project report sections">${[['report-scope','Scope'],['report-work','Work plan'],['report-budget','Budget'],['report-results','Results & evidence'],['report-delivery','Delivery conditions'],['report-continuity','Next cycle']].map(([id,label])=>`<button type="button" data-report-section="${id}">${label}</button>`).join('')}</nav>
      <div class="report-layout"><article class="report-content">
        <section class="report-section" id="report-scope"><div class="report-overline">The opportunity</div><h2>Purpose and planned reach</h2><p>${e(r.overview)}</p><div class="report-facts"><div><span>Planned participants & access</span><strong>${e(r.unit)}</strong></div><div><span>Full proposed pilot budget</span><strong>${money(r.ask)}</strong></div><div><span>Delivery period & location</span><strong>${r.months} months · Karnataka</strong><p>Local site to be agreed with VKF.</p></div></div><h3>What this pilot funds</h3><p>${e(r.inputs)}</p></section>
        <section class="report-section" id="report-work"><div class="report-overline">From readiness to review</div><h2>Six-month delivery plan</h2><ol class="report-timeline">${r.phases.map(phase=>`<li><span class="report-period">${e(phase.period)}</span><div><h3>${e(phase.title)}</h3><p>${e(phase.detail)}</p></div></li>`).join('')}</ol><p class="report-small">The six-month period starts after funding, site readiness and delivery arrangements are confirmed.</p></section>
        <section class="report-section" id="report-budget"><div class="report-overline">A clear use for every contribution</div><h2>Indicative pilot budget</h2><p>The proposed total is <strong>${money(r.ask)}</strong>. Project delivery accounts for ${money(p.direct)} (80%); coordination and VKF shared operations each account for ${money(p.coordination)} (10%).</p><div class="report-table-wrap"><table class="report-table"><caption>Full-pilot planning allocation · INR</caption><thead><tr><th scope="col">Use of funds</th><th scope="col">Share</th><th scope="col">Amount</th></tr></thead><tbody>${r.budget.map((line,index)=>`<tr><th scope="row">${e(line.label)}${index===4?'<small>Participant mobilisation, implementation coordination and progress tracking.</small>':index===5?'<small>Shared programme staff, administration, finance and organisational support.</small>':''}</th><td>${line.share}%</td><td>${money(line.amount)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total proposed pilot budget</th><td>100%</td><td>${money(r.ask)}</td></tr></tfoot></table></div><p class="report-small">${e(c.budgetNote)}</p></section>
        <section class="report-section" id="report-results"><div class="report-overline">Targets and evidence</div><h2>What partners can review</h2><p class="report-targets">${e(r.targets)}</p><div class="report-measures">${r.evidence.map(([measure,record])=>`<div><h3>${e(measure)}</h3><p>${e(record)}</p></div>`).join('')}</div><p class="report-small">These are planned targets. Actual results and costs will be reported against the agreed baseline; sales, income and participant outcomes are not guaranteed.</p></section>
        <section class="report-section" id="report-delivery"><div class="report-overline">A practical route to delivery</div><h2>Readiness, roles and key risks</h2><h3>Before the pilot starts</h3><p>${e(r.conditions)}</p><h3 class="report-subheading">Proposed delivery roles</h3><dl class="report-roles">${c.roles.map(([role,detail])=>`<div><dt>${e(role)}</dt><dd>${e(detail)}</dd></div>`).join('')}</dl><h3 class="report-subheading">Key risks and planned responses</h3><div class="report-risks">${r.risks.map(([risk,response])=>`<div><h4>${e(risk)}</h4><p>${e(response)}</p></div>`).join('')}</div></section>
        <section class="report-section" id="report-continuity"><div class="report-overline">Progress that can be built on</div><h2>Continuity and the next cycle</h2><p>${e(r.renewal)}</p><p>${e(c.continuityNote)}</p></section>
        <section class="report-section"><div class="report-overline">The partner review rhythm</div><h2>Proposed reporting and review</h2><dl class="report-roles">${c.reporting.map(([period,detail])=>`<div><dt>${e(period)}</dt><dd>${e(detail)}</dd></div>`).join('')}</dl><div class="report-close"><h3>Agree the final plan with VKF.</h3><p>Confirm the site, scope, final costs, reporting milestones and official receiving details before transfer.</p><div class="report-close-actions"><a class="button button-light" href="${reportPDF(p)}" download="${code(p)}-project-report.pdf">Download report (PDF)</a><a class="report-download" href="${whatsapp(`Hello VKF, I have reviewed the project report for ${code(p)}: ${p.project}. Please help me confirm the final scope, budget and next steps.`)}" target="_blank" rel="noopener noreferrer">Discuss the report on WhatsApp</a></div></div></section>
      </article><aside class="report-contribution" id="report-contribution" aria-label="Choose your contribution after reviewing the report"><div class="report-summary-inner"><div class="report-overline">Your project partnership</div><h2>Back this plan.</h2><p class="report-small">${code(p)} · ${e(p.title)}</p><form id="report-contribution-form" novalidate><label for="report-amount">Choose your contribution · INR</label><div class="report-presets">${[1000,5000,10000,25000].map(value=>`<button type="button" data-report-amount="${value}" aria-pressed="${amount===value}">${money(value)}</button>`).join('')}</div><div class="report-amount-input"><span aria-hidden="true">₹</span><input id="report-amount" name="amount" type="number" inputmode="decimal" min="1000" max="100000000" step="0.01" value="${amount}" aria-describedby="report-amount-help report-amount-error" autocomplete="off"></div><p class="report-small" id="report-amount-help">Minimum contribution is ₹1,000. Full pilot: ${money(p.ask)}.</p><button class="report-text-button" id="report-full-pilot" type="button">Choose the full pilot budget</button><div class="report-your-allocation"><h3>Proposed use of your contribution</h3><div id="report-live-allocation">${allocationRows(amount)}</div></div><p class="report-error" id="report-amount-error" aria-live="polite"></p><button class="button button-wide" type="submit">Proceed to payment</button><p class="report-small">Confirm scope and VKF’s official payment instructions before transfer.</p></form><a class="report-download" href="${projectPath(p)}">Return to project overview</a></div></aside></div></div>`;
    document.querySelectorAll('[data-report-section]').forEach(button=>button.addEventListener('click',()=>{
      const section=document.getElementById(button.dataset.reportSection);section?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
      if(section){const heading=section.querySelector('h2');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});}
    }));
    const input=document.querySelector('#report-amount');
    const update=()=>{
      const value=Number(input.value),valid=input.value.trim()!==''&&validAmount(value);
      if(valid){amounts[p.id]=value;updateWhatsAppLinks(p,value);}
      document.querySelectorAll('[data-report-amount]').forEach(button=>button.setAttribute('aria-pressed',valid&&Number(button.dataset.reportAmount)===value));
      document.querySelector('#report-live-allocation').innerHTML=valid?allocationRows(value):'<p class="report-small">Enter ₹1,000 or more to see its proposed allocation.</p>';
      input.removeAttribute('aria-invalid');document.querySelector('#report-amount-error').textContent='';
    };
    input.addEventListener('input',update);
    document.querySelectorAll('[data-report-amount]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.reportAmount;update();}));
    document.querySelector('#report-full-pilot').addEventListener('click',()=>{input.value=p.ask;update();});
    document.querySelector('#report-contribution-form').addEventListener('submit',event=>{
      event.preventDefault();const amount=Number(input.value);
      if(!input.value.trim()||!validAmount(amount)){input.setAttribute('aria-invalid','true');document.querySelector('#report-amount-error').textContent='Minimum contribution is ₹1,000. Enter an amount from ₹1,000 to ₹10 crore, with up to two decimal places.';input.focus();return;}
      amounts[p.id]=amount;location.hash=`payment/${p.id}?amount=${encodeURIComponent(amount)}`;
    });
  }
  const apiUrl = path => `${String(config.apiBaseUrl||'').replace(/\/+$/,'')}${path}`;
  async function apiRequest(path,options={}){
    const res=await fetch(apiUrl(path),{headers:{'Content-Type':'application/json',...(options.headers||{})},...options});
    const payload=await res.json().catch(()=>({}));
    if(!res.ok){
      const err=new Error(payload.error||`Request failed (${res.status})`);
      err.fieldErrors=payload.fieldErrors||null;
      err.status=res.status;
      throw err;
    }
    return payload;
  }
  function mountHostedPaymentButton(container,buttonId){
    if(!container||!buttonId)return;
    container.innerHTML='';
    const form=document.createElement('form');
    form.className='hosted-payment-form';
    const script=document.createElement('script');
    script.src='https://checkout.razorpay.com/v1/payment-button.js';
    script.setAttribute('data-payment_button_id',buttonId);
    script.async=true;
    form.appendChild(script);
    container.appendChild(form);
  }
  function ensureRazorpayLoaded(){
    if(window.Razorpay)return Promise.resolve(window.Razorpay);
    return new Promise((resolve,reject)=>{
      const existing=document.querySelector('script[src*="checkout.razorpay.com"]');
      if(existing){
        existing.addEventListener('load',()=>window.Razorpay?resolve(window.Razorpay):reject(new Error('Online payment checkout is unavailable.')));
        existing.addEventListener('error',()=>reject(new Error('Could not load online payment checkout.')));
        return;
      }
      const script=document.createElement('script');
      script.src='https://checkout.razorpay.com/v1/checkout.js';
      script.onload=()=>window.Razorpay?resolve(window.Razorpay):reject(new Error('Online payment checkout is unavailable.'));
      script.onerror=()=>reject(new Error('Could not load online payment checkout.'));
      document.head.appendChild(script);
    });
  }
  function closeDonorModal(){
    const root=document.querySelector('#donor-modal-root');
    if(!root)return;
    root.innerHTML='';
    document.body.classList.remove('modal-open');
  }
  function openDonorModal(verified,onComplete,onDismiss){
    const root=document.querySelector('#donor-modal-root');
    if(!root)return;
    let submitted=false;
    const dismiss=()=>{
      closeDonorModal();
      if(!submitted&&typeof onDismiss==='function')onDismiss();
    };
    document.body.classList.add('modal-open');
    root.innerHTML=`
      <div class="modal-backdrop" role="presentation">
        <div class="donor-modal" role="dialog" aria-modal="true" aria-labelledby="donor-modal-title">
          <button type="button" class="modal-close" aria-label="Close popup">&times;</button>
          <div class="donor-modal-head">
            <span class="tag">${icon('check')}Payment successful</span>
            <h2 id="donor-modal-title" tabindex="-1">Complete your contributor details</h2>
            <p>Thank you for supporting <strong>${e(verified.project.code)} · ${e(verified.project.title)}</strong> (${e(verified.project.themeLabel)}) with <strong>${money(verified.amountInr)}</strong>. Please share your details below so VKF can save your record and reach out for acknowledgement.</p>
          </div>
          <div class="donor-payment-meta">
            <div><small>Payment ID</small><strong>${e(verified.paymentId)}</strong></div>
            <div><small>Order ID</small><strong>${e(verified.orderId)}</strong></div>
          </div>
          <form id="donor-details-form" class="donor-form" novalidate>
            <div class="donor-field">
              <label for="donor-name">Full name <span aria-hidden="true">*</span></label>
              <input id="donor-name" name="name" type="text" autocomplete="name" required placeholder="Enter your full name">
              <p class="field-error" id="err-name" aria-live="polite"></p>
            </div>
            <div class="donor-field-row">
              <div class="donor-field">
                <label for="donor-phone">Phone number <span aria-hidden="true">*</span></label>
                <input id="donor-phone" name="phone" type="tel" autocomplete="tel" required placeholder="+91 98765 43210">
                <p class="field-error" id="err-phone" aria-live="polite"></p>
              </div>
              <div class="donor-field">
                <label for="donor-email">Email address <span aria-hidden="true">*</span></label>
                <input id="donor-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">
                <p class="field-error" id="err-email" aria-live="polite"></p>
              </div>
            </div>
            <div class="donor-field">
              <label for="donor-company">Company / Organisation name <span class="optional-label">(if applicable)</span></label>
              <input id="donor-company" name="companyName" type="text" autocomplete="organization" placeholder="Leave blank if contributing as an individual">
              <p class="field-error" id="err-companyName" aria-live="polite"></p>
            </div>
            <p class="input-error" id="donor-form-error" aria-live="polite"></p>
            <div class="donor-modal-actions">
              <button class="button button-wide" type="submit" id="donor-submit-btn">Submit details ${icon('arrow')}</button>
            </div>
          </form>
        </div>
      </div>`;
    const modalTitle=root.querySelector('#donor-modal-title');
    modalTitle?.focus();
    root.querySelector('.modal-close')?.addEventListener('click',dismiss);
    const form=root.querySelector('#donor-details-form');
    const submitBtn=root.querySelector('#donor-submit-btn');
    const clearErrors=()=>{
      root.querySelectorAll('.field-error').forEach(el=>{el.textContent='';});
      root.querySelector('#donor-form-error').textContent='';
      root.querySelectorAll('input').forEach(el=>el.removeAttribute('aria-invalid'));
    };
    form.addEventListener('submit',async ev=>{
      ev.preventDefault();
      clearErrors();
      const name=form.name.value.trim();
      const phone=form.phone.value.trim();
      const email=form.email.value.trim();
      const companyName=form.companyName.value.trim();
      const localErrors={};
      if(name.length<2)localErrors.name='Enter your full name (at least 2 characters).';
      const digits=phone.replace(/\D/g,'');
      if(!phone||digits.length<7||digits.length>15||!/^[+\d\s().-]+$/.test(phone))localErrors.phone='Enter a valid phone number.';
      if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))localErrors.email='Enter a valid email address.';
      if(Object.keys(localErrors).length){
        Object.entries(localErrors).forEach(([k,msg])=>{
          const errEl=root.querySelector(`#err-${k}`);if(errEl)errEl.textContent=msg;
          const inp=form.elements[k];if(inp)inp.setAttribute('aria-invalid','true');
        });
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }
      submitBtn.disabled=true;
      submitBtn.textContent='Saving your details…';
      try{
        const saved=await apiRequest('/api/donations/donor-details',{
          method:'POST',
          body:JSON.stringify({
            orderId:verified.orderId,
            paymentId:verified.paymentId,
            submissionToken:verified.submissionToken,
            name,
            phone,
            email,
            companyName
          })
        });
        const d=saved.donation;
        submitted=true;
        root.querySelector('.donor-modal').innerHTML=`
          <button type="button" class="modal-close" aria-label="Close popup">&times;</button>
          <div class="donor-modal-head">
            <span class="tag">${icon('check')}Details saved</span>
            <h2 id="donor-modal-title" tabindex="-1">Thank you, ${e(d.donorName)}.</h2>
            <p>Your contribution and contact details have been recorded for <strong>${e(d.projectCode)} · ${e(d.projectTitle)}</strong>.${saved.emailSent?` A confirmation email has been sent to <strong>${e(d.donorEmail)}</strong>.`:''}</p>
          </div>
          <div class="donor-saved-summary">
            <div><span>Contribution</span><strong>${money(d.amountInr)}</strong></div>
            <div><span>Project theme</span><strong>${e(d.projectTheme)}</strong></div>
            <div><span>Payment ID</span><strong>${e(d.paymentId)}</strong></div>
            <div><span>Email</span><strong>${e(d.donorEmail)}</strong></div>
            <div><span>Phone</span><strong>${e(d.donorPhone)}</strong></div>
            ${d.companyName?`<div><span>Company</span><strong>${e(d.companyName)}</strong></div>`:''}
          </div>
          <div class="donor-modal-actions donor-modal-actions-split">
            <button type="button" class="button" id="donor-done-btn">Done</button>
            <a class="button button-light" href="#projects" id="donor-explore-btn">Explore more projects</a>
          </div>`;
        root.querySelector('#donor-modal-title')?.focus();
        root.querySelector('.modal-close')?.addEventListener('click',closeDonorModal);
        root.querySelector('#donor-done-btn')?.addEventListener('click',closeDonorModal);
        root.querySelector('#donor-explore-btn')?.addEventListener('click',closeDonorModal);
        toast('Thank you! Your donation details have been saved.');
        if(typeof onComplete==='function')onComplete(d);
      }catch(err){
        if(err.fieldErrors){
          Object.entries(err.fieldErrors).forEach(([k,msg])=>{
            const errEl=root.querySelector(`#err-${k}`);if(errEl)errEl.textContent=msg;
            const inp=form.elements[k];if(inp)inp.setAttribute('aria-invalid','true');
          });
        }
        root.querySelector('#donor-form-error').textContent=err.message||'Could not save your details. Please try again.';
        submitBtn.disabled=false;
        submitBtn.innerHTML=`Submit details ${icon('arrow')}`;
      }
    });
  }
  function paymentStatus(){
    const bank=config.bank;
    const bankReady=!!(config.verified===true&&bank&&['beneficiary','bankName','accountNumber','ifsc'].every(key=>typeof bank[key]==='string'&&bank[key].trim()));
    const qrReady=!!(config.verified===true&&config.qrImage&&config.qrPayeeName&&/^(assets\/|https:\/\/)/.test(config.qrImage));
    return {bankReady,qrReady,ready:bankReady||qrReady};
  }
  function renderPayment(p,query){
    const params=new URLSearchParams(query),raw=params.get('amount');
    if(raw===null||!validAmount(raw)){location.replace(`${location.pathname}${location.search}${projectPath(p)}`);return;}
    const amount=Number(raw);amounts[p.id]=amount;
    const status=paymentStatus();
    const theme=themeFor(p);
    const hostedButtonId=config.paymentButtons?.[p.id];
    document.title=`Support ${p.title} | VKF Payment`;
    const requestMail=mail(`Payment instructions requested: ${code(p)}`,`Hello VKF,\n\nI would like to support the following proposed project:\n${code(p)}: ${p.project}\nIntended contribution: ${money(amount)}\n\nPlease confirm the project scope and send VKF's institutional QR or bank details.\n\nName / organisation:\nContact number:\n`);
    const acknowledgementMail=mail(`Transfer reference: ${code(p)}`,`Hello VKF,\n\nProject: ${code(p)} — ${p.project}\nTransfer amount: ${money(amount)}\n\nBank / UPI transfer reference (UTR):\nTransfer date:\nName / organisation:\nReceipt email:\n\nPlease reconcile this transfer and confirm the project allocation.\n`);
    const razorpayPanel=`
      <div class="razorpay-box" id="razorpay-box">
        <div class="razorpay-header">
          <span class="tag">${icon('shield')}Secure online checkout</span>
          <h2>Pay ${money(amount)} online</h2>
          <p>${hostedButtonId?`Use the secure online donation button below for <strong>${code(p)} · ${e(p.title)}</strong> (${e(theme.label)}).`:`Your contribution order is prepared for <strong>${code(p)} · ${e(p.title)}</strong> (${e(theme.label)}). After payment succeeds, a short form will open to record your name, phone, email, and company name (if applicable).`}</p>
        </div>
        <div class="razorpay-summary-strip">
          <div><small>Project type</small><strong>${e(theme.label)}</strong></div>
          <div><small>Project code</small><strong>${code(p)}</strong></div>
          <div><small>Contribution</small><strong>${money(amount)}</strong></div>
        </div>
        <div id="razorpay-status" class="razorpay-status" aria-live="polite"></div>
        <div id="razorpay-actions">
          ${hostedButtonId?'<div id="hosted-payment-container" class="hosted-payment-slot"></div>':`<button type="button" class="button button-wide" id="rzp-pay-btn">Proceed to pay ${money(amount)} ${icon('arrow')}</button>`}
        </div>
        <div id="razorpay-sim-panel" class="sim-panel" hidden></div>
        <p class="input-help" style="margin-top:14px">${hostedButtonId?'Supports UPI, cards, netbanking and wallets through the secure payment gateway.':'Supports UPI, cards, netbanking and wallets. Payment verification is performed securely on the server before saving your record.'}</p>
      </div>`;
    const pendingQR=`<div class="payment-awaiting"><div class="awaiting-symbol">${icon('clock')}</div><span class="tag">Payment instructions pending</span><h2>VKF’s payment QR will appear here.</h2><p>The QR code will be published once VKF confirms its receiving details. Contact the team to confirm the project and request payment instructions.</p><a class="button button-light" href="${requestMail}">Request payment instructions <span aria-hidden="true">${icon('external')}</span></a></div>`;
    const qr=status.qrReady?`<div class="payment-awaiting"><h2>Scan with your UPI app</h2><img class="qr-image" src="${e(config.qrImage)}" alt="VKF payment QR code"><p class="qr-payee">Payee: ${e(config.qrPayeeName)}</p><p>Contribution: <strong>${money(amount)}</strong><br>Project reference: <strong>${code(p)}</strong><br>Check the payee name and amount in your payment app before confirming.</p></div>`:pendingQR;
    const fields=[['Beneficiary name','beneficiary'],['Bank','bankName'],['Account number','accountNumber'],['IFSC','ifsc'],['Branch','branch']];
    const bank=`<h2 style="font-size:18px;margin-bottom:9px">Bank transfer details</h2><p class="summary-description">${status.bankReady?'Use NEFT, RTGS or IMPS through your bank. Include the project reference where your bank supports a transfer note.':'VKF’s confirmed institutional account will be published here.'}</p><div class="bank-fields">${fields.map(([label,key])=>`<div class="bank-field"><div><small>${label}</small><strong>${status.bankReady?e(config.bank[key]||'—'):'Not yet published'}</strong></div>${status.bankReady&&config.bank[key]?`<button class="copy-bank" data-field="${key}" aria-label="Copy ${label.toLowerCase()}">${icon('copy')}</button>`:''}</div>`).join('')}</div>${!status.bankReady?`<div class="pending-note">Payment details are pending confirmation. <a class="text-link" href="${requestMail}">Request instructions from VKF ${icon('external')}</a></div>`:''}`;
    main.innerHTML=`<div class="wrap"><div class="page-top"><a class="back-link" href="${projectPath(p)}">${icon('back')}Back to project</a>${journey(3)}</div><div class="payment-heading"><div class="eyebrow">A contribution with a clear purpose</div><h1 tabindex="-1">Support your chosen project.</h1><p>Review the project and amount, then complete your contribution online or use direct transfer instructions.</p></div><div class="payment-layout"><div><div class="payment-main"><div class="payment-tabs payment-tabs-3" role="tablist" aria-label="Payment method"><button class="payment-tab" role="tab" id="rzp-tab" aria-selected="true" aria-controls="rzp-panel" tabindex="0">${icon('shield')}Online payment</button><button class="payment-tab" role="tab" id="qr-tab" aria-selected="false" aria-controls="qr-panel" tabindex="-1">${icon('qr')}UPI / QR code</button><button class="payment-tab" role="tab" id="bank-tab" aria-selected="false" aria-controls="bank-panel" tabindex="-1">${icon('bank')}Bank transfer</button></div><div class="payment-panel" id="rzp-panel" role="tabpanel" aria-labelledby="rzp-tab">${razorpayPanel}</div><div class="payment-panel" id="qr-panel" role="tabpanel" aria-labelledby="qr-tab" hidden>${qr}</div><div class="payment-panel" id="bank-panel" role="tabpanel" aria-labelledby="bank-tab" hidden>${bank}</div><div class="payment-followup"><h3>After your payment</h3><p>Online payments verify automatically and open the contributor details form. For direct UPI/bank transfers when published, <a href="${acknowledgementMail}">email VKF your transfer reference ${icon('external')}</a>.</p></div></div><p class="payment-privacy">${icon('shield')}Online payments are processed through a secure payment gateway and verified server-side. VKF never stores your card or banking credentials.</p></div><aside class="payment-summary" aria-label="Your project and contribution"><h2>Your project partnership</h2><div class="payment-project"><img src="${photo(p)}" alt="${e(p.imageAlt)}" width="64" height="64"><div><small>PROJECT ${String(p.id).padStart(2,'0')} · ${e(theme.label.toUpperCase())}</small><h3>${e(p.title)}</h3></div></div><div class="payment-total"><span>Selected contribution</span><strong>${money(amount)}</strong></div>${plannedSplit()}${allocationRows(amount)}<div class="project-ref"><small>Project reference · include with your transfer</small><div class="ref-code">${code(p)}<button class="copy-button" id="copy-reference" aria-label="Copy project reference">${icon('copy')}</button></div></div><a href="${reportPath(p,amount)}">Review the project report</a><a href="${projectPath(p)}">Change contribution</a><p class="input-help" style="margin-top:14px">Proposed planning allocation. Final project scope and budget to be agreed with VKF.</p></aside></div></div>`;
    const tabs=Array.from(document.querySelectorAll('[role=tab]'));
    const activate=tab=>{tabs.forEach(t=>{const selected=t===tab;t.setAttribute('aria-selected',selected);t.tabIndex=selected?0:-1;document.querySelector(`#${t.getAttribute('aria-controls')}`).hidden=!selected;});};
    tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',ev=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)){ev.preventDefault();const next=ev.key==='Home'?tabs[0]:ev.key==='End'?tabs.at(-1):tabs[(index+1)%tabs.length];activate(next);next.focus();}});});
    document.querySelector('#copy-reference').addEventListener('click',()=>copyText(code(p)));
    document.querySelectorAll('.copy-bank').forEach(b=>b.addEventListener('click',()=>copyText(config.bank[b.dataset.field])));

    if(hostedButtonId){
      mountHostedPaymentButton(document.querySelector('#hosted-payment-container'),hostedButtonId);
      return;
    }

    const payBtn=document.querySelector('#rzp-pay-btn');
    const statusBox=document.querySelector('#razorpay-status');
    const simPanel=document.querySelector('#razorpay-sim-panel');
    const setStatus=(msg,type='info')=>{
      if(!msg){statusBox.innerHTML='';return;}
      statusBox.innerHTML=`<div class="status-banner status-${type}">${e(msg)}</div>`;
    };
    const showCompletedState=donation=>{
      simPanel.hidden=true;
      document.querySelector('#razorpay-actions').innerHTML=`<div class="status-banner status-success">Contribution recorded for <strong>${e(donation.donorName)}</strong> (${e(donation.paymentId)}). Thank you for supporting ${e(donation.projectCode)}!</div>`;
    };
    async function verifyAndShowPopup(rzpResponse){
      setStatus('Verifying payment with server…','info');
      const verified=await apiRequest('/api/payments/verify',{
        method:'POST',
        body:JSON.stringify(rzpResponse)
      });
      const openModal=()=>{
        setStatus('Payment verified! Please enter your details in the popup.','success');
        openDonorModal(verified,showCompletedState,()=>{
          simPanel.hidden=true;
          document.querySelector('#razorpay-actions').innerHTML=`<button type="button" class="button button-wide" id="reopen-donor-modal-btn">Enter contributor details ${icon('arrow')}</button>`;
          document.querySelector('#reopen-donor-modal-btn')?.addEventListener('click',openModal);
        });
      };
      openModal();
    }

    payBtn.addEventListener('click',async()=>{
      setStatus('');
      simPanel.hidden=true;
      payBtn.disabled=true;
      payBtn.textContent='Preparing payment…';
      try{
        const order=await apiRequest('/api/orders',{
          method:'POST',
          body:JSON.stringify({projectId:p.id,amount})
        });
        if(order.mode==='simulation'){
          payBtn.disabled=false;
          payBtn.innerHTML=`Proceed to pay ${money(amount)} ${icon('arrow')}`;
          simPanel.hidden=false;
          simPanel.innerHTML=`
            <p class="sim-badge">Development Simulation Mode</p>
            <p>Order <strong>${e(order.orderId)}</strong> created for <strong>${e(order.project.code)}</strong> (${money(order.amount)}). Online gateway keys are not configured yet, so you can simulate a successful payment below to test verification and the donor details popup.</p>
            <div class="sim-actions">
              <button type="button" class="button" id="sim-success-btn">Simulate payment success ${icon('check')}</button>
              <button type="button" class="button button-light" id="sim-cancel-btn">Cancel</button>
            </div>`;
          simPanel.querySelector('#sim-cancel-btn').addEventListener('click',()=>{simPanel.hidden=true;});
          simPanel.querySelector('#sim-success-btn').addEventListener('click',async ev=>{
            const simBtn=ev.currentTarget;
            simBtn.disabled=true;
            simBtn.textContent='Completing payment…';
            try{
              const simPayment=await apiRequest('/api/payments/simulate-success',{
                method:'POST',
                body:JSON.stringify({orderId:order.orderId})
              });
              await verifyAndShowPopup(simPayment);
            }catch(err){
              setStatus(err.message||'Could not verify simulated payment.','error');
              simBtn.disabled=false;
              simBtn.innerHTML=`Simulate payment success ${icon('check')}`;
            }
          });
          return;
        }

        const RazorpayCtor=await ensureRazorpayLoaded();
        const rzp=new RazorpayCtor({
          key:order.keyId,
          amount:order.amountPaise,
          currency:order.currency,
          name:'Vision Karnataka Foundation',
          description:`${order.project.code}: ${order.project.title}`,
          order_id:order.orderId,
          theme:{color:'#164d3d'},
          notes:{
            project_code:order.project.code,
            project_theme:order.project.themeLabel
          },
          handler:async response=>{
            try{
              await verifyAndShowPopup(response);
            }catch(err){
              setStatus(err.message||'Payment verification failed. Please contact VKF with your payment ID.','error');
            }finally{
              payBtn.disabled=false;
              payBtn.innerHTML=`Proceed to pay ${money(amount)} ${icon('arrow')}`;
            }
          },
          modal:{
            ondismiss:()=>{
              setStatus('Payment window closed before completion.','info');
              payBtn.disabled=false;
              payBtn.innerHTML=`Proceed to pay ${money(amount)} ${icon('arrow')}`;
            }
          }
        });
        rzp.on('payment.failed',resp=>{
          const reason=resp?.error?.description||'Payment failed. Please try again.';
          setStatus(reason,'error');
          payBtn.disabled=false;
          payBtn.innerHTML=`Proceed to pay ${money(amount)} ${icon('arrow')}`;
        });
        rzp.open();
      }catch(err){
        setStatus(err.message||'Unable to initiate payment. Ensure the backend server is running.','error');
        payBtn.disabled=false;
        payBtn.innerHTML=`Proceed to pay ${money(amount)} ${icon('arrow')}`;
      }
    });
  }
  function route(){
    const hash=location.hash.slice(1)||'home';
    const [path,query='']=hash.split('?');
    const match=path.match(/^(project|report|payment)\/(\d+)$/);
    const selectedProject=match?projects.find(p=>p.id===Number(match[2])):null;
    const home=['home','projects','approach','contact','main'].includes(path);
    document.querySelector('#site-nav').classList.remove('open');
    document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
    if(home){if(!['home','projects','approach','contact','main'].includes(previousRoute))renderHome();
      requestAnimationFrame(()=>{const target=document.getElementById(path==='main'?'home':path);target?.scrollIntoView({behavior:'instant',block:'start'});if(path!=='home')target?.querySelector('h2')?.focus({preventScroll:true});});
    }else if(match){
      const p=selectedProject;
      if(!p){notFound();}else if(match[1]==='project'){renderProject(p);}else if(match[1]==='report'){renderReport(p,query);}else{renderPayment(p,query);}
      window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});
    }else{notFound();}
    updateWhatsAppLinks(selectedProject,['payment','report'].includes(match?.[1])?new URLSearchParams(query).get('amount'):null);
    previousRoute=path;
  }
  function notFound(){document.title='Project not found | VKF';main.innerHTML='<section class="wrap not-found"><h1 tabindex="-1">Let’s find your project.</h1><p>This project link is unavailable. Explore the current portfolio.</p><a class="button" href="#projects">Explore all projects</a></section>';window.scrollTo(0,0);main.querySelector('h1').focus();}
  document.querySelector('.menu-toggle').addEventListener('click',ev=>{const button=ev.currentTarget;const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));document.querySelector('#site-nav').classList.toggle('open',open);});
  window.addEventListener('hashchange',route);
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){document.querySelector('#site-nav').classList.remove('open');document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');document.querySelector('#donor-modal-root .modal-close')?.click();}});
  route();
})();
