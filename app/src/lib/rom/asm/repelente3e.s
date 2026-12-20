@ v1.33: Repelente infinito en Esmeralda. Sustituye a ItemUseOutOfBattle_Repel (r0 = taskId).
@ Si VAR_REPEL_STEP_COUNT es 0: gTasks[taskId].func = Task_StartUseRepel (como el original).
@ Si no: VarSet(VAR, 0) y DisplayItemMessage(taskId, 1, «desactivado», CloseItemMessage).
@ Segunda entrada (+USADO): sustituye a la llamada a RemoveUsedItem en Task_UseRepel: solo prepara «X usó REPELENTE»
@ (CopyItemName + StringExpandPlaceholders). No se puede reutilizar el resto de RemoveUsedItem: llama a
@ UpdatePocketItemList(GetItemPocket(objeto)) con el bolsillo 1-5 como índice 0-4, y con el bolsillo 5 (objetos clave)
@ se sale de la tabla y estropea la mochila (comprobado en el emulador).
rep:
  push {r4, lr}
  lsls r0, r0, #24
  lsrs r4, r0, #24
  ldr r0, L_VAR
  ldr r3, L_VARGET
  bl call_r3
  lsls r0, r0, #16
  cmp r0, #0
  bne off
  lsls r0, r4, #2
  adds r0, r0, r4
  lsls r0, r0, #3
  ldr r1, L_TASKS
  adds r1, r1, r0
  ldr r0, L_START
  str r0, [r1]
  b fin
off:
  ldr r0, L_VAR
  movs r1, #0
  ldr r3, L_VARSET
  bl call_r3
  adds r0, r4, #0
  movs r1, #1
  ldr r2, L_TEXTO
  ldr r3, L_CLOSE
  ldr r4, L_DISP
  bl call_r4
fin:
  pop {r4}
  pop {r0}
  bx r0
call_r3:
  bx r3
call_r4:
  bx r4
usado:
  push {lr}
  ldr r0, L_ITEMID
  ldrh r0, [r0]
  ldr r1, L_SV2
  ldr r3, L_COPY
  bl call_r3
  ldr r0, L_SV4
  ldr r1, L_TXT
  ldr r3, L_EXPAND
  bl call_r3
  pop {r0}
  bx r0
  .align 2
L_VAR: .word 0
L_VARGET: .word 0
L_TASKS: .word 0
L_START: .word 0
L_VARSET: .word 0
L_TEXTO: .word 0
L_CLOSE: .word 0
L_DISP: .word 0
L_ITEMID: .word 0
L_SV2: .word 0
L_COPY: .word 0
L_SV4: .word 0
L_TXT: .word 0
L_EXPAND: .word 0
