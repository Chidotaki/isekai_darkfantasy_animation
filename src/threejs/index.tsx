import {Composition, registerRoot} from 'remotion';
import {VoxelThreeJsTest} from './VoxelThreeJsTest';
import {VoxelBusCinematic30s, VoxelRigMotionTest} from './VoxelBusCinematic30s';
import {VoxelCharacterRedesignPreview, VoxelSeatedPosePreview} from './VoxelCharacterRedesignPreview';
import {
  KairyuWalkTurnClip,
  KairyuWalkTurnDebugClip,
  VoxelCharacterMotionTest,
  YuuSitStandClip,
} from './VoxelCharacterMotionTest';
import {
  KairyuTurnDebug,
  KairyuTurnHalfSpeed,
  KairyuTurnNormal,
  KairyuTurnV4vsV5,
} from './KairyuSteppingTurnTest';
import {
  KairyuReferenceContactSheet,
  KairyuReferenceMotionDebug,
  KairyuReferenceMotionHalfSpeed,
  KairyuReferenceMotionTest,
  KairyuReferenceVsV5,
} from './KairyuReferenceMotionTest';
import {
  KairyuBlockbenchPreview,
  KairyuBlockbenchVsV5,
} from './KairyuBlockbenchTest';
import {
  KairyuBlockbenchTurnHalfSpeed,
  KairyuBlockbenchTurnNormal,
  KairyuBlockbenchTurnVsV5,
} from './KairyuBlockbenchTurnTest';
import {
  KairyuRetargetNormal,
  KairyuRetargetVsProcedural,
} from './KairyuRetargetTest';
import {
  KairyuJogStopRetargetP2,
  KairyuWalkRefinedP2,
  RetargetPhase2Sheet,
  YuuSitStandRetargetP2,
} from './RetargetPhase2Tests';
import {
  BusInteraction12s,
  BusInteraction12sSheet,
} from './BusInteraction12s';
import {
  FacialBusDistanceCheck,
  FacialExpressionSheet,
  FacialNeutralComparison,
  MinecraftFacialExpressionTest,
} from './FacialExpressionTest';
import {
  MinecraftNpcCrowdTest,
  MinecraftNpcLibraryPreview,
} from './NpcLibraryAndCrowdTest';
import {
  BusCinematic30sV1,
  BusCinematic30sV1Sheet,
} from './BusCinematic30sV1';
import {
  MinecraftCombatMotionOnly,
  MinecraftCombatVfxSheet,
  MinecraftCombatVfxTest,
} from './CombatVfxTest';
import {
  MinecraftCombatMotionOnlyV2,
  MinecraftCombatV1vsV2,
  MinecraftCombatV2ImpactCheck,
  MinecraftCombatVfxV2,
} from './CombatVfxV2';
import {
  MinecraftAdvancedCombatMotionOnly,
  MinecraftAdvancedCombatReferenceTest,
  MinecraftAdvancedCombatSheet,
} from './AdvancedCombat12s';
import {
  FulgurantLeap1to1,
  FulgurantLeapMotionOnly,
  FulgurantLeapStoryboardSheet,
  MinecraftDragonPreview,
} from './FulgurantLeap1to1';
import {
  PhainonMeteorBlockout,
  PhainonMotionOnly,
  PhainonPixelGearFinal1080p,
  PhainonPixelGearPreview,
  PhainonPixelV1vsV2AB,
  PhainonPixelV1vsV2Sheet,
  PhainonStardeathCinematic,
  PhainonStardeathSheet,
  PhainonV3Final1080p,
  PhainonV3Preview720p,
  PhainonV3ReviewSheet,
  PhainonV3vsOriginalAB,
  PhainonWingsSwordAB,
  PhainonWingsSwordReviewSheet,
} from './PhainonStardeathVerdict';
import {
  MinecraftPixelFxComparison,
  MinecraftPixelFxComparisonSheet,
  PixelFxBench3D,
  PixelFxBenchHybrid,
  PixelFxBenchSprite,
  PixelFxExplosionTest,
  PixelFxMeteorTest,
  PixelFxWaterTest,
} from './PixelFxExperiments';
import {
  MinecraftTengenDuelDiagnostic720p,
  MinecraftTengenDuelMotionOnly720p,
  MinecraftTengenDuelReviewSheet,
  MinecraftTengenStyleDuelTest,
  MinecraftTengenStyleDuelTest720p,
} from './TengenStyleDuel';
import {
  MinecraftTengenDuelV1vsV2AB,
  MinecraftTengenDuelV2Diagnostic720p,
  MinecraftTengenDuelV2Final1080p,
  MinecraftTengenDuelV2MotionOnly720p,
  MinecraftTengenDuelV2PixelPass720p,
  MinecraftTengenDuelV2ReviewSheet,
} from './TengenStyleDuelV2';
import {
  AnimStudioPocContactSheet,
  AnimStudioSwordPoc1080p,
  AnimStudioVsDuelV2AB,
} from './AnimStudioRigPoc';
import {
  Phase18DualMotionCinematic1080p,
  Phase18DualMotionCinematic720p,
  Phase18DualMotionContactSheet,
  Phase18DualMotionFixed1080p,
  Phase18DualMotionFixed720p,
  Phase18VsDuelV2AB720p,
} from './Phase18DualMotion';
import {
  PHASE19_SHOWCASE_FRAMES,
  Phase19ContactSheetPart1,
  Phase19ContactSheetPart2,
  Phase19DualPreview1080p,
  Phase19DualPreview720p,
  Phase19MotionShowcase720p,
  Phase19VsPhase18AB720p,
} from './Phase19CombatLibrary';
import {
  MinecraftAdvancedDualCombatV3,
  MinecraftAdvancedDualCombatV3Cinematic720p,
  MinecraftAdvancedDualCombatV3Fixed1080p,
  MinecraftAdvancedDualCombatV3Fixed720p,
  MinecraftAdvancedDualCombatV3HalfSpeed720p,
  MinecraftAdvancedDualCombatV3PixelFx1080p,
  Phase20VsPhase19AB720p,
} from './Phase20AdvancedCombat';
import {
  MinecraftCombatPolish20BCinematic1080p,
  MinecraftCombatPolish20BDebug720p,
  MinecraftCombatPolish20BFixed1080p,
  MinecraftCombatPolish20BHalfSpeed720p,
  Phase20BVsPhase20AAB720p,
} from './Phase20BCombatPolish';
import {
  MinecraftCombat20CContactInspect720p,
  MinecraftCombat20CFixed1080p,
  MinecraftCombat20CHalfSpeed720p,
  MinecraftCombat20CTrajectoryDebug720p,
  Phase20CVsPhase20BAB720p,
} from './Phase20CSwordCorrection';

