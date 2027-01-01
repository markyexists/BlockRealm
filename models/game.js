/* ---- the game side: one mesh per unit, moved by its joints on the graphics card ---- */
const WHT=new window.THREE.Color(1,1,1),G=window.THREE,BOXG=new G.BoxGeometry(1,1,1),NMAT=new G.MeshLambertMaterial({vertexColors:true,skinning:true}),GEO={},R2B={[BL]:RD,[BD]:0x7a1f1c};
/* height of every kind next to its old model, [size, height offset] */
const FIT={giant:[.62],troll:[.8],yeti:[.82],ogre:[.72],gbrute:[.72],lavagolem:[.56],orc:[.85],dragon:[2.1,-1.3],gdragon:[2.1,-1.3],wyvern:[1.7,-1.6],griffin:[.62,-.7],phoenix:[.8,-.8],bat:[1.05,-1],crow:[1.1,-1],eagleE:[1,-1],harpy:[.52,-.45],flyk:[.85,-.7],skyrang:[.85,-.7],valk:[.85,-.7],wraith:[.85,-.75],breaker:[.8],spider:[1],cav:[.85],gride:[.95],cata:[1.05],ram:[.88],stower:[.92],xbow:[1.05],basilisk:[.4],hydra:[.5],cerberus:[.66],kitsune:[.82],unicorn:[.95],g_dark:[.92],g_light:[.9,-1],g_air:[.52,-.6],g_fire:[.66],g_water:[.44],g_lava:[1.25],seadrg:[1.75],g_earth:[.72],g_ice:[.68],g_metal:[.66],grap:[.95],trojan:[1.02],centaur:[.82]};
/* which look the owner picked; everything else is B */
const PICK={basilisk:'A',hydra:'A',centaur:'A',g_earth:'A',g_fire:'A',g_water:'A',g_lava:'A',g_light:'A',eleph:'A'};
const DEF=k=>XT[k]||(C.find(c=>c.cat!='Heroes'&&c.id==k)||{A:{},B:{}})[PICK[k]||'B'].f,HAS={};for(const c of C)if(c.cat!='Heroes')HAS[c.id]=1;for(const k in XT)if(k!='HO')HAS[k]=1;
function make(kind,red,tint,tk){const key=kind+(red?'@r':'')+tk;if(GEO[key])return GEO[key];const m=DEF(kind)();/* clothes of the map, see TTARMR */if(tk&&tk.includes('@w')&&window.TTARMR)TTARMR.put(m,tk.split('@w')[1]);const names=Object.keys(m.J),W0={},at=n=>{if(W0[n])return W0[n];const j=m.J[n],p=j.p?at(j.p):[0,0,0];return W0[n]=[p[0]+j.x,p[1]+j.y,p[2]+j.z]};names.forEach(at);
 const map={};if(red)Object.assign(map,R2B);if(tint){const o=m.o,sk=o.skin;if(tint.skin!=null&&sk!=null)map[sk]=tint.skin;const t2=tint.tunic??tint.pants;if(t2!=null&&o.shirt!=null&&o.shirt!=sk&&!o.fly)map[o.shirt]=t2}
 const n=m.B.length,p=new Float32Array(n*72),no=new Float32Array(n*72),c=new Float32Array(n*72),si=new Uint16Array(n*96),sw=new Float32Array(n*96),ix=new Uint16Array(n*36),P=BOXG.attributes.position,N=BOXG.attributes.normal,I=BOXG.index,M4=new G.Matrix4(),q=new G.Quaternion(),e=new G.Euler(),v=new G.Vector3(),a=new G.Vector3(),s=new G.Vector3(),col=new G.Color();
 m.B.forEach(([j,w,h,d,x,y,z,cc,rx,ry,rz],b)=>{const o=W0[j],bi=names.indexOf(j);M4.compose(a.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));col.setHex(map[cc]??cc);if(tint&&tint.mono){/* evolved: the same creature in one new color */const l=Math.min(1,(col.r*.3+col.g*.59+col.b*.11)*1.15+.16);col.setHex(tint.mono).multiplyScalar(Math.min(1,l*1.5)).lerp(WHT,Math.max(0,l-.72)*1.6)}for(let k=0;k<24;k++){const i=(b*24+k)*3;v.fromBufferAttribute(P,k).applyMatrix4(M4);p[i]=v.x+o[0];p[i+1]=v.y+o[1];p[i+2]=v.z+o[2];const t=P.getY(k)<0?.88:1;v.fromBufferAttribute(N,k).applyQuaternion(q);no[i]=v.x;no[i+1]=v.y;no[i+2]=v.z;c[i]=col.r*t;c[i+1]=col.g*t;c[i+2]=col.b*t;si[(b*24+k)*4]=bi;sw[(b*24+k)*4]=1}for(let k=0;k<36;k++)ix[b*36+k]=I.getX(k)+b*24});
 const g=new G.BufferGeometry();g.setAttribute('position',new G.BufferAttribute(p,3));g.setAttribute('normal',new G.BufferAttribute(no,3));g.setAttribute('color',new G.BufferAttribute(c,3));g.setAttribute('skinIndex',new G.BufferAttribute(si,4));g.setAttribute('skinWeight',new G.BufferAttribute(sw,4));g.setIndex(new G.BufferAttribute(ix,1));g.computeBoundingSphere();g.boundingSphere.radius*=1.7;
 const inv=names.map(k=>new G.Matrix4().makeTranslation(-W0[k][0],-W0[k][1],-W0[k][2]));return GEO[key]={m,g,names,inv}}
