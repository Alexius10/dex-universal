#define _GNU_SOURCE
#include <time.h>
#include <sys/time.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <stdlib.h>
static long off(){static long o=-1;if(o<0){char*e=getenv("MAS");o=e?atol(e):0;}return o;}
time_t time(time_t*t){struct timespec s;syscall(SYS_clock_gettime,CLOCK_REALTIME,&s);time_t r=s.tv_sec+off();if(t)*t=r;return r;}
int gettimeofday(struct timeval*v,void*z){struct timespec s;syscall(SYS_clock_gettime,CLOCK_REALTIME,&s);v->tv_sec=s.tv_sec+off();v->tv_usec=s.tv_nsec/1000;return 0;}
int clock_gettime(clockid_t c,struct timespec*s){int r=syscall(SYS_clock_gettime,c,s);if(c==CLOCK_REALTIME)s->tv_sec+=off();return r;}
