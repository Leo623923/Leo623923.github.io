// All GLSL for the Octaves prototype. Every pass writes two targets:
//   gColor = colour (display-referred), a = how strongly a contour may be drawn here
//   gInfo  = view normal x, y | depth relative to the craft | part id
// The last pass reads both and inks the contours.

export const NOISE = /* glsl */`
uniform sampler2D uNoise;
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.).r; }
`;

// ------------------------------------------------------------------ the Ring
export const craftVert = /* glsl */`
in vec4 aNor; in vec4 aMat;                 // aMat: material, part id, size class, baked occlusion
uniform mat4 uShadowVP; uniform mat3 uNrm;
out vec3 vP, vN, vW, vWN, vS; out float vAO, vSize, vDist; flat out int vM; flat out float vId;
void main(){
  vP=position*4.; vN=aNor.xyz;                               // coordinates in the part's own, closed pose: lines are fixed to these
  vec4 w=modelMatrix*vec4(vP,1.); vW=w.xyz; vWN=normalize(uNrm*aNor.xyz);
  vec4 s=uShadowVP*vec4(vW+vWN*.012,1.); vS=s.xyz*.5+.5;
  vAO=aMat.w/255.; vM=int(aMat.x+.5); vId=aMat.y; vSize=.002*exp2(aMat.z/20.);
  vec4 v=viewMatrix*w; vDist=-v.z; gl_Position=projectionMatrix*v;
}`;