const ThreeJsRoot = () => <>
  <Composition id="VoxelThreeJsTest" component={VoxelThreeJsTest} width={1920} height={1080} fps={30} durationInFrames={150}/>
  <Composition id="VoxelBusCinematic30s" component={VoxelBusCinematic30s} width={1920} height={1080} fps={30} durationInFrames={900}/>
  <Composition id="VoxelRigMotionTest" component={VoxelRigMotionTest} width={1920} height={1080} fps={30} durationInFrames={480}/>
  <Composition id="VoxelCharacterRedesignPreview" component={VoxelCharacterRedesignPreview} width={1280} height={720} fps={30} durationInFrames={4}/>
  <Composition id="VoxelSeatedPosePreview" component={VoxelSeatedPosePreview} width={1280} height={720} fps={30} durationInFrames={3}/>
  <Composition id="VoxelCharacterMotionTest" component={VoxelCharacterMotionTest} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="KairyuWalkTurnClip" component={KairyuWalkTurnClip} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="KairyuWalkTurnDebugClip" component={KairyuWalkTurnDebugClip} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="YuuSitStandClip" component={YuuSitStandClip} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="KairyuTurnNormal" component={KairyuTurnNormal} width={1280} height={720} fps={30} durationInFrames={75}/>
  <Composition id="KairyuTurnHalfSpeed" component={KairyuTurnHalfSpeed} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="KairyuTurnDebug" component={KairyuTurnDebug} width={1280} height={720} fps={30} durationInFrames={75}/>
  <Composition id="KairyuTurnV4vsV5" component={KairyuTurnV4vsV5} width={1280} height={720} fps={30} durationInFrames={75}/>
  <Composition id="KairyuReferenceMotionTest" component={KairyuReferenceMotionTest} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="KairyuReferenceMotionHalfSpeed" component={KairyuReferenceMotionHalfSpeed} width={1280} height={720} fps={30} durationInFrames={360}/>
  <Composition id="KairyuReferenceMotionDebug" component={KairyuReferenceMotionDebug} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="KairyuReferenceContactSheet" component={KairyuReferenceContactSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="KairyuReferenceVsV5" component={KairyuReferenceVsV5} width={1280} height={720} fps={30} durationInFrames={75}/>
  <Composition id="KairyuBlockbenchPreview" component={KairyuBlockbenchPreview} width={1920} height={1080} fps={30} durationInFrames={168}/>
  <Composition id="KairyuBlockbenchVsV5" component={KairyuBlockbenchVsV5} width={1280} height={720} fps={30} durationInFrames={75}/>
  <Composition id="KairyuBlockbenchTurnNormal" component={KairyuBlockbenchTurnNormal} width={1920} height={1080} fps={30} durationInFrames={78}/>
  <Composition id="KairyuBlockbenchTurnHalfSpeed" component={KairyuBlockbenchTurnHalfSpeed} width={1280} height={720} fps={30} durationInFrames={156}/>
  <Composition id="KairyuBlockbenchTurnVsV5" component={KairyuBlockbenchTurnVsV5} width={1280} height={720} fps={30} durationInFrames={78}/>
  <Composition id="KairyuRetargetNormal" component={KairyuRetargetNormal} width={1920} height={1080} fps={30} durationInFrames={90}/>
  <Composition id="KairyuRetargetVsProcedural" component={KairyuRetargetVsProcedural} width={1280} height={720} fps={30} durationInFrames={90}/>
  <Composition id="KairyuWalkRefinedP2" component={KairyuWalkRefinedP2} width={1920} height={1080} fps={30} durationInFrames={90}/>
  <Composition id="YuuSitStandRetargetP2" component={YuuSitStandRetargetP2} width={1920} height={1080} fps={30} durationInFrames={120}/>
  <Composition id="KairyuJogStopRetargetP2" component={KairyuJogStopRetargetP2} width={1920} height={1080} fps={30} durationInFrames={90}/>
  <Composition id="RetargetPhase2Sheet" component={RetargetPhase2Sheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="BusInteraction12sLowRes" component={BusInteraction12s} width={854} height={480} fps={30} durationInFrames={360}/>
  <Composition id="BusInteraction12s" component={BusInteraction12s} width={1920} height={1080} fps={30} durationInFrames={360}/>
  <Composition id="BusInteraction12sSheet" component={BusInteraction12sSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="FacialExpressionSheet" component={FacialExpressionSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="FacialNeutralComparison" component={FacialNeutralComparison} width={1280} height={720} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftFacialExpressionTest" component={MinecraftFacialExpressionTest} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="FacialBusDistanceCheck" component={FacialBusDistanceCheck} width={1280} height={720} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftNpcLibraryPreview" component={MinecraftNpcLibraryPreview} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftNpcCrowdTestLowRes" component={MinecraftNpcCrowdTest} width={854} height={480} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftNpcCrowdTest" component={MinecraftNpcCrowdTest} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="BusCinematic30sV1LowRes" component={BusCinematic30sV1} width={854} height={480} fps={30} durationInFrames={900}/>
  <Composition id="BusCinematic30sV1" component={BusCinematic30sV1} width={1920} height={1080} fps={30} durationInFrames={900}/>
  <Composition id="BusCinematic30sV1Sheet" component={BusCinematic30sV1Sheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftCombatMotionOnly" component={MinecraftCombatMotionOnly} width={854} height={480} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatVfxTestLowRes" component={MinecraftCombatVfxTest} width={854} height={480} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatVfxTest" component={MinecraftCombatVfxTest} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatVfxSheet" component={MinecraftCombatVfxSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftCombatMotionOnlyV2" component={MinecraftCombatMotionOnlyV2} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatVfxV2Preview" component={MinecraftCombatVfxV2} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatVfxV2" component={MinecraftCombatVfxV2} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatV1vsV2" component={MinecraftCombatV1vsV2} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftCombatV2ImpactCheck" component={MinecraftCombatV2ImpactCheck} width={1920} height={640} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftAdvancedCombatMotionOnly" component={MinecraftAdvancedCombatMotionOnly} width={1280} height={720} fps={30} durationInFrames={360}/>
  <Composition id="MinecraftAdvancedCombatReferenceTest720p" component={MinecraftAdvancedCombatReferenceTest} width={1280} height={720} fps={30} durationInFrames={360}/>
  <Composition id="MinecraftAdvancedCombatReferenceTest" component={MinecraftAdvancedCombatReferenceTest} width={1920} height={1080} fps={30} durationInFrames={360}/>
  <Composition id="MinecraftAdvancedCombatSheet" component={MinecraftAdvancedCombatSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftDragonPreview" component={MinecraftDragonPreview} width={1280} height={720} fps={30} durationInFrames={90}/>
  <Composition id="FulgurantLeapMotionOnly" component={FulgurantLeapMotionOnly} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="FulgurantLeap1to1Preview720p" component={FulgurantLeap1to1} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="FulgurantLeap1to1" component={FulgurantLeap1to1} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="FulgurantLeapStoryboardSheet" component={FulgurantLeapStoryboardSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PhainonMotionOnly" component={PhainonMotionOnly} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonMeteorBlockout" component={PhainonMeteorBlockout} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonStardeath720p" component={PhainonStardeathCinematic} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonStardeath1080p" component={PhainonStardeathCinematic} width={1920} height={1080} fps={30} durationInFrames={204}/>
  <Composition id="PhainonStardeathSheet" component={PhainonStardeathSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PhainonPixelGearPreview" component={PhainonPixelGearPreview} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonWingsSwordAB" component={PhainonWingsSwordAB} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonWingsSwordReviewSheet" component={PhainonWingsSwordReviewSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PhainonPixelGearFinal1080p" component={PhainonPixelGearFinal1080p} width={1920} height={1080} fps={30} durationInFrames={204}/>
  <Composition id="PhainonPixelV1vsV2AB" component={PhainonPixelV1vsV2AB} width={1280} height={720} fps={30} durationInFrames={115}/>
  <Composition id="PhainonPixelV1vsV2Sheet" component={PhainonPixelV1vsV2Sheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PhainonV3ReviewSheet" component={PhainonV3ReviewSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PhainonV3Preview720p" component={PhainonV3Preview720p} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonV3vsOriginalAB" component={PhainonV3vsOriginalAB} width={1280} height={720} fps={30} durationInFrames={204}/>
  <Composition id="PhainonV3Final1080p" component={PhainonV3Final1080p} width={1920} height={1080} fps={30} durationInFrames={204}/>
  <Composition id="PixelFxMeteorTest" component={PixelFxMeteorTest} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="PixelFxExplosionTest" component={PixelFxExplosionTest} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="PixelFxWaterTest" component={PixelFxWaterTest} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="MinecraftPixelFxComparison" component={MinecraftPixelFxComparison} width={1280} height={720} fps={30} durationInFrames={270}/>
  <Composition id="MinecraftPixelFxComparisonSheet" component={MinecraftPixelFxComparisonSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="PixelFxBench3D" component={PixelFxBench3D} width={1280} height={720} fps={30} durationInFrames={60}/>
  <Composition id="PixelFxBenchSprite" component={PixelFxBenchSprite} width={1280} height={720} fps={30} durationInFrames={60}/>
  <Composition id="PixelFxBenchHybrid" component={PixelFxBenchHybrid} width={1280} height={720} fps={30} durationInFrames={60}/>
  <Composition id="MinecraftTengenDuelMotionOnly720p" component={MinecraftTengenDuelMotionOnly720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelDiagnostic720p" component={MinecraftTengenDuelDiagnostic720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelReviewSheet" component={MinecraftTengenDuelReviewSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="MinecraftTengenStyleDuelTest720p" component={MinecraftTengenStyleDuelTest720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenStyleDuelTest" component={MinecraftTengenStyleDuelTest} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV2MotionOnly720p" component={MinecraftTengenDuelV2MotionOnly720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV2Diagnostic720p" component={MinecraftTengenDuelV2Diagnostic720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV2PixelPass720p" component={MinecraftTengenDuelV2PixelPass720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV2Final1080p" component={MinecraftTengenDuelV2Final1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV1vsV2AB" component={MinecraftTengenDuelV1vsV2AB} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftTengenDuelV2ReviewSheet" component={MinecraftTengenDuelV2ReviewSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="AnimStudioSwordPoc1080p" component={AnimStudioSwordPoc1080p} width={1920} height={1080} fps={30} durationInFrames={90}/>
  <Composition id="AnimStudioVsDuelV2AB" component={AnimStudioVsDuelV2AB} width={1280} height={720} fps={30} durationInFrames={90}/>
  <Composition id="AnimStudioPocContactSheet" component={AnimStudioPocContactSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="Phase18DualMotionFixed720p" component={Phase18DualMotionFixed720p} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="Phase18DualMotionCinematic720p" component={Phase18DualMotionCinematic720p} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="Phase18VsDuelV2AB720p" component={Phase18VsDuelV2AB720p} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="Phase18DualMotionContactSheet" component={Phase18DualMotionContactSheet} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="Phase18DualMotionFixed1080p" component={Phase18DualMotionFixed1080p} width={1920} height={1080} fps={30} durationInFrames={150}/>
  <Composition id="Phase18DualMotionCinematic1080p" component={Phase18DualMotionCinematic1080p} width={1920} height={1080} fps={30} durationInFrames={150}/>
  <Composition id="Phase19MotionShowcase720p" component={Phase19MotionShowcase720p} width={1280} height={720} fps={30} durationInFrames={PHASE19_SHOWCASE_FRAMES}/>
  <Composition id="Phase19ContactSheetPart1" component={Phase19ContactSheetPart1} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="Phase19ContactSheetPart2" component={Phase19ContactSheetPart2} width={1920} height={1080} fps={30} durationInFrames={1}/>
  <Composition id="Phase19DualPreview720p" component={Phase19DualPreview720p} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="Phase19DualPreview1080p" component={Phase19DualPreview1080p} width={1920} height={1080} fps={30} durationInFrames={180}/>
  <Composition id="Phase19VsPhase18AB720p" component={Phase19VsPhase18AB720p} width={1280} height={720} fps={30} durationInFrames={150}/>
  <Composition id="MinecraftAdvancedDualCombatV3Fixed720p" component={MinecraftAdvancedDualCombatV3Fixed720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftAdvancedDualCombatV3Fixed1080p" component={MinecraftAdvancedDualCombatV3Fixed1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftAdvancedDualCombatV3Cinematic720p" component={MinecraftAdvancedDualCombatV3Cinematic720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftAdvancedDualCombatV3" component={MinecraftAdvancedDualCombatV3} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftAdvancedDualCombatV3HalfSpeed720p" component={MinecraftAdvancedDualCombatV3HalfSpeed720p} width={1280} height={720} fps={30} durationInFrames={600}/>
  <Composition id="Phase20VsPhase19AB720p" component={Phase20VsPhase19AB720p} width={1280} height={720} fps={30} durationInFrames={180}/>
  <Composition id="MinecraftAdvancedDualCombatV3PixelFx1080p" component={MinecraftAdvancedDualCombatV3PixelFx1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombatPolish20BFixed1080p" component={MinecraftCombatPolish20BFixed1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombatPolish20BCinematic1080p" component={MinecraftCombatPolish20BCinematic1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombatPolish20BHalfSpeed720p" component={MinecraftCombatPolish20BHalfSpeed720p} width={1280} height={720} fps={30} durationInFrames={600}/>
  <Composition id="MinecraftCombatPolish20BDebug720p" component={MinecraftCombatPolish20BDebug720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="Phase20BVsPhase20AAB720p" component={Phase20BVsPhase20AAB720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombat20CFixed1080p" component={MinecraftCombat20CFixed1080p} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="Phase20CVsPhase20BAB720p" component={Phase20CVsPhase20BAB720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombat20CTrajectoryDebug720p" component={MinecraftCombat20CTrajectoryDebug720p} width={1280} height={720} fps={30} durationInFrames={300}/>
  <Composition id="MinecraftCombat20CContactInspect720p" component={MinecraftCombat20CContactInspect720p} width={1280} height={720} fps={30} durationInFrames={240}/>
  <Composition id="MinecraftCombat20CHalfSpeed720p" component={MinecraftCombat20CHalfSpeed720p} width={1280} height={720} fps={30} durationInFrames={600}/>
</>;

registerRoot(ThreeJsRoot);
