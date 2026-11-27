export const sections = [
  {id:'floor', name:'池座', favorite:'beat'}, {id:'ring', name:'环廊', favorite:'lyric'},
  {id:'loft', name:'高台', favorite:'craft'}
];
export function initialCrowd() {
  return Object.fromEntries(sections.map(({id}) => [id, {heat:0, total:0, stake:0}]));
}
