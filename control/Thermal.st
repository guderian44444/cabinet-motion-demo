(* Apply separately per bank. Temperature in 0.1 deg C. *)
(* External test controller owns the test results and independent disconnect. *)
IF (iFault <> 0) OR bEStop OR NOT bThermalValid THEN
    bHeatManual := FALSE;
    bDemand := FALSE;
END_IF;
IF iTemp >= 350 THEN
    bPurge := TRUE;
END_IF;
IF iTemp <= 320 THEN
    bPurge := FALSE;
END_IF;
bFanOn := (bFanManual OR bHeatManual OR bTesting OR bPurge OR bOverTemp) AND bPowerOk AND NOT bFanFault;
bHeatOn := bFanOn AND bAirflow AND (bHeatManual OR bTesting) AND bThermalValid AND NOT bOverTemp;
bHeatOn := bHeatOn AND (iFault = 0) AND NOT bEStop AND NOT bHeld AND bGuardOk AND bPowerOk;
IF iTemp <= (iSetC10 - 4) THEN
    bDemand := TRUE;
END_IF;
IF (iTemp >= iSetC10) OR NOT bHeatOn THEN
    bDemand := FALSE;
END_IF;
bSsrOn := bHeatOn AND bDemand;
bTempInBand := (iTemp >= (iSetC10 - 10)) AND (iTemp <= (iSetC10 + 10));
bTestPermit := bHeatOn AND bTempInBand AND bTestReady AND bSlotQuality;
