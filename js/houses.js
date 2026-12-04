'use strict';
/* ---------- 家と屋根 ---------- */
const houseRes=h=>S.res.filter(r=>h.set.has((r.y|0)*W+(r.x|0)));
const COMFMAX=300;// 住み心地の上限
// 住み心地（0〜300）：ベッド・家具・床・人数で決まる。高いとよく眠れて、低いとたのしさが下がる
const COMFR={rockart:1,jar:1,torch:1,clover:1,bellf:1,salvia:1,lily:1,tanpopo:1,ayame:1,iwakagami:1,tsukimi:1,lotus:1,lamp:2,vane:2};/* 家の外でも住み心地に入る範囲（マス） */
const COMFY={tsubo:6,rel_kui:5,rel_tsuru:5,rel_ningyo:5,rel_kagami:5,rel_suisho:5,rel_bin:5,rel_nafuda:5,rel_sekiban:5,rel_fuigo:5,rel_suzu:5,gekkolamp:5,hotarukago:4,shitone:8,tsukimidai:6,terraceseat:6,madobachi:6,canallamp:5,araiba:5,shimahammock:6,fusenya:6,kagoisu:5,kazakadan:4,kazelamp:5,oldlantern:6,doki:6,g_w_kinoko:6,g_w_acorn:5,g_w_clover:8,g_w_shelf:8,g_w_stump:10,g_e_planter:6,g_e_lantern:5,g_e_bath:8,g_e_arch:8,g_e_geode:12,g_f_hanger:6,g_f_lamp:5,g_f_table:8,g_f_screen:8,g_f_sofa:12,g_k_fan:4,g_k_egg:6,g_k_screen:8,g_k_chest:6,g_s_jelly:5,g_s_vanity:6,g_s_table:8,g_s_tank:10,g_s_sofa:12,cooktable:4,joro:3,taru:3,asabukuro:3,makidana:3,kabebukuro:3,takebench:5,takeakari:5,andon:5,shishiodoshi:6,hoshirug:5,mimamori:6,yomawari:6,oyasumi:8,yonaka:10,toro:6,stool:2,pouf:3,achair:5,ltable:5,rug1:5,sofa1:6,rug2:6,tub:3,sink:4,crate:3,monstera:10,shelf1:12,wreath:10,curtain1:10,cabinet:12,paint2:10,shelf2:13,curtain2:10,paint3:10,wshelf:12,paint1:14,bathtub:16,candle:3,lantern:5,flamp:6,window:5,bed:10,table:8,dtable:12,chair:4,oven:6,lamp:6,torch:4,bench:5,jar:5,rockart:5,chochin:6,furin:8,ema:8,komainu:10,kadomatsu:10,vane:4,clover:4,bellf:4,salvia:4,lily:4,lotus:4,stor:3,mbox:3};
const DECAYW=new Set(['hwall','bamboowall','canvaswall','acaciawall','timberwall','adobewall','yakiwall','canalwall','rockwall','mosswall','moonwall','logwall','plasterwall','brickwall','yozorawall']),WEBCOMF=5;/* 朽ちた壁になる家の壁（石の塀はならない）。クモの巣1つで住み心地-5 */
const decayed=j=>{const o=S.obj[j];return DECAYW.has(o)&&S.hp[j]!=null&&S.hp[j]<=BL[o].hp/2};/* 朽ちた壁：じょうぶさが半分以下の家の壁（家の壁にならない） */
function decayCheck(j){/* コワイノにたたかれて朽ちたら、その家は家でなくなる */if(!(S.hp[j]>0)||!decayed(j))return;const hb=HOUSES.find(h=>h.set.has(j));if(hb){recount();if(typeof houseBreakFlee==='function')houseBreakFlee(hb)}}
function houseComfort(h){let bed=0,furn=0,fl=0,n=0;const seen=new Set(),PT={},pa=(o,v)=>{PT[o]=(PT[o]||0)+v};/* PT：家具ごとの点（住み心地のくわしい計算 comfyPop で出す） */
  const kc={};for(const j of h.inside){n++;if(S.floor[j])fl++;const o=S.obj[j];if(!o)continue;if(BEDSET.has(o)){bed++;continue}/* ベッド（よぞらのベッドも）は数だけ */if(!COMFY[o])continue;{kc[o]=(kc[o]||0)+1;const v=COMFY[o]*(kc[o]>2?.5:1);furn+=v;pa(o,v);seen.add(o)}}/* 同じ家具は2つまで。3つ目からは半分 */
  for(const o of rugsIn(h.inside)){if(!COMFY[o])continue;kc[o]=(kc[o]||0)+1;const v=COMFY[o]*(kc[o]>2?.5:1);furn+=v;pa(o,v);seen.add(o)}/* ラグ（家の中に1マスでもかかっていれば） */
  {const M=2;for(let y=h.y0-M;y<=h.y1+M;y++)for(let x=h.x0-M;x<=h.x1+M;x++){if(x<0||y<0||x>=W||y>=H)continue;const j=y*W+x;if(h.set.has(j))continue;const o=S.obj[j],rg=COMFR[o];if(!rg||!COMFY[o])continue;const d=Math.max(h.x0-x,x-h.x1,h.y0-y,y-h.y1,0);if(d>rg)continue;kc[o]=(kc[o]||0)+1;const v=COMFY[o]*(kc[o]>2?.5:1);furn+=v;pa(o,v);seen.add(o)}}/* かざりは、家のそば（ものごとの範囲）にあっても住み心地に入る */
  {let wn=0;for(const j of h.set)if(S.win&&(S.win[j]===1||S.win[j]==='curtain1'||S.win[j]==='curtain2'))wn++;/* カーテンの下にも窓がある */if(wn){const v=COMFY.window*Math.min(wn,2)+COMFY.window*.5*Math.max(0,wn-2);furn+=v;pa('window',v);seen.add('window')}}/* 窓 */
  for(const j of h.set){const p=S.win&&S.win[j];if(p&&p!==1&&COMFY[p]){kc[p]=(kc[p]||0)+1;const v=COMFY[p]*(kc[p]>2?.5:1);furn+=v;pa(p,v);seen.add(p)}}/* 壁にかけた絵 */
  const cap=houseCap(h),over=Math.max(0,bed-cap);/* きゅうくつかどうかは、ベッドの数で決まる */
  let lit=false;for(let y=h.y0-1;y<=h.y1+1&&!lit;y++)for(let x=h.x0-1;x<=h.x1+1;x++){if(x<0||y<0||x>=W||y>=H)continue;if(LIGHTF.has(S.obj[y*W+x])){lit=true;break}}/* 家の中か、すぐそばに灯り */
  let rs=0;const RS=[];for(const[k,p]of[['shosai',.1],['living',.1],['dinroom',.05],['daidokoro',.05],['nedoko',.05]])if(SPOTI.some(t=>t.sp.k===k&&h.inside.has(t.j)&&t.sp.need.every((nd,i)=>t.found[i].filter(q=>h.inside.has(q)).length>=nd[1]))){rs+=p;RS.push([k,p])}/* そろった物が、ぜんぶその家の中にあるときだけ *//* しょさい・リビング：住み心地+10%、ダイニング・だいどころ・ねどこ：+5% */
  let webs=0;if(S.web)for(const j of h.inside)if(S.web[j]!=null)webs++;/* クモの巣 */
  const bp=typeof bpHouseName==='function'&&bpHouseName(h)?BPCOMF:0,pc=typeof pathA==='function'?pathA('comf'):0,flp=(n?fl/n:0)*45;
  const ev=S.evComf&&dayNo()<S.evComf&&typeof EVCOMF!=='undefined'?EVCOMF:0;/* 大そうじのあと（ev-show.js） */const v=Math.round(Math.max(0,Math.min(COMFMAX,(15+bp+pc+ev+Math.min(210,furn)+flp-over*105-(lit?0:60))*(1+rs)-webs*WEBCOMF)));/* 上限は300 */
  return{v,bed,cap,lit,kinds:seen.size,floorPct:n?Math.round(fl/n*100):0,over,webs,why:{bp,pc,ev,furn,PT,kc,fl,n,flp,rs,RS}}}



