uso:
  push {r4,lr}
  lsls r4,r0,#24
  lsrs r4,r4,#24
  ldr r1,L_var
  ldr r0,L_cb
  str r0,[r1]
  adds r0,r4,#0
  ldr r3,L_setup
  bl call3
  pop {r4}
  pop {r0}
  bx r0
call3:
  bx r3
cb:
  push {r4,lr}
  adds r4,r0,#0
  ldr r0,L_script
  ldr r3,L_ss
  bl call3
  adds r0,r4,#0
  ldr r3,L_destroy
  bl call3
  pop {r4}
  pop {r0}
  bx r0
.align 2
L_var: .word 0x11111111
L_cb: .word 0x22222222
L_setup: .word 0x33333333
L_script: .word 0x44444444
L_ss: .word 0x55555555
L_destroy: .word 0x66666666
