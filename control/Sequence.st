(* Dual-bank single transaction. X043 is a separate stop-compression proof. *)
(* Commands and plant feedback are sampled every 5 ms. *)
IF bCanRun AND NOT bBusy AND NOT bServiceMode AND (bInRequest OR bOutRequest) THEN
    IF (bInRequest <> bOutRequest) AND bAtHome AND bSlotAllowed AND bParamOk THEN
        bLoading := bInRequest;
        iStep := 10;
        iWait := 0;
        iStable := 0;
        bLiftPermit := FALSE;
        bArrival := FALSE;
        bPassSeen := FALSE;
        bFreshPress := FALSE;
        bEdgeSeen := FALSE;
        bEntrySeen := FALSE;
        bExitSeen := FALSE;
        bReturnTicket := FALSE;
        bCompleted := FALSE;
    ELSE
        bReject := TRUE;
    END_IF;
END_IF;
IF bCanRun AND NOT bServiceMode AND (iStep > 0) THEN
    iWait := iWait + 1;
    bProof := FALSE;
    iNext := iStep;
    CASE iStep OF
        10: (* 預約交接區 *)
            IF (bPress) AND (iFault = 0) THEN
                iFault := 3;
            END_IF;
            bProof := bPowerOk AND bAirOk AND bLinkOk AND bGuardOk AND bAreaHeld AND bOrderMatch AND bDestReady AND bUpstreamHold AND bAtHome AND bEmptyStart AND bReceiverClear AND bStopUp AND bBot AND bR0 AND bDockDn AND bDoorClosed AND bPinsHome AND bSlotAllowed AND bPassReady AND NOT bPassHere;
            iNext := 20;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        20: (* 倍速鏈進料 *)
            IF bPassHere AND bPassReady THEN
                bPassSeen := TRUE;
            END_IF;
            IF bEntryBeam THEN
                bEntrySeen := TRUE;
            END_IF;
            IF bHere AND NOT bPress THEN
                bArrival := TRUE;
            END_IF;
            IF (bPress AND NOT bArrival) AND (iFault = 0) THEN
                iFault := 3;
            END_IF;
            IF (NOT (bStopUp AND bBot AND bDoorClosed AND bDockDn AND bPinsHome AND bR0)) AND (iFault = 0) THEN
                iFault := 21;
            END_IF;
            IF (NOT (bPassReady)) AND (iFault = 0) THEN
                iFault := 22;
            END_IF;
            iCmdLine := 1;
            bProof := bEntrySeen AND bHere AND NOT bPress AND bStopUp AND (bStationOne OR (bPassSeen AND NOT bPassHere));
            iNext := 25;
            iMinProof := 3;
            IF (iWait > 2600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        25: (* 緩衝壓停確認 *)
            IF bPress AND NOT bPreviousPress AND bArrival THEN
                bFreshPress := TRUE;
            END_IF;
            IF (bFreshPress AND NOT bPress) AND (iFault = 0) THEN
                iFault := 3;
            END_IF;
            IF (NOT bHere) AND (iFault = 0) THEN
                iFault := 12;
            END_IF;
            IF (NOT (bStopUp AND bBot AND bDoorClosed AND bDockDn AND bPinsHome AND bR0)) AND (iFault = 0) THEN
                iFault := 21;
            END_IF;
            IF (NOT (bPassReady)) AND (iFault = 0) THEN
                iFault := 22;
            END_IF;
            iCmdLine := 1;
            bProof := bFreshPress AND bHere AND bPress AND bFront AND bRear AND bLowN AND bLowP AND bBottomReady AND bPowerOk AND bAirOk AND bLinkOk AND bGuardOk AND bAreaHeld AND bOrderMatch AND bDestReady AND bUpstreamHold;
            iNext := 30;
            iMinProof := 10;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 3;
            END_IF;
        30: (* 主站頂升 50 mm *)
            IF (NOT (bLiftPermit AND bStopUp AND bPinsHome AND bR0 AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 21;
            END_IF;
            IF (bBot AND NOT bPress) AND (iFault = 0) THEN
                iFault := 3;
            END_IF;
            iCmdLift := 50;
            bProof := bTop AND NOT bBot AND bHighN AND bHighP AND NOT bPress AND NOT bHere AND NOT bLowN AND NOT bLowP;
            iNext := 40;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        40: (* 雙銷定位 *)
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP)) AND (iFault = 0) THEN
                iFault := 12;
            END_IF;
            iCmdPin := 10;
            bProof := bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In;
            iNext := 50;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
        50: (* 退回阻擋器 *)
            IF (NOT (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP)) AND (iFault = 0) THEN
                iFault := 12;
            END_IF;
            iCmdStop := 0;
            bProof := bStopDn AND NOT bStopUp AND NOT bPress AND bBeltStopped;
            iNext := 60;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        60: (* 調整進櫃方向 *)
            IF (NOT (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bTop AND bStopDn AND bBeltStopped AND bTurnClear AND bHighN AND bHighP)) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            iCmdTurn := iAngle;
            bProof := ((bSideA AND bR180) OR (NOT bSideA AND bR0)) AND bTop AND NOT bBot AND bHighN AND bHighP;
            iNext := 70;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        70: (* 退出定位銷 *)
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP AND ((bSideA AND bR180) OR (NOT bSideA AND bR0)))) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            iCmdPin := 0;
            bProof := bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out AND bDockDn AND bDoorClosed AND bReceiverClear;
            iNext := 80;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
        80: (* 雙帶橫移 500 mm *)
            IF bEdge AND NOT bGap THEN
                bEdgeSeen := TRUE;
            END_IF;
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bTop AND bStopDn AND bDockDn AND bDoorClosed AND ((bSideA AND bR180) OR (NOT bSideA AND bR0)))) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (bEdgeSeen AND NOT bEdge) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            iCmdBelt := 1;
            bProof := bEdgeSeen AND bDockHere AND bGap AND bEdge AND NOT bHighN AND NOT bHighP;
            iNext := 90;
            iMinProof := 1;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
        90: (* 核對中繼停穩 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            bProof := bDockHere AND bGap AND bEdge AND bBeltStopped AND bArrivalLoadOk AND NOT bHighN AND NOT bHighP;
            iNext := 100;
            iMinProof := 20;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
        100: (* 主站空台下降 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (NOT bHighN AND NOT bHighP AND bBeltStopped)) AND (iFault = 0) THEN
                iFault := 12;
            END_IF;
            iCmdLift := 0;
            bProof := bBot AND NOT bTop AND bBeltStopped;
            IF bLoading THEN
                iNext := 110;
            ELSE
                iNext := 310;
            END_IF;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        110: (* 穿窗托升 200 mm *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bDoorClosed AND bYHome)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDock := 200;
            bProof := bDockUp AND NOT bDockDn AND bLoadH AND NOT bLoadL;
            iNext := 120;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        120: (* 空叉對準交接位 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bLoadH AND bDockUp AND bYHome AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdX := iPortX;
            iCmdZ := 918;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync;
            iNext := 130;
            iMinProof := 25;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        130: (* 開啟進料門 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bDockUp AND bLoadH AND bYHome)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDoor := 200;
            bProof := bDoorOpen AND NOT bDoorClosed AND bDockUp;
            iNext := 140;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        140: (* 空叉伸入 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            iCmdY := -480;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync;
            iNext := 150;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        150: (* 托住載具 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            iCmdZ := 960;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bEyeL AND bEyeR;
            iNext := 160;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        160: (* 舉離托架 *)
            bCmdGrip := TRUE;
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdZ := 964;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bGripOk;
            iNext := 170;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        170: (* 帶料收叉 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdY := 0;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bYHome AND NOT bLoadH AND bGateClear;
            iNext := 180;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        180: (* 關閉進料門 *)
            IF (NOT (bYHome AND bGateClear AND NOT bLoadH)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdDoor := 0;
            bProof := bDoorClosed AND NOT bDoorOpen;
            iNext := 190;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        190: (* 托架復歸 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bDoorClosed AND NOT bDoorOpen)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDock := 0;
            bProof := bDockDn AND NOT bDockUp AND NOT bLoadL;
            iNext := 200;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        200: (* 定位儲位 *)
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bYHome AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdX := iSlotX;
            iCmdZ := iSlotZ;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bSlotVacant AND bSlotQuality;
            iNext := 210;
            iMinProof := 25;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        210: (* 載具送入格口 *)
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bSlotQuality AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 250;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bMouth AND NOT bDeep;
            iNext := 220;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        220: (* 推入深位 *)
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bSlotQuality AND bDoorClosed AND bMouth)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 460;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bMouth AND bDeep AND bPcb;
            iNext := 230;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
        230: (* 解吸與格內扣持 *)
            bCmdGrip := FALSE;
            IF (NOT (bSlotQuality AND bMouth AND bDeep AND bPcb)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            bProof := bSlotLatched AND bMouth AND bDeep AND bPcb AND NOT bGripOk;
            iNext := 240;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        240: (* 空叉退出格位 *)
            IF (NOT (bSlotQuality AND bMouth AND bDeep AND bPcb)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 0;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bYHome AND NOT bEyeL AND NOT bEyeR;
            iNext := 250;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        250: (* 啟動溫控與試驗 *)
            bReqTestStart := TRUE;
            IF (NOT (bSlotQuality AND bMouth AND bDeep AND bYHome)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            bProof := bTestAck AND bPcb AND bTestReady;
            iNext := 500;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
        310: (* 確認試驗斷電 *)
            bReqTestStop := TRUE;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            bProof := bTestDone AND bDutOff AND bSlotQuality AND bPcb AND bMouth AND bDeep;
            iNext := 320;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
        320: (* 空叉定位取件 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bDutOff AND bSlotQuality AND bMouth AND bDeep AND bYHome AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdX := iSlotX;
            iCmdZ := iSlotZ;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync;
            iNext := 330;
            iMinProof := 25;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        330: (* 進叉自動解扣 *)
            IF (NOT (bDutOff AND bSlotQuality AND bMouth AND bDeep)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 460;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bEyeL AND bEyeR AND bUnlocked;
            iNext := 335;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
        335: (* 吸合確認 *)
            bCmdGrip := TRUE;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bDutOff AND bPcb AND bMouth AND bDeep)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            bProof := bUnlocked AND bGripOk;
            iNext := 340;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        340: (* 載具離開深位 *)
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bSlotQuality AND bDutOff AND bMouth)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 250;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bMouth AND NOT bDeep AND NOT bPcb;
            iNext := 350;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
        350: (* 載具離開格口 *)
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bSlotQuality AND bDutOff)) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            iCmdY := 0;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bYHome AND bSlotVacant;
            iNext := 360;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        360: (* 空托架升起 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bDoorClosed AND bYHome AND NOT bLoadL)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDock := 200;
            bProof := bDockUp AND NOT bDockDn AND NOT bLoadH;
            iNext := 370;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        370: (* 帶料對準交接位 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bDockUp AND bYHome AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdX := iPortX;
            iCmdZ := 964;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync;
            iNext := 380;
            iMinProof := 25;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        380: (* 開啟出料門 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            IF (NOT (bDockUp AND bYHome)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDoor := 200;
            bProof := bDoorOpen AND NOT bDoorClosed AND bDockUp;
            iNext := 390;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        390: (* 帶料送至托架 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdY := -480;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync;
            iNext := 400;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        400: (* 載具交付托架 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bEyeL AND bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdZ := 960;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bLoadH;
            iNext := 405;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        405: (* 釋放載具 *)
            bCmdGrip := FALSE;
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            bProof := bLoadH AND NOT bGripOk;
            iNext := 410;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        410: (* 空叉下降 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bLoadH)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdZ := 918;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND NOT bEyeL AND NOT bEyeR;
            iNext := 420;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        420: (* 空叉退回 *)
            IF (NOT (bDoorOpen AND NOT bDoorClosed AND bDockUp)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bLoadH)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdY := 0;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bYHome AND bGateClear AND bLoadH;
            iNext := 430;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        430: (* 關閉出料門 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bYHome AND bGateClear AND bLoadH)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDoor := 0;
            bProof := bDoorClosed AND NOT bDoorOpen;
            iNext := 440;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        440: (* 載具落回母盤 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bYHome AND bDoorClosed)) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            iCmdDock := 0;
            bProof := bDockDn AND NOT bDockUp AND bLoadL AND NOT bLoadH;
            iNext := 500;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        500: (* 空升準備回盤 *)
            IF (NOT (bDockHere AND bGap AND bEdge)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bEmptyStart AND bStopDn AND bDockDn AND bReturnLoadOk AND bYHome AND bDoorClosed AND bReturnTicket AND bLineGap AND ((bSideA AND bR180) OR (NOT bSideA AND bR0)))) AND (iFault = 0) THEN
                iFault := 16;
            END_IF;
            iCmdLift := 50;
            bProof := bTop AND NOT bBot AND bEmptyStart;
            iNext := 510;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        510: (* 雙帶送回中心 *)
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bTop AND bStopDn AND bDockDn AND bYHome AND bDoorClosed AND bLineGap AND ((bSideA AND bR180) OR (NOT bSideA AND bR0)))) AND (iFault = 0) THEN
                iFault := 16;
            END_IF;
            iCmdBelt := -1;
            bProof := bHighN AND bHighP AND NOT bDockHere AND NOT bEdge AND bGap;
            iNext := 520;
            iMinProof := 1;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        520: (* 回盤雙銷定位 *)
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP AND bBeltStopped AND NOT bDockHere)) AND (iFault = 0) THEN
                iFault := 12;
            END_IF;
            iCmdPin := 10;
            bProof := bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In;
            iNext := 530;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
        530: (* 主站轉回 0° *)
            IF (NOT (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP AND bTurnClear AND bStopDn AND bBeltStopped)) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            iCmdTurn := 0;
            bProof := bR0 AND NOT bR180 AND bHighN AND bHighP;
            iNext := 540;
            iMinProof := 25;
            IF (iWait > 1000) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        540: (* 解除定位 *)
            IF (NOT (bTop AND NOT bBot AND bHighN AND bHighP AND bR0 AND bStopDn)) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            iCmdPin := 0;
            bProof := bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out AND bLineGap AND bDownstreamOk;
            iNext := 550;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        550: (* 回到倍速鏈 *)
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bLineGap AND bDownstreamOk AND bR0 AND bStopDn)) AND (iFault = 0) THEN
                iFault := 16;
            END_IF;
            IF (NOT (bPassReady)) AND (iFault = 0) THEN
                iFault := 22;
            END_IF;
            iCmdLift := 0;
            bProof := bBot AND NOT bTop AND bFront AND bRear AND bLowN AND bLowP AND bHere AND NOT bHighN AND NOT bHighP;
            iNext := 560;
            iMinProof := 25;
            IF (iWait > 800) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        560: (* 母盤送出 *)
            IF bPassHere AND bPassReady THEN
                bPassSeen := TRUE;
            END_IF;
            IF bExitBeam THEN
                bExitSeen := TRUE;
            END_IF;
            IF (NOT (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out)) AND (iFault = 0) THEN
                iFault := 6;
            END_IF;
            IF (NOT (bBot AND bStopDn AND bDownstreamOk)) AND (iFault = 0) THEN
                iFault := 16;
            END_IF;
            IF (NOT (bPassReady)) AND (iFault = 0) THEN
                iFault := 22;
            END_IF;
            iCmdLine := 1;
            bProof := bExitSeen AND NOT bExitBeam AND bDownstreamAck AND bEmptyStart AND (NOT bStationOne OR (bPassSeen AND NOT bPassHere));
            iNext := 570;
            iMinProof := 25;
            IF (iWait > 2600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        570: (* 阻擋器回復 *)
            IF (NOT (bDownstreamAck AND bEmptyStart)) AND (iFault = 0) THEN
                iFault := 16;
            END_IF;
            iCmdStop := 7;
            bProof := bStopUp AND NOT bStopDn AND bEmptyStart;
            iNext := 580;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        580: (* 移載軸回待機位 *)
            IF (NOT (bYHome AND NOT bEyeL AND NOT bEyeR)) AND (iFault = 0) THEN
                iFault := 9;
            END_IF;
            iCmdX := 790;
            iCmdZ := 955;
            bProof := bXDone AND bZDone AND bYDone AND bAxisStop AND bSync AND bAtHome;
            iNext := 590;
            iMinProof := 25;
            IF (iWait > 1200) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
        590: (* 工單完成 *)
            bTransferDone := TRUE;
            bProof := bAtHome AND bDownstreamAck AND bOrderMatch;
            iNext := 0;
            iMinProof := 25;
            IF (iWait > 600) AND (iFault = 0) THEN
                iFault := 14;
            END_IF;
    ELSE
        iFault := 20;
    END_CASE;
    IF bProof AND (iFault = 0) THEN
        iStable := iStable + 1;
    ELSE
        iStable := 0;
    END_IF;
    IF (iStable >= iMinProof) AND (iFault = 0) THEN
        IF iStep = 25 THEN
            bLiftPermit := TRUE;
        END_IF;
        IF iStep = 30 THEN
            bLiftPermit := FALSE;
        END_IF;
        IF (iStep = 80) OR (iStep = 510) THEN
            iCmdBelt := 0;
        END_IF;
        IF (iStep = 25) OR (iStep = 560) THEN
            iCmdLine := 0;
            bPassSeen := FALSE;
        END_IF;
        IF (iStep = 250) OR (iStep = 440) THEN
            bReturnTicket := TRUE;
        END_IF;
        IF iNext = 0 THEN
            bCompleted := TRUE;
            bReturnTicket := FALSE;
        END_IF;
        iStep := iNext;
        iStable := 0;
        iWait := 0;
    END_IF;
END_IF;
IF bCanRun THEN
    bPreviousPress := bPress;
END_IF;