/* plain numbers the moves write to; the real joints follow them smoothly */
const vec=()=>({x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z},setScalar(k){this.x=this.y=this.z=k}});
function attach(u,red,tint,tk){const D=make(u.kind,red,tint,tk),B={},J={},list=[];for(const n of D.names){const j=D.m.J[n],b=new G.Bone();b.position.set(j.x,j.y,j.z);B[n]=b;const t={rotation:vec(),position:vec(),scale:vec(),visible:true};t.position.set(j.x,j.y,j.z);t.scale.setScalar(1);J[n]=t;list.push([b,t])}
 const sk=new G.SkinnedMesh(D.g,NMAT);for(const n of D.names){const j=D.m.J[n];(j.p?B[j.p]:sk).add(B[n])}sk.bind(new G.Skeleton(D.names.map(n=>B[n]),D.inv),new G.Matrix4());const f=FIT[u.kind]||[.85];sk.scale.setScalar(f[0]*(D.m.o.scale||1));sk.position.y=f[1]||0;if(u.kind=='seadrg'&&!u.wR)u.wR=u.wRp=new G.Group();sk.castShadow=!(u.body&&u.body.castShadow===false);sk.receiveShadow=false;sk.userData.nm=1;
 u.nm={sk,J,list,D,wt:Math.random()*9,it:Math.random()*9,at:0,sp:0,next:6+Math.random()*16,sw:0,md:'',c:0};const h=new G.Group();h.add(sk);u.nm.h=h;u.g.add(h);strip(u);return u.nm}
