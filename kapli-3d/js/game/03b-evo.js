  // ================= 2.7: skins with evolution (forms I–III) =================
  // A skin here grows with a long goal: form I when it is earned, II and III further on. The player picks any open form.
  // These skins carry their own look over the head, their own trail and their own eat effect (all three grow with the
  // form), so a hat, an aura, a trail and an eat effect are not worn with them. Other players' drops show form I.
  const EVO_T = { value: 0 };
  const EVO_NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n3(p);p*=2.03;a*=.5;}return v;}`;
  const EVO_VS = 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }';
  const evoShader = (frag) => new THREE.ShaderMaterial({ uniforms: { t: EVO_T }, vertexShader: EVO_VS, fragmentShader: EVO_NOISE + 'uniform float t; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){' + frag + '}' });
  const evoGlow = (c, op = .8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const evoStd = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .35, metalness: .2 }, o));
  const evoRim = (c, k) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) }, k: { value: k } }, vertexShader: EVO_VS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.4); gl_FragColor=vec4(c*f*k,f); }' });
  const evoMatCache = {};
  const evoMat = (key, make) => evoMatCache[key] || (evoMatCache[key] = make());
  const LIT = 'float l=.42+.58*max(dot(vN,normalize(vec3(.4,.6,.7))),0.); float f=pow(1.-abs(dot(vN,vV)),2.2);';

  // ---- the body of each skin (the drop's own sphere is hidden under it) ----
  const EVO_BODY = {
    lg_worlds: () => new THREE.MeshBasicMaterial({ color: 0x000000 }),
    lg_eternal: () => evoShader(`float v=fbm(vP*2.6); float vein=1.-smoothstep(0.,.05,abs(v-.52)); vec3 c=mix(vec3(.93,.95,1.),vec3(.78,.84,.95),fbm(vP*6.)); c=mix(c,vec3(.35,.65,1.),vein*.8); ${LIT} gl_FragColor=vec4(c*l+f*vec3(.5,.8,1.)*.6,1.);`),
    cs_q4: () => evoShader(`float a=atan(vP.z,vP.x)+vP.y*3.-t*.8; float v=.5+.5*sin(a*3.+fbm(vP*3.)*4.); vec3 c=mix(vec3(.02,.01,.04),vec3(1.,.31,.85),pow(v,6.)); float f=pow(1.-abs(dot(vN,vV)),3.); gl_FragColor=vec4(c+f*vec3(.8,.3,1.),1.);`),
    hc_berserk: () => evoShader(`float beat=pow(max(0.,sin(t*2.6)),8.); float v=fbm(vP*3.2); float vein=1.-smoothstep(0.,.035,abs(v-.5)); vec3 c=mix(vec3(.09,.01,.02),vec3(.22,.02,.04),fbm(vP*6.)); c+=vein*(.35+beat)*vec3(1.,.1,.08)*1.4; ${LIT} gl_FragColor=vec4(c*l+f*vec3(.9,.1,.1)*(.5+beat),1.);`),
    duo_twin: () => evoShader(`vec3 q=normalize(vP); float a=atan(q.z,q.x)+t*.6; float s=sin(a+q.y*2.4); vec3 c=mix(vec3(.13,.9,1.),vec3(.24,1.,.64),smoothstep(-.08,.08,s)); float e=1.-smoothstep(0.,.1,abs(s)); ${LIT} gl_FragColor=vec4(c*l+e*.8+f*vec3(.6,1.,.9)*.6,1.);`),
    duo_shield: () => evoShader(`vec3 q=normalize(vP); vec2 uv=vec2(atan(q.z,q.x)*2.2,asin(q.y)*3.); vec2 r=vec2(1.,1.732),hh=r*.5; vec2 a=mod(uv,r)-hh,b=mod(uv-hh,r)-hh; vec2 g=dot(a,a)<dot(b,b)?a:b; g=abs(g); float hx=max(dot(g,vec2(.866,.5)),g.y); float e=smoothstep(.42,.5,hx); float p=.5+.5*sin(t*2.-length(uv)*.8); ${LIT} gl_FragColor=vec4(mix(vec3(.04,.18,.2),vec3(.08,.32,.3),p*.4)*l+e*vec3(.35,1.,.8)*(.6+.6*p)+f*vec3(.4,1.,.85)*.5,1.);`),
    cr_architect: () => evoShader(`vec3 q=normalize(vP); vec2 uv=vec2(atan(q.z,q.x)*3.8197,asin(q.y)*3.8197);
      vec2 g1=abs(fract(uv*2.)-.5), g2=abs(fract(uv*.5)-.5); float fine=1.-smoothstep(0.,.045,min(g1.x,g1.y)), bold=1.-smoothstep(0.,.022,min(g2.x,g2.y));
      vec2 c1=uv-vec2(1.2,.4), c2=uv-vec2(-2.4,-.9); float d1=length(c1), d2=length(c2);
      float arc1=(1.-smoothstep(0.,.025,abs(d1-2.1)))*step(0.,c1.y+.3), arc2=1.-smoothstep(0.,.025,abs(d2-1.4));
      float tick=(1.-smoothstep(0.,.02,abs(d1-2.1)-.0))*step(.85,fract(atan(c1.y,c1.x)*6.)); float ticks=(1.-smoothstep(.0,.06,abs(d1-2.1)))*step(.8,fract(atan(c1.y,c1.x)*9.55));
      float dia=1.-smoothstep(0.,.022,abs(fract((uv.x+uv.y)*.25)-.5)), dia2=1.-smoothstep(0.,.022,abs(fract((uv.x-uv.y)*.25+.25)-.5));
      float hatch=step(.5,fract((uv.x-uv.y)*6.))*step(length(uv-vec2(-.6,1.1)),.55)*.35;
      vec2 nd=abs(fract(uv*.25+.5)-.5); float node=1.-smoothstep(.02,.07,length(nd));
      float run=pow(.5+.5*sin((uv.x-uv.y)*1.3-t*2.2),14.), run2=pow(.5+.5*sin(d1*3.-t*1.6),10.);
      vec3 c=mix(vec3(.02,.05,.2),vec3(.05,.16,.45),fbm(vP*2.)*.8+.2*q.y); c+=fine*vec3(.2,.45,.9)*.28+bold*vec3(.4,.75,1.)*.6+hatch*vec3(.35,.6,1.);
      vec3 gold=vec3(1.,.78,.25); c+=(dia*.8+dia2*.55)*gold*(.6+run*1.6)+(arc1+arc2*.8+ticks)*gold*(.9+run2*1.5)+node*vec3(1.,.95,.7)*(1.2+.6*sin(t*3.+uv.x));
      ${LIT} gl_FragColor=vec4(c*l+f*vec3(1.,.8,.35)*.9,1.);`),
    duo_const: () => evoStd(0x101a52, { roughness: .3, metalness: .4, emissive: 0x14226a, emissiveIntensity: .8 }),
  };
  // forms II–III of the black hole glow a warm gold, brighter (as in the reference): [colour from form II, strength I, strength II–III]
  const EVO_RIM2 = { lg_worlds: ['#ffb070', 1.5, 2.2] };
  const EVO_RIM = { cr_skeleton: '#ffd27a', lg_worlds: '#ff6a3d', lg_eternal: '#9fd8ff', cs_q4: '#ff4fd8', hc_berserk: '#ff1a1a', duo_twin: '#7affd0', duo_shield: '#5affc8', duo_const: '#8aa8ff', cr_architect: '#ffd23f' };

  // ---- 2.8: shader bodies for ordinary skins (s.body). The drop's own sphere is hidden under it, as with the evolution skins;
  // the skin keeps its canvas pattern for the shop swatch only. One shared material per body, so bots wearing it cost one shader.
  const evoShaderT = (frag) => new THREE.ShaderMaterial({ uniforms: { t: EVO_T }, transparent: true, depthWrite: false, vertexShader: EVO_VS, fragmentShader: EVO_NOISE + 'uniform float t; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){' + frag + '}' });
  const FRES = (p) => `float f=pow(1.-abs(dot(vN,vV)),${p});`;
  const STARS = (sc, th, k) => `{ vec3 sp=q*${sc}; vec3 si=floor(sp), sf=fract(sp)-.5; vec3 so=vec3(h3(si),h3(si+7.),h3(si+13.))-.5; float sd=length(sf-so*.6); float on=step(${th},h3(si+29.)); c+=on*smoothstep(.16,0.,sd)*(.55+.45*sin(t*3.+h3(si)*40.))*${k}; }`;
  const VORTEX = (hole) => `vec3 q=normalize(vP); float r=acos(clamp(q.y,-1.,1.)); float a=atan(q.z,q.x);
      float sw=a*3.+log(r+.04)*7.-t*${hole ? '2.2' : '3.4'}; float arm=pow(.5+.5*sin(sw+fbm(q*3.)*2.),3.); float fade=1.-smoothstep(.2,2.6,r);
      vec3 c=mix(${hole ? 'vec3(.03,.0,.08),vec3(.55,.2,1.)' : 'vec3(.12,.02,.25),vec3(1.,.25,.55)'},arm*fade); c+=arm*fade*fade*${hole ? 'vec3(.1,.7,1.)*.6' : 'vec3(1.,.6,.9)*.5'};
      ${hole ? 'float ring=exp(-pow((r-.34)*14.,2.)); c=mix(c,vec3(0.),smoothstep(.33,.26,r)); c+=ring*vec3(.75,.5,1.)*1.6;' : 'c+=exp(-r*3.2)*vec3(1.,.85,1.)*1.6+exp(-r*9.)*vec3(1.);'}
      ${STARS('18.', '.86', '.8')} ${FRES('2.3')} c+=f*${hole ? 'vec3(.6,.35,1.)' : 'vec3(1.,.4,.7)'}*.8; gl_FragColor=vec4(c,1.);`;
  const SKIN_BODY = {
    // «Хром»: liquid mercury — a reflected studio, ripples running over it, a drop sliding down the front
    mercury: () => evoShader(`vec3 q=normalize(vP); vec3 w=vec3(fbm(q*3.5+vec3(0.,t*.45,t*.3)),fbm(q*3.5+vec3(5.,t*.4,0.)),fbm(q*3.5+vec3(0.,9.,t*.5)))-.5;
      vec3 n=normalize(vN+w*.55); vec3 r=reflect(-vV,n); float sky=smoothstep(-.15,.55,r.y);
      vec3 c=mix(vec3(.10,.11,.15),vec3(.93,.96,1.),sky); c=mix(c,vec3(.42,.46,.56),smoothstep(.05,-.45,r.y)*.7);
      float strip=(1.-smoothstep(.0,.05,abs(fract(atan(r.z,r.x)*.955+.12)-.5)-.07))*smoothstep(.15,.35,r.y); c+=strip*vec3(.75,.9,1.)*.7;
      float rip=.5+.5*sin(length(q.xz)*26.-t*3.); c+=pow(rip,8.)*.12;
      float dy=fract(t*.22); vec2 dp=vec2(atan(q.x,q.z)*1.6, q.y-(.85-dy*1.9)); float drip=smoothstep(.16,.02,length(vec2(dp.x,dp.y*.75)))*(1.-smoothstep(.85,1.,dy));
      c=mix(c,vec3(1.),drip*.75); ${FRES('2.')} c+=f*vec3(.55,.65,.85)*.45; gl_FragColor=vec4(c,1.);`),
    // «Звездорождённый»: deep space inside — nebula, twinkling stars, a rainbow edge
    starborn: () => evoShader(`vec3 q=normalize(vP); float nb=fbm(q*2.2+vec3(t*.05)); vec3 c=mix(vec3(.02,.01,.07),vec3(.5,.08,.62),pow(nb,1.5)); c+=pow(fbm(q*3.4-vec3(t*.04)),2.5)*vec3(.1,.55,1.)*.9;
      ${STARS('22.', '.72', '1.3')} ${STARS('9.', '.8', '1.6')} ${FRES('2.')} vec3 rb=.5+.5*cos(6.283*(f*.9+t*.12+vec3(0.,.33,.67))); c+=f*rb*1.5; gl_FragColor=vec4(c,1.);`),
    // «Абсолют»: mother-of-pearl, the colours slide with the angle of view
    pearl: () => evoShader(`vec3 q=normalize(vP); ${FRES('1.5')} float n=fbm(q*3.+vec3(t*.06));
      vec3 ir=.5+.5*cos(6.283*(f*1.3+n*.9+t*.05+vec3(0.,.33,.67))); vec3 c=mix(vec3(.98,.95,1.),ir,.3+.45*f);
      float l=.55+.45*max(dot(vN,normalize(vec3(.4,.6,.7))),0.); c*=l; float sp=pow(max(dot(reflect(-vV,vN),normalize(vec3(.3,.8,.5))),0.),36.);
      c+=sp*1.3+f*vec3(1.,.82,.35)*.55; gl_FragColor=vec4(c,1.);`),
    // «Червоточина»: the body winds into a funnel, a black point in the middle
    wormhole: () => evoShader(VORTEX(true)),
    // «Плазменный вихрь»: a spiral of plasma wound to a burning core
    plasma: () => evoShader(VORTEX(false)),
    // «Полярное сияние»: vertical curtains of light, green below, violet above
    aurora: () => evoShader(`vec3 q=normalize(vP); float a=atan(q.z,q.x); float h=q.y*.5+.5; vec3 c=mix(vec3(.0,.03,.06),vec3(.02,.1,.16),h);
      float cur=0.; for(int k=0;k<3;k++){ float fk=float(k); float band=pow(.5+.5*sin(a*(2.+fk*1.5)+fbm(vec3(a*1.5,t*.15+fk*3.,fk))*3.5+t*(.25+fk*.08)),5.); cur+=band*(.55+.45*sin(a*55.+fk*2.+t*.6)); }
      float vert=smoothstep(.2,.55,h)*(1.-smoothstep(.85,1.,h)); vec3 col=mix(vec3(.2,1.,.55),vec3(.72,.3,1.),smoothstep(.45,.82,h));
      c+=col*cur*vert*1.25; float ov=exp(-pow((h-.86)/.035,2.))*(.55+.45*sin(a*9.+t*.7+fbm(vec3(a*2.,t*.2,1.))*3.)); c+=vec3(.25,1.,.6)*ov*1.6+vec3(.6,.3,1.)*exp(-pow((h-.93)/.03,2.))*.5; ${STARS('20.', '.8', '.7')} ${FRES('2.4')} c+=f*vec3(.3,1.,.7)*.5; gl_FragColor=vec4(c,1.);`),
    // «Мыльный пузырь»: really see-through, a rainbow film flows over it, a window glints
    // 2.8 premium «Галактический кит»: a see-through deep ocean, caustic light and stars; the whale swims inside (head 'innerwhale')
    // 2.8 premium «Неоновый самурай»: black-red lacquer with a reflected window; neon cracks run across it and pulse in waves
    neonlacquer: () => evoShader(`vec3 q=normalize(vP); vec3 r=reflect(-vV,vN); float sky=smoothstep(.2,.7,r.y); vec3 c=mix(vec3(.04,.005,.015),vec3(.16,.02,.05),fbm(q*2.)); c+=sky*vec3(.35,.18,.24)*.6;
      float v=fbm(q*3.4+vec3(0.,0.,t*.05)); float vein=1.-smoothstep(0.,.03,abs(v-.5)); float run=pow(.5+.5*sin(q.y*6.-t*2.4+fbm(q*2.)*3.),6.); c+=vein*vec3(1.,.12,.25)*(.35+run*1.8);
      ${FRES('3.')} c+=f*vec3(1.,.15,.3)*.7; gl_FragColor=vec4(c,1.);`),
    // 2.8 premium «Северный дракон»: blue-white ice; frost ferns grow over it and melt away, glowing cracks underneath
    frostice: () => evoShader(`vec3 q=normalize(vP); float d=fbm(q*2.5); vec3 c=mix(vec3(.55,.8,.98),vec3(.86,.96,1.),d); float cr=1.-smoothstep(0.,.025,abs(fbm(q*4.+3.)-.5)); c+=cr*vec3(.3,.75,1.)*(.6+.4*sin(t*1.5));
      float th=.42+.18*sin(t*.5); float fr=smoothstep(th,th+.06,fbm(q*7.+vec3(0.,t*.03,0.))); c=mix(c,vec3(1.),fr*.75); ${LIT} gl_FragColor=vec4(c*l+f*vec3(.6,.9,1.)*.9+fr*.15,1.);`),
    // 2.8 premium «они» line: living oni skin — pores and muscle shading that breathes, veins of heat; ink-black silk with gold waves for the hannya
    oniRed: () => evoShader(`vec3 q=normalize(vP); float d=fbm(q*5.+vec3(0.,t*.05,0.)); vec3 c=mix(vec3(.62,.07,.05),vec3(.95,.24,.14),d); float pore=smoothstep(.62,.7,n3(q*38.)); c*=1.-pore*.25;
      float vein=1.-smoothstep(0.,.02,abs(fbm(q*3.+5.)-.5)); c+=vein*vec3(1.,.45,.1)*(.25+.25*sin(t*3.)); ${LIT} gl_FragColor=vec4(c*l+f*vec3(1.,.5,.2)*.6,1.);`),
    oniBlue: () => evoShader(`vec3 q=normalize(vP); float d=fbm(q*5.+vec3(0.,t*.05,0.)); vec3 c=mix(vec3(.05,.15,.5),vec3(.2,.48,.95),d); float pore=smoothstep(.62,.7,n3(q*38.)); c*=1.-pore*.25;
      float vein=1.-smoothstep(0.,.02,abs(fbm(q*3.+9.)-.5)); c+=vein*vec3(.3,.9,1.)*(.25+.25*sin(t*2.4)); ${LIT} gl_FragColor=vec4(c*l+f*vec3(.4,.9,1.)*.8,1.);`),
    hannyaInk: () => evoShader(`vec3 q=normalize(vP); vec3 c=mix(vec3(.03,.02,.05),vec3(.12,.04,.1),fbm(q*2.)); vec2 uv=vec2(atan(q.z,q.x)*3.,q.y*4.5); uv.x+=t*.05;
      vec2 cell=vec2(uv.x,uv.y+mod(floor(uv.x),2.)*.5); vec2 fr=fract(cell)-vec2(.5,0.); float r=length(fr); float wave=1.-smoothstep(0.,.05,abs(fract(r*3.)-.5)-.4); c+=wave*vec3(.95,.72,.25)*.16*step(r,.9);
      ${LIT} gl_FragColor=vec4(c*l+f*vec3(1.,.4,.6)*.5,1.);`),
    galocean: () => evoShaderT(`vec3 q=normalize(vP); ${FRES('1.6')} float cs=fbm(q*4.+vec3(t*.12,t*.08,0.)); float ca=pow(abs(sin(cs*9.+t*.6)),8.);
      vec3 c=mix(vec3(.01,.06,.16),vec3(.03,.22,.42),q.y*.5+.5)+ca*vec3(.25,.75,1.)*.35; ${STARS('14.', '.78', '1.2')} c+=f*vec3(.5,.9,1.)*1.1; gl_FragColor=vec4(c,.3+f*.55);`),
    soap: () => evoShaderT(`vec3 q=normalize(vP); ${FRES('1.3')} float th=fbm(q*2.+vec3(0.,t*.25,t*.1))*1.6+q.y*.7;
      vec3 ir=.5+.5*cos(6.283*(th+f*.7+vec3(0.,.33,.67))); vec3 r=reflect(-vV,vN); vec2 w=(r.xy-vec2(-.4,.55))*6.;
      float win=step(abs(w.x),1.)*step(abs(w.y),1.2)*step(.1,abs(w.x))*step(.1,abs(w.y)); float sp=pow(max(dot(r,normalize(vec3(.5,.7,.4))),0.),60.);
      vec3 c=ir*(.25+1.1*f)+win*.9+sp; gl_FragColor=vec4(c,clamp(.07+.6*f+win*.7+sp,0.,1.));`),
    // «Лава-лампа»: a glass flask lit from below, big blobs of wax rise slowly
    lavalamp: () => evoShader(`vec3 q=normalize(vP); float fl=0.; for(int i=0;i<9;i++){ float fi=float(i); float y=fract(t*.06+fi*.131)*2.4-1.2; float a=fi*.9+sin(t*.2+fi)*.3; vec3 b=normalize(vec3(sin(a)*.9,y,cos(a)*.9)); vec3 d=q-b; fl+=(.05+.022*sin(fi*3.))/dot(d,d); }
      float wax=smoothstep(.8,1.05,fl); float h=vP.y*.5+.5; vec3 glass=mix(vec3(1.,.42,.12),vec3(.16,.03,.32),smoothstep(0.,.8,h));
      vec3 wc=mix(vec3(1.,.78,.25),vec3(1.,.28,.5),h); vec3 c=mix(glass,wc,wax); c+=wax*(1.-wax)*4.*vec3(1.,.6,.3)*.3;
      ${FRES('2.2')} float sp=pow(max(dot(reflect(-vV,vN),normalize(vec3(-.4,.7,.6))),0.),50.); c+=f*vec3(.9,.5,1.)*.6+sp; gl_FragColor=vec4(c,1.);`),
    // «Обсидиан»: black glass split by bright cracks, the melt pulses through them
    obsidian: () => evoShader(`vec3 p=normalize(vP)*3.2; vec3 i=floor(p), fp=fract(p); float d1=8., d2=8.; vec3 cid=i;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)); vec3 o=vec3(h3(i+g),h3(i+g+11.),h3(i+g+23.)); float d=length(g+o-fp); if(d<d1){d2=d1;d1=d;cid=i+g;} else if(d<d2) d2=d; }
      float e=1.-smoothstep(0.,.07,d2-d1); float pul=.5+.5*sin(t*2.4-h3(cid)*6.283);
      vec3 c=mix(vec3(.02,.015,.03),vec3(.07,.05,.09),fbm(p*2.)); c+=e*mix(vec3(1.,.3,.02),vec3(1.,.85,.4),e*e)*(.7+1.3*pul);
      float sp=pow(max(dot(reflect(-vV,vN),normalize(vec3(.4,.75,.5))),0.),70.); ${FRES('3.')} c+=sp*.9+f*vec3(1.,.4,.1)*.35; gl_FragColor=vec4(c,1.);`),
    // «Бездна»: a body with depth — distant lights far inside, slow currents of dark water
    abyss: () => evoShader(`vec3 q=normalize(vP); vec3 pq=q-vV*.35; float v=fbm(pq*2.2+vec3(0.,t*.05,0.)); vec3 c=mix(vec3(0.,.0,.015),vec3(.01,.07,.17),pow(v,1.4));
      ${STARS('11.', '.83', '.9')} c*=vec3(.4,.9,1.); c+=pow(fbm(pq*4.-vec3(t*.08)),4.)*vec3(.1,.6,.9)*.7;
      ${FRES('2.6')} c+=f*vec3(.13,.9,1.)*.9; gl_FragColor=vec4(c,1.);`),
  };
  const skinBodyMat = s => evoMat('body_' + s.body, SKIN_BODY[s.body]);

  // ---- the extras of each form: (g, F, full) adds meshes to g and returns a tick (t, dt) ----
  const ring = (r, w, c, op) => new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 96), evoGlow(c, op));
  const orbitOf = (list, r, sp, y = 0, wob = 0) => (t) => list.forEach((m, i) => { const a = t * sp + i / list.length * 6.283; m.position.set(Math.cos(a) * r, y + Math.sin(a * 2 + t) * wob, Math.sin(a) * r); });
  const EVO_EXTRA = {
    lg_worlds(g, F, full) {
      const diskMat = k => new THREE.ShaderMaterial({ uniforms: { t: EVO_T, k: { value: k } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: EVO_NOISE + 'uniform float t; uniform float k; varying vec3 vP; void main(){ float d=length(vP.xy); float a=atan(vP.y,vP.x); float band=smoothstep(1.25,1.45,d)*(1.-smoothstep(1.9,2.75,d)); float sw=fbm(vec3(cos(a)*d*2.,sin(a)*d*2.,t*.4)+vec3(a*1.5-t*1.2/d,0.,0.)); vec3 hot=mix(vec3(1.,.25,.35),vec3(1.,.82,.45),smoothstep(1.9,1.3,d)); float i=band*(.45+sw*1.1)*k; gl_FragColor=vec4(hot*i,i); }' });
      const disk = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.8, 96, 1), diskMat(F >= 3 ? 1.6 : 1.15)); disk.rotation.x = -1.2; g.add(disk);
      let d2 = null, ph = null; if (F >= 2) { d2 = new THREE.Mesh(new THREE.RingGeometry(1.25, 2.3, 96, 1), diskMat(.75)); d2.rotation.set(-.35, .5, .4); g.add(d2); ph = ring(1.2, .025, 0xffe0a0, .9); g.add(ph);
        // the photon ring always faces the camera, like in the reference (it was fixed in the group and read as a white loop across the hole)
        const q = new THREE.Quaternion(); ph.onBeforeRender = (r, sc, cam) => { ph.parent.getWorldQuaternion(q); ph.quaternion.copy(q.invert().multiply(cam.quaternion)); ph.updateMatrixWorld(); }; }
      const jets = []; if (F >= 3 && full) [1, -1].forEach(s => { const j = new THREE.Mesh(new THREE.ConeGeometry(.28, 3.2, 20, 1, true), evoGlow(0x9fd8ff, .35)); j.material.side = THREE.DoubleSide; j.position.y = s * 2.4; j.rotation.x = s > 0 ? Math.PI : 0; g.add(j); jets.push(j); });
      return (t, dt) => { disk.rotation.z += dt * .6; if (d2) d2.rotation.z -= dt * .45; jets.forEach((j, i) => { j.material.opacity = .25 + .15 * Math.sin(t * 7 + i); }); };
    },
    lg_tycoon(g, F, full) {
      const coinGeo = new THREE.CylinderGeometry(.12, .12, .024, 20), coinMat = evoStd(0xffcc33, { metalness: .9, roughness: .25, emissive: 0x6a4a00, emissiveIntensity: .5 });
      let rain = []; if (F >= 2 && full) for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(coinGeo, coinMat); c.userData = { a: Math.random() * 6.283, r: 1.3 + Math.random() * .6, y: Math.random() * 3 - 1.5, v: .6 + Math.random() * .6 }; g.add(c); rain.push(c); }
      if (F >= 2) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.2, 0), evoStd(0xff2d55, { emissive: 0xff2d55, emissiveIntensity: .9 })); gem.position.y = 1.65; g.add(gem); const band = ring(1.32, .035, 0xffd23f, .8); band.rotation.x = 1.5708; g.add(band); }
      let bars = []; let dia = null; if (F >= 3) { const barGeo = new THREE.BoxGeometry(.26, .1, .13), barMat = evoStd(0xffd700, { metalness: 1, roughness: .2, emissive: 0x5a3c00, emissiveIntensity: .6 }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(barGeo, barMat); g.add(b); bars.push(b); } bars = instancify(bars);
        dia = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), new THREE.MeshStandardMaterial({ color: 0xbff6ff, roughness: 0, emissive: 0x4ad7ff, emissiveIntensity: .8, transparent: true, opacity: .9 })); dia.scale.y = 1.4; dia.position.y = 2.05; g.add(dia); }
      rain = instancify(rain); const orb = orbitOf(bars, 1.75, .6, 0, .15);
      return (t, dt) => { rain.forEach(c => { const u = c.userData; u.y -= dt * u.v; if (u.y < -1.6) u.y = 1.8; u.a += dt * .3; c.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r); c.rotation.x += dt * 4; });
        orb(t); bars.forEach(b => b.lookAt(0, b.position.y, 0)); if (dia) { dia.rotation.y += dt * 1.5; dia.position.y = 2.05 + Math.sin(t * 2) * .06; } };
    },
    lg_supernova(g, F, full) {
      const waves = []; if (F >= 2) for (let i = 0; i < 2; i++) { const w = ring(1.2, .03, 0xffd1f0, .7); w.rotation.x = 1.57; w.userData.p = i * .5; g.add(w); waves.push(w); }
      const orb = []; if (F >= 2) for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), evoGlow(i ? 0x9ff6ff : 0xffd23f, 1)); g.add(o); orb.push(o); }
      let rays = []; if (F >= 3 && full) { const rg = new THREE.PlaneGeometry(.08, 1.4), rm = [0xffffff, 0xff9adf].map(c => { const m = evoGlow(c, .4); m.side = THREE.DoubleSide; return m; }), rr = [[], []];
        for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(rg, rm[i % 2]); r.userData.a = i / 14 * 6.283; g.add(r); rr[i % 2].push(r); } rays = [...instancify(rr[0]), ...instancify(rr[1])]; }
      const o2 = orbitOf(orb, 1.5, 1.4, 0, .3);
      return (t) => { waves.forEach(w => { const u = (t * .5 + w.userData.p) % 1; w.scale.setScalar(.9 + u * 1.6); w.material.opacity = .7 * (1 - u); }); o2(t);
        rays.forEach(r => { const a = r.userData.a + t * .2, l = 1 + .35 * Math.sin(t * 4 + r.userData.a * 3); r.position.set(Math.cos(a) * (1.1 + .7 * l), Math.sin(a) * (1.1 + .7 * l), -.2); r.rotation.z = a - 1.57; r.scale.y = l; }); };
    },
    lg_eternal(g, F, full) {
      const wreath = new THREE.Group(); wreath.position.y = 1.08; g.add(wreath);
      { const lg = new THREE.SphereGeometry(.09, 8, 6), lm = evoStd(F >= 2 ? 0xd8e4f0 : 0x5fbf6a, { metalness: F >= 2 ? .95 : .05, roughness: F >= 2 ? .18 : .5 }), leaves = [];
        for (let i = 0; i < 20; i++) { if (i === 0 || i === 10) continue; const a = i / 20 * 6.283, l = new THREE.Mesh(lg, lm);
          l.scale.set(.55, .25, 1.15); l.position.set(Math.cos(a) * .55, 0, Math.sin(a) * .55); l.rotation.y = -a + .6; wreath.add(l); leaves.push(l); } instancify(leaves); }
      let halo = null; if (F >= 2) { halo = ring(.7, .028, 0xbfe6ff, .85); halo.rotation.x = 1.57; halo.position.y = 1.45; g.add(halo); }
      let inf = null; const flame = []; if (F >= 3) { inf = new THREE.Group(); inf.position.y = 2; [-1, 1].forEach(sd => { const tt = ring(.2, .035, 0x9fd8ff, .95); tt.position.x = sd * .2; inf.add(tt); }); g.add(inf);
        if (full) for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12 - k * .03, .45 - k * .1, 12), evoGlow([0x7ad0ff, 0xbfe6ff, 0xffffff][k], .65)); f.position.y = 1.62; g.add(f); flame.push(f); } }
      return (t, dt) => { wreath.rotation.y += dt * .3; if (halo) halo.position.y = 1.45 + Math.sin(t * 2) * .04; if (inf) inf.rotation.y = Math.sin(t * .8) * .6; flame.forEach((f, k) => f.scale.set(1, 1 + .25 * Math.sin(t * 7 + k * 2), 1)); };
    },
    sk_virtuoso(g, F, full) {
      const prism = s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.16 * s, .16 * s, .32 * s, 3), new THREE.MeshStandardMaterial({ color: 0xe8fbff, transparent: true, opacity: .8, roughness: .05, emissive: 0x7af6ff, emissiveIntensity: .45 })); g.add(m); return m; };
      const ps = F >= 2 ? [prism(.7), prism(.7)] : [];
      const RB = [0xff3d6e, 0xff9a3d, 0xffd23f, 0x3dffa2, 0x22e6ff, 0x7b3dff], beams = [];
      if (F >= 2 && full) RB.forEach(c => { const b = new THREE.Mesh(new THREE.PlaneGeometry(.05, 1.3), evoGlow(c, .5)); b.material.side = THREE.DoubleSide; g.add(b); beams.push(b); });
      const links = []; if (F >= 3) for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 6), evoGlow(RB[i * 2], .8)); g.add(l); links.push(l); }
      const top = new THREE.Vector3(0, 1.5, 0);
      return (t) => { ps.forEach((p, i) => { const a = t * .9 + i * 3.14; p.position.set(Math.cos(a) * 1.45, F >= 3 ? .4 : Math.sin(a) * .3, Math.sin(a) * 1.45); p.rotation.y = t * 2; });
        beams.forEach((b, i) => { const a = -.55 + i * .22; b.position.set(Math.sin(a) * .7, 1.85 - Math.cos(a) * .7, 0); b.rotation.set(0, t * .5, a); });
        if (links.length) { const pts = [top, ps[0].position, ps[1].position]; links.forEach((l, i) => { const a = pts[i], b = pts[(i + 1) % 3]; l.position.copy(a).add(b).multiplyScalar(.5); l.scale.y = a.distanceTo(b); l.lookAt(b); l.rotateX(1.57); }); } };
    },
    cs_q4(g, F, full) {
      let belt = null, pts = null, low = null, grid = null;
      if (F >= 2) { belt = ring(1.45, .045, 0x22e6ff, .9); belt.rotation.x = 1.3; g.add(belt);
        if (full) { const geo = new THREE.BufferGeometry(), n = 160; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffa8f0, size: .05, transparent: true, opacity: .9 })); pts.userData.s = [...Array(n)].map(() => [Math.random() * 6.283, 1.25 + Math.random() * .45]); pts.rotation.x = -.27; g.add(pts); } }
      if (F >= 3) { low = ring(.42, .05, 0xff4fd8, .95); low.position.y = -1.55; low.rotation.x = 1.4; g.add(low);
        if (full) { grid = new THREE.Mesh(new THREE.RingGeometry(1.9, 3.2, 48, 5), new THREE.MeshBasicMaterial({ color: 0x7b3dff, wireframe: true, transparent: true, opacity: .3 })); grid.rotation.x = -1.35; g.add(grid); } }
      return (t, dt) => { if (belt) belt.rotation.z += dt * .4; if (low) low.rotation.z -= dt; if (grid) grid.rotation.z += dt * .15;
        if (pts) { const a = pts.geometry.attributes.position; pts.userData.s.forEach((s, i) => { s[0] += dt * (2.2 / s[1]); a.setXYZ(i, Math.cos(s[0]) * s[1], Math.sin(s[0] * 3) * .06, Math.sin(s[0]) * s[1]); }); a.needsUpdate = true; } };
    },
    cv_skin(g, F, full) {
      const layers = (F >= 3 ? [0xff2d55, 0x22e6ff, 0x3dff6e] : F >= 2 ? [0xff2d55, 0x22e6ff] : []).map(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.01, 32, 24), evoGlow(c, .26)); g.add(m); return m; });
      const frags = []; if (F >= 2 && full) for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.TetrahedronGeometry(.1, 0), evoStd(i % 2 ? 0xff2dd8 : 0x22e6ff, { flatShading: true, emissive: i % 2 ? 0x6a0050 : 0x004a5a, emissiveIntensity: .8 })); f.userData = { a: Math.random() * 6.283, r: 1.4 + Math.random() * .5, y: (Math.random() - .5) * 1.4, s: .4 + Math.random() * .8 }; g.add(f); frags.push(f); }
      return (t, dt) => { const gl = (t % 2.2) < .18 ? (Math.random() - .5) * .25 : 0;
        layers.forEach((l, i) => { const sp = F >= 3 ? .18 + .18 * Math.max(0, Math.sin(t * 1.3)) : .05; l.position.set(Math.cos(i * 2.09 + t) * sp + gl, Math.sin(i * 2.09 + t * 1.3) * sp * .5, 0); });
        frags.forEach(f => { const u = f.userData; u.a += dt * u.s; f.position.set(Math.cos(u.a) * u.r + gl, u.y, Math.sin(u.a) * u.r); f.rotation.x += dt * 2; }); };
    },
    hc_berserk(g, F, full) {
      const spikes = [], N = F >= 3 ? 30 : 22, len = F >= 3 ? .62 : .42;
      const mat = evoStd(0x1a0204, { metalness: .6, roughness: .35, emissive: F >= 2 ? 0xff1a10 : 0x3a0000, emissiveIntensity: F >= 2 ? .9 : .4 }), geo = new THREE.ConeGeometry(.09, len, 8);
      for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        if (d.z > .55 && Math.abs(d.y) < .55) continue; const m = new THREE.Mesh(geo, mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); m.userData.d = d; g.add(m); spikes.push(m); }
      const spikesI = instancify(spikes);   // 2.7 FPS: one draw for all spikes
      const waves = []; if (F >= 2 && full) for (let i = 0; i < 2; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), evoGlow(0xff2010, 0)); w.material.side = THREE.BackSide; g.add(w); waves.push(w); }
      const chains = []; if (F >= 3) for (let c = 0; c < 2; c++) { const ch = new THREE.Group(); const lm = evoStd(0x3a3a44, { metalness: 1, roughness: .3, emissive: 0xff4a10, emissiveIntensity: .7 }), lg = new THREE.TorusGeometry(.07, .022, 6, 12);
        const links = []; for (let k = 0; k < (full ? 20 : 12); k++) { const l = new THREE.Mesh(lg, lm), a = k / (full ? 20 : 12) * 6.283; l.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); l.rotation.y = -a; if (k % 2) l.rotateX(1.57); ch.add(l); links.push(l); } instancify(links);
        ch.rotation.set(c ? .5 : -.4, 0, c ? .3 : -.2); g.add(ch); chains.push(ch); }
      return (t, dt) => { const beat = Math.pow(Math.max(0, Math.sin(t * 2.6)), 8), k = 1 + beat * .35;
        spikesI.forEach(m => { m.scale.set(1, k, 1); m.position.copy(m.userData.d).multiplyScalar(.98 + len * k / 2); });
        waves.forEach((w, i) => { const u = (t * 2.6 / 6.283 + i * .5) % 1; w.scale.setScalar(1 + u * 1.2); w.material.opacity = .35 * (1 - u); }); chains.forEach((c, i) => { c.rotation.y += dt * (i ? -.6 : .8); }); };
    },
    duo_twin(g, F, full) {
      let mate = null, teth = null; if (F >= 2) { mate = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16), evoMat('duo_twin', EVO_BODY.duo_twin)); g.add(mate); teth = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), evoGlow(0xbfffe8, .85)); g.add(teth); }
      let helix = []; if (F >= 3) { const hg = new THREE.SphereGeometry(.05, 6, 4), hm = [evoGlow(0x3dff9a, 1), evoGlow(0x22e6ff, 1)], hh = [[], []];
        for (let i = 0; i < (full ? 32 : 16); i++) { const m = new THREE.Mesh(hg, hm[i % 2]); m.userData.k = i; g.add(m); hh[i % 2].push(m); } helix = [...instancify(hh[0]), ...instancify(hh[1])]; }
      const n = helix.length;
      return (t) => { if (mate) { const a = t * 1.1; mate.position.set(Math.cos(a) * 1.65, .35, Math.sin(a) * 1.65); const L = mate.position.length() - 1.25; teth.scale.y = L; teth.position.copy(mate.position).normalize().multiplyScalar(1 + L / 2); teth.lookAt(mate.position); teth.rotateX(1.57); }
        helix.forEach(m => { const k = m.userData.k, y = -1.4 + (k >> 1) / (n / 2) * 2.8, a = y * 2.4 + t * 1.5 + (k % 2 ? 0 : Math.PI); m.position.set(Math.cos(a) * 1.45, y, Math.sin(a) * 1.45); }); };
    },
    duo_shield(g, F, full) {
      let plates = []; if (F >= 2) { const pg = new THREE.CylinderGeometry(.26, .26, .05, 6), pm = evoStd(0x0f3a36, { metalness: .7, roughness: .3, emissive: 0x2affc8, emissiveIntensity: .5 }); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(pg, pm); g.add(p); plates.push(p); } plates = instancify(plates); }
      let dome = null; if (F >= 3) { dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, full ? 2 : 1), new THREE.MeshBasicMaterial({ color: 0x5affc8, wireframe: true, transparent: true, opacity: .35, blending: THREE.AdditiveBlending })); g.add(dome); }
      const orb = orbitOf(plates, 1.5, .7, 0, .2);
      return (t, dt) => { orb(t); plates.forEach(p => { p.lookAt(0, p.position.y, 0); p.rotateX(1.57); }); if (dome) { dome.rotation.y += dt * .15; dome.material.opacity = .22 + .18 * Math.max(0, Math.sin(t * 2.2)); } };
    },
    duo_const(g, F, full) {
      const con = (n, R, seed, ps = .09, op = .7) => { let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280), pts = [];
        for (let i = 0; i < n; i++) { const a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1); pts.push(new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(R)); }
        const c = new THREE.Group(); c.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffffff, map: dotTex, size: ps, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
        const seg = []; pts.forEach((p, i) => { let best = 0, bd = 9; pts.forEach((q, j) => { if (j !== i && p.distanceTo(q) < bd) { bd = p.distanceTo(q); best = j; } }); seg.push(p, pts[best]); });
        c.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: op, blending: THREE.AdditiveBlending }))); g.add(c); return c; };
      const body = con(22, 1.02, 7, .2, .95), outer = F >= 2 ? con(full ? 22 : 12, 1.85, 31, .34, 1) : null;
      const crown = []; let aur = null; if (F >= 3) { for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), evoGlow(i % 3 ? 0xffffff : 0xffe08a, 1)); g.add(m); crown.push(m); } if (full) { aur = ring(1.35, .12, 0x6affd0, .35); aur.rotation.x = 1.4; g.add(aur); } }
      const orb = orbitOf(crown, .6, .6, 1.3, .05);
      const star = (c, ps) => { if (c && g.parent) c.children[0].material.size = ps * g.parent.scale.x; };   // points are measured in world units — without this the stars stayed tiny on a big drop
      return (t, dt) => { star(body, .2); star(outer, .34); body.rotation.y += dt * .1; if (outer) outer.rotation.y -= dt * .12; orb(t); if (aur) aur.material.color.setHSL((.42 + .1 * Math.sin(t * .5)) % 1, .9, .6); };
    },
    // the creator's skin «Архитектор»: I — a blueprint; II — the gold frame of faces is built around it (the edges draw themselves in);
    // III — a golden core lights the drop from inside and mini drops — the worlds it made — circle on three tilted orbits
    cr_architect(g, F, full) {
      const gold = 0xffd23f;
      let cage = null, cage2 = null, core = null, crown = null; const orbs = [], rings = [];
      if (F >= 2) {
        const eg = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.62, 0)), pos = eg.attributes.position, seen = new Set();
        cage = new THREE.Group(); g.add(cage); const bars = [], nodes = [];
        const bg = new THREE.CylinderGeometry(.013, .013, 1, 5, 1), bm = evoGlow(0xffd86a, .75);
        const ng = new THREE.OctahedronGeometry(.055, 0), nm = evoGlow(0xfff2b0, 1), A = new THREE.Vector3(), Bv = new THREE.Vector3();
        for (let i = 0; i < pos.count; i += 2) { A.fromBufferAttribute(pos, i); Bv.fromBufferAttribute(pos, i + 1);
          const m = new THREE.Mesh(bg, bm); m.position.copy(A).add(Bv).multiplyScalar(.5); m.scale.y = A.distanceTo(Bv); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); cage.add(m); bars.push(m);
          for (const P of [A, Bv]) { const k = P.toArray().map(v => v.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); const n = new THREE.Mesh(ng, nm); n.position.copy(P); cage.add(n); nodes.push(n); } }
        instancify(bars); instancify(nodes);
        if (full) { cage2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.95, 0)), new THREE.LineBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(cage2); }
      }
      if (F >= 3) {
        core = new THREE.Mesh(sphereGeo, evoMat('archCore', () => new THREE.ShaderMaterial({ uniforms: { t: EVO_T }, vertexShader: EVO_VS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          fragmentShader: EVO_NOISE + 'uniform float t; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vec3 q=normalize(vP); float a=atan(q.z,q.x), b=asin(q.y); float ray=pow(.5+.5*sin(a*7.+b*3.+fbm(q*3.)*3.+t*.5),16.)+pow(.5+.5*sin(a*-5.+b*6.-t*.4),20.); float c=pow(max(dot(vN,vV),0.),2.5); float pu=.8+.2*sin(t*2.4); gl_FragColor=vec4(vec3(1.,.84,.4)*(c*.35+ray*.75)*pu*(1.-.6*smoothstep(.2,.7,q.y)*smoothstep(.0,.5,dot(vN,vV))),1.); }' })));
        core.scale.setScalar(1.015); g.add(core);
        if (full) g.add(glowSprite('#ffd23f', 3.4, .35));
        const og = new THREE.SphereGeometry(.2, 16, 12), cols = [0x22e6ff, 0xff4fd8, 0x3dff9a, 0xffd23f, 0xb26bff, 0xff9a3d];
        [[.35, 0], [-.5, 1.1], [1.15, 2.2]].forEach(([tx, ty], k) => { const pl = new THREE.Group(); pl.rotation.set(tx, ty, 0); g.add(pl); const R = 2.25 + k * .22;
          const path = ring(R, .01, 0xffe9a0, .4); path.rotation.x = 1.5708; pl.add(path);
          for (let j = 0; j < (full ? 2 : 1); j++) { const col = cols[(k * 2 + j) % 6], w = new THREE.Group();
            w.add(new THREE.Mesh(og, evoStd(col, { emissive: col, emissiveIntensity: .9, roughness: .25 })));
            if (j === 0) { const rr = ring(.32, .02, col, .8); rr.rotation.x = 1.2; w.add(rr); rings.push(rr); }
            w.userData = { r: R, a: j * 3.14 + k, sp: .5 + k * .18 }; pl.add(w); orbs.push(w); } });
        if (full) { crown = new THREE.Group(); crown.position.y = 1.32; g.add(crown); const sh = [];
          const sg = new THREE.ConeGeometry(.07, .3, 4), sm = evoStd(gold, { metalness: .7, roughness: .25, emissive: 0xc88a10, emissiveIntensity: 1 });
          for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, m = new THREE.Mesh(sg, sm); m.position.set(Math.cos(a) * .55, i % 3 ? 0 : .08, Math.sin(a) * .55); m.scale.y = i % 3 ? .8 : 1.35; crown.add(m); sh.push(m); }
          instancify(sh); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.11, 0), evoGlow(0xfff6c8, 1)); gem.position.y = .35; crown.add(gem); crown.userData.gem = gem; }
      }
      return (t, dt) => {
        if (cage) { cage.rotation.y += dt * .22; cage.rotation.x = Math.sin(t * .3) * .2; }
        if (cage2) cage2.rotation.y -= dt * .1;
        orbs.forEach(w => { const u = w.userData, a = u.a + t * u.sp; w.position.set(Math.cos(a) * u.r, 0, Math.sin(a) * u.r); w.rotation.y += dt; });
        if (crown) { crown.rotation.y += dt * .5; crown.position.y = 1.32 + Math.sin(t * 1.6) * .05; crown.userData.gem.rotation.y -= dt * 2; }
      };
    },
    // 2.7 «Хронос 2.0»: the skeleton watch grows its movement — II: more gears, a balance wheel and rubies; III: a tourbillon cage and a golden glow
    cr_skeleton(g, F, full) {
      const gm = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#b06a1a', emissiveIntensity: .9, metalness: .6, roughness: .3 });
      const gears = [];
      const gear = (x, y, z, r, n, sp) => { const ge = new THREE.Mesh(gearGeo(r, n, .07), gm); ge.position.set(x, y, z); ge.rotation.x = Math.PI / 2; ge.userData.sp = sp; g.add(ge); gears.push(ge); return ge; };
      let balance = null, cage = null, glow = null, bez = null; const rubies = [];
      if (F >= 2) {
        gear(-.42, -.3, -.12, .22, 8, 2.6); gear(.05, -.5, .2, .18, 7, -3.1); if (full) gear(.48, .02, .2, .16, 6, 3.4);
        balance = new THREE.Mesh(new THREE.TorusGeometry(.24, .025, 6, 32), gm); balance.position.set(.05, .1, .32); g.add(balance);
        const rm = new THREE.MeshStandardMaterial({ color: '#ff3d6e', emissive: '#ff1a4a', emissiveIntensity: 1.2, roughness: .2 });
        [[-.55, .35, .25], [.6, -.3, .1], [0, .6, .2]].forEach(([x, y, z]) => { const rb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), rm); rb.position.set(x, y, z); g.add(rb); rubies.push(rb); });
        // seen from the battle camera: a brass bezel with rubies around the case (form III: two of them)
        bez = new THREE.Group(); g.add(bez); for (let k = 0; k < F - 1; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.24 + k * .2, .045, 8, 64), gm); b.rotation.x = Math.PI / 2; bez.add(b); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, rb = new THREE.Mesh(new THREE.OctahedronGeometry(.1, 0), rm); rb.position.set(Math.cos(a) * 1.24, 0, Math.sin(a) * 1.24); bez.add(rb); }
      }
      if (F >= 3) {
        cage = new THREE.Group(); const tilt = new THREE.Group(); tilt.rotation.x = -1.15; tilt.position.y = .32; tilt.add(cage); g.add(tilt);   // lies under the glass facing the camera, not standing up like a halo
        cage.add(new THREE.Mesh(new THREE.TorusGeometry(.36, .03, 8, 48), gm));
        const bar = new THREE.Mesh(new THREE.BoxGeometry(.72, .05, .05), gm); cage.add(bar);
        [-.2, .2].forEach(y => { const ge = new THREE.Mesh(gearGeo(.11, 6, .06), gm); ge.position.y = y; ge.rotation.x = Math.PI / 2; ge.userData.sp = -5; cage.add(ge); gears.push(ge); });
        const core = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: '#ff3d6e', emissive: '#ff1a4a', emissiveIntensity: 1.4 })); cage.add(core);
        if (full) { glow = glowSprite('#ffd27a', 3.2, .45); g.add(glow); }
      }
      return (t, dt) => {
        gears.forEach(o => { o.rotation.z += dt * o.userData.sp * (F >= 3 ? 1.5 : 1); });
        if (balance) balance.rotation.z = Math.sin(t * 9) * .9;   // the balance wheel swings back and forth like in a real watch
        rubies.forEach((o, i) => { o.material.emissiveIntensity = .9 + .6 * Math.sin(t * 3 + i * 2); });
        if (bez) bez.rotation.y += dt * .5; if (cage) cage.rotation.z += dt * .9;
        if (glow) glow.material.opacity = .32 + .18 * Math.sin(t * 2);
      };
    },
  };

  // ---- what opens each form ----
  const evoDuoBest = d => ((((save.duo || {}).duoback || {}).best || {})[d]) || 0;
  const evoChaosTop = () => (save.chaosLog || []).filter(x => x.tier >= CHAOS_CFG.topTier).length;
  const evoLegend = (k, steps) => () => steps.filter(n => (save.legend[k] || 0) >= n).length;
  const evoSteps = (v, steps) => steps.filter(n => v >= n).length;
  const EVO = {
    lg_worlds:   { forms: evoLegend('kills', [100000, 150000, 250000]), need: ['100 000', '150 000', '250 000'], unit: 'съеденных капель', c: '#ff6a3d', c2: '#ffd27a' },
    lg_tycoon:   { forms: evoLegend('coins', [100000, 250000, 500000]), need: ['100 000 ◆', '250 000 ◆', '500 000 ◆'], unit: 'заработано', c: '#ffd23f', c2: '#ff9a3d' },
    lg_supernova:{ forms: evoLegend('stars', [5000, 7500, 12000]), need: ['5 000', '7 500', '12 000'], unit: 'съеденных звёзд', c: '#ff9adf', c2: '#ffffff' },
    lg_eternal:  { forms: evoLegend('wins', [10000, 15000, 25000]), need: ['10 000', '15 000', '25 000'], unit: 'побед', c: '#9fd8ff', c2: '#ffffff' },
    sk_virtuoso: { forms: () => !save.skins.includes('sk_virtuoso') ? 0 : 1 + evoSteps(SOLO_MODE_IDS.filter(id => masteryLv((save.mastery || {})[id] || 0) >= MASTERY_LV.length).length, [4, 8]),
      need: ['все 13 мастерских', '«Легенда» в 4 режимах', '«Легенда» в 8 режимах'], unit: '', c: '#22e6ff', c2: '#ff4fd8' },
    cs_q4:       { forms: () => !save.skins.includes('cs_q4') ? 0 : evoSteps(Math.max(1, evoChaosTop()), [1, 3, 6]), need: ['1 сезон', '3 сезона', '6 сезонов'], unit: 'в «Разломе» или выше', c: '#ff4fd8', c2: '#22e6ff' },
    cv_skin:     { forms: () => !save.skins.includes('cv_skin') ? 0 : 1 + evoSteps((save.chaosLog || []).length, [35, 45]), need: ['25 сезонов в «Сингулярности»', '35 сезонов в Хаос-лиге', '45 сезонов в Хаос-лиге'], unit: '', c: '#ff2dd8', c2: '#22e6ff' },
    hc_berserk:  { forms: () => evoSteps(save.hcPeak || 0, [60000, 100000, 150000]), need: ['60 000', '100 000', '150 000'], unit: 'массы за раунд «Хардкора»', c: '#ff2d2d', c2: '#ff9a3d', rar: 'Хардкор', grant: 'Берсерк' },
    duo_twin:    { forms: () => evoSteps(evoDuoBest('normal'), [30, 40, 50]), need: ['30-я волна', '40-я волна', '50-я волна'], unit: '«Спины к спине» на сложности «Обычный»', c: '#7affd0', c2: '#22e6ff', grant: 'Близнецы' },
    duo_shield:  { forms: () => evoSteps(evoDuoBest('hard'), [30, 40, 50]), need: ['30-я волна', '40-я волна', '50-я волна'], unit: '«Спины к спине» на сложности «Сложный»', c: '#5affc8', c2: '#2ab8a0', grant: 'Щит союза' },
    // 2.7: the workshop's flagship — forms by how much of the «Хронос» series you own (23 items)
    cr_skeleton: { forms: () => !save.skins.includes('cr_skeleton') ? 0 : 1 + evoSteps(wsSeriesN(), [15, 23]), need: ['создать «Скелетон»', '15 предметов серии', 'вся серия · 23'], unit: '', c: '#ffd27a', c2: '#ff3d6e' },
    cr_architect:{ forms: () => !(save.badges || {}).creator ? 0 : 3, need: ['значок «Создатель»', 'значок «Создатель»', 'значок «Создатель»'], unit: '', c: '#ffd23f', c2: '#6ab8ff', rar: 'Создатель' },
    duo_const:   { forms: () => evoSteps(evoDuoBest('mad'), [30, 40, 50]), need: ['30-я волна', '40-я волна', '50-я волна'], unit: '«Спины к спине» на сложности «Безумие»', c: '#ffe08a', c2: '#b26bff', grant: 'Созвездие' },
  };
  // their swatches in the wardrobe and the lists (a CSS picture of the body)
  const EVO_SW = {
    cr_architect: 'background:radial-gradient(circle at 50% 50%, #fff2b0 0 6%, transparent 18%), repeating-linear-gradient(0deg, transparent 0 6px, rgba(106,184,255,.45) 6px 7px), repeating-linear-gradient(90deg, transparent 0 6px, rgba(106,184,255,.45) 6px 7px), linear-gradient(135deg, transparent 46%, #ffd23f 47% 49%, transparent 50%), #0a1a44;box-shadow:0 0 14px #ffd23f;',
    cr_skeleton: 'background:radial-gradient(circle at 34% 30%, rgba(255,255,255,.45) 0 8%, transparent 22%), radial-gradient(circle at 42% 46%, #ffd27a 0 9%, #7a4a12 10% 12%, transparent 13%), radial-gradient(circle at 64% 62%, #e8b05a 0 7%, #7a4a12 8% 10%, transparent 11%), radial-gradient(circle at 60% 38%, #ff3d6e 0 3%, transparent 4%), radial-gradient(circle at 50% 50%, #4a3a20, #1b1208 70%);box-shadow:0 0 0 2px #ffd27a inset,0 0 10px rgba(255,210,122,.6)',
    lg_worlds: 'background:radial-gradient(circle at 50% 50%, #000 0 34%, #ffb070 38%, #ff3d6e 46%, rgba(255,60,110,0) 62%), radial-gradient(ellipse 100% 24% at 50% 52%, #ffd27a 0 30%, #ff3d6e 55%, transparent 70%), #05020c;box-shadow:0 0 14px #ff6a3d;',
    lg_eternal: 'background:radial-gradient(circle at 35% 30%, #fff 0 12%, transparent 40%), repeating-linear-gradient(125deg, transparent 0 9px, rgba(90,160,255,.75) 9px 10.5px, transparent 10.5px 21px), #e6eeff;box-shadow:0 0 12px #9fd8ff;',
    hc_berserk: 'background:radial-gradient(circle at 50% 50%, #ff2d2d 0 6%, transparent 7%), conic-gradient(from 0deg, #2a0306 0 6%, #ff1a1a 6% 8%, #2a0306 8% 18%, #ff1a1a 18% 20%, #2a0306 20% 31%, #ff1a1a 31% 33%, #2a0306 33% 45%, #ff1a1a 45% 47%, #2a0306 47% 58%, #ff1a1a 58% 60%, #2a0306 60% 72%, #ff1a1a 72% 74%, #2a0306 74% 86%, #ff1a1a 86% 88%, #2a0306 88%);box-shadow:0 0 14px #ff1a1a;',
    duo_twin: 'background:radial-gradient(circle at 30% 50%, #3dff9a 0 12%, transparent 13%), radial-gradient(circle at 70% 50%, #22e6ff 0 12%, transparent 13%), linear-gradient(105deg, #22e6ff 0 49%, #fff 49% 51%, #3dff9a 51%);box-shadow:0 0 14px #7affd0;',
    duo_shield: 'background:radial-gradient(circle, transparent 0 55%, rgba(90,255,200,.9) 56% 58%, transparent 59%) 0 0/14px 14px, radial-gradient(circle at 40% 35%, #1f6a62, #082624);box-shadow:0 0 14px #5affc8;',
    duo_const: 'background:radial-gradient(circle at 30% 30%, #fff 0 2px, transparent 3px), radial-gradient(circle at 65% 40%, #ffe08a 0 2px, transparent 3px), radial-gradient(circle at 45% 70%, #fff 0 2px, transparent 3px), linear-gradient(35deg, transparent 47%, rgba(154,184,255,.8) 48% 50%, transparent 51%), radial-gradient(circle at 40% 35%, #1a2a6a, #070a24);box-shadow:0 0 14px #8aa8ff;',
  };
  let evoPv = {};   // a form looked at in the item window (also a locked one)
  const isEvo = s => !!(s && EVO[s.id]);
  const evoOpen = id => !EVO[id] ? 0 : TEST_MODE && save.evoAll ? 3 : Math.min(3, EVO[id].forms());   // test build: «Открыть всё» opens every form
  const evoForm = id => { const n = evoOpen(id); if (!n) return 0; const p = (save.evo || {})[id]; return p && p <= n ? p : n; };
  const evoOn = (s = skin()) => isEvo(s) && save.skins.includes(s.id);
  // the skins themselves (the legendary and challenge ones already exist; these four are new)
  SKINS.push(
    { id: 'cr_architect', name: 'Архитектор', color: '#0a1a44', accent: '#ffd23f', glow: true, evoSkin: true, promo: true, sig: 'живой чертёж: золотые линии, каркас из граней, свои миры на орбитах', evoSrc: 'значок «Создатель»' },
    { id: 'hc_berserk', name: 'Берсерк', color: '#3a0408', accent: '#ff1a1a', glow: true, evoSkin: true, sig: 'шипы бьются в такт сердцу', evoSrc: '«Хардкор»: 60 000 массы за один раунд' },
    { id: 'duo_twin', name: 'Близнецы', color: '#22e6ff', accent: '#3dff9a', glow: true, evoSkin: true, sig: 'два цвета, как инь-ян', evoSrc: '«Спина к спине», «Обычный»: дойти до 30-й волны' },
    { id: 'duo_shield', name: 'Щит союза', color: '#0f3a36', accent: '#5affc8', glow: true, evoSkin: true, sig: 'шестиугольная броня', evoSrc: '«Спина к спине», «Сложный»: дойти до 30-й волны' },
    { id: 'duo_const', name: 'Созвездие', color: '#0a1030', accent: '#ffe08a', glow: true, evoSkin: true, sig: 'звёзды, соединённые линиями', evoSrc: '«Спина к спине», «Безумие»: дойти до 30-й волны' });
  { const et = SKINS.find(k => k.id === 'lg_eternal'); if (et) { et.color = '#e8f0ff'; et.accent = '#5aa0ff'; et.sig = 'мрамор, лавр, знак бесконечности'; } }

  // called at the end of applySkin: the body and the form's extras; only your own drops and previews get the full form
  function evoApply(vis, s, mine) {
    if (vis.evo) { vis.mesh.remove(vis.evo); vis.evo = null; vis.evoTick = null; }
    vis.headOff = false;
    vis.mesh.material.visible = !vis.bodyOn;   // 2.8: a shader body (s.body) hides the plain sphere too
    if (!isEvo(s)) return;
    const F = vis.evoF || (mine ? Math.max(1, evoForm(s.id)) : 1), full = mine && QUALITY !== 'low';
    const g = new THREE.Group(); g.userData.F = F;
    vis.evoBody = !!EVO_BODY[s.id]; vis.evoHid = false;
    if (EVO_BODY[s.id]) { g.add(new THREE.Mesh(sphereGeo, evoMat(s.id, EVO_BODY[s.id]))); vis.mesh.material.visible = false; }
    if (EVO_RIM[s.id]) { const R2 = EVO_RIM2[s.id], rim = new THREE.Mesh(sphereGeo, evoMat('rim' + s.id + F, () => R2 ? evoRim(F >= 2 ? R2[0] : EVO_RIM[s.id], F >= 2 ? R2[2] : R2[1]) : evoRim(EVO_RIM[s.id], (F >= 2 ? 1.6 : 1.1) * (SKIN_LIFT[s.id] ? 1.7 : 1)))); rim.scale.setScalar(1.12); g.add(rim); }
    if (SKIN_LIFT[s.id]) { const lf = new THREE.Mesh(sphereGeo, evoMat('lift' + s.id, () => rimMat(SKIN_LIFT[s.id]))); lf.scale.setScalar(1.03); g.add(lf); }   // only the rim is bigger (g.add() returns the group — scaling it buried the eyes)
    if (mine && EVO_EXTRA[s.id]) vis.evoTick = EVO_EXTRA[s.id](g, F, full);
    vis.evo = g; vis.mesh.add(g);
    if (vis.shine) vis.shine.visible = false;   // the old legend gleam (a lightning bolt) is not part of the evolved look
    vis.headOff = !!(vis.head && (s.id === 'lg_eternal' || s.id === 'lg_worlds')); if (vis.headOff) vis.head.visible = false;   // the wreath of «Вечный чемпион» is drawn by its form (not the old gold one)
  }
  function evoTick(vis, now) { EVO_T.value = now / 1000; if (vis.evoTick) vis.evoTick(now / 1000, Math.min(.05, (now - (vis.evoLast || now)) / 1000)); vis.evoLast = now; if (vis.evo) instSync(vis.evo); }

  // ---- the skin's own trail and eat effect, both grow with the form ----
  // Each skin draws with its own things: a picture that flies out behind, sparks of its two colours, and a third sign from form III.
  // [icon, colours, size, fall, spin]; the sizes grow with the drop and the camera in trailBrush.
  const EVO_ICON = {
    lg_worlds: ['halo', ['#ff6a3d', '#ffd27a'], .9, 0, 0], lg_tycoon: ['coin', ['#ffd23f', '#fff3a0'], 1, .5, 7], lg_supernova: ['star', ['#ffffff', '#ff9adf'], .95, .3, 3],
    lg_eternal: ['leaf', ['#9fd8ff', '#ffe9a0'], 1, .4, 3], sk_virtuoso: ['bolt', ['#22e6ff', '#ff4fd8'], 1, .3, 0], cs_q4: ['twinkle', ['#ff4fd8', '#22e6ff'], .9, .1, 5],
    cv_skin: ['square', ['#ff2dd8', '#22e6ff'], .7, .5, 9], hc_berserk: ['drop', ['#ff2d2d', '#ff6a3d'], .8, -.1, 0], duo_twin: ['bubble', ['#3dff9a', '#22e6ff'], .8, .4, 0],
    duo_shield: ['hexa', ['#5affc8', '#2ab8a0'], 1, .1, 1], cr_skeleton: ['gear', ['#ffd27a', '#e8b05a'], 1, .2, 4], cr_architect: ['square', ['#ffd23f', '#6ab8ff'], .6, .4, 2], duo_const: ['twinkle', ['#ffffff', '#ffe08a'], 1, 0, 0],
  };
  function evoTrail(now) {
    const s = skin(), F = Math.max(1, evoForm(s.id)), E = EVO[s.id], I = EVO_ICON[s.id]; if (!E || !I || !player.cells.length) return;
    const c = player.cells.reduce((a, b) => a.mass >= b.mass ? a : b), r = cellR(c), way = trailWay(c, now), p = trailBrush(c), id = s.id;
    const back = (k, side = 0) => [c.x - (c.hx || 0) * r * k - (c.hz || 0) * r * side, c.z - (c.hz || 0) * r * k + (c.hx || 0) * r * side];
    const [x, z] = back(.85), rnd = Math.random, face = Math.atan2(c.hx || 0, c.hz || 0);
    // signs left on the floor: a step of the way each
    const step = k => { c._evD = (c._evD || 0) + way; if (c._evD < r * k + 1.2) return false; c._evD = 0; c._evN = (c._evN || 0) + 1; return true; };
    if (id === 'duo_twin') { const w = .5 * Math.sin(now / 160); [[w, E.c], [-w, E.c2]].forEach(([q, col]) => { const [a, b] = back(.8, q); p.emit(a, r * .5, b, col, F > 1 ? 2 : 1, .5, .9); }); }   // two strands twist around each other
    else p.emit(x, r * .45, z, rnd() < .65 ? E.c : E.c2, F, 1.4 + F * .5, .6 + F * .1);
    if (rnd() < .1 + F * .06) { const d = p.icon(x, r * .6, z, I[0], I[1][rnd() < .6 ? 0 : 1], I[2] * (.85 + F * .12), I[3]); if (d && d.sp) { d.spin = I[4] * (rnd() < .5 ? -1 : 1); if (id === 'duo_const' || id === 'lg_worlds') { d.vx *= .2; d.vz *= .2; d.g = .01; } if (id === 'duo_shield' || id === 'lg_worlds') d.sp.material.rotation = 0; } }
    if (id === 'hc_berserk' && step(1.5)) crMark(x, z, 'quake', 1.3 + r * .7, face, c._evN % 2 ? '#ff2d2d' : '#ff6a3d', p.L);   // heavy steps crack the floor
    if (id === 'cr_architect' && step(1.2)) crMark(x, z, 'pixgrid', 1.2 + r * .55, face, c._evN % 2 ? '#6ab8ff' : '#ffd23f', p.L);   // a blueprint sheet by sheet
    if (id === 'duo_const' && step(1.1)) { const sd = c._evN % 2 ? .45 : -.45, [a, b] = back(.7, sd); crMark(a, b, 'twinkle', 1.3 + r * .4, 0, '#ffe08a', p.L); }
    if (F >= 3 && rnd() < .05) { const [a, b] = back(1.2);
      if (id === 'lg_worlds' || id === 'cs_q4') p.wave(a, b, E.c, r * 1.1, r * .15, .6);   // the black hole and the singularity pull in, the others send a ring out
      else p.wave(a, b, E.c, r * .3, r * .95, .5); }
  }
  function evoEat(x, z, r) {
    const s = skin(), F = Math.max(1, evoForm(s.id)), E = EVO[s.id], I = EVO_ICON[s.id], id = s.id; if (!E || !I) return;
    // drawn over the eater and as big as the camera asks, like the bought effects
    const S = Math.max(1, fxViewK * .85), big = player.cells.length ? Math.max(...player.cells.map(c => cellR(c))) : r; r = Math.max(r, 1);
    const y = big * 1.95 + .8, em = (col, n, sp, life) => emitP(x, y, z, col, n, sp * S, life, true), wv = (col, a, b, life) => waveP(x, z, col, a * S, b * S, life);
    const ic = (icon, col, n, size) => emitIconsP(x, y, z, icon, col, n, size * S);
    if (id === 'lg_worlds') {   // the black hole pulls the drop in along a spiral, then a flash
      [E.c, E.c2, '#ff3d6e'].slice(0, F).forEach((col, k) => emitSwirl(x, y, z, col, 22 + F * 6, (r * (2.2 + k * .4) + 2.4) * S, .6 + k * .1)); wv('#ffb070', r * 2.6 + 2.6, r * .3, .5); if (F >= 3) setTimeout(() => wv('#ffffff', r * .4, r * 3.4 + 2.4, .5), 480); return; }
    if (id === 'cs_q4') { emitSwirl(x, y, z, E.c, 26 + F * 6, (r * 2.4 + 2.6) * S, .6); if (F >= 2) emitSwirl(x, y, z, E.c2, 20, (r * 3 + 3) * S, .7); setTimeout(() => { em('#ffffff', 14 + F * 5, 12, .5); wv(E.c, r * .3, r * 2.6 + 2.6, .5); if (F >= 3) wv(E.c2, r * .2, r * 3.8 + 3.4, .6); }, 420); return; }   // in, then out
    if (id === 'hc_berserk') {   // a heartbeat: a red burst and a double shock
      em(E.c, 14 + F * 8, 9 + F * 2, .7); ic('drop', '#ff2d2d', 2 + F, 1.6); wv(E.c, r * .5, r * (1.6 + F * .4) + 2, .5); setTimeout(() => wv('#ff6a3d', r * .5, r * 2.2 + 2.6, .45), 170); if (F >= 3) { em('#ffd27a', 14, 14, .8); setTimeout(() => wv('#ffd27a', r * .5, r * 3 + 3.4, .45), 340); } return; }
    em(E.c, 18 + F * 7, 9 + F * 2, .8); if (F >= 2) em(E.c2, 8 + F * 4, 11, .8);
    ic(I[0], I[1][0], 4 + F * 2, 2.2 + F * .2); if (F >= 2) ic(I[0], I[1][1], 2 + F, 2);
    if (id === 'lg_supernova') { em('#ffffff', 26, 18, .45); wv('#9ff0ff', r * .4, r * 3 + 3, .5); }
    if (id === 'sk_virtuoso') beam(x, 0, z, (r * 3 + 7) * S, '#22e6ff', .5, (r * .3 + .35) * S);
    if (id === 'cv_skin') [['#ff2dd8', -.6], ['#22e6ff', .6]].forEach(([col, dx]) => waveP(x + dx * S, z, col, r * .4 * S, (r * 2.4 + 2) * S, .5));   // split into two colours
    if (id === 'duo_twin') [[-1.1, E.c], [1.1, E.c2]].forEach(([dx, col]) => waveP(x + dx * S, z, col, r * .3 * S, (r * 1.8 + 1.6) * S, .55));   // two rings side by side
    if (id === 'cr_skeleton') ic('r12', '#ffd27a', 1, 2.4);
    if (id === 'duo_shield') ic('hexa', '#ffffff', 1, 2.6);
    if (id === 'lg_eternal') ic('halo', '#ffffff', 1 + (F > 2), 2.2);
    wv(E.c, r * .5, r * (1.4 + F * .5) + 2, .55);
    if (F >= 3) setTimeout(() => wv(E.c2, r * .4, r * 2.8 + 3, .55), 120);
  }

  // the skins you earn here: given when form I opens, the next forms are announced
  // ---- 2.7: getting a skin with evolution or a new form is an event: a moment in the round, a window after it, a «new» mark ----
  const RN3 = ['', 'I', 'II', 'III'];
  function evoCheck(quiet, live) {
    save.evoSeen = save.evoSeen || {}; save.evoNew = save.evoNew || {}; save.evoQ = save.evoQ || []; const out = [], evs = [];
    for (const [id, E] of Object.entries(EVO)) {
      const n = evoOpen(id); if (!n) continue;
      let fresh = false;
      if (E.grant && !save.skins.includes(id)) { save.skins.push(id); out.push(`Новый скин «${E.grant}»!`); fresh = true; }
      const was = save.evoSeen[id] || 0;
      if (n > was) { if ((was || fresh) && save.skins.includes(id)) { evs.push({ id, f: n, from: fresh ? 0 : was, fresh }); if (!fresh) out.push(`«${SKINS.find(k => k.id === id).name}»: открыта форма ${RN3[n]}`); } save.evoSeen[id] = n; }
      else if (fresh) evs.push({ id, f: Math.max(1, n), from: 0, fresh });
    }
    const bulk = TEST_MODE && save.evoAll && quiet;   // test «Открыть всё»: no flood of windows and marks
    for (const ev of evs) { if (bulk) continue; save.evoNew[ev.id] = ev.f; save.evoQ.push(ev);
      if (live) evoMoment(ev); }
    if (out.length || evs.length) { persist(); refreshSkin(); }
    return out;
  }
  // in the round: the drop turns into its new form right where it was earned
  function evoMoment(ev) {
    const k = SKINS.find(x => x.id === ev.id), E = EVO[ev.id]; if (!k) return;
    if (save.skin === ev.id) { save.evo = { ...(save.evo || {}), [ev.id]: ev.f }; refreshSkin(); }
    if (running && player.cells.length) { const c = player.cells.reduce((a, b) => a.mass >= b.mass ? a : b), r = cellR(c);
      [0, 180, 360].forEach((d, i) => setTimeout(() => { try { wave(c.x, c.z, i % 2 ? E.c2 : E.c, r, r * 3.2 + 10, .9); } catch (e) {} }, d));
      player.cells.forEach(cc => { if (cc.vis) cc.vis.jig = 1; }); }
    try { Sound.play('level'); } catch (e) {}
    let b = document.getElementById('evoBanner'); if (!b) { b = document.createElement('div'); b.id = 'evoBanner'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.style.setProperty('--ec', E.c); b.style.setProperty('--ec2', E.c2);
    b.innerHTML = `<i aria-hidden="true"><svg viewBox="0 0 24 24">${DI.dna}</svg></i><span><small>${ev.fresh ? 'Новый скин с эволюцией' : 'Эволюция'}</small><b>«${k.name}» · форма ${RN3[ev.f]}</b></span>`;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(evoMoment.t); evoMoment.t = setTimeout(() => b.classList.remove('show'), 3200);
  }
  // live checks during a round: hardcore peak mass (the waves of «Спина к спине» are checked when a wave starts)
  let evoLiveT = 0, evoTestT = 0;
  function evoLiveTick(dt) {
    if (evoTestT > 0 && (evoTestT -= dt) <= 0) { evoTestT = 0; try { evoTestMoment(); } catch (e) { KapliErr.log(e, "evo-test"); } }
    if ((evoLiveT += dt) < 1) return; evoLiveT = 0;
    if (mode === 'hardcore' && !stats.ranked && player.cells.length) { const m = Math.round(total(player)); if (m > (save.hcPeak || 0)) { save.hcPeak = m; evoCheck(false, true); hcRewardCheck(true); } }
  }
  function evoTestMoment() {   // test build: the worn evolution skin (or Berserk) jumps one form up right now
    const id = EVO[save.skin] ? save.skin : 'hc_berserk'; if (!save.skins.includes(id)) save.skins.push(id);
    const cur = Math.max(1, evoForm(id)), f = cur >= 3 ? 1 : cur + 1; if (save.skin !== id) { save.skin = id; save.evo = { ...(save.evo || {}), [id]: f === 1 ? 1 : f - 1 }; refreshSkin(); }
    const ev = { id, f, from: f - 1 }; save.evoNew = { ...(save.evoNew || {}), [id]: f }; (save.evoQ = save.evoQ || []).push(ev); evoMoment(ev);
  }
  // 2.7.5 (owner): the other «Хардкор» rewards come one by one too — the profile background and its forms, the two badges, the win.
  // Each gets a moment in the round and its own window after it, like the evolution of a skin
  const HC_RW = { bg: { bg_hc_arena: 'Арена Берсерка', bg_hc_singularity: 'Трон затмения', bg_raid_throne: 'Трон колоссов' }, badge: { hc75: 'Берсерк · 175 000', hc88: 'Берсерк · 220 000', hc100k: 'Корона Берсерка', raid4: 'Колоссоборец', raid5: 'Гроза колоссов' },
    step: { 1: 'Ступень I', 2: 'Ступень II', 3: 'Ступень III', 4: 'Ступень IV', 5: 'Ступень V' } };
  // 2.7.13 (owner): every weekly boss has its own: a badge (step IV of its week) and one exclusive thing (the whole ladder of its week) — each of another kind
  const RAID_BOSS_RW = [
    ['eat', 'rbMawEat', 'Пасть Пожирателя', 'эффект поедания'], ['trail', 'rbInkTrail', 'Чернильный шлейф', 'шлейф'], ['hat', 'golemcrown', 'Корона голема', 'предмет над головой'],
    ['pet', 'raid_kraken', 'Кракенёнок', 'питомец'], ['aura', 'rbWormAura', 'Звёздный червь', 'аура'], ['frame', 'fr_rb_titan', 'Ледяной титан', 'рамка профиля'],
    ['title', 'tt_rb_magma', 'Магматический страж', 'титул'], ['bg', 'bg_rb_levi', 'Призрачный левиафан', 'живой фон профиля']];
  const RB_COL = [['#ff2d55', '#ffd23f'], ['#7b3dff', '#ff4fd8'], ['#b26bff', '#9ff0ff'], ['#22e6ff', '#ff4fd8'], ['#ffd23f', '#7b3dff'], ['#9ff0ff', '#ffffff'], ['#ff6a00', '#ffd23f'], ['#b8c8ff', '#7affd0']];
  RAID_NAMES.forEach((n, b) => { HC_RW.badge['rbb' + b] = 'Победитель: ' + n; HC_RW.ritem = HC_RW.ritem || {}; HC_RW.ritem[b] = RAID_BOSS_RW[b][2]; });
  HC_RW.bg.bg_rb_levi = 'Призрачный левиафан';
  function raidBossGive(b) {
    const [k, id] = RAID_BOSS_RW[b], put = (arr, v) => { if (!arr.includes(v)) arr.push(v); };
    (save.raidBI = save.raidBI || {})[b] = 1;
    if (k === 'eat' || k === 'trail' || k === 'aura') put(save.fxOwned, id); else if (k === 'hat') put(save.hats, id); else if (k === 'pet') put(save.pets, id); else if (k === 'frame' || k === 'title') put(save.decor, id);
    return k === 'bg' ? { kind: 'bg', id, f: 0, fresh: true } : { kind: 'ritem', id: b };
  }
  const rwRaid = r => r.kind === 'step' || r.kind === 'ritem' || /raid|rbb|bg_rb_/.test(r.id);
  function hcRewardCheck(live) {
    if (TEST_MODE && save.evoAll) return;
    const g = save.hcGot = save.hcGot || {}, peak = save.hcPeak || 0, out = [];
    const bgF = peak >= 220000 ? 3 : peak >= 170000 ? 2 : peak >= 120000 ? 1 : 0;
    if (bgF > (g.bg || 0)) { out.push({ kind: 'bg', id: 'bg_hc_arena', f: bgF, fresh: !g.bg }); g.bg = bgF; }
    for (const [id, need] of [['hc75', 175000], ['hc88', 220000]]) if (peak >= need && !g[id]) { g[id] = 1; out.push({ kind: 'badge', id }); }
    if (save.hc100k && !g.win) { g.win = 1; out.push({ kind: 'badge', id: 'hc100k' }, { kind: 'bg', id: 'bg_hc_singularity', f: 0, fresh: true }); }
    if (!out.length) return;
    try { pbgCheck(true); } catch (e) {}
    (save.rwQ = save.rwQ || []).push(...out); persist();
    if (live) out.forEach(rwMoment);
  }
  // 2.7.12 (owner): the «Босс-рейд» rewards get the same windows — the step (what it gave), the badges for the first step IV / V ever,
  // and the live background «Трон колоссов»: forms I–III for 1 / 3 / 6 weeks with all five steps
  function raidRewardCheck(step, boss) {
    const g = save.raidGot = save.raidGot || {}, out = step ? [step] : [];
    if (boss) { if (boss.badge !== undefined && !(save.raidBB || {})[boss.badge]) { (save.raidBB = save.raidBB || {})[boss.badge] = 1; out.push({ kind: 'badge', id: 'rbb' + boss.badge }); }
      if (boss.item !== undefined && !(save.raidBI || {})[boss.item]) out.push(raidBossGive(boss.item)); }
    for (const [id, need] of [['raid4', 4], ['raid5', 5]]) if ((save.raidMax || 0) >= need && !g[id]) { g[id] = 1; out.push({ kind: 'badge', id }); }
    const bgF = evoSteps(save.raidFull || 0, [1, 3, 6]);
    if (bgF > (g.bg || 0)) { out.push({ kind: 'bg', id: 'bg_raid_throne', f: bgF, fresh: !g.bg }); g.bg = bgF; }
    if (!out.length) return;
    try { pbgCheck(true); } catch (e) {}
    (save.rwQ = save.rwQ || []).push(...out); persist();
  }
  const rwTitle = r => r.kind === 'ritem' ? `Эксклюзив босса · ${RAID_BOSS_RW[r.id][3]}` : r.kind === 'step' ? 'Босс-рейд · ступень пройдена' : r.kind === 'badge' ? 'Новый значок' : r.fresh ? (r.f ? 'Новый живой фон профиля' : 'Новый фон профиля') : 'Фон профиля · новая форма';
  const rwName = r => `«${HC_RW[r.kind][r.id]}»${r.kind === 'bg' && r.f ? ' · форма ' + RN3[r.f] : ''}`;
  function rwMoment(r) {
    let b = document.getElementById('evoBanner'); if (!b) { b = document.createElement('div'); b.id = 'evoBanner'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.style.setProperty('--ec', rwRaid(r) ? '#ff2d75' : '#ff2d2d'); b.style.setProperty('--ec2', rwRaid(r) ? '#ffd23f' : '#ffd27a');
    b.innerHTML = `<i aria-hidden="true"><svg viewBox="0 0 24 24">${r.kind === 'badge' ? DI.medal : DI.image}</svg></i><span><small>${rwTitle(r)}</small><b>${rwName(r)}</b></span>`;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(evoMoment.t); evoMoment.t = setTimeout(() => b.classList.remove('show'), 3200);
    try { Sound.play('level'); } catch (e) {}
  }
  let rwOpen = false;
  function rwShowQueue() {
    if (rwOpen || evoWin || running || !(save.rwQ || []).length || (save.evoQ || []).length) return;
    if ([...document.querySelectorAll('.modal')].some(m => !m.hidden && m.id !== 'rwModal') || !$('tour').hidden) { clearTimeout(rwShowQueue.t); rwShowQueue.t = setTimeout(rwShowQueue, 900); return; }
    const r = save.rwQ.shift(); persist(); if (!HC_RW[r.kind] || !HC_RW[r.kind][r.id]) return rwShowQueue();
    let m = document.getElementById('rwModal'); if (!m) { m = document.createElement('div'); m.id = 'rwModal'; m.className = 'modal'; m.hidden = true; document.body.appendChild(m); }
    const rd = rwRaid(r); m.style.setProperty('--ec', rd ? '#ff2d75' : '#ff2d2d'); m.style.setProperty('--ec2', rd ? '#ffd23f' : '#ffd27a');
    const art = r.kind === 'ritem' ? `<div class="rw-badge">${raidBossSVG(+r.id, RAID_BOSS_RW[r.id][3])}</div>` : r.kind === 'step' ? `<div class="rw-badge">${raidStepSVG(r.id)}</div>` : r.kind === 'badge' ? `<div class="rw-badge">${r.id === 'hc100k' ? hcBadgeSVG('c') : evoBadgeSVG(r.id)}</div>` : `<canvas class="pc-bg" data-pbg="${r.id}${r.f ? '_f' + r.f : ''}"></canvas>`;
    const how = r.kind === 'ritem' ? `${RAID_BOSS_RW[r.id][3][0].toUpperCase() + RAID_BOSS_RW[r.id][3].slice(1)} «${RAID_BOSS_RW[r.id][2]}» есть только у тех, кто прошёл всю лестницу недели босса «${RAID_NAMES[r.id]}». У каждого из 8 боссов своя награда другого вида.`
      : r.id === 'bg_rb_levi' ? 'Живой фон за всю лестницу недели босса «Призрачный левиафан». Он в профиле → «Оформление» → «Фоны».'
      : r.kind === 'step' ? (r.lines || []).map(escHtml).join(' · ') + '.'
      : r.kind === 'badge' ? 'Значок теперь в профиле → «Оформление» → «Значки». Его видят все в твоей карточке.'
      : r.id === 'bg_raid_throne' ? (r.fresh ? 'Живой фон за всю лестницу рейда: I — 1 неделя со всеми 5 ступенями · II — 3 недели · III — 6 недель. Он в профиле → «Оформление» → «Фоны».' : 'Открыта новая форма фона. Её можно выбрать в профиле → «Оформление» → «Фоны».')
      : r.f ? (r.fresh ? 'Живой фон растёт вместе с тобой: I — 120 000 · II — 170 000 · III — 220 000 массы за раунд «Хардкора». Открытую форму выбираешь в окне фона.' : 'Открыта новая форма фона. Её можно выбрать в профиле → «Оформление» → «Фоны».')
      : 'Фон за победу в «Хардкоре». Он в профиле → «Оформление» → «Фоны».';
    m.innerHTML = `<div class="modal-card evo-card rw-card" role="dialog" aria-modal="true" aria-labelledby="rwT"><div class="evo-stage rw-stage">${art}<div class="evo-flash go"></div></div>
      <div class="evo-tx"><small>${rd ? '⚔' : '🩸'} ${rwTitle(r)}</small><h2 id="rwT">${rwName(r)}</h2><p>${how}</p>
      <div class="evo-acts">${r.kind === 'ritem' ? '<button class="btn" type="button" data-rwput>Надеть</button><button class="btn ghost" type="button" data-rwok>Позже</button>' : r.kind === 'step' ? '<button class="btn" type="button" data-rwok>Отлично</button>' : `<button class="btn" type="button" data-rwput>${r.kind === 'badge' ? 'Поставить в профиль' : 'Поставить фоном'}</button><button class="btn ghost" type="button" data-rwok>Позже</button>`}</div></div></div>`;
    m.hidden = false; rwOpen = true; try { pbgMount(m); Sound.play('level'); } catch (e) {}
    m.onclick = e => {
      if (e.target.closest('[data-rwput]')) {
        if (r.kind === 'ritem') { const [k, id] = RAID_BOSS_RW[r.id]; if (k === 'hat') save.hat = id; else if (k === 'pet') save.pet = id; else if (k === 'frame') save.frame = id; else if (k === 'title') save.title = id; else save.fx = { ...(save.fx || {}), [k]: id }; persist(); try { refreshSkin(); } catch (er) {} try { Net.pushShowcase(); } catch (er) {} toast(`«${RAID_BOSS_RW[r.id][2]}» надет`); } else {
        save.pc = { ...(save.pc || {}) }; if (r.kind === 'badge') save.pc.badge = r.id; else { save.pc.bg = r.id; if (r.f) save.pbgF = { ...(save.pbgF || {}), [r.id]: r.f }; }
        persist(); try { Net.pushShowcase(); } catch (er) {} toast(`${rwName(r)} — в профиле`); }
      } else if (!e.target.closest('[data-rwok]') && e.target !== m) return;
      rwOpen = false; m.hidden = true; m.innerHTML = ''; try { renderAll(); } catch (er) {} setTimeout(rwShowQueue, 300);
    };
    const first = m.querySelector('[data-rwput], [data-rwok]'); if (first) first.focus();
  }
  // after the round (or on start-up): a window per event — the drop flows from its old form into the new one
  let evoWin = null;
  function evoShowQueue() {
    if (evoWin || running || !(save.evoQ || []).length) { if (!evoWin && !running) setTimeout(rwShowQueue, 300); return; }
    if ([...document.querySelectorAll('.modal')].some(m => !m.hidden && m.id !== 'evoModal') || !$('tour').hidden) { clearTimeout(evoShowQueue.t); evoShowQueue.t = setTimeout(evoShowQueue, 900); return; }   // another window is open: wait for it
    const ev = save.evoQ.shift(); persist(); const k = SKINS.find(x => x.id === ev.id), E = EVO[ev.id]; if (!k || !E) return evoShowQueue();
    let m = document.getElementById('evoModal');
    if (!m) { m = document.createElement('div'); m.id = 'evoModal'; m.className = 'modal'; m.hidden = true; document.body.appendChild(m); }
    m.style.setProperty('--ec', E.c); m.style.setProperty('--ec2', E.c2);
    const worn = save.skin === ev.id && Math.max(1, evoForm(ev.id)) === ev.f;
    m.innerHTML = `<div class="modal-card evo-card" role="dialog" aria-modal="true" aria-labelledby="evoT"><div class="evo-stage"><svg class="evo-helix" viewBox="0 0 24 24" aria-hidden="true">${DI.dna}</svg><canvas id="evoCv"></canvas><div class="evo-flash"></div></div>
      <div class="evo-tx"><small>${ev.fresh ? '🧬 Новый скин с эволюцией' : '🧬 Эволюция'}</small><h2 id="evoT">«${k.name}» · форма ${RN3[ev.f]}</h2>
      <p>${ev.fresh ? `Скин твой. Он растёт вместе с тобой: ${[1, 2, 3].map(f => `${RN3[f]} — ${E.need[f - 1]}`).join(' · ')}${E.unit ? ' ' + E.unit : ''}.` : `Открыта форма ${RN3[ev.f]} — ${E.need[ev.f - 1]}${E.unit ? ' ' + E.unit : ''}. Форму можно сменить в окне скина.`}</p>
      <div class="evo-acts">${worn ? '<button class="btn" type="button" data-evok>Отлично</button>' : `<button class="btn" type="button" data-evowear>Надеть форму ${RN3[ev.f]}</button><button class="btn ghost" type="button" data-evok>Позже</button>`}</div></div></div>`;
    m.hidden = false;
    // a small 3D stage: old form → flash → new form
    const cv = m.querySelector('#evoCv'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setClearColor(0x000000, 0);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xc8c0ff, 0x10082a, 1.1)); { const d = new THREE.DirectionalLight(0xffffff, .8); d.position.set(2, 3, 4); sc.add(d); }
    const cam = new THREE.PerspectiveCamera(35, 1, .1, 80); cam.position.set(0, 2.6, 8.6); cam.lookAt(0, .5, 0);
    const v = previewBlob(k, 0, null); v.look = k; v.evoF = Math.max(1, ev.from || 1); evoApply(v, k, true); sc.add(v.mesh); v.mesh.position.y = .5;
    if (ev.fresh) v.mesh.scale.setScalar(.01);
    const t0 = performance.now(); let swapped = false, raf = 0;
    const fit = () => { const w = cv.clientWidth || 260, h = cv.clientHeight || 260; R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    fit();
    const loop = now => { raf = requestAnimationFrame(loop); const t = (now - t0) / 1000;
      if (!swapped && t > 1.4) { swapped = true; v.evoF = ev.f; evoApply(v, k, true); m.querySelector('.evo-flash').classList.add('go'); try { Sound.play('level'); } catch (e) {} }
      const pop = swapped ? 1 + .25 * Math.exp(-(t - 1.4) * 4) * Math.sin((t - 1.4) * 14) : ev.fresh ? Math.min(1, t / 1.2) * .6 : 1;
      v.mesh.scale.setScalar(Math.max(.01, pop)); v.mesh.rotation.y = .4 + Math.sin(t * .6) * .5;
      try { animateHead(v, now); evoTick(v, now); } catch (e) {}
      alphaSafe(sc); R.render(sc, cam); };
    raf = requestAnimationFrame(loop);
    evoWin = () => { cancelAnimationFrame(raf); try { R.dispose(); } catch (e) {} evoWin = null; m.hidden = true; m.innerHTML = ''; };
    m.onclick = e => {
      if (e.target.closest('[data-evowear]')) { save.skin = ev.id; save.evo = { ...(save.evo || {}), [ev.id]: ev.f }; persist(); refreshSkin(); toast(`«${k.name}» · форма ${RN3[ev.f]} надета`); }
      else if (!e.target.closest('[data-evok]') && e.target !== m) return;
      evoWin(); try { renderAll(); } catch (er) {} setTimeout(evoShowQueue, 300);
    };
    const first = m.querySelector('[data-evowear], [data-evok]'); if (first) first.focus();
  }

  // ---- the badges of these goals: «Хардкор» 75 000 (a forged medallion with a drop of blood) and «Спина к спине» —
  //      all 50 waves on each difficulty (a laurel medallion: yin-yang / shield / crown of stars) ----
  const EVO_BADGES = [
    { id: 'hc75', name: 'Берсерк · 175 000', src: '«Хардкор»: 175 000 массы за один раунд', got: () => (save.hcPeak || 0) >= 175000 },   // 2.7.5: the ids stay, the bar moved
    { id: 'hc88', name: 'Берсерк · 220 000', src: '«Хардкор»: 220 000 общей массы за раунд (обе половины вместе)', got: () => (save.hcPeak || 0) >= 220000 },
    { id: 'raid4', name: 'Колоссоборец', src: '«Босс-рейд»: впервые пройти ступень IV', got: () => (save.raidMax || 0) >= 4 },
    { id: 'raid5', name: 'Гроза колоссов', src: '«Босс-рейд»: впервые пройти ступень V', got: () => (save.raidMax || 0) >= 5 },
    ...RAID_NAMES.map((n, b) => ({ id: 'rbb' + b, name: 'Победитель: ' + n, src: `«Босс-рейд»: ступень IV в неделю босса «${n}»`, got: () => !!(save.raidBB || {})[b] })),
    { id: 'duo50n', name: 'Спина к спине · Обычный', src: 'все 50 волн «Спины к спине» на «Обычном»', got: () => evoDuoBest('normal') >= 50 },
    { id: 'duo50h', name: 'Спина к спине · Сложный', src: 'все 50 волн «Спины к спине» на «Сложном»', got: () => evoDuoBest('hard') >= 50 },
    { id: 'duo50m', name: 'Спина к спине · Безумие', src: 'все 50 волн «Спины к спине» на «Безумии»', got: () => evoDuoBest('mad') >= 50 },
  ];
  // 2.7: the hardcore ladder badges — A «Абсолют» 75 000, B «Бесконечность» 88 000, C «Корона Берсерка» for the win (2 × 50 000)
  let hcbUid = 0;
  function hcBadgeSVG(kind, cls = '') {
    const id = 'hcb' + (++hcbUid), C = cls ? ` class="${cls}"` : '';
    if (kind === 'a') return `<svg viewBox="0 0 100 100"${C} role="img" aria-label="Берсерк · 175 000"><defs><radialGradient id="${id}a" cx="50%" cy="45%"><stop offset="0" stop-color="#3a0408"/><stop offset="1" stop-color="#0a0002"/></radialGradient><linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff6a3d"/><stop offset=".5" stop-color="#ff1a1a"/><stop offset="1" stop-color="#7a0010"/></linearGradient><radialGradient id="${id}c"><stop offset=".55" stop-color="#ff3a1a" stop-opacity="0"/><stop offset=".7" stop-color="#ffb040"/><stop offset="1" stop-color="#ff1a1a" stop-opacity="0"/></radialGradient></defs>
      <path d="M50 3 L91 26 V74 L50 97 L9 74 V26 Z" fill="url(#${id}a)" stroke="url(#${id}r)" stroke-width="4"/><path d="M50 11 L84 30 V70 L50 89 L16 70 V30 Z" fill="none" stroke="#ff3a2a" stroke-opacity=".35" stroke-width="1.2"/>
      <circle cx="50" cy="44" r="22" fill="url(#${id}c)"><animate attributeName="r" values="21;24;21" dur="1.4s" repeatCount="indefinite"/></circle>
      ${Array.from({ length: 12 }, (_, i) => { const q = i * Math.PI / 6, r2 = i % 2 ? 23 : 27; return `<line x1="${(50 + Math.cos(q) * 17).toFixed(1)}" y1="${(44 + Math.sin(q) * 17).toFixed(1)}" x2="${(50 + Math.cos(q) * r2).toFixed(1)}" y2="${(44 + Math.sin(q) * r2).toFixed(1)}" stroke="#ffb040" stroke-width="1.6" stroke-linecap="round"/>`; }).join('')}
      <circle cx="50" cy="44" r="15" fill="#050001" stroke="#ff6a3d" stroke-width="1.6"/>
      <circle cx="43" cy="44" r="5.5" fill="#ff2d2d"><animate attributeName="cx" values="38;45;38" dur="2.8s" repeatCount="indefinite"/></circle><circle cx="57" cy="44" r="5.5" fill="#ff9a3d"><animate attributeName="cx" values="62;55;62" dur="2.8s" repeatCount="indefinite"/></circle>
      <text x="50" y="80" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="15" fill="#fff1e0" stroke="#7a0010" stroke-width=".8">175K</text></svg>`;
    if (kind === 'b') return `<svg viewBox="0 0 100 100"${C} role="img" aria-label="Берсерк · 220 000"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2a0306"/><stop offset="1" stop-color="#0a0002"/></linearGradient><linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ff2d2d"/><stop offset=".5" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff6a3d"/></linearGradient></defs>
      <path d="M50 4 C70 22 88 38 88 60 A38 36 0 0 1 12 60 C12 38 30 22 50 4 Z" fill="url(#${id}s)" stroke="#ff2d2d" stroke-width="3.5"/><path d="M50 13 C66 28 80 41 80 59 A30 28 0 0 1 20 59 C20 41 34 28 50 13 Z" fill="none" stroke="#ff9a3d" stroke-opacity=".35"/>
      <path id="${id}p" d="M50 56 C40 44 26 44 26 56 C26 68 40 68 50 56 C60 44 74 44 74 56 C74 68 60 68 50 56 Z" fill="none" stroke="url(#${id}e)" stroke-width="3.2"/>
      <circle r="4.6" fill="#ff2d2d" stroke="#fff" stroke-width=".8"><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#${id}p"/></animateMotion></circle><circle r="4.6" fill="#ffb040" stroke="#fff" stroke-width=".8"><animateMotion dur="3s" begin="-1.5s" repeatCount="indefinite"><mpath href="#${id}p"/></animateMotion></circle>
      <path d="M38 30 L42 36 L50 31 L58 36 L62 30 L60 40 L40 40 Z" fill="#ffd27a" stroke="#7a3a00" stroke-width=".8"/>
      <text x="50" y="86" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="11" letter-spacing="1" fill="#ffe6c0">220 000</text></svg>`;
    return `<svg viewBox="0 0 100 100"${C} role="img" aria-label="Корона Берсерка · победа"><defs><radialGradient id="${id}m" cx="50%" cy="40%"><stop stop-color="#4a050c"/><stop offset="1" stop-color="#0d0103"/></radialGradient></defs>
      <path d="M28 30 Q10 22 12 4 Q22 18 36 22 Z" fill="#1a0306" stroke="#ff2d2d" stroke-width="1.5"/><path d="M72 30 Q90 22 88 4 Q78 18 64 22 Z" fill="#1a0306" stroke="#ff2d2d" stroke-width="1.5"/>
      <circle cx="50" cy="50" r="36" fill="url(#${id}m)" stroke="#ff2d2d" stroke-width="3.5"/>
      ${Array.from({ length: 18 }, (_, i) => { const q = i * Math.PI / 9, P = (r, d) => `${(50 + Math.cos(q + d) * r).toFixed(1)} ${(50 + Math.sin(q + d) * r).toFixed(1)}`; return `<path d="M${P(36, 0)} L${P(42, .08)} L${P(36, .17)} Z" fill="#ff2d2d"/>`; }).join('')}
      <path d="M30 50 Q32 30 50 26 Q68 30 70 50 Q66 64 50 66 Q34 64 30 50 Z" fill="#050001"/>
      <circle cx="41" cy="47" r="3.6" fill="#ff3a1a"><animate attributeName="r" values="3;5;3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="59" cy="47" r="3.6" fill="#ff9a3d"><animate attributeName="r" values="3;5;3" dur="1.2s" repeatCount="indefinite"/></circle>
      <path d="M18 76 L82 76 L76 86 L82 96 L18 96 L24 86 Z" fill="#ff2d2d" stroke="#4a0008"/><text x="50" y="91" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="12" fill="#fff">100K</text></svg>`;
  }
  // 2.7.12: the raid badges — a crimson shield with the twins' eyes and a sword between them (IV), a gold one with the crown and lightning (V)
  function raidBadgeSVG(id) {
    const five = id === 'raid5', g = 'rbd' + (++hcbUid), A = five ? '#ffd23f' : '#ff2d75', Bc = five ? '#ff2d75' : '#ffd23f', nm = five ? 'Гроза колоссов' : 'Колоссоборец';
    const eyes = [[33, '#ff4f8a'], [67, '#ffd23f']].map(([cx, c], k) => `<circle cx="${cx}" cy="44" r="7" fill="${c}" opacity=".35"><animate attributeName="r" values="6;9;6" dur="1.6s" begin="${k * .8}s" repeatCount="indefinite"/></circle><ellipse cx="${cx}" cy="44" rx="4.5" ry="3.2" fill="${c}"/>`).join('');
    const mid = five
      ? `<path d="M30 30 L36 18 L43 27 L50 13 L57 27 L64 18 L70 30 Z" fill="url(#${g}r)" stroke="#4a2a00" stroke-width="1"/><path d="M53 32 L44 50 L51 50 L46 66 L58 45 L51 45 L56 32 Z" fill="#fff6c0"><animate attributeName="opacity" values="1;.35;1" dur="1.1s" repeatCount="indefinite"/></path>`
      : `<path d="M50 22 L54 28 V58 H46 V28 Z" fill="url(#${g}r)"/><rect x="40" y="58" width="20" height="4" rx="2" fill="${A}"/><rect x="47.5" y="62" width="5" height="8" fill="#5a1a2a"/>`;
    return `<svg viewBox="0 0 100 100" class="evo-badge" role="img" aria-label="${nm}"><defs><linearGradient id="${g}r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".35" stop-color="${A}"/><stop offset="1" stop-color="${Bc}"/></linearGradient><radialGradient id="${g}c" cx="50%" cy="42%"><stop stop-color="${five ? '#3a1a00' : '#3a0014'}"/><stop offset="1" stop-color="#070003"/></radialGradient></defs>
      <path d="M50 4 L90 18 V54 C90 74 72 88 50 96 C28 88 10 74 10 54 V18 Z" fill="url(#${g}c)" stroke="url(#${g}r)" stroke-width="4"/><path d="M50 12 L82 23 V54 C82 69 68 81 50 88 C32 81 18 69 18 54 V23 Z" fill="none" stroke="${A}" stroke-opacity=".3"/>
      ${eyes}${mid}<path d="M14 72 H86 L80 80 L86 88 H14 L20 80 Z" fill="url(#${g}r)"/><path d="M20 72 H80 V88 H20 Z" fill="#12000a" opacity=".85"/>
      <text x="50" y="84" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="10" letter-spacing="1" fill="${A}">${five ? 'СТУПЕНЬ V' : 'СТУПЕНЬ IV'}</text></svg>`;
  }
  // 2.7.13: the emblem of each weekly boss — its colours and its own sign (jaws, jellyfish, crystals, tentacles, star worm, snowflake, volcano, whale tail)
  function raidBossSVG(b, label) {
    const g = 'rbs' + (++hcbUid), [A, Bc] = RB_COL[b] || RB_COL[0];
    const sym = [
      `<ellipse cx="50" cy="45" rx="22" ry="14" fill="#000" stroke="${A}" stroke-width="2"/><path d="M30 37 L35 47 L40 37 L45 47 L50 37 L55 47 L60 37 L65 47 L70 37 Z" fill="${Bc}"/><path d="M33 54 L38 46 L43 54 L48 46 L53 54 L58 46 L63 54 L67 50 Z" fill="${Bc}" opacity=".85"/>`,
      `<path d="M30 48 Q30 24 50 24 Q70 24 70 48 Z" fill="${A}"/>${[34, 43, 52, 61].map((x, i) => `<path d="M${x + 2} 48 q-4 6 0 11 t0 11" stroke="${Bc}" stroke-width="2.5" fill="none"><animate attributeName="d" values="M${x + 2} 48 q-4 6 0 11 t0 11;M${x + 2} 48 q4 6 0 11 t0 11;M${x + 2} 48 q-4 6 0 11 t0 11" dur="${1.6 + i * .2}s" repeatCount="indefinite"/></path>`).join('')}<circle cx="44" cy="38" r="2.4" fill="#fff"/><circle cx="56" cy="38" r="2.4" fill="#fff"/>`,
      `<path d="M50 20 L58 40 L50 66 L42 40 Z" fill="${A}" stroke="#fff" stroke-width=".8"/><path d="M34 34 L40 46 L36 64 L28 48 Z" fill="${Bc}" opacity=".9"/><path d="M66 34 L72 48 L64 64 L60 46 Z" fill="${Bc}" opacity=".9"/>`,
      [-1, 0, 1].map(s => `<path d="M${50 + s * 14} 66 C${50 + s * 14} 50 ${50 + s * 26} 44 ${50 + s * 20} 32 C${50 + s * 14} 24 ${50 + s * 4} 30 ${50 + s * 10} 36" stroke="${s ? A : Bc}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(''),
      Array.from({ length: 6 }, (_, i) => { const a = 3.6 - i * .42; return `<circle cx="${(50 + Math.cos(a) * 18).toFixed(1)}" cy="${(46 + Math.sin(a) * 16).toFixed(1)}" r="${7 - i * .8}" fill="${i % 2 ? Bc : A}"/>`; }).join('') + `<path d="M50 26 l2 5 5 .5 -4 3 1.5 5 -4.5-2.8 -4.5 2.8 1.5-5 -4-3 5-.5z" fill="#fff"><animate attributeName="opacity" values="1;.4;1" dur="1.4s" repeatCount="indefinite"/></path>`,
      `<g stroke="${A}" stroke-width="3.2" stroke-linecap="round"><path d="M50 24 V66 M32 34 L68 56 M32 56 L68 34"/></g><g stroke="${Bc}" stroke-width="2" stroke-linecap="round"><path d="M45 28 L50 32 L55 28 M45 62 L50 58 L55 62"/></g>`,
      `<path d="M26 66 L42 36 L58 36 L74 66 Z" fill="#3a1004" stroke="${A}" stroke-width="2"/><path d="M44 36 Q46 24 50 18 Q54 26 56 36 Z" fill="${Bc}"><animate attributeName="d" values="M44 36 Q46 24 50 18 Q54 26 56 36 Z;M44 36 Q45 22 50 14 Q55 24 56 36 Z;M44 36 Q46 24 50 18 Q54 26 56 36 Z" dur="1s" repeatCount="indefinite"/></path><path d="M44 44 L48 54 L46 66 M56 44 L52 56 L56 66" stroke="${A}" stroke-width="2" fill="none"/>`,
      `<path d="M50 66 C50 52 48 44 50 36 C40 34 32 28 28 20 C38 24 46 26 50 30 C54 26 62 24 72 20 C68 28 60 34 50 36" fill="${A}" opacity=".9"/><circle cx="50" cy="56" r="14" fill="none" stroke="${Bc}" stroke-opacity=".5"><animate attributeName="r" values="10;18;10" dur="2.4s" repeatCount="indefinite"/></circle>`,
    ][b] || '';
    return `<svg viewBox="0 0 100 100" class="evo-badge" role="img" aria-label="${escHtml(RAID_NAMES[b] || '')}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".4" stop-color="${A}"/><stop offset="1" stop-color="${Bc}"/></linearGradient><radialGradient id="${g}c" cx="50%" cy="40%"><stop stop-color="#1e0a26"/><stop offset="1" stop-color="#05020a"/></radialGradient></defs>
      <path d="M50 3 L91 24 V62 L50 97 L9 62 V24 Z" fill="url(#${g}c)" stroke="url(#${g})" stroke-width="3.5"/>${sym}
      <path d="M12 72 H88 L82 80 L88 88 H12 L18 80 Z" fill="url(#${g})"/><path d="M18 72 H82 V88 H18 Z" fill="#0a0410" opacity=".86"/>
      <text x="50" y="83.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="7.5" fill="${A}"${(label || RAID_NAMES[b] || '').length > 11 ? ' textLength="62" lengthAdjust="spacingAndGlyphs"' : ''}>${escHtml((label || RAID_NAMES[b] || '').toUpperCase())}</text></svg>`;
  }
  function raidStepSVG(n) {
    const g = 'rst' + (++hcbUid), R = ['I', 'II', 'III', 'IV', 'V'][n - 1] || '?';
    const steps = Array.from({ length: 5 }, (_, i) => `<rect x="${22 + i * 5}" y="${78 - i * 9}" width="${56 - i * 10}" height="7" rx="1.5" fill="${i < n ? `url(#${g})` : '#2a0a16'}"/>`).join('');
    return `<svg viewBox="0 0 100 100" class="evo-badge" role="img" aria-label="Ступень ${R}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".4" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff2d75"/></linearGradient></defs>
      <circle cx="50" cy="50" r="46" fill="#0d0007" stroke="url(#${g})" stroke-width="3.5"/><circle cx="50" cy="50" r="40" fill="none" stroke="#ff2d75" stroke-opacity=".3"><animate attributeName="r" values="38;43;38" dur="2s" repeatCount="indefinite"/></circle>
      ${steps}<text x="50" y="40" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="24" fill="url(#${g})" stroke="#4a0018" stroke-width=".8">${R}</text></svg>`;
  }
  function evoBadgeSVG(id) {
    if (id === 'raid4' || id === 'raid5') return raidBadgeSVG(id);
    if (/^rbb\d$/.test(id)) return raidBossSVG(+id.slice(3));
    if (id === 'hc75') return hcBadgeSVG('a', 'evo-badge');
    if (id === 'hc88') return hcBadgeSVG('b', 'evo-badge');
    if (id === 'hc75') {
      const teeth = Array.from({ length: 16 }, (_, k) => `<rect x="30" y="1.5" width="4" height="6" rx="1" transform="rotate(${k * 22.5} 32 32)"/>`).join('');
      return `<svg viewBox="0 0 64 72" class="evo-badge"><defs><linearGradient id="ebm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4d0"/><stop offset=".45" stop-color="#ff2d2d"/><stop offset="1" stop-color="#7a0808"/></linearGradient><radialGradient id="ebc" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#3a0a10"/><stop offset="1" stop-color="#0c0406"/></radialGradient></defs>
        <g fill="url(#ebm)">${teeth}</g><circle cx="32" cy="32" r="25" fill="url(#ebm)"/><circle cx="32" cy="32" r="21.5" fill="url(#ebc)"/>
        <path d="M32 14c6 6 10 10 10 17a10 10 0 0 1-20 0c0-7 4-11 10-17z" fill="url(#ebm)"/><path d="M32 22c3 3 5 6 5 9a5 5 0 0 1-10 0c0-3 2-6 5-9z" fill="#2a0004"/><path d="M20 20l-4-6M44 20l4-6M18 30h-6M46 30h6" stroke="url(#ebm)" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M8 56h48l-5 6 5 6H8l5-6z" fill="url(#ebm)"/><path d="M13 56h38v12H13z" fill="#1a0404" opacity=".85"/><text x="32" y="65" text-anchor="middle" font-family="Russo One, sans-serif" font-size="8.5" fill="#ffd0c0">75 000</text></svg>`;
    }
    const k = { duo50n: 'twin', duo50h: 'shield', duo50m: 'const' }[id]; if (!k) return '';
    const P = { twin: ['#7affd0', '#22e6ff', '#0a3a34', 'ОБЫЧНЫЙ'], shield: ['#c8fff0', '#2ab8a0', '#062a2a', 'СЛОЖНЫЙ'], const: ['#ffe08a', '#b26bff', '#1a0a3a', 'БЕЗУМИЕ'] }[k], g = 'edb' + k;
    const sym = k === 'twin' ? `<circle cx="40" cy="38" r="15" fill="none" stroke="url(#${g})" stroke-width="2.5"/><path d="M40 23a7.5 7.5 0 0 1 0 15a7.5 7.5 0 0 0 0 15a15 15 0 0 1 0-30z" fill="url(#${g})"/><circle cx="40" cy="30.5" r="2.2" fill="#0a3a34"/><circle cx="40" cy="45.5" r="2.2" fill="url(#${g})"/>`
      : k === 'shield' ? `<path d="M40 21l15 6v10c0 9-6 16-15 19-9-3-15-10-15-19V27z" fill="#082a2a" stroke="url(#${g})" stroke-width="2.5"/><path d="M33 33l14 12M47 33L33 45" stroke="url(#${g})" stroke-width="2.6" stroke-linecap="round"/>`
      : `<path d="M28 30l7 5 5-9 5 9 7-5-3 15H31z" fill="url(#${g})"/><g fill="#fff"><circle cx="26" cy="48" r="1.4"/><circle cx="40" cy="52" r="1.7"/><circle cx="54" cy="48" r="1.4"/></g><path d="M26 48L40 52L54 48" stroke="#fff" stroke-opacity=".6" stroke-width=".8" fill="none"/>`;
    const laurel = side => Array.from({ length: 6 }, (_, i) => { const a = (side ? -1 : 1) * (.5 + i * .32), x = 40 + Math.sin(a) * 31, y = 40 + Math.cos(a) * 31; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="5.5" transform="rotate(${(-a * 57.3 + (side ? 30 : -30)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#${g})"/>`; }).join('');
    return `<svg viewBox="0 0 80 96" class="evo-badge"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient><radialGradient id="${g}c" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="${P[2]}"/><stop offset="1" stop-color="#03060c"/></radialGradient></defs>
      ${laurel(0)}${laurel(1)}<circle cx="40" cy="40" r="23" fill="url(#${g})"/><circle cx="40" cy="40" r="20" fill="url(#${g}c)"/>${sym}
      <path d="M10 72h60l-6 7 6 7H10l6-7z" fill="url(#${g})"/><path d="M16 72h48v14H16z" fill="#06131a" opacity=".88"/><text x="40" y="82.5" text-anchor="middle" font-family="Russo One, sans-serif" font-size="7.5" fill="${P[0]}">${P[3]}</text></svg>`;
  }