const LIGHTF=new Set(['g_w_acorn','g_e_lantern','g_f_lamp','g_s_jelly','torch','lamp','lantern','oldlantern','candle','flamp','yomawari','toro','takeakari','andon']);/* 灯りになる家具 */
// すきな家具：その家具が家にあると、そのせいれいにとっての住み心地が上がる（名前から決まる）
const LIKEF=['rockart','jar','vane','bench','table','torch','candle','lantern','sofa1','achair','rug1','monstera','shelf1','paint1','curtain1','birdbath','parasol','stool','pouf'];
/* 新しいせいれいが来たときのひとこと。性格：木=げんき・土=のんびり・火=らんぼう（あねご／あにき）・水=知的・風=キザで自由人 */
const HELLO={wood:["#wave|やっほー！ $だよ！ よろしくね！", "#wave|わーい、緑のにおいがする！ $だよ、よろしく！", "はじめまして、$だよ！ いっぱい植えるね！", "来たよー！ $っていうんだ。なにしてあそぶ？", "$、ただいま到着！ 今日からここのせいれいだよ！", "#surprise|わあ、ひろーい！ $だよ、走りまわってもいい？", "#wave|こんにちは！ $だよ。お花、いっぱい咲かせようね！", "$だよ！ 元気だけは、だれにも負けないよ！", "#wave|ねえねえ、ここが新しいおうち？ $だよ、よろしくね！", "$参上！ 木も花も、ぼくにおまかせ！"],
 earth:["#surprise wave|ふわぁ…。$だよぉ。よろしくねぇ。", "ここ、土があったかいねぇ。$だよぉ、のんびりいこうねぇ。", "#wave|あわてない、あわてない…。$だよぉ、よろしくねぇ。", "$だよぉ。…ちょっとお昼寝してから、はたらくねぇ。", "いい土のにおいだねぇ。$っていうんだぁ。", "ゆっくり来たら、おそくなっちゃったぁ。$だよぉ。", "$だよぉ。畑のことなら、まかせてねぇ。", "ふぅ…ついたぁ。$だよぉ。ここ、落ち着くねぇ。", "#wave|おひさまがきもちいいねぇ。$だよぉ、よろしくねぇ。", "$だよぉ。みんなで、のんびりやろうねぇ。"],
 fireA:["#alarm|あたしは$！ 夜の「コワイノ」は、あたしが追いはらってやるよ！", "へえ、いい村じゃないか。$だよ、夜はあたしにまかせときな！", "$だ！ ぐずぐずしてると、置いてくよ！", "$だよ。あたしが来たからには、もう安心しな！", "ちょいと、寒いねここは。$だ、あっためてやるよ！", "$さ。弱いせいれいをいじめるやつは、あたしがゆるさないよ！", "#wave|あんたが守り神かい？ $だ、よろしく頼むよ！", "$だ！ ケンカも料理も、あたしにまかせな！", "#alarm|ふん、「コワイノ」が出るって？ $が相手してやるよ！", "$だよ。めんどうはまとめて見てやるから、ついてきな！"],
 fireB:["#alarm|おう、$だ！ 「コワイノ」が出たら、おれが追いはらってやる！", "#wave|へっ、おれが来たからには安心しな！ $だ、よろしくな！", "$だ！ ケンカなら、いつでも買ってやるぜ！", "$だ。夜の見回りは、おれにまかせとけ！", "#wave|おう、守り神！ $だ、よろしく頼むぜ！", "$さまのお出ましだ！ さっさと仕事をよこしな！", "へっ、しけた村だな。$が、もりあげてやるよ！", "$だ！ 弱っちいやつは、おれがまもってやる！", "#alarm|「コワイノ」？ 上等だ。$が朝まで村を守ってやる！", "$だ！ 腹がへったら、おれがなんか焼いてやるよ！"],
 water:["はじめまして、$です。この土地の水の流れ、興味深いですね。", "$です。水やりの効率なら、わたしにおまかせください。", "#nod wave|なるほど、ここが…。$です。よろしくおねがいします。", "$と申します。まずは、この土地の水場を調べさせてください。", "#wave|こんにちは、$です。畑の水分量が、少し気になりますね。", "$です。計算どおりなら、ここはもっと豊かになりますよ。", "#sigh|はじめまして。$です。知りたいことがあれば、なんでもどうぞ。", "$です。水は、命の源ですからね。大切に使いましょう。", "#wave|ふむ、空気が乾いていますね。$です、よろしくおねがいします。", "$です。この村の記録、あとで読ませてもらえますか？"],
 wind:["やあ、いい風が吹いているね。$だ。以後、お見知りおきを。", "#wave|フッ……風にのっていたら、ここに着いてしまってね。$だよ。", "$だ。気が向いたところに行く。それが、ぼくのやり方さ。", "ふむ、いい村だね。$だよ。しばらく、ここにいようかな。", "#joy|$だよ。空は、どこまでもつづいているのさ。知っていたかい？", "ごきげんよう。$と申します。決まりごとは、少しにがてでね。", "この丘を渡る風は、なかなか上品だね。$だよ。", "#joy|ようこそ、ではなく…お招きありがとう、かな。$だよ。", "$だ。ふしぎな種を見つけたら、真っ先にとどけよう。…気が向いたらね。", "#wave|風のうわさで、ここを知ったんだ。$だよ、よろしく。", "$だよ。この村の空は、ぼくが守ろう。…好きにやらせてもらうけどね。", "#joy|フッ……いい風だ。$だよ、気に入ったよ。"]};
