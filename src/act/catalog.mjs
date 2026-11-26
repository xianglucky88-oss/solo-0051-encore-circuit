export const acts = [
  ['pulse','踏光','beat',2,4], ['silk','丝风','lyric',1,3], ['echo','叠声','craft',2,5],
  ['brass','铜雨','beat',3,6], ['hush','深呼吸','lyric',0,1], ['shadow','纸影','craft',1,3],
  ['storm','合奏风暴','beat',4,8], ['moon','迟月','lyric',2,5], ['frame','空框','craft',3,7],
  ['glow','夜灯','lyric',1,3], ['thread','轻丝结','craft',1,2], ['skip','擦肩','beat',1,3]
].map(([id, name, style, cost, power]) => ({id, name, style, cost, power}));
export const styles = {beat:'律动', lyric:'抒情', craft:'实验'};