export const craftFrag = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo;
in vec3 vP, vN, vW, vWN, vS; in float vAO, vSize, vDist; flat in int vM; flat in float vId;
uniform vec4 uA[26]; uniform vec4 uB[26]; uniform vec3 uWash[26];    // albedo+metal | rough, engraving value, crinkle, - | flat tint
uniform sampler2D uShadow; uniform vec3 uL, uCam, uInk; uniform float uPitch, uPx, uCentre, uGlint; uniform vec3 uMode;  // engraved, hybrid, physical
${NOISE}
float lit(){
  if(vS.z>=.999) return 1.;
  vec2 tx=1./vec2(textureSize(uShadow,0)), f=fract(vS.xy/tx-.5), b=(floor(vS.xy/tx-.5)+.5)*tx; float s=0., z=vS.z-.0012;
  for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){
    vec2 w=vec2(x==-1?1.-f.x:x==2?f.x:1., y==-1?1.-f.y:y==2?f.y:1.);
    s+=w.x*w.y*step(z,textureLod(uShadow,b+vec2(x,y)*tx,0.).r); }
  return s/9.;
}
// One family of engraved lines. c is a coordinate measured on the object, so a line never slides over the surface.
// Line density doubles as the camera nears: the lines between the existing ones start at zero width and grow.
float engrave(float c, float cover, float pitch){
  float g=max(length(vec2(dFdx(c),dFdy(c))),1e-6);
  float lod=log2(1./(pitch*g)), k=exp2(floor(lod)), f=fract(lod), sp=1./(k*g);
  float a=abs(fract(c*k+.5)-.5)*sp, b=(.5-abs(fract(c*k+.5)-.5))*sp;       // distance in pixels to the standing and the growing lines
  float grow=smoothstep(.12,.95,f), w0=cover*sp/(1.+grow)*.5, w1=w0*grow;
  float l0=1.-smoothstep(w0-.55,w0+.55,a), l1=1.-smoothstep(w1-.55,w1+.55,b);
  l0*=smoothstep(.02,.16,w0); l1*=smoothstep(.02,.22,w1);
  return max(l0,l1);
}
vec3 env(vec3 d, float r){                 // a small painted studio: pale room, one window, one strip, a dark floor
  float up=smoothstep(-.55-r,.65+r,d.y); vec3 c=mix(vec3(.095,.10,.115),vec3(.63,.65,.68),up); c*=1.+.55*(1.-r)*sin(d.z*9.+d.x*5.);
  c*=mix(1.,.42+.58*smoothstep(.02,.30+r,abs(d.y-.06)),1.-r);
  float k=dot(d,uL); c+=vec3(5.2,4.9,4.4)*smoothstep(.86-r*.75,.95+r*.25,k)*(1.-r*.72);
  vec3 S=normalize(vec3(-uL.x,.25*uL.y,-uL.z)); c+=vec3(1.5,1.7,1.75)*smoothstep(.90-r*.8,.97+r*.2,dot(d,S))*(1.-r*.6);
  return c;
}
void main(){
  vec3 V=normalize(uCam-vW), N=normalize(vWN), n=normalize(vN); if(dot(N,V)<0.){ N=-N; }
  vec4 A=uA[vM], B=uB[vM]; float metal=A.a, rough=B.x, v=B.y, sh=lit(), ao=smoothstep(.02,.80,vAO);
  float grain=vn(vP.xz*31.+vP.yy*17.);
  // --- light as an engraver would set it: one raking key, a little sky
  float ndl=max(dot(N,uL),0.), hemi=.72+.28*N.y; vec3 H=normalize(uL+V); float sp=pow(max(dot(N,H),0.),38.)*sh;
  float tone=v*(.44*hemi*(.42+.58*ao)+.86*ndl*sh*(.66+.34*ao))+.34*sp; tone=pow(clamp(tone*1.18,0.,1.),.78)+(grain-.5)*.035;
  // --- which way the burin goes: rings round the axis on faces, girdles along it on sides, straight rules on the wings
  float r=length(vP.yz); bool wing=vP.x<-2.5&&abs(vP.z)>.62, face=abs(n.x)>.72;
  float c1=wing?-vP.z:(face?r:vP.x), c2=wing?vP.y:(face?vP.x+vP.y-vP.z:vP.y-vP.z);
  float cov=clamp((1.-tone)*1.12-.10,0.,1.06), h=engrave(c1,cov,uPitch), x2=engrave(c2,clamp((.32-tone)/.32,0.,1.)*.80,uPitch*1.06);
  float ink=max(h,x2); ink=mix(ink,1.,(1.-smoothstep(.045,.085,tone))*.94);
  vec3 wash=uWash[vM]*(1.+(grain-.5)*.05), inkC=uInk;
  vec3 engr=mix(wash,inkC,ink*.965);
  // --- the same surface as a physical material
  vec3 alb=A.rgb*(.90+.2*grain), Np=N;
  if(B.z>0.){ vec3 q=vP*B.z; Np=normalize(N+.55*(vec3(vn(q.xy),vn(q.yz+7.),vn(q.zx+3.))-.5)); }
  rough=clamp(rough+(grain-.5)*.16,.05,.95); float nv=max(dot(Np,V),.02), nl=max(dot(Np,uL),0.);
  vec3 F0=mix(vec3(.04),alb,metal), F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
  float a=rough*rough, a2=a*a, nh=max(dot(Np,H),0.), dd=nh*nh*(a2-1.)+1., D=a2/(3.1416*dd*dd), k=a*.5, G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  vec3 phys=alb*(1.-metal)*(nl*sh*3.0+.60*hemi*ao)+F*(min(D*G,22.)*nl*sh*2.4)+F*env(reflect(-V,Np),rough)*mix(.25+.75*ao,.72+.40*ao,metal);
  phys*=1.+uGlint*.0; phys=phys*.92; phys=clamp((phys*(2.51*phys+.03))/(phys*(2.43*phys+.59)+.14),0.,1.); phys=pow(phys,vec3(1./2.2));
  // --- hybrid: polished metal keeps its reflections, everything painted stays a print; both are inked
  float shine=metal*(1.-smoothstep(.15,.45,rough)); vec3 body=mix(wash*mix(.80,1.04,smoothstep(.1,.8,tone)),mix(phys,wash,.18),max(shine,.30*metal));
  float hink=max(engrave(c1,cov*mix(.92,.50,shine),uPitch),x2*.8); hink=mix(hink,1.,(1.-smoothstep(.03,.07,tone))*.8);
  vec3 hyb=mix(body,mix(inkC,body*.22,shine*.7),hink*mix(.93,.66,shine));
  gColor.rgb=engr*uMode.x+hyb*uMode.y+phys*uMode.z;
  float px=vSize/(vDist*uPx);                               // the part's size on screen decides whether its contour is worth drawing
  gColor.a=smoothstep(2.,15.,px)*mix(.62,1.,smoothstep(8.,40.,px))*(uMode.x+.82*uMode.y);
  vec3 vN2=normalize((viewMatrix*vec4(N,0.)).xyz); gInfo=vec4(vN2.xy,clamp(vDist-uCentre,-60.,60.),vId);
}`;

export const depthVert = /* glsl */`void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position*4.,1.); }`;
export const depthFrag = /* glsl */`precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;

