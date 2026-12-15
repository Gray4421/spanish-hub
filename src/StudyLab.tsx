import React, {useState, useRef} from 'react';
import {Headphones, Languages, PenLine, Repeat2, BookOpen, Shuffle, Volume2, ArrowRight, RotateCcw} from 'lucide-react';
import type {VocabItem, VerbConjugation} from './data/chapters';

type Props = {chapter:string, vocab:VocabItem[], verbs:VerbConjugation[], speak:(s:string)=>void};
type RecordItem = {level:number, due:number};
type History = Record<string,RecordItem>;
type Card = {id:string, es:string, en:string, kind:string, choices:string[]};
const modes = [
  ['Mix it up','Rotate through vocabulary and verbs',Shuffle],
  ['Meaning','Choose the English translation',Languages],
  ['Reverse','Choose the Spanish translation',Repeat2],
  ['Write it','Type the Spanish from memory',PenLine],
  ['Dictation','Listen and spell what you hear',Headphones],
  ['Conjugate','Write the present-tense form',BookOpen],
  ['Recall','Flip a card and grade yourself',RotateCcw],
] as const;
const subjects = {yo:'yo',tu:'tú',el:'él / ella',nosotros:'nosotros',ellos:'ellos'};
const primary='rounded-xl px-5 py-3 font-semibold bg-indigo-500 hover:bg-indigo-400 text-white disabled:opacity-40';
const secondary='rounded-xl border border-slate-700 px-4 py-3 bg-slate-800 hover:bg-slate-700';
function shuffle<T,>(items:T[]){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function normalize(s:string){
  return s.normalize('NFC').toLowerCase().replace(/[¿?¡!.,…]/g,'').trim().replace(/\s+/g,' ');
}
function read(key:string):History{
  try { return JSON.parse(localStorage.getItem(key)||'{}') || {}; } catch {return {}}
}
export default function StudyLab({chapter,vocab,verbs,speak}:Props){
  const key='spanish-lab-v1-'+chapter;
  const [history,save]=useState<History>(()=>read(key));
  const [volatile,setVolatile]=useState(false);
  const [size,setSize]=useState(10);
  const [topic,setTopic]=useState('');
  const [deck,setDeck]=useState<Card[]>([]);
  const [results,setResults]=useState<boolean[]>([]);
  const [answer,setAnswer]=useState('');
  const [flip,setFlip]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const audio='speechSynthesis' in window;
  const words=vocab.filter(v=>!topic||v.category===topic).map(v=>({id:v.id,es:v.spanish,en:v.english}));
  const forms=verbs.flatMap(v=>Object.entries(v.forms).map(([person,es])=>({
    id:v.verb+'-'+person,es,en:subjects[person as keyof typeof subjects]+' · '+v.verb
  })));
  const pool=[...words,...forms];
  const due=pool.filter(c=>history[c.id]?.due<=Date.now());
  const missed=pool.filter(c=>history[c.id]?.level===0);
  function reset(cards:Card[]){
    setDeck(cards);setResults([]);setAnswer('');setFlip(false);
  }
  function start(mode:string){
    const source=mode==='Review'?due:mode==='Missed'?missed:mode==='Conjugate'?forms:mode==='Mix it up'?pool:words;
    const priority=(id:string)=>!history[id]?1:history[id].due<=Date.now()?0:2;
    const selected=shuffle(source).sort((a,b)=>priority(a.id)-priority(b.id)).slice(0,size);
    let n=0;
    reset(selected.map(c=>{
      const kind=forms.some(f=>f.id===c.id)?'Conjugate':['Review','Missed','Mix it up'].includes(mode)?['Meaning','Reverse','Write it'][n++%3]:mode;
      const field=kind==='Meaning'?'en':'es';
      const prompt=field==='en'?'es':'en';
      const distractors=[...new Set(vocab.map(v=>({es:v.spanish,en:v.english})).filter(v=>v[prompt]!==c[prompt]&&v[field]!==c[field]).map(v=>v[field]))];
      return {...c,kind,choices:shuffle([c[field],...shuffle(distractors).slice(0,3)])};
    }));
  }
  const index=results.length;
  const card=deck[index];
  const score=results.filter(Boolean).length;
  const done=index>0&&answer!=='';
  function grade(ok:boolean,value:string){
    if(done)return;
    const level=ok?Math.min(5,(history[card.id]?.level||0)+1):0;
    const next={...history,[card.id]:{level,due:Date.now()+[0,1,3,7,14,30][level]*86400000}};
    save(next);
    try{localStorage.setItem(key,JSON.stringify(next))}catch{setVolatile(true)}
    setAnswer(value);setResults([...results,ok]);
  }
  const current=done?deck[index-1]:card;
  const kind=current?.kind;
  const target=kind==='Meaning'?current?.en:current?.es;
  const retry=deck.filter((_,i)=>results[i]===false);
  const next=()=>{setAnswer('');setFlip(false)};
  const home=()=>{if(audio)window.speechSynthesis.cancel();reset([])};
  return <section className="max-w-4xl mx-auto space-y-6">
    <div className="flex justify-between items-center gap-3">
      <h2 className="text-3xl font-bold">Study Lab</h2>
      {deck.length>0&&<button className={secondary} onClick={home}>End round</button>}
    </div>
    {volatile&&<p role="alert">Storage unavailable. Progress lasts until you leave this tab.</p>}
    {!deck.length?<>
      <div className="rounded-3xl border border-indigo-500/40 bg-gradient-to-r from-indigo-950 to-slate-900 p-6 space-y-4">
        <h3 className="text-xl font-bold">{due.length} due for review</h3>
        <p className="text-slate-300">Correct answers come back in 1, 3, 7, 14, then 30 days. Misses return immediately. Progress stays in this browser.</p>
        <div className="flex flex-wrap gap-3">
          <button className={primary} disabled={!due.length} onClick={()=>start('Review')}>Review due</button>
          <button className={secondary} disabled={!missed.length} onClick={()=>start('Missed')}>Practice mistakes ({missed.length})</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <select aria-label="Vocabulary topic" className={secondary+' max-w-full'} value={topic} onChange={e=>setTopic(e.target.value)}>
          <option value="">All vocabulary</option>
          {[...new Set(vocab.map(v=>v.category))].map(t=><option key={t}>{t}</option>)}
        </select>
        <select aria-label="Round length" className={secondary} value={size} onChange={e=>setSize(+e.target.value)}>
          {[5,10,20,50].map(n=><option key={n} value={n}>Up to {n} cards</option>)}
        </select>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {modes.map(([name,desc,Icon])=><button key={name} className="group flex gap-4 text-left items-center rounded-2xl p-5 border border-slate-800 bg-slate-900 hover:border-indigo-400" disabled={!audio&&name==='Dictation'} onClick={()=>start(name)}>
          <Icon className="text-indigo-300 shrink-0"/>
          <span className="flex-1"><strong>{name}</strong><span className="block text-sm text-slate-400">{!audio&&name==='Dictation'?'Speech unavailable in this browser':desc}</span></span>
          <ArrowRight className="w-4 text-slate-400"/>
        </button>)}
      </div>
    </>:!current?<div className="space-y-4">
      <h3 className="text-2xl font-bold">{score} of {deck.length} correct</h3>
      {retry.map(c=><p key={c.id}>{c.en} — <strong lang="es">{c.es}</strong></p>)}
      <div className="flex gap-3">{!!retry.length&&<button className={primary} onClick={()=>reset(shuffle(retry))}>Retry misses</button>}
      <button className={secondary} onClick={home}>Choose another round</button></div>
    </div>:<div key={current.id} className="space-y-6 rounded-3xl p-5 sm:p-8 bg-slate-900 border border-slate-700">
      <div className="flex justify-between text-indigo-200"><strong>{kind}</strong><span>{index+(done?0:1)} / {deck.length} · {score} correct</span></div>
      <progress className="w-full h-2 accent-indigo-400" value={index} max={deck.length}/>
      <h3 className="text-2xl font-bold">{kind==='Dictation'?'Write what you hear':kind==='Meaning'||kind==='Recall'?current.es:current.en}</h3>
      {audio&&(done||['Meaning','Recall','Dictation'].includes(kind))&&<button className={secondary} onClick={()=>speak(current.es)}><Volume2 className="inline w-5"/> Listen</button>}
      {done?<div role="status" className="space-y-4">
        <p className={results[index-1]?'text-emerald-300':'text-amber-300'}>{results[index-1]?'¡Muy bien!':'Practice again'} {answer!=='self'&&' · '+answer}</p>
        <p><strong lang="es">{current.es}</strong> — {current.en}</p>
        <button autoFocus className={primary} onClick={next}>{card?'Next card':'See results'}</button>
      </div>:kind==='Recall'?flip?<div className="space-y-4">
        <p>{current.en}</p><button className={secondary} onClick={()=>grade(false,'self')}>Again</button>{' '}
        <button className={primary} onClick={()=>grade(true,'self')}>I knew it</button>
      </div>:<button className={primary} onClick={()=>setFlip(true)}>Reveal meaning</button>
      :['Meaning','Reverse'].includes(kind)?<div className="grid sm:grid-cols-2 gap-3">{current.choices.map(c=><button key={c} className={secondary} onClick={()=>grade(c===target,c)}>{c}</button>)}</div>
      :<form className="space-y-4" onSubmit={e=>{
        e.preventDefault();
        const value=input.current!.value.trim();
        if(value)grade([target,...target.split(' / ')].some(t=>normalize(t)===normalize(value)),value)
      }}>
        <input ref={input} autoFocus aria-label="Spanish answer" autoComplete="off" spellCheck={false} className={secondary+' w-full'} placeholder="Type in Spanish" />
        <div className="flex flex-wrap gap-2">{Array.from('áéíóúüñ').map(c=><button key={c} type="button" className={secondary} onClick={()=>{const el=input.current!;el.setRangeText(c,el.selectionStart!,el.selectionEnd!,'end');el.focus()}}>{c}</button>)}</div>
        <button className={primary}>Check answer</button>{' '}<button type="button" className={secondary} onClick={()=>grade(false,'Skipped')}>Show answer</button>
      </form>}
    </div>}
  </section>
}
