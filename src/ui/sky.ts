/**
 * O amanhecer visto do espaço, desenhado ao vivo na placa de vídeo do celular.
 * Uma função do tempo: a mesma cena serve para a abertura, para a versão curta e para o ícone.
 */
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 r;uniform float t,out_,lift;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+7.1;a*=.5;}return v;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec3 stars(vec2 p,float n,float s){vec2 g=p*n,i=floor(g);float k=h1(i+s);if(k<.9)return vec3(0);
 vec2 c=vec2(h1(i+3.1+s),h1(i+8.7+s))*.7+.15;float d=length(fract(g)-c),m=(k-.9)*10.;
 float tw=.72+.28*sin(t*2.6+k*300.);return mix(vec3(.72,.82,1.),vec3(1.,.88,.74),h1(i+5.))*exp(-d*d*(260.-150.*m))*m*m*tw*1.6;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y*.75);
 p*=mix(1.16,1.,ss(0.,4.6,t))*mix(1.,.8,out_);
 p.y-=lift;
 float R=2.35,rise=ss(1.05,3.5,t),glow=ss(.35,3.1,t);rise=rise*rise*(1.4-.4*rise);
 vec2 c=vec2(0.,-R);float d=length(p-c)-R,ang=atan(p.x,p.y+R)*R;
 vec2 s=vec2(0.,mix(-.12,.026,rise)+.012*ss(3.,6.,t));vec2 q=p-s;float l=length(q);
 float air=step(0.,d),edge=ss(-.0035,.0035,d);
 vec3 col=(stars(p+vec2(0.,t*.004),17.,0.)+stars(p*1.1+vec2(t*.003,t*.005),36.,9.)*.55)*ss(0.,.9,t)*(1.-.8*ss(.0,1.,rise)*exp(-l*1.1));
 float milky=fb(vec2(p.x*1.4+p.y*1.1,p.y*1.5-p.x*.8)*2.2);
 col+=vec3(.05,.06,.13)*milky*milky*ss(.2,1.4,t)*(1.-.6*rise);
 // atmosfera: fina e azul no alto, quente perto do sol
 float side=exp(-ang*ang/(.02+1.5*glow*glow));
 float a1=exp(-max(d,0.)*26.),a2=exp(-max(d,0.)*7.),a3=exp(-max(d,0.)*2.6);
 col+=air*glow*side*(vec3(.10,.26,.85)*a1*.9+vec3(.30,.10,.42)*a2*.34*(.3+rise));
 col+=air*rise*(vec3(1.,.34,.12)*a2*.40*exp(-ang*ang*3.4)+vec3(.50,.10,.24)*a3*.20*exp(-ang*ang*1.4));
 // nuvens altas pegando a luz
 float cl=fb(vec2(ang*3.2+t*.03,d*26.-t*.02));float cb=(d-.105)*11.;cl=ss(.47,.82,cl)*exp(-cb*cb);
 col+=air*cl*rise*vec3(1.,.5,.3)*.55*exp(-ang*ang*3.);
 // sol
 float lit=ss(.0,.5,rise),disc=(1.-ss(.026,.052,l))*edge;
 col+=lit*(vec3(1.,.60,.28)*.0125/(l*l*2.6+.0052)+vec3(1.,.36,.16)*.030/(l+.07))*mix(.05,1.,edge);
 col=mix(col,vec3(3.4,2.7,1.9),disc*ss(.0,.2,rise));
 // raios
 float an=atan(q.x,q.y),ry=ns(vec2(an*11.+t*.16,t*.22))*.6+ns(vec2(an*27.-t*.20,3.+t*.15))*.4;ry=ss(.34,.95,ry);
 col+=vec3(1.,.56,.30)*ry*exp(-l*3.1)*rise*.44*ss(-.01,.12,d)*ss(.04,.26,l);
 // planeta: escuro, com a luz correndo na borda e um reflexo no mar
 float in_=1.-edge;vec3 land=vec3(.0016,.0017,.0040);
 land+=glow*side*exp(min(d,0.)*34.)*mix(vec3(.10,.20,.55),vec3(1.,.40,.17),rise)*.30;
 float w=.016+max(-d,0.)*.34,sea=exp(-p.x*p.x/(w*w))*exp(d*4.6)*(.35+1.1*ns(vec2(p.x*22.,d*150.+t*1.3))*ns(vec2(p.x*9.-t*.2,d*64.)));
 land+=sea*rise*vec3(1.,.47,.22)*.8;
 col=mix(col,land,in_);
 // fio de luz no horizonte
 float th=exp(-abs(d)*mix(420.,210.,rise));
 col+=th*exp(-ang*ang/(.0015+1.25*pow(glow,3.)))*glow*mix(vec3(.62,.80,1.),vec3(1.,.74,.48),ss(.15,.8,rise))*1.5;
 // reflexo de lente
 float fl=ss(.10,.45,rise)*(1.-.45*ss(.6,1.,rise));
 col+=fl*exp(-abs(p.y-max(s.y,.003))*130.)*exp(-abs(q.x)*2.1)*vec3(.55,.62,1.)*.62;
 for(int i=0;i<3;i++){float k=float(i),gd=length(p-vec2(.10+k*.115,s.y+.20+k*.19));col+=fl*ss(.05+k*.022,.03+k*.018,gd)*vec3(.36,.24,.5)*.055;}
 col*=1.+out_*out_*3.;col+=out_*out_*vec3(1.,.62,.40)*.34*exp(-l*1.3);
 col*=1.-.34*pow(length((gl_FragCoord.xy/r-.5)*vec2(1.,1.15))*1.25,2.4);
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(.4545*1.08));
 col+=(h1(gl_FragCoord.xy+fract(t)*91.)-.5)*.024;
 gl_FragColor=vec4(col,1.);}`;

export interface Sky { draw(time: number, leaving?: number): void; stop(): void }
/** Sem WebGL devolve null e a abertura usa o céu desenhado em CSS. */
export function createSky(canvas: HTMLCanvasElement, lift = .1): Sky | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!; gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n), r = u('r'), t = u('t'), out = u('out_'), up = u('lift');
  return {
    draw(time, leaving = 0) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(r, canvas.width, canvas.height); gl.uniform1f(t, time); gl.uniform1f(out, leaving); gl.uniform1f(up, lift); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    stop() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
