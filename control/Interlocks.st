(* 5 ms event task. Normalized signal image only. *)
(* Capture restart requests as pulses. Do not write physical outputs here. *)
bReqTestStart := FALSE;
bReqTestStop := FALSE;
bReqTestReset := FALSE;
bTransferDone := FALSE;
bPassReady := bPassDn AND NOT bPassUp AND bPassBot AND NOT bPassTop AND bPassPinsHome AND bPassR0 AND NOT bPassPress;
bReject := FALSE;
iCmdLine := 0;
iCmdBelt := 0;
iCmdReturn := 0;
bEmptyStart := NOT bHere AND NOT bPress AND NOT bFront AND NOT bRear AND NOT bLowN AND NOT bLowP AND NOT bHighN AND NOT bHighP;
bPinsHome := bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out;
bReceiverClear := NOT bDockHere AND NOT bEdge AND bGap AND NOT bLoadL AND NOT bLoadH;
bSlotVacant := NOT bMouth AND NOT bDeep AND NOT bPcb;
bAtHome := bBot AND bR0 AND bPinsHome AND bStopUp AND bYHome AND bDockDn AND bDoorClosed AND bAxisStop AND (iXNow = 790) AND (iZNow = 955) AND NOT bGripOk;
bBottomReady := bBot AND NOT bTop AND bPinsHome AND bStopUp AND NOT bStopDn AND bR0 AND NOT bHighN AND NOT bHighP AND bDockDn AND bDoorClosed;
bParamOk := (iSlot >= 1) AND (iSlot <= 48) AND (iSetC10 >= 250) AND (iSetC10 <= 800) AND (iTestSecs >= 5) AND (iTestSecs <= 3600);
bParamOk := bParamOk AND ((iPort = 1) OR (iPort = 2));
iPortX := 570 + (iPort - 1) * 660;
iSlotX := 350 + ((iSlot - 1) / 8) * 220;
iSlotZ := 430 + ((iSlot - 1) MOD 8) * 175;
iAngle := 0;
IF bSideA THEN
    iAngle := 180;
END_IF;
IF bPauseRequest THEN
    bHeld := TRUE;
END_IF;
IF bResetRequest AND NOT bEStop AND bRecoveryVerified THEN
    iFault := 0;
    bMuted := FALSE;
    iWait := 0;
    iStable := 0;
    bHeld := (iStep > 0) OR (iManual > 0);
END_IF;
IF (bEStop) AND (iFault = 0) THEN
    iFault := 1;
END_IF;
IF (NOT bPowerOk OR bDriveFault) AND (iFault = 0) THEN
    iFault := 17;
END_IF;
IF (NOT bGuardOk) AND (iFault = 0) THEN
    iFault := 5;
END_IF;
IF (NOT bAirOk) AND (iFault = 0) THEN
    iFault := 2;
END_IF;
IF (NOT bLinkOk OR NOT bOrderMatch OR NOT bAreaHeld) AND (iFault = 0) THEN
    iFault := 4;
END_IF;
IF (bOverTemp) AND (iFault = 0) THEN
    iFault := 11;
END_IF;
IF (bFanFault OR (bHeatOn AND NOT bAirflow)) AND (iFault = 0) THEN
    iFault := 15;
END_IF;
IF (NOT bSync) AND (iFault = 0) THEN
    iFault := 8;
END_IF;
IF (NOT bParamOk) AND (iFault = 0) THEN
    iFault := 19;
END_IF;
IF (NOT bSlotQuality) AND (iFault = 0) THEN
    iFault := 10;
END_IF;
IF ((bDoorOpen AND bDoorClosed) OR (bTop AND bBot) OR (bR0 AND bR180)) AND (iFault = 0) THEN
    iFault := 18;
END_IF;
IF ((bPin1In AND bPin1Out) OR (bPin2In AND bPin2Out)) AND (iFault = 0) THEN
    iFault := 18;
END_IF;
IF ((bStopDn AND bStopUp) OR (bDockUp AND bDockDn)) AND (iFault = 0) THEN
    iFault := 18;
END_IF;
IF (NOT bThermalValid AND (bTesting OR bHeatManual)) AND (iFault = 0) THEN
    iFault := 11;
END_IF;
IF (bServiceMode AND (iStep > 0)) AND (iFault = 0) THEN
    iFault := 19;
END_IF;
IF iFault <> 0 THEN
    bHeld := TRUE;
    bHeatManual := FALSE;
END_IF;
IF bResumeRequest AND (iFault = 0) AND NOT bResetRequest AND NOT bPauseRequest THEN
    bHeld := FALSE;
END_IF;
bCanRun := (iFault = 0) AND NOT bHeld AND NOT bEStop;
bBusy := (iStep > 0) OR (iManual > 0);