const BACKL={wood:["#joy|ふっかつ！ また会えてうれしいよ！", "わーい、もどってこられた！ またいっぱい遊ぼうね！", "#joy|守り神さまが呼んでくれたんだね！ ありがとう！", "もどってきたよ！ やっぱりここが大好き！", "また会えたね！ 今度は気をつけるよ！"],earth:["#surprise|ふわぁ…ながーいお昼寝してたみたいだねぇ。", "#joy|また呼んでくれたんだぁ。ありがとうねぇ。", "#wave|もどってこられたよぉ。のんびり、またよろしくねぇ。", "ん…ここは…。あぁ、みんなのところだねぇ。", "#joy|またみんなに会えて、うれしいなぁ。"],fireA:["ふん、あたしがこれくらいでくたばるもんかい！", "呼んでくれて、ありがとよ。借りは返すよ！", "#danger|もどったよ！ さあ、やられた分をとりかえすよ！", "また会えたね。今度は、だれにも負けないよ！", "ちょいと休んでただけさ。さあ、はたらくよ！"],fireB:["へっ、おれがこれくらいでくたばるかよ！", "呼んでくれて、ありがとな。この借りは返すぜ！", "#danger|もどったぜ！ やられた分、きっちりとりかえす！", "ちょっと休んでただけだ。さあ、暴れるぞ！", "また会えたな。今度こそ、負けねえ！"],water:["#joy|もどってこられたようですね。呼んでくださって、ありがとうございます。", "前回の反省は、しっかり活かします。", "#wave|ふむ…意識がもどりました。またよろしくおねがいします。", "#joy|また、みなさんと過ごせるのですね。うれしいです。", "消えていたあいだのこと、あとで教えてくださいね。"],wind:["フッ……風はまた、この村に吹くのさ。", "#joy|ただいま。ちょっと遠くまで、とんでいたみたいだ。", "また呼んでくれたんだね。光栄だよ。", "#wave|少し遠回りをしてしまったね。やっぱり、ここの風がいちばんさ。", "風は消えないのさ。…さて、どこに行こうかな。"]};
const KEYBACK={'フウ':['フッ……少し遠回りをしてしまったよ。','風は消えないさ。また、この村に吹くよ。','#wave|ただいま。……きみたちの顔が、見たくなってね。']};/* キーキャラごとの、もどったときのひとこと（なければ性格ごとの BACKL） */
const KEYHELLO={'ノドカ':'#surprise|ふわぁ…。よく寝たぁ。ここが新しいおうちかなぁ。','ホノ':'#wave|ホノだ！ へっ、思ったより、あったけえ村じゃねえか。よろしくな！','アオ':'アオと申します。……この土地の水の流れ、さっそく調べさせてください。','フウ':'フウだよ。……フッ、ここは風の通りが、なかなか悪くないね。','シズク':'…はじめまして。シズクと申します。温泉の湯気に、水の力を感じたものですから。'};
const DEATHL2={wood:n=>[n+'が…！','…ふつうのせいれいは、このままじゃもどってこないんだって。オオカゲが落とす「めぶきのしずく」があれば、べつだけど…。','#danger|おなかをすかせないように、「コワイノ」からも守ってあげなきゃ…。'],
 earth:n=>[n+'#teary|が…消えちゃったねぇ…。','…ふつうのせいれいは、このままだと、もどってこないんだよぉ。オオカゲが落とす「めぶきのしずく」があれば、よみがえれるかもねぇ。','みんなのこと、もっと大事にしようねぇ…。'],
 fireA:n=>[n+'#danger|！ …ちくしょう、やられちまったか。','消えたせいれいは、このままじゃもどってこない。オオカゲが落とす「めぶきのしずく」でもなけりゃね。','…二度とこんな思いはさせないよ。守りをかためな。'],
 fireB:n=>[n+'#danger|！ …くそっ、やられちまったか。','消えたやつは、このままじゃもどってこねえ。オオカゲが落とす「めぶきのしずく」があれば、話はべつだ。','…二度とこんな思いはさせねえ。守りをかためようぜ。'],
 water:n=>[n+'が…消えてしまいました。','残念ですが、このままでは、もどってきません。オオカゲが落とす「めぶきのしずく」があれば、よみがえらせられます。','食料と守りを、見なおしておきましょう。'],
 wind:n=>[n+'が…風に消えてしまった。','フッ……このままでは、もどってこない。オオカゲが落とす「めぶきのしずく」があれば、べつだけどね…。','…もう、だれも、いなくならないでほしいな。']};
const MEBUKIL={wood:['それ、「めぶきのしずく」だ！ オオカゲがためこんでた、いのちの力なんだって。','#teary|これを使うと、消えちゃったせいれいがもどってきてくれるんだ！'],
 earth:['それ、「めぶきのしずく」だねぇ。オオカゲがためこんでた、いのちの力なんだってぇ。','#teary|これを使うと、消えちゃったせいれいがもどってきてくれるんだよぉ。'],
 fireA:['そいつは「めぶきのしずく」だね。オオカゲがためこんでた、いのちの力さ。','こいつを使えば、消えたせいれいがもどってくるよ。大事にしな。'],
 fireB:['そいつは「めぶきのしずく」だな。オオカゲがためこんでた、いのちの力だ。','こいつを使えば、消えたせいれいがもどってくるぜ。'],
 water:['それは「めぶきのしずく」です。オオカゲがためこんでいた、いのちの力ですね。','これを使えば、消えたせいれいがもどってきてくれます。'],
 wind:['フッ……それは「めぶきのしずく」。オオカゲがためこんでいた、いのちの力さ。','これを使えば、消えたせいれいが、もどってくるよ。なくさないでおくれ。']};
/* 消えたキーキャラは、神殿から1日に1人ずつ、先に消えた子から呼びもどせる。先に待っている子がいれば「次の朝」とは言わない */
function backFirst(n){const B=(S.buried||[]).filter(q=>isKey(q.name)),i=B.findIndex(q=>q.name===n);return i<=0}
const backWhen=n=>backFirst(n)?'つぎの朝、':'何日かしたら、';
const DEATHL={wood:n=>[n+'が…！','…でも、だいじょうぶ。',backWhen(n)+n+'は、きっともどってくるんだ。','新しいなかまより先に、'+n+'がもどってくるからね。'],
 earth:n=>[n+'#teary|が…消えちゃったねぇ…。','…でも、だいじょうぶだよぉ。',backWhen(n)+n+'は、きっともどってくるんだぁ。','新しいなかまより先に、'+n+'がもどってくるよぉ。'],
 fireA:n=>[n+'#danger|！ …ちくしょう、やられちまったか。','しょげてる場合じゃないよ。',backWhen(n)+n+'は、きっともどってくるよ。','新しいなかまより先に、'+n+'がもどってくる。待ってな。'],
 fireB:n=>[n+'#danger|！ …くそっ、やられちまったか。','しょげてる場合じゃねえ。',backWhen(n)+n+'は、きっともどってくるぜ。','新しいなかまより先に、'+n+'がもどってくる。待ってろよ。'],
 water:n=>[n+'が…消えてしまいました。','落ち着いてください。',backWhen(n)+n+'は、きっともどってきます。','新しいなかまより先に、'+n+'がもどってくるはずです。'],
 wind:n=>[n+'が…風に消えてしまった。','フッ……だいじょうぶさ。',backWhen(n)+n+'は、きっともどってくるよ。','新しいなかまより先に、'+n+'がもどってくる。気長に待とう。']};
