import {h,clear} from '../dom';
import {loadAdminResults} from '@/services/cloudPlay';
import {CHALLENGES} from '@/data/challenges';
export function summarizeResult(row:any){
 const stages=row.stages??[],sum=(key:string)=>stages.reduce((n:number,s:any)=>n+Number(s[key]??0),0);
 const approved=stages.filter((s:any)=>s.official!==null&&s.official!==undefined).length;
 const scored=stages.filter((s:any)=>s.provisional!==null&&s.provisional!==undefined).length;
 return {...row,official:sum('official'),provisional:sum('provisional'),approved,scored,
 teacherPending:sum('teacherPending'),gdfPending:sum('gdfPending'),sent:sum('sent'),
 final:row.finished&&approved===9};
}
export function adminResults(){
 const root=h('section',{class:'panel'}),notice=h('p',{role:'status'}),body=h('div',{style:{overflowX:'auto'}}),
 filter=h('select',{'aria-label':'Desafio dos resultados'},h('option',{value:''},'Todos os desafios'),...CHALLENGES.map(c=>h('option',{value:c.id},c.title)));
 let request=0;
 const refresh=async()=>{
 const seq=++request;notice.textContent='Consultando notas e validações no banco…';
 try{
 const data=(await loadAdminResults()).filter(r=>!filter.value||r.challenge===filter.value).map(summarizeResult);
 if(seq!==request)return;
 const grouped=new Map<string,any>();
 for(const r of data){
 let a=grouped.get(r.teamId);
 if(!a){a={...r,rows:[],official:0,provisional:0,approved:0,scored:0,teacherPending:0,gdfPending:0,sent:0,final:true};grouped.set(r.teamId,a);}
 a.rows.push(r);for(const key of ['official','provisional','approved','scored','teacherPending','gdfPending','sent'])a[key]+=r[key];a.final=a.final&&r.final;
 }
 const entries=[...grouped.values()].sort((a,b)=>b.official-a.official||b.provisional-a.provisional||a.teamName.localeCompare(b.teamName));
 clear(body);
 body.append(h('p',{},'Pontos oficiais contam apenas etapas validadas. Notas do professor ainda pendentes de validação aparecem na coluna provisória. A etapa 2 usa a média das duas entregas e vale até 100 pontos.'),
 h('p',{},entries.every(e=>e.final)&&entries.length?'Avaliações dos percursos exibidos concluídas.':'CLASSIFICAÇÃO PROVISÓRIA • há percursos ou avaliações pendentes. Não representa o resultado final da premiação.'));
 const table=h('table',{class:'tbl'},h('thead',{},h('tr',{},...['Posição provisória','Equipe','Oficiais','Provisórios','Etapas avaliadas','Etapas validadas','Pendências professor / GDF','Situação'].map(t=>h('th',{},t))))),tb=h('tbody');
 entries.forEach((r,i)=>{
 const place=entries.findIndex(e=>e.official===r.official&&e.provisional===r.provisional)+1;
 const max=filter.value?900:3600;
 tb.append(h('tr',{},h('td',{},r.provisional||r.official?place+'º':'—'),h('td',{},r.teamName,h('small',{},' • '+r.school)),h('td',{},r.official+' / '+max),h('td',{},String(r.provisional)),h('td',{},String(r.scored)),h('td',{},String(r.approved)),h('td',{},r.teacherPending+' / '+r.gdfPending),h('td',{},r.final?'Percurso validado':r.sent?'Avaliações / percurso pendentes':'Ainda sem entregas')));
 const details=h('details',{},h('summary',{},r.teamName+' • notas por etapa'));
 for(const route of r.rows){
 details.append(h('h4',{},(CHALLENGES.find(c=>c.id===route.challenge)?.title??'Sem desafio iniciado')+' • '+(route.caseId??'')));
 for(let step=1;step<=9&&route.challenge;step++){
 const s=route.stages.find((s:any)=>s.step===step);
 details.append(h('p',{},'Etapa '+step+': '+(!s?'Sem entrega':s.official!=null?'Validada • '+s.official+' pontos':s.provisional!=null?'Nota provisória '+s.provisional+' • aguarda validação':'Avaliação do professor pendente')+(s?' • '+s.sent+'/'+s.expected+' entrega(s)':'')));
 }
 }
 body.append(details);
 });
 table.append(tb);body.prepend(table);notice.textContent=entries.length+' equipe(s) • consultado em '+new Date().toLocaleString('pt-BR')+'. Equipes técnicas excluídas.';
 }catch(e){notice.textContent='Não foi possível consultar os resultados: '+(e as Error).message;}
 };
 filter.onchange=()=>void refresh();root.append(h('h2',{},'Resultados e classificação'),h('label',{},'Desafio',filter),h('button',{class:'btn',onclick:()=>void refresh()},'Atualizar resultados'),notice,body);void refresh();return root;
}