// ------------------------------------------------------------------ the sky, printed like the hall behind the door: white on Prussian blue
export const quadVert = /* glsl */`out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,.9999,1.); }`;

export const skyFrag = /* glsl */`
precision highp float;
layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo;
in vec2 vUv; uniform mat3 uRay; uniform vec2 uTan, uRes; uniform float uFocal, uOpen; uniform vec3 uEdge;
${NOISE}
vec2 oct(vec3 d){ d/=abs(d.x)+abs(d.y)+abs(d.z); return d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.); }
void main(){
  vec2 p=vUv*2.-1.; vec3 d=normalize(uRay*vec3(p*uTan,-1.)); vec2 o=oct(d);
  // emulsion grain lives on the sky, at a constant size on screen, by the same doubling as the engraved lines
  float lod=log2(uFocal/205.), f=fract(lod), k=exp2(floor(lod));
  vec2 g0=textureLod(uNoise,o*k,0.).gb, g1=textureLod(uNoise,o*k*2.+.37,0.).gb; float g=(mix(g0.x,g1.x,f)-.5)/sqrt(f*f+(1.-f)*(1.-f));
  float cl=0.; for(int i=0;i<3;i++){ float q=float(i)*2.3+1.6; cl+=(vn(d.xy*q+40.+q)+vn(d.yz*q+71.)+vn(d.zx*q+13.)-1.5)*(.42-.12*float(i)); }   // summed on three planes, so it has no seam
  vec3 c=vec3(.0902,.0902,.651)*(1.+cl*.10); c*=mix(vec3(1.),vec3(1.06,1.02,.96),smoothstep(-.2,.35,(vn(d.xz*2.1+90.)+vn(d.yx*2.1+7.))*.5-.4));
  c*=1.+g*.12;
  float v=length((vUv-vec2(.46,.54))*vec2(1.05,1.)); c*=1.035-.20*uOpen*smoothstep(.25,.95,v)-.05*smoothstep(.2,.8,v);
  c=mix(c,uEdge,0.);
  gColor=vec4(c,0.); gInfo=vec4(0.,0.,60.,0.);
}`;

