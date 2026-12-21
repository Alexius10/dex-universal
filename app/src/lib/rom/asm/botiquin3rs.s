@ v1.37: Botiquín en Rubí/Zafiro: HealPlayerParty (special 0) y DisplayItemMessageOnField(taskId, texto, CleanUpItemMenuMessage, 1).
@ Mismos 4 literales que la versión de Rojo Fuego: curar, texto, vuelta al menú, mostrar mensaje.
bot:
  push {r4, lr}
  lsls r0, r0, #24
  lsrs r4, r0, #24
  ldr r3, L_HEAL
  bl call_r3
  adds r0, r4, #0
  ldr r1, L_MSG
  ldr r2, L_CB
  movs r3, #1
  ldr r4, L_DISP
  bl call_r4
  pop {r4}
  pop {r0}
  bx r0
call_r3:
  bx r3
call_r4:
  bx r4
  .align 2
L_HEAL: .word 0
L_MSG: .word 0
L_CB: .word 0
L_DISP: .word 0
