// Absolute scene time in seconds. A blink does not change the expression track.
export const acting=[
  {at:0,expression:'neutral'},
  {at:.61,blink:true},
  {at:1.14,gaze:'right',transition:.14},
  {at:1.24,expression:'serious',intensity:.64,transition:.44},
  {at:2.09,gaze:{x:-.83,y:.64},transition:.16},
  {at:2.36,expression:'surprised',transition:.21},
  {at:3.18,blink:{duration:.15,amount:.8}},
  {at:3.27,gaze:{x:-.48,y:.22},transition:.33},
  {at:3.71,expression:'worried',transition:.65},
  {at:4.88,gaze:'down',transition:.26},
  {at:5.1,expression:'sad',intensity:.83,transition:.68},
  {at:6.38,blink:{duration:.4}},
  {at:6.64,gaze:'forward',transition:.24},
  {at:6.82,expression:'neutral',transition:.55},
  {at:7.75,expression:'determined',transition:.46},
  {at:8.48,gaze:{x:-.3,y:.02},transition:.24},
  {at:9.32,blink:true},
  {at:9.42,expression:'soft_smile',intensity:.86,gaze:'forward',transition:.7},
  {at:10.87,expression:'neutral',transition:.79}
];
export const walking=[
  {expression:'neutral'},{at:.37,gaze:'left',transition:.22},
  {at:.52,expression:'surprised',intensity:.84,transition:.24},
  {at:1.08,blink:true},{at:1.28,expression:'worried',transition:.55},
  {at:2.24,gaze:'forward',transition:.24},{at:2.86,blink:{duration:.24}},
  {at:2.98,expression:'determined',transition:.43},
  {at:4.05,expression:'neutral',transition:.62}
];
