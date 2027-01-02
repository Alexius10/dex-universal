// gbarun rom [cmds...]: carga un estado (load f), pulsa teclas (a b start select up down left right l r [*n]),
// espera (wN), guarda captura (shot f.ppm), guarda estado (save f), lee memoria (peek hexaddr n),
// carga una partida .sav y reinicia (sav f), saca la partida (savout f)
#include <mgba/flags.h> // las mismas opciones que la biblioteca: sin esto, parte de las funciones quedan corridas
#include <mgba/core/core.h>
#include <mgba/core/config.h>
#include <mgba/core/serialize.h>
#include <mgba/gba/interface.h>
#include <mgba-util/vfs.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static struct mCore* core; static color_t* buf; static unsigned W, H;
static void frames(int n, uint32_t keys){ core->setKeys(core, keys); for(int i=0;i<n;i++) core->runFrame(core); }
static int keybit1(const char* k){
  const char* n[]={"a","b","select","start","right","left","up","down","r","l"};
  for(int i=0;i<10;i++) if(!strcmp(k,n[i])) return 1<<i; return -1; }
static int keybit(const char* k){ char t[32]; strncpy(t,k,31); t[31]=0; int r=0; for(char* p=strtok(t,"+"); p; p=strtok(0,"+")){ int b=keybit1(p); if(b<0) return -1; r|=b; } return r; }
int main(int argc, char** argv){
  core = mCoreFind(argv[1]); if(!core){fprintf(stderr,"no core\n");return 1;}
  core->init(core); mCoreInitConfig(core, NULL);
  core->desiredVideoDimensions(core,&W,&H); buf=malloc(W*H*sizeof(color_t)); core->setVideoBuffer(core,buf,W);
  if(!mCoreLoadFile(core, argv[1])){fprintf(stderr,"no rom\n");return 1;}
  core->reset(core);
  for(int i=2;i<argc;i++){
    char* c=argv[i];
    if(!strcmp(c,"load")){ size_t n=core->stateSize(core); void* m=malloc(n); FILE* f=fopen(argv[++i],"rb"); size_t r=fread(m,1,n,f); fclose(f); if(r!=n||!core->loadState(core,m)) fprintf(stderr,"load failed\n"); free(m); }
    else if(!strcmp(c,"save")){ size_t n=core->stateSize(core); void* m=malloc(n); core->saveState(core,m); FILE* f=fopen(argv[++i],"wb"); fwrite(m,1,n,f); fclose(f); free(m); }
    else if(!strcmp(c,"shot")){ FILE* f=fopen(argv[++i],"wb"); fprintf(f,"P6 %u %u 255\n",W,H);
      for(unsigned p=0;p<W*H;p++){ uint32_t v=buf[p]; unsigned char rgb[3]={v&0xff,(v>>8)&0xff,(v>>16)&0xff}; fwrite(rgb,1,3,f);} fclose(f); }
    else if(!strcmp(c,"peek")){ uint32_t a=strtoul(argv[++i],0,16); int n=atoi(argv[++i]); printf("%08x:",a); for(int k=0;k<n;k++) printf(" %02x", core->busRead8(core,a+k)); printf("\n"); }
    else if(!strcmp(c,"poke")){ uint32_t a=strtoul(argv[++i],0,16); uint32_t v=strtoul(argv[++i],0,16); core->busWrite8(core,a,v&0xff); }
    else if(!strcmp(c,"poke16")){ uint32_t a=strtoul(argv[++i],0,16); uint32_t v=strtoul(argv[++i],0,16); core->busWrite8(core,a,v&0xff); core->busWrite8(core,a+1,(v>>8)&0xff); }
    else if(!strcmp(c,"peek32")){ uint32_t a=strtoul(argv[++i],0,16); uint32_t v=0; for(int k=0;k<4;k++) v|=core->busRead8(core,a+k)<<(8*k); printf("%08x: %08x\n",a,v); }
    else if(!strcmp(c,"dump")){ uint32_t a=strtoul(argv[++i],0,16); int n=atoi(argv[++i]); FILE* f=fopen(argv[++i],"wb"); for(int k=0;k<n;k++){ unsigned char b=core->busRead8(core,a+k); fwrite(&b,1,1,f);} fclose(f); }
    else if(!strcmp(c,"sav")){ FILE* f=fopen(argv[++i],"rb"); fseek(f,0,SEEK_END); long n=ftell(f); rewind(f); void* m=malloc(n); fread(m,1,n,f); fclose(f); if(!core->savedataRestore(core,m,n,true)) fprintf(stderr,"sav failed\n"); free(m); core->reset(core); }
    else if(!strcmp(c,"savout")){ void* m=0; size_t n=core->savedataClone(core,&m); FILE* f=fopen(argv[++i],"wb"); fwrite(m,1,n,f); fclose(f); printf("sav %zu\n",n); }
    else if(!strcmp(c,"reset")){ core->reset(core); }
    else if(c[0]=='w'){ frames(atoi(c+1),0); }
    else if(strchr(c,':')){ char k[16]; char* d=strchr(c,':'); size_t l=d-c; memcpy(k,c,l); k[l]=0; int b=keybit(k); frames(atoi(d+1), b<0?0:b); frames(2,0); }
    else { char k[16]; int n=1; char* st=strchr(c,'*'); if(st){ n=atoi(st+1); size_t l=st-c; memcpy(k,c,l); k[l]=0;} else strcpy(k,c);
      int b=keybit(k); if(b<0){fprintf(stderr,"? %s\n",c);continue;}
      for(int r=0;r<n;r++){ frames(6,b); frames(18,0);} }
  }
  return 0; }