/* the old boxes are taken out of the picture; rings, bubbles, ice and other effects stay */
function strip(u){for(const c of[...u.g.children]){if(c===u.nm.h||c===u.aura||c===u.bub||c.isSprite)continue;let old=c===u.body||c===u.lL||c===u.lR||c===u.aL||c===u.aR;if(!old)c.traverse(o=>{if(o.isMesh&&o.material===window.TTMA)old=true});if(old)u.g.remove(c)}}
/* pick the move for this moment and follow it */
function step(u,dt,sp,near){const n=u.nm,o=n.D.m.o,at=u.atkT>0,ty=o.atk,per=o.per||(o.H||o.L?1.7:1.35),siege=u.siege&&u.kind!='eleph'&&u.kind!='mammoth';if(u.abT!=null){/* a mythical creature uses its power */if(n.ab!=null&&u.abT>n.ab+1.4&&o.sp)n.pw=2.6;n.ab=u.abT}if(n.pw>0)n.pw-=dt;n.sw=(n.sw-dt);if(n.sw<0){n.sw=.6;strip(u)}
 let md=sp>.45?'walk':'idle',T,k=14;n.wt+=dt*Math.max(.45,Math.min(1.9,sp/3.3));n.it+=dt;if(at&&!n.was)n.seq=(n.seq||0)+1;n.was=at;
 const t=Math.min(1,u.atkT),tg=u.tgt&&!u.tgt.dead,rng=ty=='shoot'||ty=='aim';
 if(u.work){if(at){md='special';T=(.38+t*.62)*1.1}else if(n.lw>0){md='special';T=(n.lw>.2?.0:.2)*1.1}n.lw=at?.5:(n.lw||0)-dt}
 else if(u.kind=='seeper'){if(u.dep){md='attack';T=n.it}else if(at){md='attack';T=(.25+t*.6)*2.4}}
 else if(siege&&u.kind=='trojan'){if(u.hat>0){md='attack';T=(u.hat<1?.18*u.hat:.5)*3.4}}
 else if(siege&&u.kind=='grap'){if(u.dep){md='attack';T=Math.min(.6,(u.depT||0)/2.5*.6)*3.2}}
 else if(siege){if(at){const p={cata:2.8,ram:1.8,stower:3.4,xbow:2.3}[u.kind],a={cata:.52,ram:.42,stower:.2,xbow:.6}[u.kind];md='attack';T=(a+t*(1-a))*p}else if(u.kind=='stower'&&(u.dep||u.done)){md='attack';T=.6*3.4}else if(u.kind=='cata'&&u.atkCd>0&&sp<.45){md='attack';T=(.05+.4*(1-Math.min(1,u.atkCd/3)))*2.8}}
 else if(n.pw>0&&sp<1.6&&(!o.w||o.walker)){md='special';T=2.6-n.pw}
 else if(o.w&&!o.walker){if(at){md='attack';const q=o.breath?[.36,.5]:[.4,.6];T=(q[0]+t*q[1])*2.2;k=20}else if(n.tr>0){n.tr-=dt;md='special';T=2.8-n.tr}else if(!tg&&u.kind!='dragon'&&sp>.6&&(n.next-=dt)<0){n.next=9+Math.random()*16;n.tr=2.8}}
 else if(at){md='attack';const a=rng?.68:.4,b=ty=='claw'?per*(n.seq%2):0;T=b+(a+t*(1-a))*per;k=26}
 else if(sp<.6&&rng&&tg&&u.atkCd>0){md='attack';T=.6*Math.max(0,1-u.atkCd/(u.cd||1))*per}
 else if(sp<.6&&tg&&u.atkCd>0&&u.atkCd<.28&&ty!='heal'){md='attack';T=(ty=='claw'?per*((n.seq+1)%2):0)+.38*(1-u.atkCd/.28)*per}
 else if(sp<.6&&((u.brT||0)>.6||u._rig&&u._rig.gd>.6)&&o.sp===TTWALL){md='special';T=.45*2.6}
 if(T==null)T=md=='walk'?n.wt:n.it;n.md=md;n.D.m.anim(n.J,T,md,null);const f=near?1-Math.exp(-dt*k):1;for(const[b,j]of n.list){const r=j.rotation,p=j.position,x=b.rotation,y=b.position;x.set(x.x+(r.x-x.x)*f,x.y+(r.y-x.y)*f,x.z+(r.z-x.z)*f);y.x+=(p.x-y.x)*f;y.y+=(p.y-y.y)*f;y.z+=(p.z-y.z)*f;b.scale.x=j.scale.x;b.scale.y=j.scale.y;b.scale.z=j.scale.z;b.visible=true}
 if(md=='special'&&o.w&&!o.walker){const r=n.J.body.rotation;n.list[1][0].rotation.set(r.x,r.y,r.z)}if(n.J.st&&n.J.st.visible===false)n.list[n.D.names.indexOf('st')][0].scale.setScalar(.001);if(n.J.bolt&&n.J.bolt.visible===false)n.list[n.D.names.indexOf('bolt')][0].scale.setScalar(.001)}
