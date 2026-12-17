dobles:
  push {r4,r5,r6,lr}
  adds r6,r0,#0
  ldrb r0,[r6,#0x18]
  cmp r0,#0
  beq fin
  movs r5,#0
  ldr r4,L_party
bucle:
  adds r0,r4,#0
  movs r1,#0xb
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  cmp r0,#0
  beq cuenta
  adds r0,r4,#0
  movs r1,#0x2d
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  cmp r0,#0
  bne sig
  adds r0,r4,#0
  movs r1,#0x39
  movs r2,#0
  ldr r3,L_gmd
  bl call3
  cmp r0,#0
  beq sig
  adds r5,#1
sig:
  adds r4,#100
  ldr r0,L_party
  adds r0,#255
  adds r0,#255
  adds r0,#90
  cmp r4,r0
  blo bucle
cuenta:
  cmp r5,#2
  blo fin
  ldr r1,L_flags
  ldr r0,[r1]
  movs r2,#1
  orrs r0,r2
  str r0,[r1]
fin:
  adds r1,r6,#0
  adds r1,#0x20
  pop {r4,r5,r6}
  pop {r2}
  bx r2
call3:
  bx r3
.align 2
L_party: .word 0x11111111
L_gmd: .word 0x22222222
L_flags: .word 0x33333333
