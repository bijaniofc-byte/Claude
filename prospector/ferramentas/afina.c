#include <math.h>
#include <stdlib.h>
// guarda so os pontos que a interpolacao pelo numero erra mais que eps metros
static void dp(const int*n,const int*la,const int*lo,long a,long b,double eps,double k,unsigned char*keep){
  while(b-a>1){double best=-1;long bi=-1;for(long i=a+1;i<b;i++){double t=(double)(n[i]-n[a])/(n[b]-n[a]);
    double y=(la[i]-la[a]-t*(la[b]-la[a])),x=(lo[i]-lo[a]-t*(lo[b]-lo[a]))*k,d=x*x+y*y;if(d>best){best=d;bi=i;}}
    if(best<=eps*eps)return;keep[bi]=1;
    if(bi-a<b-bi){dp(n,la,lo,a,bi,eps,k,keep);a=bi;}else{dp(n,la,lo,bi,b,eps,k,keep);b=bi;}}}
void run(const int*g,const int*n,const int*la,const int*lo,long N,double eps,unsigned char*keep){
  long s=0;for(long i=1;i<=N;i++)if(i==N||g[i]!=g[s]){keep[s]=keep[i-1]=1;dp(n,la,lo,s,i-1,eps,cos(la[s]*1e-5*M_PI/180),keep);s=i;}}
