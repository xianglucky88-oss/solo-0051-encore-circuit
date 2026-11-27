export const sections = [
  {id:'floor', name:'池座', favorite:'beat'}, {id:'ring', name:'环廊', favorite:'lyric'},
  {id:'loft', name:'高台', favorite:'craft'}
];

const suffixes = ['甲', '乙'];

export function initialCrowd() {
  return Object.fromEntries(sections.map(({id, name, favorite}) => [id, {
    heat:0, total:0,
    groups:suffixes.map((suffix, index) => ({
      id:`${id}-${index + 1}`, name:`${name}${suffix}`, home:id, favorite, heat:0
    }))
  }]));
}