function elemKey(r){if(KEYVR[r.name]&&KEYVR[r.name].pk)return KEYVR[r.name].pk;let h=0;for(const ch of r.name)h=(h*17+ch.charCodeAt(0))>>>0;return r.elem==='fire'?(WD===KUSA?'fireB':h%2?'fireA':'fireB'):r.elem==='wind'?'wind':r.elem}/* 火のせいれいは名前で、あねご／あにき。風のせいれいは1つ（キザで自由人） */
function sayLine(r){const L=[],fav=FOODS[favDish(r)],m=bestMate(r);
  if(r.coffin||r.act&&(r.act.type==='bury'||r.act.type==='pray'))return 'さみしいなぁ…';/* お墓へ向かう・埋葬するあいだ、タップしたときのひとこと */
  if(r.hunger<150)return 'おなかすいた…';if(r.energy<25)return 'ねむたいなぁ…';
  if(isNight()&&S.enemies.some(e=>e.spawned&&!e.dead))return r.elem==='fire'?'「コワイノ」なんて、こわくない！':fighter(r)?'こわいけど、村をまもるよ！':'「コワイノ」、こわいね…';
  if(BOXL.length&&S.food<3)return '箱の食べ物が、もうすぐからっぽだよ';
  if((r.cryU||0)>S.t)return 'さみしいなぁ…';
  if(S.today)L.push({hosaku:'きょうは畑がにぎやか！',oshaberi:'きょうは、おしゃべりしたい気分！',odayaka:'今夜は静かになりそう',kaze:'風がつよいね！ 種がとんでくるよ',kami:'カミサマが来てるよ！',hoshi:'今夜は星がきれいなんだって',mono:'落とし物、さがしにいこう！'}[S.today]);
  if(S.ns&&S.ns.rw&&hour()<12)L.push('ゆうべは、ぶじでよかった！');
  if(!HOUSES.length)L.push('みんなの家、ほしいなぁ');
  if(GRASSN>=450)L.push('みどりがいっぱいで、うれしいな');else if(GRASSN<60)L.push('もっと草花がふえるといいな');
  if(m)L.push(m.name+'とあそぶの、たのしい！');
  const fi=prefKnown(r,'fd')?L.length:-1;/* 好きな料理は、食べてわかるまで言わない */if(fi<0);else if((S.fs[favDish(r)]||0)>0)L.push('箱に'+fav.name+'がある！ たのしみ');else L.push(fav.name+'が食べたいなぁ');
  if(r.fun>=80)L.push('ここでのくらし、たのしいよ');
  const li=prefKnown(r,'lk')?L.length:-1;/* 好きな遊びは、遊んでわかるまで言わない */if(li>=0)L.push(LIKES[r.like]+'がすき！');
  const i=(Math.floor(S.t/30)+r.id)%L.length;SAYPK=i===fi?'fd':i===li?'lk':null;/* 好みを言ったひとこと（prefs.js） */return L[i]}
let SAYPK=null;/* 村のようすで、ひとことが変わる */
function helloLine(r){const k=elemKey(r);
  if(r.back)return pickFresh('back:'+r.name,KEYBACK[r.name]||BACKL[k]);/* もどったときのひとことは、ぜんぶ出しおわるまで同じ物を出さない */if(KEYHELLO[r.name])return KEYHELLO[r.name];return pick(HELLO[k]).replace('$',r.name)}
const likeF=r=>{if(r.lf&&BL[r.lf])return r.lf;let h=2166136261;for(const ch of r.name+(r.id||0))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;h^=h>>>13;h=Math.imul(h,2246822507)>>>0;h^=h>>>16;r.lf=LIKEF[(h>>>0)%LIKEF.length];return r.lf};/* 好きな家具：ひとりずつちらばる（一度決まったら変わらない） */
const hasLikeF=(h,r)=>{const f=likeF(r);for(const j of h.inside)if(S.obj[j]===f)return true;if(S.win)for(const j of h.set)if(S.win[j]===f)return true;/* 壁にかける物（絵・カーテン） */return RUGS.has(f)&&rugsIn(h.inside).includes(f)};
const likeExtra=(h,r)=>{const f=likeF(r),pt=COMFY[f]||0;if(!pt)return 0;let n=0,t=0;for(const j of h.inside)if(S.obj[j]===f){n++;t+=pt*(n>2?.5:1)}if(RUGS.has(f))for(const o of rugsIn(h.inside))if(o===f){n++;t+=pt*(n>2?.5:1)}if(S.win)for(const j of h.set)if(S.win[j]===f){n++;t+=pt*(n>2?.5:1)}/* 壁にかけた絵・カーテン */return t};/* 好きな家具は、その家具のぶんの住み心地ポイントが2倍 */
const comfyFor=(h,r,C)=>Math.min(COMFMAX,(C||houseComfort(h)).v+likeExtra(h,r));
const comfyStars=v=>'★'.repeat(Math.min(5,Math.max(1,Math.ceil(v/(60)))))+'☆'.repeat(5-Math.min(5,Math.max(1,Math.ceil(v/(60)))));
/* 家の広さで、ちょうどいい人数が決まる（中のマス4つで1人） */
const OWNABLE=o=>!!o&&(SEATS.includes(o)||!!(BL[o]&&BL[o].play)||o==='bathtub'||o==='onsen'||COOKST.has(o));/* つかうせいれいをきめられる家具：いす・ベンチ・遊び家具・おふろ・料理の家具（ベッド・見張り台はべつ） */
/* しごと場の担当：伐採場・採石場は2人まで、炉は火のせいれい1人。担当がきまっていれば、担当だけが働く（村にいなければ、だれでも） */
const JOBST={lumber:2,quarry:2,smelter:1,mill:1,loom:1},NARET=270,NAREMAX=5,NAREUP=2;/* なれは、時計の3時間（270）働くごとに1つ。1つで、そのしごと場でのはたらく速さ+2 */
const jobOwners=j=>{const L=(S.jobOwn||{})[anc(j)];return L?S.res.filter(q=>L.includes(q.id)&&!q.hidden):[]},jobFor=(j,r)=>{const o=jobOwners(j);return !o.length||o.includes(r)};
function jobOf(r){const J=S.jobOwn||{};for(const k in J)if(J[k].includes(r.id)&&JOBST[S.obj[k]])return +k;return -1}
const jobOK=(r,o)=>!!JOBST[o]&&(o!=='smelter'||r.elem==='fire')&&(!PROC[o]||procOK(r,o));
const nareLv=(r,o)=>Math.min(NAREMAX,Math.floor(((r.nare||{})[o]||0)/NARET));
function jobAct(r,a){if(!a||a.obj==null)return null;if(!((a.camp&&(a.type==='chop'||a.type==='mine'))||a.type==='smelt'||a.type==='proc'))return null;const o=S.obj[a.obj];return JOBST[o]&&jobOwners(a.obj).includes(r)?o:null}/* 担当のしごと場で働いているか */
const nareAdd=(r,a)=>{const o=jobAct(r,a);return o?nareLv(r,o)*NAREUP/STD:0};
function nareTick(r,a,dt){const o=jobAct(r,a);if(!o)return;const N=r.nare||(r.nare={}),l0=nareLv(r,o);N[o]=(N[o]||0)+dt;const l1=nareLv(r,o);if(l1>l0){addFloatG(r.x,r.y,-1.6,'なれ '+l1,'#ffe08a');toast(r.name+'：'+BL[o].name+'のなれ '+l1,'good')}}
function jobSet(j,r,on){const a=anc(j),J=S.jobOwn||(S.jobOwn={});if(on)for(const k in J){J[k]=J[k].filter(id=>id!==r.id);if(!J[k].length)delete J[k]}/* 担当は1人1か所 */const L=(J[a]||[]).filter(id=>id!==r.id&&S.res.some(q=>q.id===id));if(on)L.push(r.id);if(L.length)J[a]=L;else delete J[a]}
const useOwner=j=>{const id=(S.useOwn||{})[anc(j)];return id!=null&&OWNABLE(S.obj[anc(j)])?S.res.find(q=>q.id===id)||null:null},useFor=(j,r)=>{const o=useOwner(j);return !o||o===r};/* きまったせいれいがいれば、その子だけ使う（いない子のは、だれでも） */
const bedOwner=j=>{const id=(S.bedOwn||{})[j];return id!=null&&BEDSET.has(S.obj[j])?S.res.find(q=>q.id===id)||null:null},myBed=r=>{const B=S.bedOwn||{};for(const k in B)if(B[k]===r.id&&BEDSET.has(S.obj[k]))return +k;return -1},bedFor=(j,r)=>{const o=bedOwner(j);return !o||o===r};/* ベッドの持ち主（いない子のは、だれでも使える） */
const houseCap=h=>Math.max(1,Math.floor(h.inside.size/4))/* 床のマス数の1/4（壁はふくめない）。はじめの家で3人 */,roomOf=j=>HOUSES.find(h=>h.set.has(j)),roomSleepN=h=>S.res.filter(x=>x.act&&(x.act.type==='sleep'||x.act.type==='stay')&&x.act.stand>=0&&h.set.has(x.act.obj!=null?x.act.obj:x.act.stand)).length;
// 屋根がすけて中をのぞいているときは、家の中のせいれいも外と同じに見せる
const peekH=r=>HOUSES.some(h=>h.set.has((r.y|0)*W+(r.x|0))&&roofAOf(h)<.5);
// 屋根を外していない家の中のせいれいは、タップできない（ふきだしも。屋根を外してから）
const roofOver=r=>HOUSES.some(h=>h.set.has((r.y|0)*W+(r.x|0))&&!OPENH.has(hKey(h)));
// 木の壁・石垣・ドアだけで囲まれ、ドアがついた場所を家とみなす
let HOUSES=[];
function houseWhy(j0){const isB=j=>{const t=typeAt(j);return t!=='wall'&&t!=='sdoor'&&(HOME_WALLS.has(t)||HOME_DOORS.has(t))};if(!isB(j0))return null;/* 石の塀・石の塀のドアは、家の壁ではない */findHouses();if(HOUSES.some(h=>h.set.has(j0)))return null;
  const comp=new Set([j0]),q=[j0];while(q.length&&comp.size<600){const j=q.pop(),x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=(y+b)*W+x+a;if(k>=0&&k<W*H&&!comp.has(k)&&isB(k)){comp.add(k);q.push(k)}}}
  if([...comp].some(j=>decayed(j)))return 'まだ家になっていません。朽ちた壁があります';
  if(![...comp].some(j=>HOME_DOORS.has(S.obj[j])))return 'まだ家になっていません。ドアがありません';
  if([...comp].some(j=>{const x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const t=typeAt((y+b)*W+x+a);if(t==='wall'||t==='sdoor'||FENCE_IDS.has(t))return true}return false}))return 'まだ家になっていません。壁にすきまがあるか、石の塀や柵がまざっています';
  return 'まだ家になっていません。壁にすきまがあるか、中が広すぎます'}/* 家にならない理由 */
