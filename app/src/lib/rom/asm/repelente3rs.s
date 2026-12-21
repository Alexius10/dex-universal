@ v1.37: Repelente infinito en Rubí/Zafiro. Sustituye a ItemUseOutOfBattle_Repel (r0 = taskId).
@ Si VAR_REPEL_STEP_COUNT (0x4021) es 0: VarSet(VAR, 250) y «X usó REPELENTE» como PrepareItemUseMessage pero sin
@ RemoveBagItem (sub_80A3E0C, CopyItemName, StringExpandPlaceholders). Si no: VarSet(VAR, 0) y «desactivado».
@ Después DisplayItemMessageOnField(taskId, texto, CleanUpItemMenuMessage, 1), como el original.
rep:
  push {r4, r5, lr}
  lsls r0, r0, #24
  lsrs r4, r0, #24
  ldr r0, L_VAR
  ldr r3, L_VARGET
  bl call_r3
  lsls r0, r0, #16
  cmp r0, #0
  bne off
  ldr r0, L_VAR
  movs r1, #250
  ldr r3, L_VARSET
  bl call_r3
  ldr r3, L_PREP
  bl call_r3
  ldr r0, L_ITEMID
  ldrh r0, [r0]
  ldr r1, L_SV2
  ldr r3, L_COPY
  bl call_r3
  ldr r0, L_SV4
  ldr r1, L_TXT
  ldr r3, L_EXPAND
  bl call_r3
  ldr r1, L_SV4
  b ver
off:
  ldr r0, L_VAR
  movs r1, #0
  ldr r3, L_VARSET
  bl call_r3
  ldr r1, L_TEXTO
ver:
  adds r0, r4, #0
  ldr r2, L_CLEAN
  movs r3, #1
  ldr r5, L_DISP
  bl call_r5
  pop {r4, r5}
  pop {r0}
  bx r0
call_r3:
  bx r3
call_r5:
  bx r5
  .align 2
L_VAR: .word 0
L_VARGET: .word 0
L_VARSET: .word 0
L_PREP: .word 0
L_ITEMID: .word 0
L_SV2: .word 0
L_COPY: .word 0
L_SV4: .word 0
L_TXT: .word 0
L_EXPAND: .word 0
L_TEXTO: .word 0
L_CLEAN: .word 0
L_DISP: .word 0
