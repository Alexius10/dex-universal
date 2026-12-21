@ v1.37: Rubí/Zafiro: igual que nivel3.s salvo «directo», que repite el principio de su GetMonData
@ (push {lr}; adds r3,r0,#0; adds r0,r1,#0; subs r0,#0x37) y sigue en GetMonData+8.
nuevo:
  cmp r1,#0x38
  bne directo
  push {r0,r1}
  mov r0,lr
  adr r1,sitios
s_l:
  ldr r3,[r1]
  cmp r3,#0
  beq s_no
  cmp r3,r0
  beq s_si
  adds r1,#4
  b s_l
s_no:
  pop {r0,r1}
directo:
  push {lr}
  adds r3,r0,#0
  adds r0,r1,#0
  ldr r1,L_orig
  mov r12,r1
  adds r1,r0,#0
  subs r0,#0x37
  bx r12
s_si:
  pop {r0,r1}
  push {r4,r5,lr}
  bl directo
  adds r5,r0,#0
  bl tope
  cmp r5,r0
  blo fin
  movs r5,#100
fin:
  adds r0,r5,#0
  pop {r4,r5}
  pop {r1}
  bx r1
tope:
  push {r4,r5,r6,r7,lr}
  movs r7,#0
  movs r5,#0
b_l:
  ldr r0,L_badge
  adds r0,r0,r5
  ldr r3,L_flagget
  bl call3
  cmp r0,#0
  beq b_n
  adds r7,#1
b_n:
  adds r5,#1
  cmp r5,#8
  blo b_l
  adr r4,tabla
  ldrb r6,[r4,#6]
t_l:
  ldrh r0,[r4]
  ldr r1,L_ffff
  cmp r0,r1
  beq t_f
  ldrb r1,[r4,#7]
  cmp r1,#1
  bne t_ent
  cmp r7,r0
  blo t_sig
  b t_hecho
t_ent:
  movs r5,#0
t_k:
  lsls r1,r5,#1
  ldrh r0,[r4,r1]
  cmp r0,#0
  beq t_n
  ldr r1,L_500
  adds r0,r0,r1
  ldr r3,L_flagget
  bl call3
  cmp r0,#0
  bne t_hecho
t_n:
  adds r5,#1
  cmp r5,#3
  blo t_k
  b t_sig
t_hecho:
  ldrb r6,[r4,#14]
t_sig:
  adds r4,#8
  b t_l
t_f:
  adds r0,r6,#0
  pop {r4,r5,r6,r7}
  pop {r1}
  bx r1
call3:
  bx r3
.align 2
L_orig: .word 0x11111111
L_flagget: .word 0x22222222
L_badge: .word 0x820
L_500: .word 0x500
L_ffff: .word 0xffff
sitios: .word 0,0,0,0,0,0,0,0
tabla: .word 0
