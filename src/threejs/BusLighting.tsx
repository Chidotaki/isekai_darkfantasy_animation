/** Shared lighting keeps both cinematic compositions in the same morning. */
export const BusLighting = () => <>
  <color attach="background" args={['#b3c8ca']}/>
  <fog attach="fog" args={['#b3c8ca',8,38]}/>
  <hemisphereLight args={['#c7dbe6','#8b8a7b',1.35]}/>
  <directionalLight name="Low morning sun through window" position={[-6,4,1.8]} intensity={3.7} color="#ffd6a0"
    castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-4} shadow-camera-right={4}
    shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-near={.1} shadow-camera-far={18}
    shadow-bias={-.00015} shadow-normalBias={.004} shadow-radius={5}/>
  <directionalLight name="Soft aisle bounce" position={[.7,1.8,4]} intensity={.85} color="#c4d7e5"/>
</>;
