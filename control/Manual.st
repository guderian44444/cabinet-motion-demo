(* Maintenance uses absolute targets. One pulse is accepted at a time. *)
IF bCanRun AND (iStep = 0) AND (iManual = 0) AND (iManRequest > 0) THEN
    bReject := TRUE;
    CASE iManRequest OF
        1: (* 開門 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bGateClear AND bBot THEN
                iManual := 1;
                bReject := FALSE;
                iCmdDoor := 200;
            END_IF;
        2: (* 關門 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bGateClear THEN
                iManual := 2;
                bReject := FALSE;
                iCmdDoor := 0;
            END_IF;
        3: (* 托架升 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bBot THEN
                iManual := 3;
                bReject := FALSE;
                iCmdDock := 200;
            END_IF;
        4: (* 托架降 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed THEN
                iManual := 4;
                bReject := FALSE;
                iCmdDock := 0;
            END_IF;
        5: (* 主頂升 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bDockDn AND bPinsHome AND bStopDn THEN
                iManual := 5;
                bReject := FALSE;
                iCmdLift := 50;
            END_IF;
        6: (* 主下降 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bDockDn AND bPinsHome AND bR0 THEN
                iManual := 6;
                bReject := FALSE;
                iCmdLift := 0;
            END_IF;
        7: (* 旋轉 180° *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bTop AND bStopDn AND bTurnClear AND bBeltStopped AND bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In THEN
                iManual := 7;
                bReject := FALSE;
                iCmdTurn := 180;
            END_IF;
        8: (* 旋轉 0° *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bTop AND bStopDn AND bTurnClear AND bBeltStopped AND bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In THEN
                iManual := 8;
                bReject := FALSE;
                iCmdTurn := 0;
            END_IF;
        9: (* 雙銷伸出 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bTop AND bStopDn AND bBeltStopped AND (bR0 OR bR180) THEN
                iManual := 9;
                bReject := FALSE;
                iCmdPin := 10;
            END_IF;
        10: (* 雙銷收回 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bBeltStopped AND (bR0 OR bR180) THEN
                iManual := 10;
                bReject := FALSE;
                iCmdPin := 0;
            END_IF;
        11: (* 擋缸升起 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bBot AND bR0 THEN
                iManual := 11;
                bReject := FALSE;
                iCmdStop := 7;
            END_IF;
        12: (* 擋缸縮下 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bBot AND bR0 THEN
                iManual := 12;
                bReject := FALSE;
                iCmdStop := 0;
            END_IF;
        13: (* X +10 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop AND (iXNow <= 1440) THEN
                iManual := 13;
                bReject := FALSE;
                iCmdX := iXNow + 10;
            END_IF;
        14: (* X −10 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop AND (iXNow >= 360) THEN
                iManual := 14;
                bReject := FALSE;
                iCmdX := iXNow - 10;
            END_IF;
        15: (* Z +10 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop AND (iZNow <= 1645) THEN
                iManual := 15;
                bReject := FALSE;
                iCmdZ := iZNow + 10;
            END_IF;
        16: (* Z −10 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop AND (iZNow >= 440) THEN
                iManual := 16;
                bReject := FALSE;
                iCmdZ := iZNow - 10;
            END_IF;
        17: (* 伸向格位 *)
            IF bServiceMode AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bAxisStop AND bYHome AND bSlotAligned AND bSlotVacant AND bDoorClosed THEN
                iManual := 17;
                bReject := FALSE;
                iCmdY := 460;
            END_IF;
        18: (* 伸向門外 *)
            IF bServiceMode AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bAxisStop AND bYHome AND bPortAligned AND bDoorOpen AND bReceiverClear AND bDockDn AND bBot THEN
                iManual := 18;
                bReject := FALSE;
                iCmdY := -480;
            END_IF;
        19: (* 收叉 *)
            IF bServiceMode AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bAxisStop AND ((iYNow >= 0) OR bDoorOpen) THEN
                iManual := 19;
                bReject := FALSE;
                iCmdY := 0;
            END_IF;
        20: (* 定位格位 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop THEN
                iManual := 20;
                bReject := FALSE;
                iCmdX := iSlotX;
                iCmdZ := iSlotZ;
            END_IF;
        21: (* 定位門口 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bDoorClosed AND bAxisStop THEN
                iManual := 21;
                bReject := FALSE;
                iCmdX := iPortX;
                iCmdZ := 918;
            END_IF;
        22: (* 鼓風啟動 *)
            IF bServiceMode AND TRUE THEN
                iManual := 22;
                bReject := FALSE;
                bFanManual := TRUE;
            END_IF;
        23: (* 鼓風停止 *)
            IF bServiceMode AND NOT bHeatOn AND NOT bTesting AND (iTemp <= 350) THEN
                iManual := 23;
                bReject := FALSE;
                bFanManual := FALSE;
            END_IF;
        24: (* 加熱啟動 *)
            IF bServiceMode AND bAirflow AND NOT bOverTemp AND bFanOn THEN
                iManual := 24;
                bReject := FALSE;
                bHeatManual := TRUE;
            END_IF;
        25: (* 停止加熱 *)
            IF bServiceMode AND NOT bTesting THEN
                iManual := 25;
                bReject := FALSE;
                bHeatManual := FALSE;
            END_IF;
        26: (* 啟動試驗 *)
            IF bServiceMode AND bSlotLoaded AND bPcb AND bTestReady AND NOT bTesting AND bSlotQuality THEN
                iManual := 26;
                bReject := FALSE;
                bReqTestStart := TRUE;
            END_IF;
        27: (* 中止試驗 *)
            IF bServiceMode AND bSelectedTesting THEN
                iManual := 27;
                bReject := FALSE;
                bReqTestStop := TRUE;
            END_IF;
        28: (* 清除試驗結果 *)
            IF bServiceMode AND bSlotLoaded AND bDutOff AND NOT bTesting THEN
                iManual := 28;
                bReject := FALSE;
                bReqTestReset := TRUE;
            END_IF;
        29: (* 皮帶往站 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bTop AND bDockDn AND bStopDn AND bPinsHome AND bDoorClosed THEN
                iManual := 29;
                bReject := FALSE;
                iCmdBelt := 1;
            END_IF;
        30: (* 皮帶回中 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bTop AND bDockDn AND bStopDn AND bPinsHome AND bDoorClosed THEN
                iManual := 30;
                bReject := FALSE;
                iCmdBelt := -1;
            END_IF;
        31: (* 上鏈點動 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bBot AND bLineGap AND bDownstreamOk AND bStopDn THEN
                iManual := 31;
                bReject := FALSE;
                iCmdLine := 1;
            END_IF;
        32: (* 下鏈通過 *)
            IF bServiceMode AND bEmptyStart AND bReceiverClear AND bYHome AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk AND bBot AND bLineGap THEN
                iManual := 32;
                bReject := FALSE;
                iCmdReturn := 1;
            END_IF;
        33: (* 磁頭吸合 *)
            IF bServiceMode AND bYHome AND bGateClear AND NOT bEyeL AND NOT bEyeR THEN
                iManual := 33;
                bReject := FALSE;
                bCmdGrip := TRUE;
            END_IF;
        34: (* 磁頭釋放 *)
            IF bServiceMode AND bYHome AND NOT bEyeL AND NOT bEyeR THEN
                iManual := 34;
                bReject := FALSE;
                bCmdGrip := FALSE;
            END_IF;
        35: (* 蜂鳴靜音 *)
            IF bServiceMode AND TRUE THEN
                iManual := 35;
                bReject := FALSE;
                bMuted := TRUE;
            END_IF;
        36: (* 回原位 *)
            IF bEmptyStart AND bReceiverClear AND NOT bEyeL AND NOT bEyeR AND NOT bGripOk THEN
                iManual := 36;
                bReject := FALSE;
            END_IF;
    ELSE
        bReject := TRUE;
    END_CASE;
    iWait := 0;
    iStable := 0;
    bCompleted := FALSE;
END_IF;
IF bCanRun AND (iManual > 0) AND (iStep = 0) THEN
    iWait := iWait + 1;
    bProof := FALSE;
    CASE iManual OF
        1: (* 開門 *)
            IF (NOT bYHome OR NOT bGateClear) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            bProof := (bDoorOpen) AND (iWait >= 40);
        2: (* 關門 *)
            IF (NOT bYHome OR NOT bGateClear) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            bProof := (bDoorClosed) AND (iWait >= 40);
        3: (* 托架升 *)
            bProof := (bDockUp) AND (iWait >= 40);
        4: (* 托架降 *)
            bProof := (bDockDn) AND (iWait >= 40);
        5: (* 主頂升 *)
            bProof := (bTop) AND (iWait >= 40);
        6: (* 主下降 *)
            bProof := (bBot) AND (iWait >= 40);
        7: (* 旋轉 180° *)
            IF (NOT (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In AND bTop AND bTurnClear AND bBeltStopped AND bStopDn)) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            bProof := (bR180) AND (iWait >= 40);
        8: (* 旋轉 0° *)
            IF (NOT (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In AND bTop AND bTurnClear AND bBeltStopped AND bStopDn)) AND (iFault = 0) THEN
                iFault := 13;
            END_IF;
            bProof := (bR0) AND (iWait >= 40);
        9: (* 雙銷伸出 *)
            bProof := (bPin1Out AND bPin2Out AND NOT bPin1In AND NOT bPin2In) AND (iWait >= 40);
        10: (* 雙銷收回 *)
            bProof := (bPin1In AND bPin2In AND NOT bPin1Out AND NOT bPin2Out) AND (iWait >= 40);
        11: (* 擋缸升起 *)
            bProof := (bStopUp) AND (iWait >= 40);
        12: (* 擋缸縮下 *)
            bProof := (bStopDn) AND (iWait >= 40);
        13: (* X +10 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        14: (* X −10 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        15: (* Z +10 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        16: (* Z −10 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        17: (* 伸向格位 *)
            IF (NOT bSlotVacant OR NOT bDoorClosed) AND (iFault = 0) THEN
                iFault := 10;
            END_IF;
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        18: (* 伸向門外 *)
            IF (NOT bDoorOpen OR NOT bDockDn) AND (iFault = 0) THEN
                iFault := 5;
            END_IF;
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        19: (* 收叉 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        20: (* 定位格位 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        21: (* 定位門口 *)
            bProof := (bXDone AND bZDone AND bYDone AND bAxisStop AND bSync) AND (iWait >= 40);
        22: (* 鼓風啟動 *)
            bProof := (TRUE) AND (iWait >= 40);
        23: (* 鼓風停止 *)
            bProof := (TRUE) AND (iWait >= 40);
        24: (* 加熱啟動 *)
            bProof := (TRUE) AND (iWait >= 40);
        25: (* 停止加熱 *)
            bProof := (TRUE) AND (iWait >= 40);
        26: (* 啟動試驗 *)
            bReqTestStart := TRUE;
            bProof := (TRUE) AND (iWait >= 40);
        27: (* 中止試驗 *)
            bReqTestStop := TRUE;
            bProof := (TRUE) AND (iWait >= 40);
        28: (* 清除試驗結果 *)
            bReqTestReset := TRUE;
            bProof := (TRUE) AND (iWait >= 40);
        29: (* 皮帶往站 *)
            iCmdBelt := 1;
            IF (NOT (bPinsHome AND bTop AND bDockDn AND bDoorClosed AND bStopDn)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            bProof := (TRUE) AND (iWait >= 200);
        30: (* 皮帶回中 *)
            iCmdBelt := -1;
            IF (NOT (bPinsHome AND bTop AND bDockDn AND bDoorClosed AND bStopDn)) AND (iFault = 0) THEN
                iFault := 7;
            END_IF;
            bProof := (TRUE) AND (iWait >= 200);
        31: (* 上鏈點動 *)
            iCmdLine := 1;
            bProof := (TRUE) AND (iWait >= 240);
        32: (* 下鏈通過 *)
            iCmdReturn := 1;
            IF bReturnEntry THEN
                bSawReturnEntry := TRUE;
            END_IF;
            IF bSawReturnEntry AND bReturnExit THEN
                bSawReturnExit := TRUE;
            END_IF;
            bProof := (bReturnAck AND bSawReturnEntry AND bSawReturnExit AND NOT bReturnEntry AND NOT bReturnExit) AND (iWait >= 20);
        33: (* 磁頭吸合 *)
            bProof := (bGripOk) AND (iWait >= 40);
        34: (* 磁頭釋放 *)
            bProof := (NOT bGripOk) AND (iWait >= 40);
        35: (* 蜂鳴靜音 *)
            bProof := (TRUE) AND (iWait >= 40);
        36: (* 回原位 *)
            IF NOT bYHome THEN
                IF (iYNow >= 0) OR (bDoorOpen AND bPortAligned) THEN
                    iCmdY := 0;
                ELSE
                    iFault := 5;
                END_IF;
            ELSE
                IF bGateClear THEN
                    iCmdDoor := 0;
                END_IF;
                IF bDoorClosed THEN
                    iCmdDock := 0;
                    iCmdX := 790;
                    iCmdZ := 955;
                END_IF;
                IF bDoorClosed AND bDockDn AND bTop AND NOT bR0 AND bBeltStopped AND bStopDn AND bTurnClear THEN
                    iCmdPin := 10;
                    IF bPin1Out AND bPin2Out THEN
                        iCmdTurn := 0;
                    END_IF;
                END_IF;
                IF bR0 THEN
                    iCmdPin := 0;
                    IF bPinsHome AND bDockDn AND bBeltStopped THEN
                        iCmdLift := 0;
                        IF bBot THEN
                            iCmdStop := 7;
                        END_IF;
                    END_IF;
                END_IF;
            END_IF;
            bProof := (bAtHome) AND (iWait >= 40);
    ELSE
        iFault := 20;
    END_CASE;
    IF iWait > 3600 THEN
        iFault := 14;
    END_IF;
    IF bProof AND (iFault = 0) THEN
        iManual := 0;
        iWait := 0;
        iCmdBelt := 0;
        iCmdLine := 0;
        iCmdReturn := 0;
        bSawReturnEntry := FALSE;
        bSawReturnExit := FALSE;
    END_IF;
END_IF;