// What a traveller sees. Two exact results, applied to every star and to the grid of the chart:
//  lens():  light passing an Ellis wormhole with throat radius b at distance h is turned by 2K(b/h)-pi, K being the complete elliptic integral
//           (from the metric ds2 = -dt2 + dl2 + (l2+b2)dOmega2). K comes from the arithmetic-geometric mean.
//  boost(): special relativity at speed beta: cos(t') = (cos t + beta)/(1 + beta cos t), and light is shifted in frequency by D = gamma(1 + beta cos t).
export const TRAVEL = /* glsl */`
uniform vec4 uGate; uniform vec4 uBoost;            // direction of the throat, its angular radius | direction of travel, beta
float bend(float k){ float a=1., g=sqrt(max(1e-6,1.-k*k)); for(int i=0;i<4;i++){ float m=.5*(a+g); g=sqrt(a*g); a=m; } return 3.14159265/a-3.14159265; }
vec3 lens(vec3 d){ if(uGate.w<.004) return d; float c=dot(d,uGate.xyz); float s=acos(clamp(c,-1.,1.)), tb=uGate.w; if(s>min(1.5,tb*14.)||s<1e-4) return d;
  float t=max(s,tb*1.02); for(int i=0;i<9;i++){ float k=min(.99999,sin(tb)/sin(t)), e=t-bend(k)-s, k2=min(.99999,sin(tb)/sin(t+.0005)), g=(t+.0005-bend(k2)-s-e)/.0005; t=clamp(t-e/max(g,.6),tb*1.0002,1.56); }   // which way to look to see the star
  vec3 p=normalize(d-c*uGate.xyz); return cos(t)*uGate.xyz+sin(t)*p; }
vec3 boost(vec3 d, out float D){ float b=uBoost.w; D=1.; if(b<.002) return d; float c=dot(d,uBoost.xyz), q=1.+b*c; D=q/sqrt(1.-b*b); return normalize(uBoost.xyz*((c+b)/q)+(d-c*uBoost.xyz)/D); }
`;
export const starVert = /* glsl */`
${TRAVEL}
in vec4 aStar; uniform mat4 uSky; uniform float uRef, uDpr, uLim; out float vR, vA; flat out float vHalo; flat out vec3 vTint;
void main(){
  float D; vec3 d=boost(lens(normalize(aStar.xyz)),D); float m=aStar.w/1000.-2.-10.*log(D)/2.302585; m=max(m,uRef-11.6); float lg=log2(D); vTint=lg>0.?mix(vec3(.95,.975,1.),vec3(.66,.82,1.),min(1.,lg*.6)):mix(vec3(.95,.975,1.),vec3(1.,.50,.22),min(1.,-lg*.75)); vec4 c=uSky*vec4(d,1.);
  float r=.25*pow(10.,.119*(uRef-m))*uDpr; float a=min(1.,r/(.62*uDpr)); a*=a; r=max(r,.62*uDpr);
  vHalo=m<6.2?1.:0.; vR=r; vA=min(1.,.25+a)*(1.-smoothstep(uLim-.3,uLim+.4,m))*step(.10,a+.09);
  float s=vHalo>0.?r*8.:r*2.+2.; gl_PointSize=s; gl_Position=vA<.02?vec4(2.,2.,2.,1.):vec4(c.xy,c.w*.9998,c.w);
}`;
export const starFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo;
in float vR, vA; flat in float vHalo; flat in vec3 vTint; uniform vec3 uInk;
void main(){ float s=vHalo>0.?vR*8.:vR*2.+2., d=length(gl_PointCoord-.5)*s; float a=(1.-smoothstep(vR-.7,vR+.7,d))*vA;
  if(vHalo>0.) a=max(a,.17*vA*pow(max(0.,1.-d/(vR*4.)),2.2)); gColor=vec4(vTint,a); gInfo=vec4(0.); }`;

export const lineVert = /* glsl */`
${TRAVEL}
in vec3 aA, aB; in vec3 aK; uniform mat4 uSky; uniform vec2 uRes; uniform float uW; out float vK, vE;
void main(){ float D; vec4 a=uSky*vec4(boost(lens(normalize(aA)),D),1.), b=uSky*vec4(boost(lens(normalize(aB)),D),1.); vK=aK.z;
  if(a.w<.02||b.w<.02){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes), n=vec2(-d.y,d.x); vec4 c=aK.x<.5?a:b; float w=uW*(vK>1.5?1.25:.75)+1.; vE=aK.y*w;
  gl_Position=vec4(c.xy+n*aK.y*w/uRes*2.*c.w,c.w*.9998,c.w); }`;
export const lineFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in float vK, vE; uniform float uW, uA; uniform vec3 uInk;
void main(){ float w=uW*(vK>1.5?1.25:.75), a=1.-smoothstep(w*.5-.5,w*.5+.6,abs(vE)); gColor=vec4(.80,.83,1.,a*uA*(vK>1.5?.62:vK>.5?.30:.17)); gInfo=vec4(0.); }`;

