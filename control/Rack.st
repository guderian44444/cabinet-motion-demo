(* Per slot shadow record. One instance per channel, 5 ms fixed period. *)
(* Check the external tester ID and independent physical contact flags. *)
bCellStartEdge := bCellStart AND NOT bCellStartOld;
bCellStopEdge := bCellStop AND NOT bCellStopOld;
bCellResetEdge := bCellReset AND NOT bCellResetOld;
bCellStartOld := bCellStart;
bCellStopOld := bCellStop;
bCellResetOld := bCellReset;
IF bCellWithdrawn AND bCellDutOff THEN
    bCellActive := FALSE;
    bCellFinished := FALSE;
    bCellNg := FALSE;
    iCellRemain := 0;
    iCellSub := 0;
END_IF;
IF bCellResetEdge AND bCellDutOff AND NOT bCellActive THEN
    bCellNg := FALSE;
    bCellFinished := FALSE;
    iCellRemain := 0;
    iCellSub := 0;
END_IF;
IF bCellStartEdge AND bCellGood AND bCellConnected AND bCellMatch AND bCellReady AND NOT bCellActive AND bCellDutOff AND NOT bCellAbort THEN
    bCellActive := TRUE;
    bCellFinished := FALSE;
    bCellNg := FALSE;
    iCellRemain := iCellPreset;
    iCellSub := 0;
END_IF;
IF bCellActive THEN
    IF bCellAbort OR bCellStopEdge OR NOT bCellConnected OR NOT bCellGood OR NOT bCellMatch THEN
        bCellActive := FALSE;
        bCellFinished := TRUE;
        bCellNg := TRUE;
    ELSE
        IF bCellPermit AND (iCellRemain > 0) THEN
            iCellSub := iCellSub + 1;
            IF iCellSub >= 200 THEN
                iCellSub := 0;
                iCellRemain := iCellRemain - 1;
            END_IF;
        END_IF;
        IF (iCellRemain = 0) AND bCellReport AND bCellMatch THEN
            bCellActive := FALSE;
            bCellFinished := TRUE;
            bCellNg := bCellFailed;
        END_IF;
    END_IF;
END_IF;
bCellLoadEnable := bCellActive AND bCellPermit AND bCellGood AND bCellConnected AND bCellMatch AND (iCellRemain > 0);
bCellCanRemove := bCellFinished AND NOT bCellActive AND bCellDutOff AND bCellGood AND bCellMatch;
