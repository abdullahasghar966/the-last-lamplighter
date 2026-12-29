// The picture: multisampled scene, soft contact shading, light bloom, film colour, then a sharp upscale to the screen.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (uniforms, fs) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms, vertexShader: VS, fragmentShader: 'in vec2 u;layout(location=0) out highp vec4 o;\n' + fs });
const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export function buildPicture(renderer, scene, camera, modest) {
  const v2 = () => ({ value: new THREE.Vector2() }), t = () => ({ value: null }), q = new FullScreenQuad(), P = { aoOn: { value: 1 }, dof: { value: 0 }, foc: { value: 3 }, sun: { value: new THREE.Vector3() }, tint: { value: new THREE.Color() }, low: { value: 0 }, bloom: { value: 0.2 }, sharp: { value: 0.75 } };
  let main = null, samples = -1; const ao = half({ format: THREE.RGFormat }), ao2 = half({ format: THREE.RGFormat }), ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), LV = 5, dn = Array.from({ length: LV }, () => half()), up = Array.from({ length: LV - 1 }, () => half());
  const D = { dT: t(), inv: { value: new THREE.Matrix4() }, prj: { value: new THREE.Matrix4() }, px: v2(), ap: v2(), asp: { value: 1 }, nf: v2() };
  const aoM = mat(D, `uniform highp sampler2D dT;uniform mat4 inv,prj;uniform vec2 px;uniform float asp;
    vec3 P(vec2 q){vec4 c=inv*vec4(vec3(q,texture(dT,q).r)*2.-1.,1.);return c.xyz/c.w;}
    void main(){float d=texture(dT,u).r;if(d>.99999){o=vec4(1.,1000.,0.,1.);return;}vec3 p=P(u);float z=-p.z;vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float R=min(.95,.1+z*.055),rs=min(R*prj[1][1]*.5/z,.12),a,s=0.;ivec2 g=ivec2(gl_FragCoord.xy)&3;a=float(((g.x^g.y)&1)*8+(g.x&1)*4+(((g.x^g.y)>>1)&1)*2+(g.x>>1))*.3927;
      for(int i=0;i<12;i++){float k=(float(i)+.6)/12.;a+=2.4;vec3 q=P(u+vec2(cos(a)/asp,sin(a))*rs*k)-p;float L=dot(q,q);s+=max(0.,dot(q,n)-.006*z-.12*sqrt(L)-.003)/(L+.003)*smoothstep(R*R*1.7,R*R*.2,L);}
      o=vec4(mix(max(.32,1.-s*R*.26),1.,smoothstep(45.,110.,z)),z,0.,1.);}`);
  const blM = mat({ t: { value: null }, d: v2() }, `uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture(t,u).rg;float s=c.r*.2,w=.2;for(int i=1;i<5;i++){float g=.2-.034*float(i);for(int j=-1;j<2;j+=2){vec2 a=texture(t,u+d*float(i*j)).rg;float k=g/(1.+60.*abs(a.g-c.g)/max(c.g,.3));s+=a.r*k;w+=k;}}o=vec4(s/w,c.g,0.,1.);}`);
  const dnM = mat({ t: t(), px: v2(), first: { value: 0 } }, `uniform sampler2D t;uniform vec2 px;uniform float first;vec3 S(vec2 d){vec3 c=min(texture(t,u+d*px).rgb,vec3(30.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-1.05)/max(l,1e-3)/(1.+l*.12);}return c;}
    void main(){vec3 c=S(vec2(0.))*4.+S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.));o=vec4(c/8.,1.);}`);
  const upM = mat({ t: t(), a: t(), px: v2() }, `uniform sampler2D t,a;uniform vec2 px;void main(){vec3 c=texture(t,u+px*vec2(-1.,-1.)).rgb+texture(t,u+px*vec2(1.,-1.)).rgb+texture(t,u+px*vec2(-1.,1.)).rgb+texture(t,u+px).rgb+2.*(texture(t,u+px*vec2(-1.5,0.)).rgb+texture(t,u+px*vec2(1.5,0.)).rgb+texture(t,u+px*vec2(0.,1.5)).rgb+texture(t,u+px*vec2(0.,-1.5)).rgb);o=vec4(texture(a,u).rgb*.55+c/12.,1.);}`);
  const mixM = mat({ ...P, cT: t(), aT: t(), bT: t(), dT: D.dT, nf: D.nf, ap: D.ap, asp: D.asp, toneMappingExposure: { value: 1 } }, `uniform sampler2D cT,aT,bT;uniform highp sampler2D dT;uniform vec2 ap,nf;uniform float asp,dof,foc,low,bloom,aoOn;uniform vec3 sun,tint;
    #include <tonemapping_pars_fragment>
    float Z(vec2 q){float d=texture(dT,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec3 c=texture(cT,u).rgb;float z=Z(u),k=1.;
      if(aoOn>.5&&z<110.){float w=.001,s=0.;vec2 cn=(floor(u/ap+.5))*ap;for(int i=0;i<4;i++){vec2 a=texture(aT,cn+(vec2(float(i&1),float(i>>1))-.5)*ap*2.).rg;float g=1./(.03+abs(a.g-z)/max(z,.3));s+=a.r*g;w+=g;}k=s/w;}
      if(dof>.01){float co=clamp((z-foc*1.5)/z*1.4,0.,1.)*dof;if(co>.04){vec3 t=c;float n=1.;for(int i=0;i<14;i++){float r=sqrt((float(i)+.5)/14.),a=float(i)*2.4;vec2 q=u+vec2(cos(a)/asp,sin(a))*r*.0058*co;float g=smoothstep(foc*1.15,foc*1.6,Z(q));t+=texture(cT,q).rgb*g;n+=g;}c=t/n;}}
      c*=mix(vec3(1.),vec3(.98,.96,1.)*k,1.-clamp(L(c)*.12,0.,.45));vec3 b=texture(bT,u).rgb;c+=b*bloom;
      if(sun.z>.01){vec2 s=(sun.xy-u)/10.*.7,p=u;float g=0.;for(int i=0;i<10;i++){p+=s;g+=min(1.5,L(texture(bT,p).rgb)*.5)*(1.-float(i)/10.);}c+=tint*g*.1*sun.z*.5;}
      c=sRGBTransferOETF(vec4(AgXToneMapping(max(c,vec3(0.))),1.)).rgb;float l=L(c);c=mix(vec3(l),c,1.22);c=mix(c,c*c*(3.-2.*c),.6);c+=mix(vec3(-.006,.004,.016),vec3(.012,.005,-.01),smoothstep(.1,.75,l))*(1.-l);vec2 v=u-.5;c*=1.-dot(v,v)*.4;c=mix(c,vec3(L(c))*vec3(1.1,.7,.7),low*.55*smoothstep(.1,.6,dot(v,v)*2.2));
      c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;o=vec4(c,1.);}`);
  // edge-aware smoothing of what multisampling misses, five-tap Catmull-Rom scaling and contrast-adaptive sharpening
  const endM = mat({ t: { value: ldr.texture }, sz: v2(), sharp: P.sharp }, `uniform sampler2D t;uniform vec2 sz;uniform float sharp;float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec2 i=1./sz,p=u*sz,c0=floor(p-.5)+.5,f=p-c0,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,b=(c0+w2/w)*i,a=(c0-1.)*i,d=(c0+2.)*i;
      vec4 s=vec4(texture(t,b).rgb,1.)*(w.x*w.y);s+=vec4(texture(t,vec2(b.x,a.y)).rgb,1.)*(w.x*w0.y);s+=vec4(texture(t,vec2(a.x,b.y)).rgb,1.)*(w0.x*w.y);s+=vec4(texture(t,vec2(d.x,b.y)).rgb,1.)*(w3.x*w.y);s+=vec4(texture(t,vec2(b.x,d.y)).rgb,1.)*(w.x*w3.y);vec3 m=s.rgb/s.a;
      vec3 n=texture(t,u+vec2(0.,i.y)).rgb,e=texture(t,u+vec2(i.x,0.)).rgb,q=texture(t,u-vec2(0.,i.y)).rgb,r=texture(t,u-vec2(i.x,0.)).rgb,mn=min(m,min(min(n,q),min(e,r))),mx=max(m,max(max(n,q),max(e,r)));
      float A=sqrt(clamp(min(L(mn),1.-L(mx))/max(L(mx),.004),0.,1.)),k=-A*sharp*.16;m=(m+(n+q+e+r)*k)/(1.+4.*k);o=vec4(clamp(m,mn-.02,mx+.02),1.);}`);
  const draw = (m, rt) => { q.material = m; renderer.setRenderTarget(rt); q.render(renderer); };
  let W = 0, H = 0;
  const S = { ...P, warm() { for (const [m, r] of [[aoM, ao], [blM, ao2], [dnM, dn[0]], [upM, up[0]], [mixM, ldr], [endM, null]]) { q.material = m; renderer.setRenderTarget(r); renderer.compile(q._mesh, camera); } renderer.setRenderTarget(null); }, sceneOnly: false, get target() { return main; }, info: () => [W, H, samples], setSize(w, h, ratio, n) {
    W = Math.round(w * ratio); H = Math.round(h * ratio); if (n !== samples) { main?.depthTexture.dispose(); main?.dispose(); samples = n; main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: n, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); } else main.setSize(W, H);
    ldr.setSize(W, H); ao.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); ao2.setSize(ao.width, ao.height); let a = W, b = H; for (let i = 0; i < LV; i++) { a = Math.max(2, Math.ceil(a / (i ? 2 : 4))); b = Math.max(2, Math.ceil(b / (i ? 2 : 4))); dn[i].setSize(a, b); if (i < LV - 1) up[i].setSize(a, b); }
    D.px.value.set(1 / W, 1 / H); D.ap.value.set(1 / ao.width, 1 / ao.height); D.asp.value = W / H; endM.uniforms.sz.value.set(W, H);
  }, render() {
    renderer.setRenderTarget(main); renderer.render(scene, camera); const sh = renderer.shadowMap.needsUpdate; D.dT.value = main.depthTexture; D.inv.value.copy(camera.projectionMatrixInverse); D.prj.value.copy(camera.projectionMatrix); D.nf.value.set(camera.near, camera.far);
    if (P.aoOn.value) { draw(aoM, ao); blM.uniforms.t.value = ao.texture; blM.uniforms.d.value.set(1 / ao.width, 0); draw(blM, ao2); blM.uniforms.t.value = ao2.texture; blM.uniforms.d.value.set(0, 1 / ao.height); draw(blM, ao); } let src = main; dn.forEach((d, i) => { dnM.uniforms.t.value = src.texture; dnM.uniforms.first.value = i ? 0 : 1; dnM.uniforms.px.value.set(1 / src.width, 1 / src.height); draw(dnM, d); src = d; });
    for (let i = LV - 2; i >= 0; i--) { upM.uniforms.t.value = src.texture; upM.uniforms.a.value = dn[i].texture; upM.uniforms.px.value.set(1 / src.width, 1 / src.height); draw(upM, up[i]); src = up[i]; }
    const m = mixM.uniforms; m.cT.value = main.texture; m.aT.value = ao.texture; m.bT.value = up[0].texture; m.toneMappingExposure.value = renderer.toneMappingExposure; draw(mixM, ldr); draw(endM, null); renderer.shadowMap.needsUpdate = sh;
  } };
  return S;
}
