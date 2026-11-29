import {Sequence} from 'remotion';
import type {SubtitleCue} from './episodeTypes';

export const SubtitleOverlay=({cues=[]}:{cues?:readonly SubtitleCue[]})=><>
  {cues.map(cue=><Sequence key={cue.id} name={`Subtitle ${cue.id}`} from={cue.from} durationInFrames={cue.durationInFrames}>
    <div style={{position:'absolute',bottom:65,left:170,right:170,textAlign:'center',fontFamily:'Arial, sans-serif',fontSize:38,lineHeight:1.35,color:'white',whiteSpace:'pre-wrap'}}>
      <span style={{background:'rgba(0,0,0,.78)',padding:'10px 22px',boxDecorationBreak:'clone'}}>{cue.text}</span>
    </div>
  </Sequence>)}
</>;
