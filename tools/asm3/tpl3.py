# C → plantilla para GBA: una línea por función; {f} salto, <s> dirección. uso: tpl_c.py archivo.c [-D…]
import sys,subprocess; from elftools.elf.elffile import ELFFile
def compilar(src,extra=()):
    subprocess.run(['clang','--target=armv4t-none-eabi','-mthumb','-mcpu=arm7tdmi','-mlong-calls','-Os','-ffreestanding','-fno-builtin','-ffunction-sections','-fno-pic','-fno-jump-tables','-mno-unaligned-access','-c',src,'-o','/tmp/_c.o',*extra],check=True)
    e=ELFFile(open('/tmp/_c.o','rb')); st=e.get_section_by_name('.symtab'); r={}
    for s in e.iter_sections():
        if s.name.startswith(('.rodata','.data','.bss')) and s.data_size: raise SystemExit('datos sueltos: '+s.name)
        if not s.name.startswith('.text.'): continue
        b=bytearray(s.data()); R={}; rs=e.get_section_by_name('.rel'+s.name)
        for q in (rs.iter_relocations() if rs else []): 
            n=st.get_symbol(q['r_info_sym']).name; t=q['r_info_type']; add=int.from_bytes(b[q['r_offset']:q['r_offset']+4],'little') if t==2 else 0
            assert t in(2,10),(t,n); R[q['r_offset']]=('{%s}' if t==10 else '<%s>')%(n if t==10 or not add else f'{n}+{add}')
        o=0; out=[]
        while o<len(b):
            if o in R: out.append(R[o]); o+=4
            else: out.append(b[o:o+2].hex()); o+=2
        r[s.name[6:]]=' '.join(out)
    return r
if __name__=='__main__':
    for k,v in compilar(sys.argv[1],sys.argv[2:]).items(): print(f"  {k}: '{v}',")