// ------------------------------------------------------------------ the printed sheet, with a window cut in it
export const pageFrag = /* glsl */`
precision highp float; precision highp sampler2D; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo;
in vec2 vUv; uniform sampler2D uPrint, uShadow; uniform vec2 uRes, uC, uGlare; uniform vec4 uPanel; uniform float uS, uInside, uDrop, uLift, uDpr;
uniform vec3 uSun; uniform vec4 uMoon; uniform mat4 uInvVP, uDropVP; uniform vec3 uPlaneN, uPlaneP;
${NOISE}
void main(){
  vec2 px=vec2(vUv.x,1.-vUv.y)*uRes, q=uC+(px-uC)/uS;                      // zooming the sheet about the window's centre
  vec2 a=smoothstep(uPanel.xy-.7,uPanel.xy+.7,q), b=1.-smoothstep(uPanel.zw-.7,uPanel.zw+.7,q); float win=a.x*a.y*b.x*b.y;
  float t=vn(q/uDpr*.9)*.5+vn(q/uDpr*2.3+31.)*.5, cl=vn(q/uDpr*.006+3.);
  vec3 paper=vec3(.941,.914,.847)*(1.+(t-.5)*.045+(cl-.5)*.03);
  vec2 e=min(q-uPanel.xy,uPanel.zw-q); float inset=1.-smoothstep(0.,16.*uDpr,min(e.x,e.y));
  vec4 pr=texture(uPrint,vec2(q.x,uRes.y-q.y)/uRes); pr.a*=mix(1.,uInside,step(.5,win));
  // the craft's shadow, cast on the plane of the sheet
  vec4 n=uInvVP*vec4(vUv*2.-1.,-1.,1.), f=uInvVP*vec4(vUv*2.-1.,1.,1.); vec3 o=n.xyz/n.w, d=normalize(f.xyz/f.w-o);
  float k=dot(uPlaneP-o,uPlaneN)/dot(d,uPlaneN); vec4 s=uDropVP*vec4(o+d*k,1.); vec3 sc=s.xyz*.5+.5; float sh=0.;
  if(all(greaterThan(sc.xy,vec2(.01)))&&all(lessThan(sc.xy,vec2(.99)))){ float R=.0018+.017*uLift; for(int i=0;i<20;i++){ float an=float(i)*2.399963, rr=sqrt((float(i)+.5)/20.); sh+=step(textureLod(uShadow,sc.xy+vec2(cos(an),sin(an))*rr*R,0.).r,min(sc.z,.9985)); } sh/=20.; }
  sh*=uDrop;
  // the Sun, flat and round; the Moon, and the corona that only shows when the Sun is covered
  vec2 sv=(q-uSun.xy)/uSun.z; float sd=length(sv), aa=1.2*uDpr/uSun.z, sunA=1.-smoothstep(1.-aa,1.+aa,sd), md=length(sv-uMoon.xy), moonA=(1.-smoothstep(1.02-aa,1.02+aa,md))*uMoon.z;
  float an=atan(sv.y,sv.x), ray=vn(vec2(an*22.+60.,3.))*.55+vn(vec2(an*57.+190.,9.))*.45, reach=1.10+(.22+.95*ray*ray+.30*pow(abs(cos(an+.5)),3.))*uMoon.w; float cor=uMoon.w*step(1.02,sd)*(1.-smoothstep(reach-.30,reach,sd))*smoothstep(.32,.62,vn(vec2(an*130.+400.,sd*1.6))+.25*uMoon.w-.02);
  // a slow glint across the glass plate
  sunA*=uInside; moonA*=uInside; cor*=uInside;
  float gl=dot(q/uRes-uGlare,normalize(vec2(.8,.6))); float glint=((1.-smoothstep(0.,.10,abs(gl)))*.05+(1.-smoothstep(0.,.03,abs(gl-.16)))*.035)*win*uInside;
  // layers from the bottom up, premultiplied: glass, paper, print, shadow
  vec4 c=vec4(0.); float dark=0.; c=vec4(.012,.045,.12,1.)*dark+c*(1.-dark);
  c=vec4(paper,1.)*(1.-win)+c*win; c=vec4(.941,.914,.847,1.)*cor*.85+c*(1.-cor*.85); c=vec4(.851,.263,.184,1.)*sunA+c*(1.-sunA); c=vec4(.09,.09,.098,1.)*moonA+c*(1.-moonA);
  c=vec4(pr.rgb/max(texture(uPrint,vec2(q.x,uRes.y-q.y)/uRes).a,.001),1.)*pr.a+c*(1.-pr.a); c=vec4(.05,.05,.20,1.)*sh+c*(1.-sh);
  vec3 col=c.rgb/max(c.a,.001); float outA=c.a;
  gColor=vec4(col,outA); gInfo=vec4(0.);
}`;

