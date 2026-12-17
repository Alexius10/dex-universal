rut:
  push {r2,r3}
  ldr r0,[sp,#16]
  movs r1,#12
  muls r0,r1
  ldr r1,L_moves
  adds r0,r0,r1
  ldrb r0,[r0,#10]
  adr r1,sitios
  mov r2,lr
bus:
  ldr r3,[r1]
  cmp r3,r2
  beq hall
  cmp r3,#0
  beq hall
  adds r1,#16
  b bus
hall:
  ldrb r3,[r1,#12]
  cmp r0,r3
  bhi falso
  ldr r0,[r1,#4]
  b sal
falso:
  ldr r0,[r1,#8]
sal:
  mov r12,r0
  ldrb r0,[r1,#13]
  pop {r2,r3}
  cmp r0,#1
  beq r1s
  mov r0,sb
  bx r12
r1s:
  mov r1,sb
  bx r12
.align 2
L_moves: .word 0x11111111
sitios: .word 0
