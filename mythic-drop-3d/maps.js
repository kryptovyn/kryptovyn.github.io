// 맵 다섯과 난이도 셋. 나오는 적 · 보스 · 시각은 2D 판(scripts/data/stages.gd)과 같은 값, 색과 소품은 3D 판에서 정함
// g: 어두운 풀 · 밝은 풀 · 얼룩 · 흙길(선형 색), gh 풀 키, gn 풀 수, b 울타리 나무 둘, p {소품:[개수, 크기, 막힘, 나무]}
const E={slime:.5,bat:1,brute:1,lobber:1,ghost:1,charger:1,shooter:1,golem:1,splitter:1}
export const MAPS=[
{id:'meadow',n:['초원','Meadow'],sky:0x9fd0f0,fog:[42,100],look:[.3,1.12],sun:[0xfff0d0,2.5],env:.55,g:[[.045,.2,.05],[.15,.36,.05],[.3,.44,.06],[.36,.215,.1]],gh:1,gn:1,b:['d_tree_round','d_tree_pine'],
p:{d_rock:[16,1.1,1],d_stump:[10,1.2,1],d_hide_bush:[34,1.35,0],d_flowers:[70,.8,0],d_tree_round:[9,3.3,1,1],d_tree_pine:[9,3.4,1,1]},
en:{slime:1,bat:1,alien:1,brute:1,harpy:1,lobber:1,vulture:1},mt:{bat:12,alien:30},mini:['ogre','boarking','mushking'],boss:'griffin',am:null,de:['slime','slime','bat','brute','alien','slime','armor','lobber'],c:['#8fd45a','#2f7a35']},
{id:'grave',n:['묘지','Graveyard'],sky:0x6a7aa8,fog:[31,88],look:[.34,1.16],sun:[0xb9c8ff,1.9],env:.5,g:[[.04,.09,.085],[.08,.16,.11],[.12,.14,.17],[.15,.125,.15]],gh:.8,gn:.55,b:['d_dead_tree','d_tree_pine'],
p:{d_tomb:[46,1.25,1],d_pumpkin:[26,.95,0],d_dead_tree:[16,3.4,1,1],d_rock:[8,1.1,1],d_stump:[8,1.2,1]},
en:{slime:.5,bat:2,ghost:2.3,splitter:1,spitbat:1,armor:1,cannon_slime:1},mt:{ghost:105},mini:['warlock','gravekeeper','pumpkinlord'],boss:'boneking',am:{c:[.5,1.7,1.2],s:.2,v:.7,n:9},de:['ghost','ghost','bat','brute','splitter','slime','golem','lobber'],c:['#8a93c9','#39405f']},
{id:'inferno',n:['지옥','Inferno'],sky:0xb4553a,fog:[33,94],look:[.32,1.1],sun:[0xffc79a,2.3],env:.5,g:[[.075,.03,.028],[.15,.06,.045],[.3,.085,.03],[.55,.13,.02]],gh:.55,gn:.22,b:['d_burnt_tree','d_lava_rock'],
p:{d_lava_rock:[26,1.5,1],d_fire_crystal:[24,1.35,1],d_burnt_tree:[18,3.3,1,1],d_rock:[8,1.2,1]},
en:{slime:.5,brute:2,charger:2.5,shooter:1.5,imp:1,lavablob:1,meteor:1},mt:{brute:75,charger:105},mini:['demon','ashgolem','salamander'],boss:'lavadragon',am:{c:[2.6,.8,.1],s:.2,v:1.6,n:14},de:['charger','slime','bat','brute','shooter','charger','golem','lobber'],c:['#ff8a4a','#7a2418']},
{id:'tundra',n:['설원','Tundra'],sky:0xc4e2f6,fog:[36,98],look:[.42,1.18],sun:[0xfff4e4,2.1],env:.5,g:[[.48,.6,.72],[.66,.75,.83],[.42,.58,.74],[.3,.45,.62]],gh:.5,gn:.16,b:['d_snow_pine','d_snow_pine'],
p:{d_snow_rock:[20,1.2,1],d_ice_crystal:[24,1.4,1],d_snow_pine:[20,3.5,1,1],d_stump:[8,1.2,1]},
en:{slime:.5,golem:1,splitter:2,ghost:.5,sniper:1,starjelly:1,thundercloud:1},mt:{splitter:75,ghost:300},mini:['yeti','icequeen','thunderking'],boss:'stormgiant',am:{c:[1.5,1.7,2],s:.17,v:-1.9,n:26,y:7},de:['splitter','slime','bat','brute','golem','splitter','ghost','lobber'],c:['#cfeaff','#5b8fc4']},
{id:'desert',n:['사막 유적','Desert Ruins'],sky:0xf0d6a2,fog:[40,102],look:[.36,1.08],sun:[0xffecc4,2.7],env:.5,g:[[.5,.32,.13],[.68,.46,.2],[.74,.54,.27],[.4,.25,.11]],gh:.7,gn:.07,b:['d_palm','d_cactus'],
p:{d_pillar:[26,2.5,1],d_cactus:[30,1.7,1],d_palm:[14,3.6,1,1],d_rock:[14,1.2,1]},
en:{slime:.5,brute:1.5,lobber:3,charger:1,bat:.6},mt:{bat:12,brute:90,lobber:120},mini:['mummyguard','sandgolem','sandlizard'],boss:'sandworm',am:{c:[1.1,.8,.42],s:.16,v:.2,n:12,w:5},de:['lobber','slime','bat','brute','charger','lobber','golem','shooter'],c:['#ffd98a','#b07830']}]
export const DIF=[{n:['노멀','Normal'],k:2,xr:1.5,sr:1.4,sr0:1,dm:1,dm0:.7,hp:1,sp:1,num:1,pace:1,dr:1,lu:0,pw:0},{n:['나이트메어','Nightmare'],k:1,dm:2,hp:1.4,sp:1.1,num:1.25,pace:1.25,dr:1.15,lu:.75,pw:2000},{n:['헬','Hell'],k:1,dm:5,hp:2.1,sp:1.25,num:1.5,pace:1.5,dr:1.3,lu:2,pw:3000}]