// ------------------------------------------------------------------ the ink the pen leaves in space
export const inkVert = /* glsl */`
in vec3 aPos, aFlat, aTan, aFlatTan; in vec4 aInk;                          // aInk: side, width, arc length, speed
uniform float uFlat, uPx, uGrow, uCentre; out vec4 vI; out float vPx, vZ;
void main(){ vec3 p=mix(aPos,aFlat,uFlat), t=normalize(mix(aTan,aFlatTan,uFlat)); vec4 v=viewMatrix*vec4(p,1.); vec3 tv=(viewMatrix*vec4(t,0.)).xyz;
  vec3 s=cross(tv,normalize(v.xyz)); float l=length(s); s=l>1e-4?s/l:vec3(1.,0.,0.); float mn=uPx*-v.z; float w=mix(aInk.y,aInk.y*.085,uFlat); w=max(w,mn*.75);
  v.xyz+=s*aInk.x*w; vI=aInk; vPx=w/mn; vZ=-v.z-uCentre; gl_Position=projectionMatrix*v; }`;
export const inkFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in vec4 vI; in float vPx, vZ; uniform vec3 uInk; uniform float uA2C, uFade; uniform vec4 uClip; uniform vec2 uRes; ${NOISE}
void main(){ vec2 wp=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); if(any(lessThan(wp,uClip.xy))||any(greaterThan(wp,uClip.zw))) discard;   // the paper lies over the ink: it only ever shows through the window
  float e=abs(vI.x), rag=(vn(vec2(vI.z*46.,vI.x>0.?3.:71.))-.5)*.34+(vn(vec2(vI.z*13.,vI.x>0.?19.:87.))-.5)*.22;
  float edge=(1.-e+rag*.55-.10)*vPx, a=clamp(edge+.5,0.,1.);
  float dry=vn(vec2(vI.z*5.5,vI.x*7.+9.))*.65+vn(vec2(vI.z*21.,vI.x*16.))*.35; a*=mix(1.,smoothstep(.20,.42,dry+.45*(1.-e)),smoothstep(.45,1.,vI.w)*smoothstep(2.,5.,vPx));
  if(a*uFade<(uA2C>.5?.04:.5)) discard;
  float pool=smoothstep(.45,.92,e)*.5+vn(vec2(vI.z*3.,vI.x*2.))*.5; vec3 c=mix(vec3(.95,.36,.25),vec3(.80,.22,.15),pool);
  gColor=vec4(c,uA2C>.5?a*uFade:0.); gInfo=vec4(0.,0.,clamp(vZ,-60.,60.),0.); }`;

// ------------------------------------------------------------------ glass plates and silver dust
export const plateVert = /* glsl */`
in vec4 aCell; in float aSeed; out vec2 vUv, vC; out float vD, vS; void main(){ vUv=aCell.xy; vC=uv; vS=aSeed; vec4 v=viewMatrix*vec4(position,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`;
export const plateFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in vec2 vUv, vC; in float vD, vS; uniform sampler2D uAtlas; uniform float uFade; ${NOISE}
void main(){ vec2 p=(vC-.5)*vec2(1.,1.25), h=vec2(.5,.625), e=h-abs(p); float edge=min(e.x,e.y); vec2 w=fwidth(p); float px=max(w.x,w.y);
  float notch=(abs(p.x)+abs(p.y))-(h.x+h.y-.085); float emul=smoothstep(0.,px*1.5,min(edge-.022,-notch*.707));
  vec4 t=texture(uAtlas,vUv); float n=vn(vC*vec2(150.,190.)+vS*40.);
  vec3 c=mix(vec3(.93,.95,.97),vec3(.80,.845,.90),emul); float a=mix(.62,.80+n*.07,emul);
  float rim=1.-smoothstep(px*.6,px*2.2+.0035,edge); c=mix(c,vec3(.99,.95,.84),rim); a=mix(a,.95,rim);
  float in2=(1.-smoothstep(0.,px*2.,abs(min(edge-.022,-notch*.707)))); a=max(a,in2*.5); c=mix(c,vec3(.44,.50,.58),in2*.6);
  c=mix(c,t.rgb/max(t.a,.001),t.a); a=max(a,t.a*.95);
  a*=uFade*smoothstep(1.2,3.6,vD); gColor=vec4(c,a); gInfo=vec4(0.); }`;
export const dustVert = /* glsl */`
in vec3 aD; uniform vec3 uCam; uniform float uDpr, uBox, uSize; out float vA; void main(){ vec3 p=mod(aD*uBox-uCam,uBox)-uBox*.5; vec4 v=viewMatrix*vec4(p+uCam,1.); float d=length(p);
  vA=(1.-smoothstep(uBox*.32,uBox*.5,d))*smoothstep(.5,1.6,d); gl_PointSize=clamp(uSize*uDpr/max(-v.z,.2),1.3*uDpr,7.*uDpr); gl_Position=projectionMatrix*v; }`;
export const dustFrag = /* glsl */`
precision mediump float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in float vA; uniform float uFade; void main(){ float d=length(gl_PointCoord-.5); gColor=vec4(.86,.92,1.,(1.-smoothstep(.3,.5,d))*vA*uFade*.55); gInfo=vec4(0.); }`;
export const nameVert = /* glsl */`in vec2 aUv; uniform mat4 uSky; out vec2 vUv; void main(){ vUv=aUv; vec4 c=uSky*vec4(position,1.); gl_Position=c.w<.02?vec4(2.,2.,2.,1.):vec4(c.xy,c.w*.9998,c.w); }`;
export const nameFrag = /* glsl */`precision mediump float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in vec2 vUv; uniform sampler2D uT; uniform float uA; void main(){ vec4 t=texture(uT,vUv); gColor=vec4(t.rgb/max(t.a,.001),t.a*uA); gInfo=vec4(0.); }`;

// ------------------------------------------------------------------ contours
export const inkEdgeFrag = /* glsl */`
precision highp float; out vec4 o; in vec2 vUv; uniform sampler2D uColor, uInfo; uniform vec2 uRes; uniform float uDpr, uDepthK, uVeil; uniform vec3 uInk;
void main(){
  vec2 t=1./uRes; float w=max(1.,.62*uDpr); vec4 c=texture(uColor,vUv);
  vec4 A=texture(uInfo,vUv+t*vec2(-w,-w)*.5), B=texture(uInfo,vUv+t*vec2(w,w)*.5), C=texture(uInfo,vUv+t*vec2(w,-w)*.5), D=texture(uInfo,vUv+t*vec2(-w,w)*.5);
  float s=max(max(texture(uColor,vUv+t*vec2(-w,-w)*.5).a,texture(uColor,vUv+t*vec2(w,w)*.5).a),max(texture(uColor,vUv+t*vec2(w,-w)*.5).a,texture(uColor,vUv+t*vec2(-w,w)*.5).a));
  if(s>.01){
    float n=max(length(A.xy-B.xy),length(C.xy-D.xy)), i=max(abs(A.w-B.w),abs(C.w-D.w)), z=max(abs(A.z-B.z),abs(C.z-D.z));
    float e=max(smoothstep(.45,1.05,n)*.62,smoothstep(.2,1.6,i)*.78); e=max(e,smoothstep(.05,.16,z*uDepthK));
    float W=w*1.7; vec4 E=texture(uInfo,vUv+t*vec2(-W,0.)), F=texture(uInfo,vUv+t*vec2(W,0.)), G=texture(uInfo,vUv+t*vec2(0.,-W)), H=texture(uInfo,vUv+t*vec2(0.,W)), M=texture(uInfo,vUv);
    float big=max(max(E.z,F.z),max(G.z,H.z))-M.z; float rimL=smoothstep(.45,1.1,big*uDepthK)*step(.5,M.w)*max(s,.0);      // a heavier line where the form turns away from the sky
    c.rgb=mix(c.rgb,uInk,clamp(e,0.,1.)*min(1.,s)*.92); c.rgb=mix(c.rgb,vec3(.95,.925,.86),clamp(rimL,0.,1.)*.88);
  }
  c.rgb=mix(c.rgb,vec3(.941,.914,.847),uVeil);
  o=vec4(c.rgb,1.);
}`;

// ------------------------------------------------------------------ the open doorway: a window onto the world of the paintings
export const portalVert = /* glsl */`uniform mat4 uInv; uniform vec3 uCam; out vec3 vL, vC; out float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vL=(uInv*w).xyz; vC=(uInv*vec4(uCam,1.)).xyz; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
export const portalFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in vec3 vL, vC; in float vD; uniform sampler2D uB; uniform float uCentre, uT;
void main(){ vec3 d=vL-vC; float s=vC.x>0.?1.:-1., k=(-s*7.-vC.x)/d.x; vec3 p=vC+d*k; vec2 uv=vec2(-s*p.z/19.+.5,(p.y+1.05)/11.9+.5); vec3 c=texture(uB,clamp(uv,vec2(.004),vec2(.996))).rgb;
  vec2 o=abs(uv-.5)*2.; c=mix(c,vec3(.06,.06,.36),smoothstep(.85,1.05,max(o.x,o.y))); c*=1.22; float rim=smoothstep(1.25,1.70,vL.y>0.?length(vL.yz):abs(vL.z)); c+=vec3(.55,.17,.10)*rim*(.35+.10*sin(uT*1.7)); gColor=vec4(c,0.); gInfo=vec4(0.,0.,clamp(vD-uCentre,-60.,60.),250.); }`;


// ------------------------------------------------------------------ the mouth of the wormhole, as geometers draw it: the exact embedding of its flat slice
// aW: distance along the surface from the throat, angle. Rings are one equal step of real distance apart
export const mouthVert = /* glsl */`in vec2 aW; out vec2 vQ; out float vD; void main(){ vQ=aW; vec4 v=viewMatrix*modelMatrix*vec4(position,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`;
export const mouthFrag = /* glsl */`
precision highp float; layout(location=0) out vec4 gColor; layout(location=1) out vec4 gInfo; in vec2 vQ; in float vD; uniform float uA, uT, uStep, uMax, uDpr;
float ln(float c,float w){ float g=max(fwidth(c),1e-5), a=abs(fract(c+.5)-.5)/g; return (1.-smoothstep(w-.5,w+.6,a))*(1.-smoothstep(.22,.55,g)); }
void main(){ float l=vQ.x/uStep, a=vQ.y*36./6.2831853, w=.62*uDpr; float ring=ln(l,w*(abs(floor(l+.5))<.5?2.4:1.)), ray=ln(a,w*.8);
  float far=1.-smoothstep(uMax*.45,uMax,vQ.x), near=smoothstep(.6,3.,vD), throat=exp(-abs(vQ.x)*.22); vec3 c=mix(vec3(.72,.76,1.),vec3(.94,.91,.85),throat); c=vQ.x<0.?mix(c,vec3(.85,.27,.19),.6):c;
  float pulse=.35*pow(max(0.,cos((l*.18+uT*.35)*6.2831853)),24.); float al=max(ring,ray*.62)*(.62+pulse)+.05*throat; gColor=vec4(c,al*far*near*uA); gInfo=vec4(0.); }`;