/* knocked out: everything goes loose */
function limp(u){const n=u.nm;for(const[b]of n.list)b.scale.setScalar(1);const s=(k,x,y,z)=>{const i=n.D.names.indexOf(k);if(i>=0)n.list[i][0].rotation.set(x,y,z)},r=()=>Math.random()*.7;s('aL',-1.6-r(),0,.5+r());s('aR',-1.6-r(),0,-.5-r());s('eL',-.4-r(),0,0);s('eR',-.4-r(),0,0);s('lL',-.7+r(),0,.2);s('lR',-.2-r(),0,-.2);s('kL',.5+r(),0,0);s('kR',.3+r(),0,0);s('head',-.4+r(),r()-.3,.2);s('wL',0,0,.9);s('wR',0,0,-.9)}
/* ---- the hero you play: the picked looks as parts on the hero's own body, so every weapon, dodge, ride and spell still works ---- */
const HERO={knight:'A',paladin:'A',ranger:'A',mage:'A',sky:'A'},HGEO={};
const isHero=cls=>!!HERO[cls];
/* o: cls, skin color (null = as picked), girl, face (the hero has a moving face), armor color */
function heroGeo(o,GB){const key=[o.cls,o.col,o.girl,o.face,o.armor].join();if(HGEO[key])return HGEO[key];XT.HO=Object.assign(o.face?{eyes:0,nose:0,mouth:0}:{},o.girl?{girl:1,beard:null,hair:o.cls=='paladin'?0xe8c04a:0x7a4420}:{});let m;try{m=C.find(c=>c.cat=='Heroes'&&c.id==o.cls)[HERO[o.cls]].f()}finally{delete XT.HO}
 const dk=o.col==null?0:new G.Color(o.col).multiplyScalar(.62).getHex(),W0={},at=n=>{if(W0[n])return W0[n];const j=m.J[n],p=j.p?at(j.p):[0,0,0];return W0[n]=[p[0]+j.x,p[1]+j.y,p[2]+j.z]},root=n=>{while(n){if(n=='head'||n=='c1'||/^[lkaeh][LR]$/.test(n))return n;n=m.J[n].p}return'torso'},P={},seen={};
 const M4=new G.Matrix4(),Q=new G.Matrix4(),F=new G.Matrix4(),q=new G.Quaternion(),e=new G.Euler(),a=new G.Vector3(),s=new G.Vector3(),hy=m.D.hy,tH=m.D.tH;
 for(const[j,w,h,d,x,y,z,cc,rx,ry,rz]of m.B){const r=root(j),k=r[0],arm=/^[aeh][LR]$/.test(r),leg=/^[lk][LR]$/.test(r),i=seen[j]=(seen[j]||0)+1;/* things in the hands are the real weapons of the game */if(/^h[LR]$/.test(j)&&i>1)continue;const sh=j=='eL'&&i>1&&(o.cls=='knight'||o.cls=='paladin');
  const pn=sh?'shield':r=='c1'?'cape':r=='head'?'head':arm?(k=='a'?'a':'e')+r[1]:leg?r:'body',g=P[pn]=P[pn]||new GB(),o0=at(j);let c=cc;
  if(o.col!=null){if(cc==BL||cc==0x2f4aa0||cc==0x3f5a30)c=o.col;else if(cc==BD||cc==0x24397c||cc==0x5a4028)c=dk;else if(cc==WH&&(sh||r=='c1'))c=o.col}if(o.armor!=null&&cc==ST)c=o.armor;
  M4.compose(a.set(x+o0[0],y+o0[1],z+o0[2]),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const pv=arm?at('a'+r[1]):leg?at('l'+r[1]):[0,hy,0],ky=arm?.9:leg?.72/hy:.92,kz=.85;
  Q.makeTranslation(-pv[0],-pv[1],-pv[2]);F.makeScale(-.85,ky,kz);F.multiply(Q);if(!arm&&!leg)F.premultiply(Q.makeTranslation(0,.72,0));M4.premultiply(F);
  /* the picture is mirrored (the sword is in the game's right hand), so turn the faces of each block back */
  const bx=BOXG.clone(),I=bx.index;for(let t=0;t<I.count;t+=3){const b=I.getX(t);I.setX(t,I.getX(t+1));I.setX(t+1,b)}g.add(bx,M4,0,c)}
 const out={hx:.0};for(const k in P)out[k]=P[k].geo();out.px=[at('lL')[0]*.85,at('aL')[0]*.85,.72+(at('aL')[1]-hy)*.92];out.fy=.72+(at('head')[1]+m.D.hc-hy)*.92;out.fz=m.D.hd*.425+.006;return HGEO[key]=out}
/* put the parts on: hidden joints for knees, elbows, neck and cape are made by the game itself (bend) */
function hero(u,o,GB,MA){const g=heroGeo(o,GB),part=(geo,to,jw,skip)=>{if(!geo)return null;const x=new G.Mesh(geo,MA);if(jw)x._jw=jw;x._jt={leg:1,arm:1,neck:1,cape:1};to.add(x);return x};
 for(const c of[...u.g.children])if(c.isMesh&&c!==u.body&&c!==u.aura&&c!==u.bub&&c.material===MA)u.g.remove(c);if(u.detM)u.detM=null;
 u.body.geometry=g.body;u.body._jt={leg:1,arm:1,neck:1,cape:1};for(const c of[...u.body.children])u.body.remove(c);part(g.head,u.body,'neck');part(g.cape,u.body,'cape');
 for(const[p,k,s]of[[u.lL,'lL',-1],[u.lR,'lR',1]]){for(const c of[...p.children])p.remove(c);p.position.x=s*g.px[0];part(g[k],p);part(g['k'+k[1]],p,'leg')}
 for(const[p,k,s]of[[u.aL,'aL',-1],[u.aR,'aR',1]]){for(const c of[...p.children])p.remove(c);p.position.set(s*g.px[1],g.px[2],0);part(g[k],p);part(g['e'+k[1]],p,'arm')}
 if(g.shield)u.shM=part(g.shield,u.aL,'arm');u.hg=g}
return{HAS,attach,step,limp,make,NMAT,isHero,hero}