const GLOWM=60,GLOWC=new Map();/* 家の光の絵（家の形をぼかしたもの）。家の形ごとに1回だけ作る */
function houseGlow(h){const key=[...h.set].join(',');let g=GLOWC.get(key);if(g)return g;if(GLOWC.size>40)GLOWC.clear();
  const w=(h.x1-h.x0+1)*TS+GLOWM*2,hh=(h.y1-h.y0+1)*TS+GLOWM*2,D=w+hh;g=document.createElement('canvas');g.width=w;g.height=hh;const c=g.getContext('2d');
  c.beginPath();for(const q of h.set)c.rect((q%W-h.x0)*TS+GLOWM-D,(((q/W)|0)-h.y0)*TS+GLOWM,TS,TS);c.fillStyle='#000';c.shadowColor='rgb(255,205,110)';c.shadowBlur=36;c.shadowOffsetX=D;c.fill();/* canvas には「ぼかす」命令がないので、形は絵の外にかいて、ぼけた影だけを絵の中に出す */
  GLOWC.set(key,g);return g}
function findHouses(){const isB=j=>HOME_WALLS.has(typeAt(j))&&!decayed(j)||HOME_DOORS.has(typeAt(j));const seen=new Uint8Array(W*H),out=[],brk=new Set();for(const b of S.broken||[])if(!S.obj[b.j]&&(HOME_WALLS.has(b.id)||HOME_DOORS.has(b.id)))brk.add(b.j);for(const k in S.hp){const j=+k;if(String(j)===k&&decayed(j))brk.add(j)}/* 朽ちた壁も、こわれた壁と同じ（となりの部屋は家にならない） */
  for(let d=0;d<W*H;d++){if(!HOME_DOORS.has(S.obj[d]))continue;const dx0=d%W,dy0=(d/W)|0;
    for(const[ox,oy]of DIRS){const sx=dx0+ox,sy=dy0+oy;if(sx<0||sy<0||sx>=W||sy>=H)continue;const s=sy*W+sx;if(seen[s]||isB(s))continue;
      const cells=[],q=[s];let ok=true;seen[s]=1;
      while(q.length){const j=q.pop();cells.push(j);if(cells.length>160){ok=false;break}const x=j%W,y=(j/W)|0;if(x===0||y===0||x===W-1||y===H-1){ok=false;break}
        for(const[a,b]of DIRS){const k=(y+b)*W+x+a;if(!seen[k]&&!isB(k)){seen[k]=1;q.push(k)}}}
      if(!ok)continue;if(brk.size&&cells.some(j=>{const x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(brk.has((y+b)*W+x+a))return true;return false}))continue;/* 壁がこわれたままの所は、家ではない（なおすまで。となりの家の外壁まで屋根がかからない） */
      {const cs=new Set(cells);if(cells.some(j=>{const x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=(y+b)*W+x+a;if(!cs.has(k)&&!isB(k))return true}return false}))continue}/* 角（ななめ）に1マスでもすきまがあれば、家ではない */
      const set=new Set(cells);
      for(const j of cells){const x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=(y+b)*W+x+a;if(isB(k))set.add(k)}}
      {const cs=new Set(cells);if(cells.some(j=>{const x=j%W,y=(j/W)|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=(y+b)*W+x+a;if(cs.has(k))continue;const t=typeAt(k);if(t==='wall'||t==='sdoor'||FENCE_IDS.has(t))return true}return false}))continue}/* 石の塀（と石のドア）が混ざっていたら、家にならない。家は、壁とドアだけで囲む */
      let x0=W,y0=H,x1=0,y1=0;for(const j of set){const x=j%W,y=(j/W)|0;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
      let ib=0;for(const j of cells)ib=Math.max(ib,(j/W)|0);/* ib：家の中のいちばん下の行 */
      out.push({set,inside:new Set(cells),x0,y0,x1,y1,ib})}}
  HOUSES=out}
// 屋根：上から見た切妻屋根。いちばん下の列は正面の壁（窓つき）。拡大すると消えて中が見える
/* 屋根は、ズームでは変えない。「しらべる」では屋根あり、置く・こわすときだけ外して中を見せる */
/* 屋根は家ごと。家をタップすると屋根が消えて中が見える。家の外をタップすると、もどる */
const OPENH=new Set(),ROOFS=new Map(),hKey=h=>h.x0+','+h.y0;
function roofAOf(h){const k=hKey(h);let v=ROOFS.get(k);if(!v){v={a:OPENH.has(k)?0:1};ROOFS.set(k,v)}return v.a}/* 描くときは読むだけ。すけぐあいは stepLooks で進める */
const ROOFCOL={red:{h:6,s:.42,n:'赤'},blue:{h:212,s:.36,n:'青'},green:{h:105,s:.32,n:'緑'},brown:{h:24,s:.38,n:'こげ茶'}};/* 屋根の色：色あい（0〜360）とあざやかさ。明るさは、もとの絵のまま */
const DRTEX=224;/* 草地・あれ地のテクスチャの大きさ（tex:grass・tex:dry。tools/art/ground/ground_tex.py の SIZE） */
const DRYT={i:null,v:[]};function dryTex(px,py){/* 草原のあれ地（224×224でつながるテクスチャ）：224ドットの区画の列ごとに左右、行ごとに上下を、ばらばらに反転して、くりかえしを見えにくくする。反転したさかいは、かがみうつしでつながる（90度まわすと、さかいでひびが切れるので、まわさない） */
  const im=chipImgs(window.CHIPS['tex:dry'],'ground')[0];if(!im.ok)return im;if(DRYT.i!==im){DRYT.i=im;DRYT.v=[im];for(let f=1;f<4;f++){const c=document.createElement('canvas');c.width=c.height=DRTEX;const g=c.getContext('2d');g.translate(f&1?DRTEX:0,f&2?DRTEX:0);g.scale(f&1?-1:1,f&2?-1:1);g.drawImage(im,0,0,DRTEX,DRTEX);DRYT.v.push(c)}}
  const bx=Math.floor(px/DRTEX),by=Math.floor(py/DRTEX);return DRYT.v[(hash(bx*131+17)<.5?1:0)|(hash(by*137+29)<.5?2:0)]}
