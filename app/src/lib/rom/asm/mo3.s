conoce:
  push {r4,r5,lr}
  adds r5,r1,#0
  ldr r3,L_mkm
  bl call3
  cmp r0,#0
  bne c_si
  adr r4,tabla
  movs r2,#0
c_l:
  lsls r3,r2,#1
  ldrh r3,[r4,r3]
  cmp r3,r5
  beq c_h
  adds r2,#1
  cmp r2,#8
  blo c_l
  b c_no
c_h:
  ldr r0,L_hm
  adds r0,r0,r2
  movs r1,#1
  ldr r3,L_chk
  bl call3
  cmp r0,#0
  beq c_no
c_si:
  movs r0,#1
  b c_f
c_no:
  movs r0,#0
c_f:
  pop {r4,r5}
  pop {r1}
  bx r1
call3:
  bx r3
  mov r8,r8
manejador:
  push {r4,r5,r6,r7,lr}
  ldr r3,L_rh
  bl call3
  lsls r0,r0,#16
  lsrs r7,r0,#16
  ldr r1,L_res
  movs r0,#6
  strh r0,[r1]
  movs r6,#0
m_l:
  movs r0,#100
  muls r0,r6
  ldr r1,L_party
  adds r4,r0,r1
  adds r0,r4,#0
  movs r1,#0xb
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  lsls r0,r0,#16
  lsrs r5,r0,#16
  beq m_f
  adds r0,r4,#0
  movs r1,#0x2d
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  cmp r0,#0
  bne m_s
  adds r0,r4,#0
  adds r1,r7,#0
  bl conoce
  cmp r0,#0
  beq m_s
  ldr r0,L_res
  strh r6,[r0]
  ldr r0,L_8004
  strh r5,[r0]
  b m_f
m_s:
  adds r6,#1
  cmp r6,#6
  blo m_l
m_f:
  movs r0,#0
  pop {r4,r5,r6,r7}
  pop {r1}
  bx r1
surf:
  push {r4,r5,lr}
  movs r0,#8
  ldr r3,L_tpa
  bl call3
  lsls r0,r0,#24
  cmp r0,#0
  bne s_no
  movs r5,#0
s_l:
  movs r0,#100
  muls r0,r5
  ldr r1,L_party
  adds r4,r0,r1
  adds r0,r4,#0
  movs r1,#0xb
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  cmp r0,#0
  beq s_no
  adds r0,r4,#0
  movs r1,#0x39
  bl conoce
  cmp r0,#0
  bne s_f
  adds r5,#1
  cmp r5,#6
  blo s_l
s_no:
  movs r0,#0
s_f:
  pop {r4,r5}
  pop {r1}
  bx r1
.align 2
tabla:
  .short 15,19,57,70,148,249,127,291
L_hm: .word 0x153
L_mkm: .word 0x11111111
L_chk: .word 0x22222222
L_rh: .word 0x33333333
L_gmd: .word 0x44444444
L_res: .word 0x55555555
L_8004: .word 0x66666666
L_party: .word 0x77777777
L_tpa: .word 0x88888888
