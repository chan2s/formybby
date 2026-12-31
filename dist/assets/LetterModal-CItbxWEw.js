const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/PaperCrumple-Dp8cYP2n.js","assets/index-BS3idvPM.js","assets/index-2sMECWVM.css","assets/three-BUU9TrIq.js","assets/PaperCrumple-HiT5N2bG.css"])))=>i.map(i=>d[i]);
import{r as a,g as p,R as e,_ as M}from"./index-BS3idvPM.js";const $=`<svg xmlns="http://www.w3.org/2000/svg" width="808" height="1140" viewBox="0 0 808 1140">
  <defs>
    <filter id="paper-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" seed="17" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer><feFuncA type="table" tableValues="0 .10" /></feComponentTransfer>
      <feBlend in="SourceGraphic" mode="multiply" />
    </filter>
    <linearGradient id="paper" x1="0" x2="1" y1="0" y2="1">
      <stop stop-color="#fff9ed" />
      <stop offset=".48" stop-color="#f5ead7" />
      <stop offset="1" stop-color="#e9dcc7" />
    </linearGradient>
    <radialGradient id="light" cx=".35" cy=".15" r=".95">
      <stop stop-color="#fffdf5" stop-opacity=".72" />
      <stop offset="1" stop-color="#d5c4a8" stop-opacity=".20" />
    </radialGradient>
  </defs>
  <rect width="808" height="1140" fill="url(#paper)" />
  <rect width="808" height="1140" fill="url(#light)" />
  <rect x="24" y="24" width="760" height="1092" fill="none" stroke="#c3a874" stroke-opacity=".5" stroke-width="1.2" />
  <path d="M58 74h152M598 74h152M58 1066h152M598 1066h152" stroke="#c3a874" stroke-opacity=".4" stroke-width="1" />
  <circle cx="404" cy="74" r="3" fill="#b4905b" fill-opacity=".72" />
  <circle cx="404" cy="1066" r="3" fill="#b4905b" fill-opacity=".72" />
  <g fill="#aa8a58" fill-opacity=".7">
    <path d="M404 128c-10-12-28 3 0 24 28-21 10-36 0-24Z" />
    <path d="M404 988c-10-12-28 3 0 24 28-21 10-36 0-24Z" />
  </g>
  <rect width="808" height="1140" filter="url(#paper-grain)" opacity=".2" />
</svg>
`,S=a.lazy(()=>M(()=>import("./PaperCrumple-Dp8cYP2n.js"),__vite__mapDeps([0,1,2,3,4])));class A extends a.Component{state={failed:!1};static getDerivedStateFromError(){return{failed:!0}}render(){return this.state.failed?null:this.props.children}}const f={greeting:"My dearest,",paragraphs:["[Write your personal New Year letter here. Replace this placeholder with the words you want them to read.]","[Add another paragraph here if you need more room. This letter is yours to make personal.]"],closing:"With love,",signature:"[Your name]",date:"January 1, 2027"},m=n=>String(n).replace(/[<>&"']/g,t=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"})[t]);function C(n,t=44){const l=String(n).trim().split(/\s+/).filter(Boolean),o=[];let r="";for(const s of l)r&&`${r} ${s}`.length>t?(o.push(r),r=s):r=r?`${r} ${s}`:s;return r&&o.push(r),o}function P(n){const t=n.paragraphs.flatMap((d,u)=>[...u?[""]:[],...C(d)]),l=322,o=39,r=t.map((d,u)=>d?`<text x="92" y="${l+u*o}" class="body">${m(d)}</text>`:"").join(`
`),s=Math.min(934,Math.max(790,l+t.length*o+62)),g=`
    <g fill="#4d4031" font-family="Georgia, 'Times New Roman', serif">
      <text x="716" y="184" text-anchor="end" class="date">${m(n.date)}</text>
      <text x="92" y="250" class="greeting">${m(n.greeting)}</text>
      ${r}
      <text x="92" y="${s}" class="closing">${m(n.closing)}</text>
      <text x="92" y="${s+52}" class="signature">${m(n.signature)}</text>
    </g>
    <style>
      .date { fill:#8a7049; font-size:18px; font-style:italic; letter-spacing:1px; }
      .greeting { fill:#594733; font-size:30px; font-style:italic; }
      .body { font-size:24px; }
      .closing { font-size:25px; font-style:italic; }
      .signature { fill:#765d3b; font-size:31px; font-style:italic; }
    </style>`;return`data:image/svg+xml;charset=utf-8,${encodeURIComponent($.replace("</svg>",`${g}</svg>`))}`}function D({onRequestClose:n}){const t=a.useRef(null),l=a.useRef(null),o=a.useRef(null),r=a.useRef(!1),[s,g]=a.useState(!1),[d,u]=a.useState(!1),E=a.useMemo(()=>P(f),[]),T=a.useCallback(()=>u(!0),[]),k=a.useCallback(()=>u(!1),[]);a.useEffect(()=>{const i=window.setTimeout(()=>g(!0),180);return()=>window.clearTimeout(i)},[]),a.useEffect(()=>{const i=document.activeElement,w=document.body.style.overflow;document.body.style.overflow="hidden",o.current?.focus({preventScroll:!0});const x=c=>{if(c.key==="Escape"){c.preventDefault(),y();return}if(c.key!=="Tab"||!t.current)return;const h=[...t.current.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];if(!h.length)return;const b=h[0],v=h[h.length-1];c.shiftKey&&document.activeElement===b?(c.preventDefault(),v.focus()):!c.shiftKey&&document.activeElement===v&&(c.preventDefault(),b.focus())};document.addEventListener("keydown",x);const N=window.matchMedia("(prefers-reduced-motion: reduce)").matches,R=p.context(()=>{if(N){p.set([t.current,l.current],{autoAlpha:1,clearProps:"transform"});return}p.set(t.current,{autoAlpha:0}),p.set(l.current,{autoAlpha:0,y:22,rotateX:-5,scale:.975,transformPerspective:1100}),p.timeline({defaults:{ease:"power3.out"}}).to(t.current,{autoAlpha:1,duration:.32}).to(l.current,{autoAlpha:1,y:0,rotateX:0,scale:1,duration:.68},"-=0.1")},t);return()=>{document.removeEventListener("keydown",x),document.body.style.overflow=w,R.revert(),i instanceof HTMLElement&&i.focus({preventScroll:!0})}},[]);const y=()=>{if(!r.current){if(r.current=!0,window.matchMedia("(prefers-reduced-motion: reduce)").matches){n();return}p.timeline({onComplete:n,defaults:{ease:"power2.in"}}).to(l.current,{autoAlpha:0,y:12,rotateX:2,scale:.985,duration:.24}).to(t.current,{autoAlpha:0,duration:.2},"-=0.1")}};return e.createElement("div",{ref:t,className:"letter-overlay",onPointerDown:i=>{i.target===i.currentTarget&&y()},"aria-hidden":"false"},e.createElement("section",{ref:l,className:"letter-dialog",role:"dialog","aria-modal":"true","aria-labelledby":"letter-title","aria-describedby":"letter-instructions letter-copy"},e.createElement("button",{ref:o,className:"letter-close",type:"button",onClick:y,"aria-label":"Close the letter"},e.createElement("span",{"aria-hidden":"true"},"×")),e.createElement("div",{className:"letter-heading"},e.createElement("span",{className:"letter-kicker"},"A LITTLE SOMETHING FOR YOU"),e.createElement("h2",{id:"letter-title"},"A letter for the new year"),e.createElement("span",{className:"letter-date"},f.date),e.createElement("span",{className:"letter-divider","aria-hidden":"true"},e.createElement("i",null)," ",e.createElement("span",null,"♥")," ",e.createElement("i",null))),e.createElement("div",{className:`letter-paper-wrap${d?" is-paper-ready":""}`},e.createElement("img",{className:"letter-artwork",src:E,alt:"","aria-hidden":"true"}),s&&e.createElement(A,null,e.createElement(a.Suspense,{fallback:null},e.createElement(S,{src:E,alt:"Cream stationery with a fine gold border and small heart ornaments",width:404,height:570,detail:window.matchMedia("(max-width: 700px)").matches?32:48,style:{height:"auto"},releaseBehavior:"restore",crumpleAmount:.85,crumpleDuration:.55,releaseDuration:.4,foldCount:6,foldSharpness:.6,wrinkleDepth:.65,draggable:!0,returnToOrigin:!0,onReady:T,onError:k}))),e.createElement("article",{id:"letter-copy",className:"letter-copy sr-only","aria-label":"Personal letter"},e.createElement("p",{className:"letter-greeting"},f.greeting),f.paragraphs.map((i,w)=>e.createElement("p",{key:w},i)),e.createElement("p",{className:"letter-closing"},f.closing),e.createElement("p",{className:"letter-signature"},f.signature))),e.createElement("p",{className:"letter-instructions",id:"letter-instructions"},"Hold and drag the paper, then let go to smooth it flat."),e.createElement("span",{className:"letter-bottom-heart","aria-hidden":"true"},"♡")))}export{f as LETTER_CONTENT,D as default};