const GCH=['tex:grass','tex:dry',...Array.from({length:8},(_,i)=>'ground#'+i),...Array.from({length:8},(_,i)=>'groundr#'+i),...['U','D','L','R','c0','c1','c2','c3'].map(k=>'fringeg:'+k)];
const WCH=['tex:water','cliff:block'];/* 水の面・岸の岩（iso-ground.js） */
function waterChipsOK(){const C=window.CHIPS;return !!C&&WCH.every(k=>C[k]&&chipImgs(C[k],'water')[0].ok)}/* 水のドット絵が読みこめたら使う */
let GCHW=-1,GCHL=GCH;function gchNeed(){/* そのステージで使う地面の絵だけ（igBaseDraw：草原はあれ地のテクスチャ、火山は groundr#、ほかは ground#） */if(GCHW!==WD){GCHW=WD;const skip=WD===KUSA?/^ground/:WD===KAZAN?/^ground#/:/^groundr#/;GCHL=GCH.filter(k=>!skip.test(k));const C=window.CHIPS;for(const k of GCHL){const c=C&&C[k];if(c)for(const r of c.f)chipPage(r[0],true)}}return GCHL}/* はじめて使うときに、高い優先度で読みはじめる */
function groundChipsOK(){const C=window.CHIPS;return !!C&&gchNeed().every(k=>C[k]&&chipImgs(C[k],'ground')[0].ok)}/* 地面のドット絵が読みこめたら使う */
const GRT=.5/* 草地のさかいのしきい */
function drawRug(c,id,x,y,i){const ch=chipOf(id,i);if(ch&&drawChip(c,ch,id,x,y,0,i))return;/* ドット絵のラグは、2×2マスの絵なので、そのままの大きさで */c.save();c.translate(x+32,y+32);c.scale(1.4,1.4);c.translate(-16,-20);drawObj(c,id,0,0,i);c.restore()}/* ラグ：2×2マスのまんなかに、2マスはばの大きさで */
function drawRugsLive(x0,y0,x1,y1){for(const k in S.rug||{}){const j=+k,x=j%W,y=(j/W)|0;if(x+2<x0||y+2<y0||x>x1||y>y1)continue;isoGroundLv(ctx,isoLv(j));/* クォータービュー：その段の高さの地面に */drawRug(ctx,S.rug[k],x*TS,y*TS,j);for(const q of rugCells(j)){const o=S.obj[q];if(o&&o!=='part'&&BL[o]&&FLAT.has(o)&&!(BL[o].dyn||BL[o].anim||TREES.has(o)))drawObj(ctx,o,(q%W)*TS,((q/W)|0)*TS,q)}}groundTf(ctx,dpr*cam.z)}/* ラグは毎コマ、画面の細かさで描く（地面の下絵は1マス32ドットなので、64ドットの絵があらくなる）。ラグの上の平らな物も、ラグのあとに */
let SSIG=null,SSIG_S=null,SSIG_G='';
function staticSig(){/* マスごとに、地面の絵にかかわる中身を文字にしておく（前とくらべて、変わったマスだけ描き直すため） */const hs=new Set();for(const h of HOUSES)for(const j of h.set)hs.add(j);const M=WD===KAZAN&&S.st2?sprMap():null,sg=new Array(W*H);
  for(let i=0;i<W*H;i++){const o=S.obj[i],st=o&&BL[o]&&!(BL[o].dyn||BL[o].anim||TREES.has(o));sg[i]=o+'|'+(S.ref[i]??'')+'|'+S.ground[i]+'|'+(S.floor[i]||'')+'|'+(REV.has(i)?1:0)+(hs.has(i)?1:0)+(ashed(i)?1:0)+(M&&S.ground[i]===1&&springOn(M[i])?1:0)+(S.trapCd&&S.trapCd[i]>S.t?1:0)+'|'+(st&&S.dyn[i]?JSON.stringify(S.dyn[i]):'')+'|'+((S.win||{})[i]||'')+'|'+((S.rot||{})[i]||'')+'|'+(RUGC.has(i)?RUGC.get(i)+S.rug[RUGC.get(i)]+((S.rugRot||{})[RUGC.get(i)]||''):'')+'|'+(S.hp['L'+i]||'')}
  return sg}
let STATN=0,STDIRTY=null;/* STDIRTY：下絵の一部だけ描きなおしたときの行の範囲（段差の絵は、そこだけ作りなおす） */function rebuildStatic(full){STATN++;STDIRTY=null;findHouses();
  const g=[WD,CX,CY,W,H,groundChipsOK(),waterChipsOK()].join(),sg=staticSig();
  if(!full&&SSIG&&SSIG_S===S&&SSIG_G===g){/* 変わったマスのまわりだけ描き直す */
    let R=[];for(let i=0;i<W*H;i++)if(sg[i]!==SSIG[i]){const x=i%W,y=(i/W)|0;R.push([Math.max(0,x-3),Math.max(0,y-6),Math.min(W-1,x+3),Math.min(H-1,y+1)])}/* 背の高い物は上へ6マスまで、横へ3マスまで絵がはみ出す */
    SSIG=sg;
    for(let m=true;m;){m=false;for(let a=0;a<R.length&&!m;a++)for(let b=a+1;b<R.length;b++){const p=R[a],q=R[b];if(p[0]<=q[2]+1&&q[0]<=p[2]+1&&p[1]<=q[3]+1&&q[1]<=p[3]+1){R[a]=[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[2],q[2]),Math.max(p[3],q[3])];R.splice(b,1);m=true;break}}}/* かさなる四角は1つにまとめる */
    let area=0;for(const r of R)area+=(r[2]-r[0]+1)*(r[3]-r[1]+1);
    if(area<W*H*.4){STDIRTY=R.map(r=>[r[0],r[1],r[2],r[3]]);waterDirty(R);if(typeof igDirty==='function')igDirty(R);for(const r of R){
        for(let cy=Math.max(0,(r[1]-1)>>4);cy<=Math.min((H-1)>>4,(r[3]+1)>>4);cy++)for(let cx=Math.max(0,(r[0]-1)>>4);cx<=Math.min((W-1)>>4,(r[2]+1)>>4);cx++){const q=GRD.c.get(cy*64+cx);if(q)q.st=true}}/* 変わった所にかかる区画に、作りなおすしるし（作りなおすまでは前の絵） */
      dirty=false;return}}
  SSIG=sg;SSIG_S=S;SSIG_G=g;gclear();waterDirty(null);dirty=false;STATICFULL=false;
}
const iconCache={};
let ICONTMP=null;
const ITIP=ITIA.p.map(u=>{const a={im:new Image(),ok:0,bad:0};a.im.onload=()=>{a.ok=1;icWaitDone()};a.im.onerror=()=>{a.bad=1;icWaitDone()};a.im.src=u;return a});/* 物のアイコンのアトラス（tools/art/item_icons.cjs が先に作る）。はじめに読んで、マップを開く前にそろえる（assetsOK） */
const ICWAIT={};/* チップのページを読みこみ中に作ったアイコン：id → かりの空の絵の URL */
function icPend(){for(const k in CHA){const a=CHA[k];if(!a.ok&&!a.bad&&!a.fr)return true}return false}/* 読みこみ中のチップのページがあるか */
function icWaitURL(k){return ICWAIT[k]||(ICWAIT[k]="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='144' height='144'><!--"+encodeURIComponent(k)+"--></svg>")}
function icWaitDone(){for(const id in ICWAIT){const w=ICWAIT[id],u=id.startsWith('st_')?stampIcon(id.slice(3)):iconURL(id);if(u===w)continue;delete ICWAIT[id];for(const im of document.querySelectorAll('img'))if(im.getAttribute('src')===w)im.src=u}}/* チップのページを読みおわったら、メニューに出ているかりの絵を、ほんとうのアイコンに */
function iconDraw(id){/* アイコンのもとの絵を、大きなキャンバス（ICONTMP）に2倍の細かさで描く。返す：絵のある範囲 [x0,y0,はば,高さ]（何もなければ はば0）・チップのページを読みこみ中なら null */
  const N=832,T=ICONTMP||(ICONTMP=document.createElement('canvas'));T.width=T.height=N;const t=T.getContext('2d');t.setTransform(1,0,0,1,0,0);t.clearRect(0,0,N,N);t.setTransform(2,0,0,2,32,256);/* 左に32・上に256ドットのあき：背の高い遊具（3×3マス）が切れない *//* 2倍の細かさで描く（1マス64ドットの絵が、そのままの細かさで入る） */
  const p0=CHPN;ICON=true;try{if(BL[id].floor)drawFloor(t,id,96,160,7,true);else drawObj(t,id,96,160,7,(id==='berry'||id==='fruit')?100:id==='farm'?60:0,1)}finally{ICON=false}
  if(CHPN>p0)return null;/* チップのページを読みこみ中：とちゅうの絵（コードの仮の絵・影だけ）でアイコンを作らない */
  const d=t.getImageData(0,0,N,N).data;let x0=N,y0=N,x1=-1,y1=-1;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(d[(y*N+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return icPend()?null:[0,0,0,0];/* 何も描けなかった：読みこみ中なら、ページを待つ */
  return [x0,y0,x1-x0+1,y1-y0+1]}
let ICONCUT=null;
function iconFit(src,x0,y0,bw,bh){/* もとの絵の、絵のある範囲だけを、144×144にきちんと入れる（全体がうつる。画面では72にちぢめて出すので、細かい画面でもくっきり）。のばす・ちぢめるときは、なめらかに（がたがたにしない）。小さい物は2倍まで。はじめに、その範囲だけの絵に切り出してから、ちぢめる（アトラスからでも、その場で描いた絵からでも、ドットまで同じになる。アトラスのとなりの絵がまざらない） */
  const c=document.createElement('canvas');c.width=144;c.height=144;
  if(bw>0){const k=ICONCUT||(ICONCUT=document.createElement('canvas'));k.width=bw;k.height=bh;const kg=k.getContext('2d');kg.imageSmoothingEnabled=false;kg.drawImage(src,x0,y0,bw,bh,0,0,bw,bh);
    const g=c.getContext('2d'),sc=Math.min(132/bw,132/bh,2),dw=bw*sc,dh=bh*sc;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(k,0,0,bw,bh,(144-dw)/2,(144-dh)/2,dw,dh);k.width=k.height=0}
  const u=c.toDataURL();c.width=c.height=0;return u}
function iconCube3(src,x,y){/* つむブロックのアイコン（48ドット）を、3倍のドット絵で144に */const c=document.createElement('canvas');c.width=c.height=144;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(src,x,y,48,48,0,0,144,144);const u=c.toDataURL();c.width=c.height=0;return u}
function iconURL(id){/* 物のアイコン（144×144 の絵の URL）。先に作ってある物（js/item-icons.js。tools/art/item_icons.cjs）は、アトラスから切り出すだけ。アトラスにない物・読めなかったときだけ、その場で作る */
  if(typeof id==='string'&&id.startsWith('seed:'))return seedIcon(id.slice(5));
  if(BL[id]&&BL[id].kind==='gift'&&typeof giftIco==='function')return giftIco(id);/* おくりもの（gifts.js） */
  if(BL[id]&&BL[id].g)return gearIcon(id);/* そうび・矢：ドット絵 */
  if(iconCache[id])return iconCache[id];
  const e=ITIA.m[id];if(e){const pg=ITIP[e[0]];if(pg.ok){delete ICWAIT[id];return iconCache[id]=e[5]?iconCube3(pg.im,e[1],e[2]):iconFit(pg.im,e[1],e[2],e[3],e[4])}if(!pg.bad)return icWaitURL(id)}/* アトラスを読みこみ中：かりの空の絵。読みおわったら icWaitDone が、出ている絵を入れかえる */
  if(typeof PICKB!=='undefined'&&PICKB.includes(id)){const u=cubeIcon(id);if(u)iconCache[id]=u;return u}/* つむブロック：マイクラのような、ななめから見た立方体 */
  const r=iconDraw(id);if(!r)return icWaitURL(id);/* チップのページを読みこみ中：とっておかず、id ごとのかりの空の絵 */
  return iconCache[id]=iconFit(ICONTMP,r[0],r[1],r[2],r[3]);
}
const INVMOBJ={shina:'weed0g',kasa:'weed0k',kuru:'weed1g',chiri:'weed1k',funba:'weedc',kinoko:'kinoko'};/* 持ち物の素材のうち、絵のファイルがない物は、その草の絵（ui.js の持ち物） */
const ICWARM={ms:4,gap:1000,t:0,q:[]};/* 持ち物のアイコンを、ゲームの手があいているときに先に作っておく（持ち物を開いたときにその場で作らない）。1コマに ms ミリ秒まで・持っている物の一覧は gap ミリ秒ごとに見なおす */
function iconWarmIds(){/* 持ち物の画面に出る、iconURL で作るアイコン */const L=[...BLOCKS,...PLANTS,...FURN,...AMMO].filter(id=>inv(id)>0);for(const k in INVMOBJ)if((S.mat[k]||0)>0&&!ICONS[k]&&BL[INVMOBJ[k]])L.push(INVMOBJ[k]);return L}
function iconWarm(now){if(!S||!stageReady())return;/* マップを読みこみ中は作らない。ページを読みこみ中の物（ICWAIT）は、とどいたら icWaitDone が作る */
  if(!ICWARM.q.length){if(now-ICWARM.t<ICWARM.gap)return;ICWARM.t=now;ICWARM.q=iconWarmIds().filter(id=>!iconCache[id]&&!ICWAIT[id])}
  const t0=performance.now();while(ICWARM.q.length&&performance.now()-t0<ICWARM.ms){const id=ICWARM.q.shift();if(!iconCache[id]&&!ICWAIT[id])try{iconURL(id)}catch(e){}}}
function cubeIcon(id){/* ブロックのアイコン：上の面と左右の面が見える立方体（48ドットのドット絵を3倍で144に）。面の色は、つんだブロックと同じ絵（cubeTex）を、ドットごとにひろう。左の面は少し暗く・右の面はもっと暗く、まわり1ドットは、となりの色を少し暗く */
  const T=cubeTex(id);if(!T)return '';const sd=T.getContext('2d').getImageData(0,0,64,64).data,N=48,cx=24,ty=2,hw=21,hh=10.5,sh=24,px=new Array(N*N).fill(null);
  const at=(u,v,k)=>{const o=((Math.min(63,v*64|0))*64+Math.min(63,u*64|0))*4;return[sd[o]*k,sd[o+1]*k,sd[o+2]*k]};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=x+.5-cx,dy=y+.5-ty,u=dy/(2*hh)+dx/(2*hw),v=dy/(2*hh)-dx/(2*hw);let q=null;
    if(u>=0&&v>=0&&u<1&&v<1)q=at(u,v,1);else if(dx<0&&dx>=-hw){const s0=(dx+hw)/hw,t=(dy-hh-s0*hh)/sh;if(t>=0&&t<1)q=at(s0,t,.8)}else if(dx>=0&&dx<hw){const s0=dx/hw,t=(dy-2*hh+s0*hh)/sh;if(t>=0&&t<1)q=at(s0,t,.62)}px[y*N+x]=q}
  const c=document.createElement('canvas');c.width=c.height=144;const g=c.getContext('2d'),P=(x,y,q)=>{g.fillStyle='rgb('+(q[0]|0)+','+(q[1]|0)+','+(q[2]|0)+')';g.fillRect(x*3,y*3,3,3)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=px[y*N+x];if(!q)continue;const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;return X<0||Y<0||X>=N||Y>=N||!px[Y*N+X]});P(x,y,edge?q.map(v=>v*.78):q)}
  const u=c.toDataURL();c.width=c.height=0;return u}
function toolIcon(k){
  const key='tool_'+k;if(iconCache[key])return iconCache[key];
  const c=document.createElement('canvas');c.width=72;c.height=72;const g=c.getContext('2d');
  if(k==='glass'){g.fillStyle='#8a5a33';g.fillRect(16,8,40,6);g.fillRect(16,58,40,6);g.fillStyle='#6d4424';g.fillRect(20,14,4,44);g.fillRect(48,14,4,44);
    g.fillStyle='rgba(200,235,255,.55)';g.beginPath();g.moveTo(24,14);g.lineTo(48,14);g.quadraticCurveTo(48,30,37,36);g.quadraticCurveTo(48,42,48,58);g.lineTo(24,58);g.quadraticCurveTo(24,42,35,36);g.quadraticCurveTo(24,30,24,14);g.fill();
    g.fillStyle='#ffcf4a';g.beginPath();g.moveTo(28,22);g.lineTo(44,22);g.lineTo(36,34);g.fill();g.beginPath();g.moveTo(36,40);g.lineTo(45,56);g.lineTo(27,56);g.fill();g.fillRect(35.5,34,1.5,8)}
  else if(k==='canal'){mzToolIcon(g)}
  else if(k==='scoop'||k==='dig'||k==='mound'){/* だんさスコップ・けずる・もる */if(k!=='scoop'){g.fillStyle='#8cc35c';g.fillRect(12,k==='dig'?30:20,48,8);g.fillStyle='#b08a5e';g.fillRect(12,k==='dig'?38:28,48,k==='dig'?20:30);g.fillStyle='#fff6df';g.beginPath();if(k==='dig'){g.moveTo(36,26);g.lineTo(24,10);g.lineTo(48,10)}else{g.moveTo(36,4);g.lineTo(24,18);g.lineTo(48,18)}g.fill()}else{g.save();g.translate(36,36);g.rotate(.6);g.fillStyle='#b07c50';rr(g,-3,-32,6,34,3);g.fillStyle='#9aa3ad';g.beginPath();g.moveTo(-11,2);g.lineTo(11,2);g.lineTo(9,22);g.quadraticCurveTo(0,30,-9,22);g.closePath();g.fill();g.restore()}}
  else if(k==='hake'){g.save();g.translate(36,36);g.rotate(-.7);g.fillStyle='#b07c50';rr(g,-5,-30,10,30,4);g.fillStyle='#8a5a33';g.fillRect(-5,-30,3,30);
    g.fillStyle='#c4c8cf';g.fillRect(-12,0,24,7);g.fillStyle='#e9d6a8';g.fillRect(-12,7,24,16);g.fillStyle='#d4bc86';for(let i=0;i<6;i++)g.fillRect(-11+i*4,9,1.5,14);
    g.fillStyle='#86d68f';g.fillRect(-12,19,24,6);g.restore()}
  else if(k==='mover'){/* ひっこしミトン：やわらかい手ぶくろと、うつす矢印 */g.fillStyle='rgba(0,0,0,.15)';g.beginPath();g.ellipse(34,62,20,5,0,0,7);g.fill();g.fillStyle='#e9b86a';rr(g,18,20,30,36,12);rr(g,10,30,14,12,6);g.fillStyle='#f6d79a';rr(g,22,22,10,26,5);g.fillStyle='#c98a3e';g.fillRect(18,50,30,6);g.fillStyle='#86d68f';g.beginPath();g.moveTo(50,14);g.lineTo(64,22);g.lineTo(50,30);g.fill();g.fillRect(40,19,11,6)}
  else if(k==='swap'){g.save();g.translate(36,38);g.rotate(-.6);g.fillStyle='#b07c50';rr(g,-4,-6,8,34,3);g.fillStyle='#8a5a33';g.fillRect(-4,-6,3,34);g.fillStyle='#8d9098';rr(g,-16,-20,32,14,3);g.fillStyle='#c4c8cf';g.fillRect(-16,-20,32,4);g.restore();/* つけかえトンカチ：木の柄に鉄の頭 */g.fillStyle='#86d68f';g.beginPath();g.moveTo(50,48);g.lineTo(62,56);g.lineTo(50,64);g.fill();g.fillRect(40,53,11,6)}
  else{g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(36,60,24,6,0,0,7);g.fill();g.fillStyle='#b8452f';rr(g,14,40,44,16,4);g.fillStyle='#d9644a';g.fillRect(14,40,44,4);
    g.fillStyle='#8a5a33';g.fillRect(31,22,10,18);circ(g,36,18,10,'#b07c50');circ(g,33,15,3,'#d9a873');g.fillStyle='#86d68f';g.fillRect(18,56,8,4);g.fillRect(30,56,8,4);g.fillRect(42,56,8,4)}
  return iconCache[key]=c.toDataURL();
}
function stampIcon(sid){
  const k='st_'+sid;if(iconCache[k])return iconCache[k];
  const st=STAMPS[sid];const mx=Math.max(...st.cells.map(c=>c[0]))+1,my=Math.max(...st.cells.map(c=>c[1]))+1;
  const c=document.createElement('canvas');c.width=72;c.height=72;const g=c.getContext('2d');const s=64/(Math.max(mx,my)*TS);
  g.translate(4+(64-mx*TS*s)/2,4+(64-my*TS*s)/2);g.scale(s,s);const p0=CHPN;ICON=true;
  for(const[x,y,id]of st.cells){if(BL[id].floor)drawFloor(g,id,x*TS,y*TS,x+y,true);else drawObj(g,id,x*TS,y*TS,x*5+y,60,1)}
  ICON=false;if(CHPN>p0)return icWaitURL(k);/* 読みこみ中は、とちゅうの絵をとっておかない */delete ICWAIT[k];return iconCache[k]=c.toDataURL();
}
