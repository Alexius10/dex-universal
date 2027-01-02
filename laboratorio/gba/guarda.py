import sys,subprocess
n,ent,sal=sys.argv[1:4]; ROM={'e':'em/ind-pes.gba','r':'rs/rubi.gba','z':'rs/zafiro.gba'}[n]; ex=sys.argv[4].split() if len(sys.argv)>4 else []
G='start w40 down*4 a w120 a w200 a w500 a w300 b*4 w60'; G2='start w40 a w120 a w200 a w500 a w300 b*4 w60' # el menú recuerda el sitio
print(subprocess.run(['./run.sh','/home/claude/roms/'+ROM,'load',ent,*ex,*G.split(),'shot',sal+'.ppm',*G2.split(),'savout',sal+'.sav','save',sal+'.st'],capture_output=True,text=True).stdout)
