mov r0,sp
adds r0,#0
adds r0,#0x64
mov r2,r0
mov r0,sp
push {r4,r5,r6,r7}
adds r4,r0,#0
adds r6,r2,#0
ldr r3,L_tope
bl call3
adds r5,r0,#0
cmp r5,#100
bhs fin
adds r0,r4,#0
movs r1,#11
movs r2,#0
ldr r3,L_leer
bl call3
movs r1,#28
muls r0,r1,r0
ldr r1,L_base
ldrb r0,[r1,r0]
movs r1,#101
lsls r1,r1,#2
muls r0,r1,r0
ldr r1,L_exp
adds r0,r0,r1
lsls r1,r5,#2
ldr r7,[r0,r1]
ldr r0,[r6]
cmp r0,r7
bls fin
adds r0,r4,#0
movs r1,#25
movs r2,#0
ldr r3,L_leer
bl call3
cmp r0,r7
bhs k
adds r0,r7,#0
k:
str r0,[r6]
fin:
adds r0,r4,#0
movs r1,#25
adds r2,r6,#0
ldr r3,L_poner
bl call3
pop {r4,r5,r6,r7}
ldr r3,L_volver
bx r3
call3:
bx r3
.align 2
L_tope: .word 0x11111111
L_leer: .word 0
L_base: .word 0
L_exp: .word 0
L_poner: .word 0
L_volver: .word 0
