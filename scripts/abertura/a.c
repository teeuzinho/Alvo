// Tracador de caminhos: esferas sobre um chao espelhado. a <largura> <altura> <amostras> <cena> quadros...  (cena 0 = abertura, 1..4 = capas)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}V;
#define v(a,b,c) ((V){a,b,c})
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)+1e-12f));}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float rnd(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
#define M 640
#define K 10
typedef struct{int n;float x[M],y[M],z[M],r[M],e[M];V col[M],lum[M];V P,Q;float key,ap,fd,gl;V fog,k1,k2;}F; static F fr[K];
static V LIME={.50f,.86f,.03f},LM={.62f,1.f,.035f};
static void put(F*f,V c,float r,V col,V lum,float e){int i=f->n++;f->x[i]=c.x;f->y[i]=c.y;f->z[i]=c.z;f->r[i]=r;f->e[i]=e;f->col[i]=col;f->lum[i]=lum;}
static void intro(F*f,float t){f->n=0;float b=ss(3.6f,4.4f,t);b*=b;f->fog=v(.010f,.022f,.006f);f->k1=v(1,.98f,.9f);f->k2=v(.35f,1,.5f);f->ap=.06f;f->gl=1;
 float up=ss(.15f,2.05f,t),wave=t-2.12f,fl=expf(-wave*wave/(wave<0?.0025f:.06f));
 put(f,v(0,-1.36f+1.36f*up+.5f*b,0),1.24f*(1+.05f*fl+1.1f*b),LIME,LM,(.55f+.35f*ss(.1f,.7f,t)+.12f*sinf(t*23)*(1-ss(.5f,1.f,t)))*ss(.05f,.4f,t)+1.5f*fl+1.6f*b);
 for(int i=0;i<12;i++){int in=i<5;float a=in?.42f+i*(3.1416f-.84f)/4:.22f+(i-5)*(3.1416f-.44f)/6,R0=in?1.86f:2.46f,r=in?.225f:.155f;V g=v(cosf(a)*R0,sinf(a)*R0,0);
  float s=.62f+.055f*((i*5)%12),k=cl((t-s)/1.25f,0,1),q=1-powf(1-k,4),w=1-q,an=i*2.39996f+w*2.6f,R=(4.5f+2.f*(i%3))*w;
  g=add(g,v(cosf(an)*R*.7f,sinf(an)*R*.8f+w*2.f,(i%2?6.f:-12.f)*w));r*=ss(0,.25f,k);if(g.y<r+.03f)g.y=r+.03f;float e=.45f*(1-k)+.06f*ss(0,.2f,k);
  float pt=t-2.16f-(in?.06f:.16f);float p=expf(-pt*pt/(pt<0?.0025f:.05f));e+=2.6f*p;r*=1+.2f*p;
  if(b>0){g.x*=1+b*2.6f;g.y*=1+b*2.6f;g.z+=b*(7+i%3*2.5f);e*=1+2*b;}
  put(f,g,r<.001f?.001f:r,LIME,LM,e);}
 float o=ss(.1f,2.5f,t),d=4.6f+4.6f*o-.8f*ss(2.4f,3.6f,t)-5.4f*b,a=-.75f*(1-ss(0,2.6f,t));
 f->Q=v(0,.35f-.05f*o+.6f*b,0);f->P=v(sinf(a)*d,.42f+.95f*o+.2f*b,cosf(a)*d);f->key=ss(.5f,1.8f,t);f->fd=0;}
static float hs(int i,int j){unsigned s=i*73856093u^j*19349663u^0x9e3779b9u;s^=s<<13;s^=s>>17;s^=s<<5;s*=2654435761u;s^=s>>15;return (s>>8)*(1.f/16777216.f);}
static void cover(F*f,int m){f->n=0;f->ap=.05f;f->key=.55f;f->gl=1;f->k1=v(1,.96f,.9f);f->k2=v(.6f,.7f,1);
 if(m==1){ // fogos: esferas abrindo no ar
  f->fog=v(.018f,.012f,.05f);V c[4]={v(-.2f,4.7f,-1),v(-2.5f,3.2f,-3),v(2.4f,3.3f,-2.4f),v(1.5f,6.6f,-4)};V L[4]={v(1,.62f,.16f),v(1,.13f,.28f),v(.30f,.42f,1),v(.85f,1,.12f)};float R[4]={2.0f,1.25f,1.15f,1.3f};int N[4]={210,90,80,80};
  for(int k=0;k<4;k++)for(int i=0;i<N[k];i++){float z=1-2*(i+.5f)/N[k],a=i*2.39996f,q=sqrtf(1-z*z),rr=R[k]*(i%3==0?1:i%3==1?.72f:.44f)*(.95f+.1f*hs(i,k));put(f,add(c[k],mul(v(q*cosf(a),z,q*sinf(a)),rr)),(.028f+.040f*rr/R[k])*(k?.8f:1),mul(L[k],.8f),L[k],i%3==0?5.5f:3.2f);}
  f->P=v(0,1.0f,11.5f);f->Q=v(0,2.95f,0);f->fd=12.5f;}
 if(m==2){ // plateia diante de um sol
  f->fog=v(.055f,.008f,.006f);f->k1=v(1,.25f,.12f);f->k2=v(1,.1f,.1f);put(f,v(0,2.35f,-9),2.35f,v(1,.3f,.1f),v(1,.17f,.045f),3.1f);
  for(int r=0;r<14;r++)for(int i=-9;i<=9;i++){float z=4.6f-r*.82f,x=(i+(r&1)*.5f)*.72f+.12f*(hs(r,i+20)-.5f),h=.27f+.05f*hs(i+30,r);if(fabsf(x)>2.4f+(4.6f-z)*.42f)continue;put(f,v(x,h,z),h,hs(r*7,i+11)>.93f?v(.9f,.35f,.2f):v(.16f,.03f,.028f),v(1,.2f,.08f),hs(r*7,i+11)>.965f?1.6f:0);}
  f->P=v(0,1.75f,9.4f);f->Q=v(0,1.9f,0);f->fd=8.2f;f->ap=.10f;}
 if(m==3){ // mar de velas
  f->fog=v(.006f,.012f,.030f);f->k1=v(.35f,.5f,1);f->k2=v(.2f,.4f,1);f->key=.35f;
  for(int i=0;i<260;i++){float z=5.4f-15*powf(hs(i,1),.8f),x=(hs(i,2)-.5f)*(5+(5.4f-z)*.95f),h=.045f+.075f*hs(i,3);put(f,v(x,h+.012f,z),h,v(1,.6f,.25f),v(1,.44f,.10f),2.2f+3.5f*hs(i,6));}
  put(f,v(0,1.15f,-1),.62f,v(1,.7f,.4f),v(1,.50f,.14f),2.7f);for(int i=0;i<9;i++)put(f,v((hs(i,7)-.5f)*5,.35f+2.4f*hs(i,8),-3-4*hs(i,9)),.10f+.09f*hs(i,10),v(1,.6f,.2f),v(1,.46f,.12f),2.4f);
  f->P=v(0,1.05f,8.6f);f->Q=v(0,1.35f,0);f->fd=9.f;f->ap=.13f;}
 if(m==4){ // colinas, lua e fogueira
  f->fog=v(.006f,.030f,.030f);f->k1=v(.6f,1,.9f);f->k2=v(.3f,.9f,1);V g=v(.035f,.16f,.105f);
  put(f,v(-3.6f,-1.6f,-4.5f),4.0f,g,v(0,0,0),0);put(f,v(3.8f,-2.0f,-6),4.9f,mul(g,.8f),v(0,0,0),0);put(f,v(.2f,-3.6f,-12),7.4f,mul(g,.6f),v(0,0,0),0);
  put(f,v(1.25f,5.0f,-9),.95f,v(.9f,1,.95f),v(.80f,1,.90f),2.1f);put(f,v(-.35f,.24f,1.6f),.24f,v(1,.4f,.1f),v(1,.32f,.05f),6.5f);
  for(int i=0;i<11;i++){float a=i*.571f+.3f;put(f,v(-.35f+cosf(a)*1.15f,.17f,1.6f+sinf(a)*.95f),.17f,i%4==1?LIME:v(.75f,.72f,.62f),v(0,0,0),0);}
  for(int i=0;i<60;i++){float x=(hs(i,1)-.5f)*13,y=3+6*hs(i,2);put(f,v(x,y,-16),.02f+.022f*hs(i,3),v(1,1,1),v(.8f,1,.95f),2.8f);}
  f->P=v(0,1.45f,9.2f);f->Q=v(0,1.95f,0);f->fd=7.7f;f->ap=.05f;}
}
static V env(F*f,V d,int fl){float h=expf(-fabsf(d.y)*9);V c=mul(f->fog,h*f->key);
 if(d.y>.02f){float x=d.x/d.y,z=d.z/d.y,s=(1-ss(1.1f,1.5f,fabsf(x)))*(1-ss(.10f,.2f,fabsf(z-.55f)));s+=.5f*(1-ss(.10f,.2f,fabsf(x+2.4f)))*(1-ss(.8f,1.3f,fabsf(z)));c=add(c,mul(f->k1,7*f->key*s));}
 if(fl)return c;float q=dot(d,nrm(v(-.75f,.55f,.6f)));c=add(c,mul(f->k1,4.5f*f->key*ss(.90f,.94f,q)));q=dot(d,nrm(v(.95f,.25f,-.35f)));return add(c,mul(f->k2,5*f->key*ss(.90f,.95f,q)));}
static V sph(unsigned*s){float z=2*rnd(s)-1,a=6.2831853f*rnd(s),r=sqrtf(1-z*z);return v(r*cosf(a),r*sinf(a),z);}
static int hit(F*f,V o,V d,float*T){int h=-1;float t=1e9f;if(d.y<-1e-5f){float q=-o.y/d.y;if(q>1e-3f){t=q;h=9999;}}float q[M];int n=f->n;
 for(int i=0;i<n;i++){float x=f->x[i]-o.x,y=f->y[i]-o.y,z=f->z[i]-o.z,b=x*d.x+y*d.y+z*d.z,c=x*x+y*y+z*z-f->r[i]*f->r[i],D=b*b-c,g=b-sqrtf(D>0?D:0);q[i]=(D>0&&g>1e-3f)?g:1e9f;}
 for(int i=0;i<n;i++)if(q[i]<t){t=q[i];h=i;}*T=t;return h;}
static V trace(F*f,V o,V d,unsigned*s){V th=v(1,1,1),L=v(0,0,0);int fl=0;
 for(int b=0;b<5;b++){float t;int h=hit(f,o,d,&t);if(h<0){V e=env(f,d,fl);if(b==0)e=mul(f->fog,expf(-fabsf(d.y)*(f->key<.5f?5:7))*(.25f+f->key));return add(L,had(th,e));}
  V p=add(o,mul(d,t));
  if(h==9999){fl=1;float c=1+d.y,F0=cl((.05f+.95f*c*c*c*c*c)*1.25f,0,1),fade=expf(-t*.03f),w=.012f*sinf(p.x*2.3f+1.7f*sinf(p.z*1.1f))+.012f*sinf(p.z*3.1f+p.x*.7f);
   if(rnd(s)<.55f){th=mul(th,F0/.55f*fade);V n=nrm(v(w,1,w*.7f));d=nrm(add(sub(d,mul(n,2*dot(d,n))),mul(sph(s),.045f)));if(d.y<.001f)d.y=.001f;}
   else{th=mul(th,.014f/.45f*fade);d=nrm(add(v(0,1,0),sph(s)));}
   o=add(p,v(0,.002f,0));continue;}
  fl=0;V n=mul(sub(p,v(f->x[h],f->y[h],f->z[h])),1/f->r[h]);float cs=-dot(n,d),e=f->e[h];
  L=add(L,had(th,mul(f->lum[h],e*(.45f+.75f*cs))));L=add(L,mul(th,.10f*e*e*cs*cs*(e>2.8f?.35f:1)));
  float c=1-cs,Fr=.045f+.955f*c*c*c*c*c;
  if(rnd(s)<Fr){d=nrm(add(sub(d,mul(n,2*dot(d,n))),mul(sph(s),.012f)));if(dot(d,n)<=0)return L;}
  else{th=had(th,f->col[h]);d=nrm(add(n,sph(s)));if(b>2&&th.x+th.y+th.z<.06f)return L;}
  o=add(p,mul(n,.002f));}
 return L;}
int main(int c,char**a){int W=atoi(a[1]),H=atoi(a[2]),S=atoi(a[3]),m=atoi(a[4]);float*I=malloc(W*H*12);
 for(int q=5;q<c;q++){int n=atoi(a[q]);for(int k=0;k<K;k++)m?cover(&fr[k],m):intro(&fr[k],(n+.5f*(k+.5f)/K)/24.f);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){unsigned s=(y*W+x+n*7919)*2654435761u+99991u;if(!s)s=1;rnd(&s);rnd(&s);V C=v(0,0,0);
  for(int i=0;i<S;i++){F*f=&fr[i%K];V w=nrm(sub(f->Q,f->P)),r=nrm(cross(w,v(0,1,0))),u=cross(r,w);float ty=m?.42f:.62f,tx=ty*W/H,fd=f->fd?f->fd:sqrtf(dot(f->P,f->P))-.7f;if(fd<2)fd=2;
   float X=((x+rnd(&s))/W*2-1)*tx,Y=(1-(y+rnd(&s))/H*2)*ty;V d=add(w,add(mul(r,X),mul(u,Y))),P;float A=6.2831853f*rnd(&s),R=f->ap*sqrtf(rnd(&s));
   P=add(f->P,add(mul(r,R*cosf(A)),mul(u,R*sinf(A))));d=nrm(sub(add(f->P,mul(d,fd)),P));V l=trace(f,P,d,&s);float g=fmaxf(l.x,fmaxf(l.y,l.z));if(g>9)l=mul(l,9/g);C=add(C,l);}
  I[(y*W+x)*3]=C.x/S;I[(y*W+x)*3+1]=C.y/S;I[(y*W+x)*3+2]=C.z/S;}
 char nm[64];sprintf(nm,"raw/%d-%03d.f",m,n);FILE*o=fopen(nm,"wb");fwrite(I,4,W*H*3,o);fclose(o);}}
