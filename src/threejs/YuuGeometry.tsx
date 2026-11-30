import {Block} from './voxel';

/** Geometry shared with the revised five-second prototype. Local head pivot at the neck. */
export const YuuHeadGeometry = ({blink = 0, gaze = 0, mouth = 0}: {blink?: number; gaze?: number; mouth?: number}) => (
    <group scale={[.89, .91, .9]}>
    <Block at={[0, .005, 0]} size={[.14, .095, .14]} surface="skinShade"/>
    <Block at={[0, .19, 0]} size={[.39, .36, .34]} surface="skin"/>
    <Block at={[0, .042, .008]} size={[.34, .065, .315]} surface="skin"/>
    <Block at={[0, .13, .174]} size={[.032, .037, .021]} surface="skinLight"/>
    <Block at={[.003, .079, .172]} size={[.056, .006 + mouth * .018, .005]} surface="skinShade"/>
    {([-1, 1] as const).map(s => <group key={s}>
      <Block at={[s * .204, .17, -.015]} size={[.04, .079, .085]} surface="skinShade"/>
      <Block at={[s * .213, .18, .018]} size={[.022, .042, .024]} surface="skin"/>
      <Block at={[s * .087, .239, .173]} size={[.083, .012, .005]} surface="hair" rotate={[0, 0, s * .035]}/>
      <Block at={[s * .087, .202, .173]} size={[.08, .037, .004]} surface="skinShade" shadow={false}/>
      <group position={[s * .087, .201, .177]} scale={[1, 1 - blink * .95, 1]}>
        <Block at={[0, 0, 0]} size={[.073, .026, .003]} surface="white" shadow={false}/>
        <Block at={[-.005 + gaze * .014, -.002, .003]} size={[.035, .025, .003]} surface="eyes" shadow={false}/>
        <Block at={[-.005 + gaze * .014, -.002, .005]} size={[.019, .023, .002]} surface="hair" shadow={false}/>
        <Block at={[-.011 + gaze * .014, .005, .007]} size={[.005, .005, .001]} surface="white" shadow={false}/>
      </group>
      <Block at={[s * .087, .217, .178]} size={[.078, .007, .004]} surface="hair" shadow={false}/>
      <Block at={[s * .184, .29, -.044]} size={[.045, .15, .27]} surface="hair"/>
      <Block at={[s * .177, .218, -.064]} size={[.041, .08, .13]} surface="hair"/>
    </group>)}
    <Block at={[0, .367, -.02]} size={[.414, .063, .36]} surface="hair"/>
    <Block at={[0, .266, -.173]} size={[.395, .22, .045]} surface="hair"/>
    {[
      [-.161, .327, .067, .095], [-.094, .326, .073, .115], [-.025, .311, .062, .135],
      [.034, .335, .056, .091], [.093, .349, .064, .070], [.154, .342, .064, .09],
    ].map(([x, y, w, h], i) => <Block key={i} at={[x, y, .172]} size={[w, h, .045]} surface="hair" rotate={[0, 0, -.10]}/>)}
    <Block at={[-.08, .405, -.025]} size={[.24, .035, .29]} surface="hair" rotate={[0, 0, -.045]}/>
    <Block at={[-.13, .424, -.06]} size={[.10, .025, .18]} surface="hairEdge" rotate={[0, 0, -.10]}/>
    <Block at={[.078, .405, -.045]} size={[.11, .032, .27]} surface="hair" rotate={[0, 0, -.06]}/>
    <Block at={[.112, .426, -.095]} size={[.045, .032, .09]} surface="hair" rotate={[0, 0, .16]}/>
    </group>
);

export const UniformJacket = () => <>
      <Block at={[0, .202, 0]} size={[.405, .421, .222]} surface="navy"/>
      <Block at={[0, .004, .012]} size={[.42, .065, .23]} surface="navy"/>
      <Block at={[0, .302, .116]} size={[.132, .205, .012]} surface="white"/>
      <Block at={[0, .362, .133]} size={[.036, .042, .014]} surface="tie" rotate={[0, 0, .08]}/>
      <Block at={[0, .278, .134]} size={[.032, .13, .014]} surface="tie"/>
      {([-1, 1] as const).map(s => <group key={s}>
        <Block at={[s * .073, .317, .132]} size={[.045, .19, .025]} surface="lapel" rotate={[0, 0, -s * .18]}/>
        <Block at={[s * .044, .401, .126]} size={[.055, .05, .025]} surface="white" rotate={[0, 0, s * .22]}/>
        <Block at={[s * .135, .077, .122]} size={[.092, .018, .016]} surface="lapel"/>
      </group>)}
      <Block at={[.136, .281, .126]} size={[.048, .05, .018]} surface="brass"/>
      <Block at={[.136, .283, .138]} size={[.025, .028, .007]} surface="navy"/>
      {[.17, .089].map(y => <Block key={y} at={[.012, y, .129]} size={[.014, .014, .012]} surface="brass"/>)}
</>;

export const PhoneGrip = ({thumb = 0}: {thumb?: number}) => <>
          <Block at={[0, 0, -.012]} size={[.092, .068, .038]} surface="white"/>
          <Block at={[0, .012, .023]} size={[.061, .067, .052]} surface="skin"/>
          <Block at={[-.045, .065, .002]} size={[.104, .185, .019]} surface="phone"/>
          <Block at={[-.045, .065, -.010]} size={[.091, .158, .004]} surface="screen" shadow={false}/>
          <Block at={[-.076, .131, .014]} size={[.022, .026, .008]} surface="rubber"/>
          <Block at={[-.076, .133, .020]} size={[.012, .012, .003]} surface="steel"/>
          {[0, .022, .044].map(y => <Block key={y} at={[-.013, y, .018]} size={[.052, .017, .022]} surface="skin"/>)}
          <Block at={[-.020 - thumb * .008, .049 + thumb * .017, -.020]} size={[.022, .043, .021]} surface="skinLight" rotate={[0, 0, -.2]}/>
</>;
