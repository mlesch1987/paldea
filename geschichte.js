export const story = [
  ['c-1-6','Arena Moldrid','Arena',15,'moldrid',7,[[919,14],[917,14],[216,15,7]]],
  ['c-1-7','Herrscher der Steinklippe','Herrscher',16,'suedliche-zone-3',6,[[950,16]]],
  ['c-1-8','Arena Bolardin','Arena',17,'bolardin',12,[[548,16],[928,16],[185,17,12]]],
  ['c-2-0','Herrscher der weiten Himmel','Herrscher',20,'westliche-zone-1',3,[[962,20]]],
  ['c-2-1','Unlicht-Versteck','Team Star',21,'westliche-zone-1',17,[[624,21],[966,20,17]]],
  ['c-3-5','Arena Fermanca','Arena',24,'fermanca-city',13,[[940,23],[939,23],[404,23],[429,24,13]]],
  ['c-3-6','Feuer-Versteck','Team Star',27,'oestliche-zone-1',10,[[324,27],[966,26,10]]],
  ['c-4-4','Herrscher des verborgenen Stahls','Herrscher',29,'oestliche-zone-3',9,[[968,29]]],
  ['c-4-5','Arena Garrafosa','Arena',30,'garrafosa-city',11,[[976,29],[961,29],[740,30,11]]],
  ['c-5-3','Gift-Versteck','Team Star',33,'schmierhain',4,[[435,32],[89,32],[966,33],[966,32,4]]],
  ['c-5-4','Arena Mesclarra','Arena',36,'mesclarra',1,[[775,35],[982,35],[398,36,1]]],
  ['c-6-4','Arena Frigomonta','Arena',42,'frigomonta',8,[[354,41],[778,41],[972,41],[849,42,8]]],
  ['c-7-0','Herrscher der bebenden Erde','Herrscher',45,'brutzelwueste',5,[[990,45]]],
  ['c-7-2','Arena Asarilla','Arena',45,'asarilla',14,[[981,44],[282,44],[956,44],[671,45,14]]],
  ['c-7-3','Arena Montanata','Arena',48,'montanata',15,[[873,47],[614,47],[975,47],[334,48,15]]],
  ['c-8-0','Feen-Versteck','Team Star',51,'noerdliche-zone-3',18,[[184,50],[40,50],[927,51],[966,50,18]]],
  ['c-8-2','Herrscher der Drachentäuschung','Herrscher',57,'caldero-see',16,[[977,56],[978,57]]],
  ['c-8-3','Kampf-Versteck','Team Star',56,'noerdliche-zone-2',2,[[454,55],[448,55],[979,56],[766,55],[966,56,2]]],
  ['c-9-0','Peppers Geschichte abschließen','Finale',63,'cucharico-pfad',0,[]],
  ['c-9-1','Team-Star-Geschichte abschließen','Finale',63,'mesalona-city',0,[]],
  ['c-9-2','Top Vier und Champ besiegen','Finale',62,'pokemon-liga',0,[]],
  ['c-9-3','Nemilas letzten Kampf bestehen','Finale',66,'mesalona-city',0,[]],
  ['area','Zone Null erkunden','Finale',66,'zone-null',0,[]],
  ['c-9-5','Hauptgeschichte abschließen','Finale',67,'zone-null',0,[]],
].map(([id,title,kind,level,zone,type,opponents])=>({id,title,kind,level,zone,type,opponents}));

const routeGroups = [
  'cucharico cucharico-pfad meeresbuchthoehle suedliche-zone-1 pratolido mesalona-city',
  'moldrid suedliche-zone-2 suedliche-zone-4',
  'bolardin suedliche-zone-3 suedliche-zone-5',
  'westliche-zone-1 westliche-zone-2 puerto-marinedo brutzelwueste garrafosa-city',
  'oestliche-zone-1 oestliche-zone-2 fermanca-city',
  'oestliche-zone-3 pinchores schmierhain',
  'westliche-zone-3 mesclarra mesclores-passage',
  'suedliche-zone-6 asarilla-grotte asarilla frigomonta montanata',
  'caldero-see knusperwaldweg noerdliche-zone-1 noerdliche-zone-2 noerdliche-zone-3',
  'zone-null hoehlensystem-null pokemon-liga',
  'suedliches-meer-von-paldea oestliches-meer-von-paldea westliches-meer-von-paldea noerdliches-meer-von-paldea'
];
export const zoneStage = Object.fromEntries(routeGroups.flatMap((group,i)=>group.split(' ').map(zone=>[zone,i===10?3:i])));
const connections = [
  'cucharico cucharico-pfad','cucharico-pfad suedliche-zone-1','cucharico-pfad meeresbuchthoehle','suedliche-zone-1 pratolido',
  'suedliche-zone-1 mesalona-city','suedliche-zone-1 suedliche-zone-4','suedliche-zone-1 suedliche-zone-5',
  'mesalona-city suedliche-zone-2','mesalona-city suedliche-zone-3','mesalona-city pokemon-liga',
  'suedliche-zone-2 moldrid','suedliche-zone-2 suedliche-zone-4','suedliche-zone-2 westliche-zone-1',
  'suedliche-zone-3 bolardin','bolardin oestliche-zone-1','oestliche-zone-1 oestliche-zone-2',
  'oestliche-zone-2 fermanca-city','fermanca-city oestliche-zone-3','oestliche-zone-3 pinchores',
  'oestliche-zone-3 schmierhain','schmierhain mesclores-passage','mesclores-passage westliche-zone-3',
  'westliche-zone-1 garrafosa-city','garrafosa-city brutzelwueste','brutzelwueste puerto-marinedo',
  'puerto-marinedo westliche-zone-2','westliche-zone-3 mesclarra','mesclarra caldero-see',
  'asarilla-grotte asarilla','suedliche-zone-6 asarilla','westliche-zone-1 asarilla-grotte',
  'montanata frigomonta','montanata mesclores-passage','caldero-see knusperwaldweg',
  'caldero-see noerdliche-zone-3','zone-null hoehlensystem-null'
];
export const neighbors = zone => connections.map(pair=>pair.split(' ')).filter(pair=>pair.includes(zone))
  .map(pair=>pair.find(value=>value!==zone));
export const wish = [908,937,778,849,979,134];
export const rotation = 430;
export const stageCaps = [15,18,22,26,31,37,43,49,57,67];
