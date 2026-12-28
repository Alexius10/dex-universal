import ndspy.rom, sys
rom = ndspy.rom.NintendoDSRom.fromFile(sys.argv[1])
print(rom.name, rom.idCode, 'files', len(rom.files))
fs = rom.filenames
for p in ['a/0/0/2','a/0/0/3','a/0/1/6','a/0/1/8','a/0/1/9','a/0/2/1','a/0/1/7','a/0/2/4']:
    try:
        i = fs.idOf(p); d = rom.files[i]; print(p, i, len(d), d[:4])
    except Exception as e: print(p, 'ERR', e)
