import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser, createSession, sessionCookie } from '../src/auth.js';
import { emptyProject } from '../src/projects.js';
import { newId, now } from '../src/db.js';
import * as motor from '../src/city-motor.js';
import { CITY_BANCO_V2, CITY_REGRAS } from '../src/city-banco.js';
import { lerCsv } from '../src/planilha.js';

let app, base, dataDir, aId, bId, adminCookie, aCookie, bCookie, projectA, projectB;
const request=async (cookie,method,route,body) => {
  const response=await fetch(base+route,{method,headers:{Origin:base,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,redirect:'manual'});
  const type=response.headers.get('content-type')||'';
  return {status:response.status,data:type.includes('json')?await response.json():await response.text()};
};
const get=(cookie,route)=>request(cookie,'GET',route);
const post=(cookie,route,body)=>request(cookie,'POST',route,body);
const idDe=(state,key)=>state.questions.find(q=>q.key===key)?.id;
const responder=async (cookie,project,key,body)=>{
  const s=(await get(cookie,'/api/cidade/'+project)).data;
  const id=idDe(s,key);
  assert.ok(id,'pergunta fora da jornada: '+key);
  return post(cookie,'/api/cidade/'+project+'/resposta',{questionId:id,...body});
};
// os locais abrem em sequência: responde "Não sei" (ou outra opção especial) no que faltar antes do alvo
const liberarAte=async (cookie,project,alvo)=>{
  for(let volta=0;volta<600;volta++){
    const s=(await get(cookie,'/api/cidade/'+project)).data;
    if(s.state[alvo]!=='bloqueado')return s;
    const ordem=s.buildings.map(b=>b.id),ate=ordem.indexOf(alvo);
    const falta=s.questions.filter(q=>ordem.indexOf(q.building)<ate&&q.required&&s.state[q.building]!=='bloqueado'&&!q.reused&&!motor.respondida(s.answers[q.id]));
    assert.ok(falta.length,'ainda bloqueado e nada para responder antes de '+alvo);
    for(const q of falta.slice(0,1)){ // uma por vez: cada resposta pode mudar a jornada
      const sp=q.specials.includes('nao_sei')?'nao_sei':q.specials.includes('orientacao')?'orientacao':q.specials.find(x=>x!=='outro')||'outro';
      const r=await post(cookie,'/api/cidade/'+project+'/resposta',{questionId:q.id,special:sp,other:sp==='outro'?'teste':''});
      assert.equal(r.status,200,q.id+' '+JSON.stringify(r.data));
    }
  }
  assert.fail('não desbloqueou '+alvo);
};

before(async()=>{
  dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mary-city-test-'));
  app=createApp({dataDir});
  await new Promise(resolve=>app.server.listen(0,resolve));
  base='http://localhost:'+app.server.address().port;
  const admin=createUser(app.db,{email:'admin-city@example.test',role:'admin',password:'password-123'});
  const a=createUser(app.db,{email:'city-a@example.test',role:'client',password:'password-123'});
  const b=createUser(app.db,{email:'city-b@example.test',role:'client',password:'password-123'});
  aId=a.id;bId=b.id;
  adminCookie=sessionCookie(createSession(app.db,admin.id).token,new Date(Date.now()+86400000),false).split(';')[0];
  aCookie=sessionCookie(createSession(app.db,a.id).token,new Date(Date.now()+86400000),false).split(';')[0];
  bCookie=sessionCookie(createSession(app.db,b.id).token,new Date(Date.now()+86400000),false).split(';')[0];
  projectA=newId();projectB=newId();
  for(const [id,client,services] of [[projectA,aId,[0,3]],[projectB,bId,[4]]])
    app.db.prepare('INSERT INTO projects(id,title,client_id,sample,data,created_at) VALUES (?,?,?,?,?,?)')
      .run(id,'Projeto City',client,0,JSON.stringify(emptyProject('Projeto City',services)),now());
});
after(async()=>{await new Promise(resolve=>app.server.close(resolve));app.db.close();fs.rmSync(dataDir,{recursive:true,force:true});});

test('banco inicial: dez estabelecimentos com perguntas, ids únicos e regras válidas',()=>{
  const ids=new Set(CITY_BANCO_V2.map(q=>q.id));
  assert.equal(ids.size,CITY_BANCO_V2.length);
  assert.ok(CITY_BANCO_V2.length>=350);
  const keys=new Set(CITY_BANCO_V2.map(q=>q.key));
  for(const b of ['prefeitura','boutique','cafeteria','mercado','banco','estudio','lanhouse','fabrica','investigacao','sede'])
    assert.ok(CITY_BANCO_V2.filter(q=>q.building===b).length>=15,b);
  for(const q of CITY_BANCO_V2){
    assert.ok(motor.TIPOS[q.type],q.id);
    assert.ok(motor.condicaoValida(q.condition),q.id);
    for(const k of q.depends)assert.ok(keys.has(k),q.id+' depende de '+k);
    for(const id of [...q.followups,...q.branches.flatMap(r=>r.show)])assert.ok(ids.has(id),q.id+' aponta para '+id);
  }
  for(const r of CITY_REGRAS)assert.ok(motor.condicaoValida(r.when),r.id);
  // seleção antes da digitação: a maioria das perguntas é de escolha
  const digitacao=CITY_BANCO_V2.filter(q=>['short','long','list','url'].includes(q.type)).length;
  assert.ok(digitacao/CITY_BANCO_V2.length<0.15);
  // o Banco é fictício: nenhuma pergunta pede senha, cartão ou acesso
  assert.ok(!CITY_BANCO_V2.some(q=>/senha|número do cartão|cvv|token|chave de api/i.test(q.prompt)));
});

test('motor: condições, "não sei" diferente de "não se aplica" e mesma chave não repete',()=>{
  const ctx=(perfil)=>({perfil,services:[0],segmento:'',porId:{}});
  assert.equal(motor.avaliar({k:'x',in:['a']},ctx({x:{value:'a'}})),true);
  assert.equal(motor.avaliar({not:{k:'x',in:['a']}},ctx({x:{value:'b'}})),true);
  assert.equal(motor.avaliar({k:'x',in:['a']},ctx({x:{value:null,special:'nao_sei'}})),false);
  assert.equal(motor.avaliar({not:{k:'x',in:['a']}},ctx({})),true);
  assert.equal(motor.avaliar({k:'x',answered:true},ctx({x:{special:'nao_sei'}})),true);
  assert.equal(motor.avaliar({k:'x',answered:true},ctx({x:{special:'nao_aplica'}})),false);
  const qs=[{id:'a1',key:'k',building:'p',position:1,type:'single',options:[{id:'s',label:'S'}],services:[0]},{id:'b1',key:'k',building:'q',position:1,type:'single',options:[{id:'s',label:'S'}],services:[0]},
    {id:'c1',key:'c',building:'q',position:2,type:'short',services:[0],depends:['k']}];
  const bs=[{id:'p',services:[0]},{id:'q',services:[0]}];
  let j=motor.jornada(qs,{},{services:[0],buildings:bs});
  assert.deepEqual(j.perguntas.map(q=>q.id),['a1']); // a dependência ainda não tem resposta
  j=motor.jornada(qs,{a1:{value:'s',updatedAt:'1'}},{services:[0],buildings:bs});
  assert.deepEqual(j.perguntas.map(q=>q.id),['a1','c1']); // b1 tem a mesma chave de a1: não aparece de novo
  j=motor.jornada(qs,{a1:{value:null,special:'nao_aplica',updatedAt:'1'}},{services:[0],buildings:bs});
  assert.deepEqual(j.perguntas.map(q=>q.id),['a1']);
  assert.equal(motor.respondida({special:'nao_sei'}),true);
  assert.equal(motor.respondida({special:'outro',other:''}),false);
  assert.throws(()=>motor.validarResposta(motor.normalizar({id:'m',type:'money'}),'senha'));
  assert.equal(motor.validarResposta(motor.normalizar({id:'m',type:'money'}),'2.500,50'),2500.5);
  assert.deepEqual(lerCsv('a;b\n"x;1";2\n'),[['a','b'],['x;1','2']]);
});

test('cidade mantém dez locais, serviços pertinentes e isolamento entre clientes',async()=>{
  const a=await get(aCookie,'/api/cidade/'+projectA);
  const b=await get(bCookie,'/api/cidade/'+projectB);
  assert.equal(a.status,200);assert.equal(b.status,200);
  assert.equal(a.data.buildings.length,10);
  assert.equal(a.data.buildings.find(x=>x.id==='investigacao').name,'Delegacia');
  assert.equal(a.data.buildings.find(x=>x.id==='sede').name,'Sede MA RY');
  assert.equal(a.data.state.fabrica,'nao_aplicavel');
  assert.equal(b.data.state.fabrica,'bloqueado'); // abre depois da Prefeitura, do Mercado e do Banco
  assert.equal(b.data.state.estudio,'nao_aplicavel');
  assert.ok(a.data.questions.every(q=>!['fabrica'].includes(q.building)));
  assert.equal((await get(aCookie,'/api/cidade/'+projectB)).status,404);
  assert.equal((await get(null,'/api/cidade/'+projectA)).status,401);
  assert.equal((await get(aCookie,'/cliente/cidade?projeto='+projectB)).status,404);
  assert.equal((await get(aCookie,'/cliente/cidade?janela=1')).status,200);
  // só a janela do MA RY OS (mesmo site) pode enquadrar a cidade; fora dela, nada enquadra
  const emJanela=await fetch(base+'/cliente/cidade?janela=1&projeto='+projectA,{headers:{Cookie:aCookie}});
  assert.equal(emJanela.headers.get('x-frame-options'),'SAMEORIGIN');
  assert.match(emJanela.headers.get('content-security-policy'),/frame-ancestors 'self'/);
  const solta=await fetch(base+'/cliente/cidade?projeto='+projectA,{headers:{Cookie:aCookie}});
  assert.equal(solta.headers.get('x-frame-options'),'DENY');
  for(const file of ['mapa-v1.webp','prefeitura.webp','avatares.webp','sede-360-3.webp','city-perguntas.js','city-admin.js','city-janela.css'])
    assert.equal((await get(null,'/assets/city/'+file)).status,200,file);
});

test('respostas persistem por chave, condicionais e ramos mudam a jornada e o histórico guarda correções',async()=>{
  const route='/api/cidade/'+projectA;
  assert.equal((await responder(aCookie,projectA,'empresa.nome',{value:'Casa da Ana'})).status,200);
  assert.equal((await responder(aCookie,projectA,'empresa.nome',{value:'Casa da Ana Doces'})).status,200);
  let s=(await get(aCookie,route)).data;
  assert.equal(s.answers[idDe(s,'empresa.nome')].value,'Casa da Ana Doces');
  assert.equal(s.answers[idDe(s,'empresa.nome')].key,'empresa.nome');
  assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM city_answer_history WHERE project_id=? AND semantic_key='empresa.nome'").get(projectA).n,2);
  // o nome entra no texto das outras perguntas
  assert.match(s.questions.find(q=>q.key==='publico.atual').prompt,/Casa da Ana Doces/);
  // empresa ainda não aberta não recebe perguntas de histórico
  assert.ok(idDe(s,'empresa.tempo'));
  await responder(aCookie,projectA,'empresa.momento',{value:'planejando'});
  s=(await get(aCookie,route)).data;
  assert.equal(idDe(s,'empresa.tempo'),undefined);
  assert.equal(idDe(s,'financeiro.faturamento_atual'),undefined);
  assert.ok(idDe(s,'momento.inauguracao'));
  // segmento: só o subsegmento do segmento escolhido, sem misturar
  await responder(aCookie,projectA,'empresa.segmento',{value:'alimentacao'});
  s=(await get(aCookie,route)).data;
  assert.deepEqual(s.questions.filter(q=>q.key==='empresa.subsegmento').map(q=>q.id),['empresa.subsegmento.alimentacao']);
  assert.ok(idDe(s,'alimentacao.operacao'));
  assert.equal(idDe(s,'advocacia.estrutura'),undefined);
  // os locais abrem em sequência: a Boutique só abre depois da Prefeitura completa
  const bloq=(await get(aCookie,route)).data;
  assert.equal(bloq.state.boutique,'bloqueado');assert.equal(bloq.unlockAfter.boutique,'Prefeitura');
  assert.equal(bloq.state.prefeitura!=='bloqueado',true);
  const negado=await post(aCookie,route+'/resposta',{questionId:idDe(bloq,'conteudo.aparecer'),value:'nunca'});
  assert.equal(negado.status,409);assert.match(negado.data.error,/Prefeitura/);
  assert.equal((await post(aCookie,route+'/etapa',{building:'estudio',action:'complete'})).status,409);
  await liberarAte(aCookie,projectA,'estudio');
  // quem não quer aparecer: não insistir em lives e entrevistas
  await responder(aCookie,projectA,'conteudo.aparecer',{value:'nunca'});
  s=(await get(aCookie,route)).data;
  const formatos=s.questions.find(q=>q.key==='conteudo.formatos').options.map(o=>o.id);
  assert.ok(!formatos.includes('lives')&&!formatos.includes('entrevistas'));
  assert.ok(idDe(s,'conteudo.sem_rosto'));
  // loja virtual destrava as perguntas do e-commerce
  assert.equal(s.questions.filter(q=>q.key.startsWith('loja.')).length,0);
  await liberarAte(aCookie,projectA,'lanhouse');
  await responder(aCookie,projectA,'web.blocos',{value:['inicio','loja']});
  s=(await get(aCookie,route)).data;
  assert.ok(s.questions.filter(q=>q.key.startsWith('loja.')).length>=10);
  assert.equal(s.questions.filter(q=>q.key.startsWith('agenda.')).length,0);
  // ordenação usa só os fatores escolhidos
  await responder(aCookie,projectA,'publico.fatores',{value:['preco','confianca']});
  s=(await get(aCookie,route)).data;
  assert.deepEqual(s.questions.find(q=>q.key==='publico.fatores_ordem').options.map(o=>o.id),['preco','confianca']);
  // mesma informação não é perguntada duas vezes
  assert.equal(s.questions.filter(q=>q.key==='atendimento.canais').length,1);
  // validação e isolamento
  assert.equal((await responder(aCookie,projectA,'empresa.segmento',{value:'inventado'})).status,400);
  assert.equal((await get(bCookie,'/api/cidade/'+projectB)).data.answers[idDe(s,'empresa.nome')],undefined);
  assert.equal((await post(bCookie,'/api/cidade/'+projectB+'/resposta',{questionId:idDe(s,'empresa.nome'),value:'Intruso'})).status,200);
  assert.equal((await get(aCookie,route)).data.answers[idDe(s,'empresa.nome')].value,'Casa da Ana Doces');
});

test('opções especiais têm efeitos diferentes, progresso real e dossiê separa fatos, hipóteses e pendências',async()=>{
  const route='/api/cidade/'+projectA;
  assert.equal((await responder(aCookie,projectA,'publico.dores',{special:'nao_sei'})).status,200);
  assert.equal((await responder(aCookie,projectA,'publico.atual',{value:['familias'],evidence:'acho'})).status,200);
  assert.equal((await responder(aCookie,projectA,'oferta.tipo',{special:'outro',other:''})).status,400);
  assert.equal((await responder(aCookie,projectA,'oferta.tipo',{special:'outro',other:'Experiências'})).status,200);
  let s=(await get(aCookie,route)).data;
  const antes=s.progress.done;
  assert.ok(s.progress.total>0&&s.progress.minutes>0);
  // só existe o modo detalhado: todas as perguntas que se aplicam entram na jornada
  assert.equal(s.mode,'detalhado');assert.ok(s.questions.every(q=>q.inMode));
  await post(aCookie,route+'/modo',{mode:'rapido'});
  assert.equal((await get(aCookie,route)).data.mode,'detalhado');
  // texto livre opcional junto da escolha
  assert.equal((await responder(aCookie,projectA,'oferta.tipo',{special:'outro',other:'Experiências',note:'Vendo kits e oficinas'})).status,200);
  assert.match((await get(aCookie,route+'/dossie?formato=csv')).data,/Vendo kits e oficinas/);
  // não sei conta como respondida (não trava), mas vira pendência no dossiê
  const d=(await get(aCookie,route+'/dossie')).data;
  assert.ok(d.drawers.pendencias.some(e=>e.key==='publico.dores'));
  assert.ok(d.drawers.hipoteses.some(e=>e.key==='publico.atual'));
  assert.ok(d.drawers.fatos.some(e=>e.key==='empresa.nome'));
  assert.ok(Object.keys(d.labels).includes('interpretacoes'));
  assert.ok(antes>=4);
  const csv=await get(aCookie,route+'/dossie?formato=csv');
  assert.equal(csv.status,200);assert.match(csv.data,/Casa da Ana Doces/);
  const html=await get(aCookie,route+'/dossie?formato=html&predio=prefeitura');
  assert.match(html.data,/Dossiê estratégico · Prefeitura/);
  assert.equal((await get(bCookie,route+'/dossie')).status,404);
  // contradição automática, sem IA
  await responder(aCookie,projectA,'conteudo.formatos',{value:['reels','memes']});
  await responder(aCookie,projectA,'voz.humor',{value:'nada'});
  s=(await get(aCookie,route)).data;
  assert.ok(s.signals.some(x=>x.id==='r-humor-meme'));
  // sem chave de IA, a interpretação avisa e nada é inventado
  assert.equal((await post(aCookie,route+'/nany',{})).status,409);
  // concluir exige o necessário; "voltar depois" salva o estado
  assert.equal((await post(aCookie,route+'/etapa',{building:'lanhouse',action:'complete'})).status,409);
  assert.equal((await post(aCookie,route+'/etapa',{building:'prefeitura',action:'complete'})).status,200);
  assert.equal((await post(aCookie,route+'/etapa',{building:'lanhouse',action:'skip'})).status,200);
});

test('admin cria, versiona, desativa, move, reordena, simula, importa e exporta perguntas; cliente não acessa',async()=>{
  assert.equal((await get(aCookie,'/api/cidade/admin')).status,403);
  assert.equal((await post(aCookie,'/api/cidade/admin/pergunta',{prompt:'x'})).status,403);
  const catalog=(await get(adminCookie,'/api/cidade/admin')).data;
  const q=catalog.questions.find(q=>q.id==='empresa.nome');
  const edit={...q,prompt:'Qual é o nome da marca?'};
  const r=await post(adminCookie,'/api/cidade/admin/pergunta',edit);
  assert.equal(r.status,200);assert.equal(r.data.version,q.version+1);
  const changed=(await get(aCookie,'/api/cidade/'+projectA)).data.questions.find(x=>x.id===q.id);
  assert.equal(changed.prompt,edit.prompt);
  // a resposta antiga continua ligada à versão em que foi dada
  assert.equal(app.db.prepare("SELECT question_version AS v FROM city_answers WHERE project_id=? AND question_id='empresa.nome'").get(projectA).v,q.version);
  assert.equal((await get(adminCookie,'/api/cidade/admin/versoes?pergunta=empresa.nome')).data.versions.length,1);
  assert.equal((await post(adminCookie,'/api/cidade/admin/pergunta',{...edit,condition:{k:'x'}})).status,400);
  const nova=await post(adminCookie,'/api/cidade/admin/pergunta',{building:'cafeteria',type:'cards',prompt:'Seu cliente tem pet?',key:'publico.pet',options:['sim=Sim','nao=Não'],services:[0,3],required:false,condition:{k:'empresa.segmento',in:['alimentacao']}});
  assert.equal(nova.status,200);
  assert.ok((await get(aCookie,'/api/cidade/'+projectA)).data.questions.some(x=>x.key==='publico.pet'));
  assert.equal((await post(adminCookie,'/api/cidade/admin/pergunta-acao',{id:nova.data.id,action:'mover',building:'mercado'})).status,200);
  assert.equal((await get(aCookie,'/api/cidade/'+projectA)).data.questions.find(x=>x.key==='publico.pet').building,'mercado');
  assert.equal((await post(adminCookie,'/api/cidade/admin/pergunta-acao',{id:nova.data.id,action:'desativar'})).status,200);
  assert.ok(!(await get(aCookie,'/api/cidade/'+projectA)).data.questions.some(x=>x.key==='publico.pet'));
  assert.equal((await post(adminCookie,'/api/cidade/admin/pergunta-acao',{id:nova.data.id,action:'excluir'})).status,200);
  assert.ok(!(await get(adminCookie,'/api/cidade/admin')).data.questions.some(x=>x.id===nova.data.id));
  const ids=catalog.questions.filter(x=>x.building==='sede'&&x.active).map(x=>x.id).reverse();
  assert.equal((await post(adminCookie,'/api/cidade/admin/reordenar',{building:'sede',ids})).status,200);
  const sim=await post(adminCookie,'/api/cidade/admin/simular',{services:[4],answers:{'empresa.segmento':'saude','ia.interesse':'muito'},mode:'detalhado'});
  assert.equal(sim.status,200);
  assert.ok(sim.data.buildings.some(b=>b.id==='fabrica'&&b.questions.some(x=>x.key==='ia.tarefas')));
  assert.ok(sim.data.buildings.some(b=>b.questions.some(x=>x.key==='regulacao.conselho')));
  const csv=await get(adminCookie,'/api/cidade/admin/exportar?formato=csv');
  assert.equal(csv.status,200);assert.match(csv.data,/empresa\.momento/);
  const planilha='id;estabelecimento;pergunta;tipo;alternativas;servicos\nimp.teste;banco;Prefere boleto ou pix?;single;boleto=Boleto|pix=Pix;0,3\n';
  const form=new FormData();form.set('file',new Blob([planilha],{type:'text/csv'}),'banco.csv');form.set('aplicar','0');
  let imp=await (await fetch(base+'/api/cidade/admin/importar',{method:'POST',headers:{Origin:base,Cookie:adminCookie},body:form})).json();
  assert.equal(imp.novas,1,JSON.stringify(imp));assert.equal(imp.aplicado,false);
  form.set('aplicar','1');
  imp=await (await fetch(base+'/api/cidade/admin/importar',{method:'POST',headers:{Origin:base,Cookie:adminCookie},body:form})).json();
  assert.equal(imp.aplicado,true);
  assert.ok((await get(aCookie,'/api/cidade/'+projectA)).data.questions.some(x=>x.id==='imp.teste'&&x.options.length===2));
  // pedido de complemento e marcação de comprovado pela MA RY
  assert.equal((await post(adminCookie,'/api/cidade/admin/complemento',{projectId:projectA,building:'mercado',message:'Mande a tabela de preços.'})).status,200);
  assert.equal((await get(aCookie,'/api/cidade/'+projectA)).data.requests.length,1);
  assert.equal((await post(adminCookie,'/api/cidade/admin/evidencia',{projectId:projectA,questionId:'empresa.nome',evidence:'comprovado'})).status,200);
  assert.ok((await get(adminCookie,'/api/cidade/'+projectA+'/dossie')).data.drawers.comprovados.some(e=>e.key==='empresa.nome'));
  const hist=(await get(adminCookie,'/api/cidade/admin/historico?projeto='+projectA)).data.history;
  assert.ok(hist.length>=2&&hist.every(h=>h.actor_email));
});

test('anexo pertence ao projeto, catálogo importado por planilha e novo estabelecimento aceita trajeto editável',async()=>{
  const snapshot=(await get(aCookie,'/api/cidade/'+projectA)).data;
  const fileQuestion=snapshot.questions.find(q=>q.type==='file');
  assert.ok(fileQuestion);
  const form=new FormData();
  form.set('questionId',fileQuestion.id);
  form.set('file',new Blob([fs.readFileSync(path.join(import.meta.dirname,'..','public','assets','favicon-32.png'))],{type:'image/png'}),'catalogo.png');
  const uploaded=await fetch(base+'/api/cidade/'+projectA+'/anexo',{method:'POST',headers:{Origin:base,Cookie:aCookie},body:form});
  assert.equal(uploaded.status,200);
  const {id}=await uploaded.json();
  assert.equal((await post(aCookie,'/api/cidade/'+projectA+'/resposta',{questionId:fileQuestion.id,value:'upload:'+id})).status,200);
  assert.equal((await get(bCookie,'/api/cidade/anexo/'+projectA+'/'+id)).status,404);
  assert.equal((await get(aCookie,'/api/cidade/anexo/'+projectA+'/'+id)).status,200);

  const catalogo=snapshot.questions.find(q=>q.key==='oferta.catalogo');
  const planilha=new FormData();planilha.set('questionId',catalogo.id);
  planilha.set('file',new Blob(['Nome,Categoria,Faixa de preço\nBolo de pote,Doces,Até R$ 50\nTorta,Doces,R$ 50 a 200\n'],{type:'text/csv'}),'catalogo.csv');
  const imp=await fetch(base+'/api/cidade/'+projectA+'/importar',{method:'POST',headers:{Origin:base,Cookie:aCookie},body:planilha});
  assert.equal(imp.status,200);
  const depois=(await get(aCookie,'/api/cidade/'+projectA)).data;
  assert.equal(depois.answers[catalogo.id].value.length,2);
  assert.equal(depois.answers[catalogo.id].value[0].preco,'ate50');
  assert.equal(depois.answers[catalogo.id].source,'importado');
  // catálogo preenchido dispensa a pergunta de "mais vendidos" (reaproveitamento)
  assert.equal(idDe(depois,'oferta.mais_vendidos'),undefined);

  const created=await post(adminCookie,'/api/cidade/admin/novo-predio',{
    id:'biblioteca',name:'Biblioteca',subtitle:'Conhecimento',guide:'Nana',
    services:[0],x:44,y:20,w:8,h:9,entrance:[48,29],route:[[50,78],[48,50],[48,29]]
  });
  assert.equal(created.status,200);
  const updated=await post(adminCookie,'/api/cidade/admin/predio',{
    id:'biblioteca',x:44,y:20,w:8,h:9,entrance:[48,29],route:[[50,78],[49,52],[48,29]]
  });
  assert.equal(updated.status,200);
  const building=(await get(aCookie,'/api/cidade/'+projectA)).data.buildings.find(b=>b.id==='biblioteca');
  assert.equal(building.name,'Biblioteca');
  assert.deepEqual(building.route,[[50,78],[49,52],[48,29]]);
});

test('sede: revisar e enviar marca o briefing como enviado',async()=>{
  const route='/api/cidade/'+projectB;
  await liberarAte(bCookie,projectB,'sede');
  let s=(await get(bCookie,route)).data;
  const conf=s.questions.find(q=>q.key==='sede.confirmacao');
  assert.equal((await post(bCookie,route+'/etapa',{building:'sede',action:'complete'})).status,409);
  for(const q of s.questions.filter(q=>q.building==='sede'&&q.inMode&&q.required&&q.id!==conf.id))
    assert.equal((await post(bCookie,route+'/resposta',{questionId:q.id,special:q.specials.includes('nao_sei')?'nao_sei':q.specials[0]||'orientacao'})).status,200,q.id);
  await post(bCookie,route+'/resposta',{questionId:conf.id,value:'depois'});
  assert.equal((await post(bCookie,route+'/etapa',{building:'sede',action:'complete'})).status,409);
  await post(bCookie,route+'/resposta',{questionId:conf.id,value:'autorizo'});
  const fim=await post(bCookie,route+'/etapa',{building:'sede',action:'complete'});
  assert.equal(fim.status,200);
  assert.equal(fim.data.state.state.sede,'aguardando_validacao');
  assert.equal(JSON.parse(app.db.prepare('SELECT data FROM projects WHERE id=?').get(projectB).data).submitted,true);
});

test('fundo de tela: Colinas é o padrão, Colinas MA RY é opção e quem volta para o clássico é respeitado',async()=>{
  assert.equal((await get(aCookie,'/api/theme')).data.wallpaper,'colinas');
  assert.equal((await get(null,'/assets/fundos/colinas.webp')).status,200);
  // quem tinha o padrão antigo salvo passa para Colinas uma vez
  app.db.prepare('INSERT INTO themes (user_id,data) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data').run(bId,JSON.stringify({wallpaper:'classic',color:'#FB0790'}));
  assert.equal((await get(bCookie,'/api/theme')).data.wallpaper,'colinas');
  assert.equal((await post(aCookie,'/api/theme',{wallpaper:'colinas-mary'})).status,200);
  assert.equal((await get(aCookie,'/api/theme')).data.wallpaper,'colinas-mary');
  assert.equal((await post(aCookie,'/api/theme',{wallpaper:'classic'})).status,200);
  assert.equal((await get(aCookie,'/api/theme')).data.wallpaper,'classic');
});
