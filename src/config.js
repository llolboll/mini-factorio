// Мини-Factorio — конфигурация и рецепты
// Извлечено из mini-factorio-1.1.html без изменения значений.
// W и H — предел мира в клетках. Карта генерируется кусками по мере движения камеры (см. map.js), игрок начинает в центре.
const W=65536,H=65536,S=32,UB_RANGE=5,TPS=60;
const MINER_POWER=3,LAB_POWER=2,LAB_TIME=180;
const furnaceRecipes={
  ironPlate:{name:'Железная пластина',input:{ironOre:1},output:{ironPlate:1},time:120},
  copperPlate:{name:'Медная пластина',input:{copperOre:1},output:{copperPlate:1},time:120}
};
const assemblerRecipes={
  gear:{name:'Шестерня',input:{ironPlate:2},output:{gear:1},time:120},
  wire:{name:'Медный провод ×2',input:{copperPlate:1},output:{wire:2},time:60},
  circuit:{name:'Электронная схема',input:{ironPlate:1,wire:3},output:{circuit:1},time:120},
  redScience:{name:'Красная наука',input:{copperPlate:1,gear:1},output:{redScience:1},time:300},
  beltPart:{name:'Деталь конвейера ×2',input:{gear:1,ironPlate:1},output:{beltPart:2},time:60},
  inserterPart:{name:'Деталь манипулятора',input:{circuit:1,gear:1,ironPlate:1},output:{inserterPart:1},time:90},
  greenScience:{name:'Зелёная наука',input:{beltPart:1,inserterPart:1},output:{greenScience:1},time:360}
};
const techs={
  beltSpeed:{name:'Скорость конвейеров',icon:'belt',col:0,row:0,inf:true,need:[],cost:l=>10+5*l,
    effect:l=>'скорость конвейеров ×'+(1+0.1*l).toFixed(1),desc:'Предметы движутся по конвейерам быстрее. Бесконечное улучшение.'},
  minerProd:{name:'Продуктивность добычи',icon:'miner',col:0,row:1,inf:true,need:[],cost:l=>15+10*l,
    effect:l=>'+'+(l*10)+'% дополнительной руды от буров',desc:'Буры иногда выдают лишний ресурс бесплатно. Бесконечное улучшение.'},
  logistics:{name:'Логистика',icon:'splitter',col:0,row:2,need:[],cost:l=>15,
    effect:l=>'открывает разделитель и подземный конвейер',desc:'Умные развязки для конвейеров.'},
  electricInserter:{name:'Электрические манипуляторы',icon:'electricInserter',col:0,row:3,need:[],cost:l=>20,
    effect:l=>'открывает электрический манипулятор (2 предм./с)',desc:'Быстрые манипуляторы на электричестве.'},
  longInserter:{name:'Длинные манипуляторы',icon:'longInserter',col:0,row:5,need:[],cost:l=>25,
    effect:l=>'открывает длинный манипулятор: перенос через 1 клетку',desc:'Длинный манипулятор берёт и кладёт предметы через одну клетку.'},
  undergroundPipe:{name:'Подземные трубы',icon:'undergroundPipe',col:1,row:2,need:['logistics'],cost:l=>15,
    effect:l=>'открывает подземную трубу',desc:'Трубы можно прокладывать под зданиями.'},
  electricFurnace:{name:'Электропечь',icon:'electricFurnace',col:1,row:3,need:['electricInserter'],cost:l=>30,
    effect:l=>'открывает электрическую печь 3×3 (1 пластина/с, без угля)',desc:'Плавка без топлива.'},
  assemblerSpeed:{name:'Скорость сборки',icon:'assembler',col:1,row:4,inf:true,need:['electricInserter'],cost:l=>25+10*l,
    effect:l=>'сборщики быстрее ×'+(1+0.1*l).toFixed(1),desc:'Сборщики работают быстрее. Бесконечное улучшение.'},
  furnaceSpeed:{name:'Скорость плавки',icon:'furnace',col:2,row:4,inf:true,need:['electricFurnace'],cost:l=>20+10*l,
    effect:l=>'печи быстрее ×'+(1+0.1*l).toFixed(1),desc:'Все печи плавят быстрее. Бесконечное улучшение.'},
  electricMiner:{name:'Электрический бур',icon:'electricMiner',col:2,row:2,need:['electricFurnace','minerProd'],cost:l=>40,
    effect:l=>'открывает электрический бур: 2 ресурса/с, расход 3 энергии/с',desc:'Мощный бур с питанием от сети.'},
  logisticScience:{name:'Логистическая наука',icon:'greenFlask',col:2,row:3,need:['electricFurnace'],cost:l=>40,
    effect:l=>'открывает зелёную науку: детали конвейера, детали манипулятора и сам пакет в сборщике',desc:'Новый тип исследовательских пакетов.'},
  inserterSpeed:{name:'Скорость манипуляторов',icon:'electricInserter',col:3,row:3,inf:true,green:true,need:['logisticScience'],cost:l=>20+10*l,
    effect:l=>'манипуляторы быстрее ×'+(1+0.1*l).toFixed(1),desc:'Все манипуляторы работают быстрее. Бесконечное улучшение.'},
  poleRange:{name:'Дальние провода',icon:'pole',col:3,row:4,green:true,need:['logisticScience'],cost:l=>30,
    effect:l=>'провод до 16 клеток, зона столба 7×7',desc:'Столбы покрывают больше площади.'},
  efficientPower:{name:'Энергоэффективность',icon:'turbine',col:4,row:3,green:true,need:['inserterSpeed'],cost:l=>40,
    effect:l=>'все потребители тратят на 25% меньше энергии',desc:'Меньше потерь в сети.'},
  labSpeed:{name:'Скорость исследований',icon:'lab',col:4,row:4,inf:true,green:true,need:['poleRange'],cost:l=>30+15*l,
    effect:l=>'лаборатории быстрее ×'+(1+0.1*l).toFixed(1),desc:'Исследовательские центры работают быстрее. Бесконечное улучшение.'},
  powerBoost:{name:'Ёмкость энергосети',icon:'turbine',col:3,row:2,need:['electricMiner'],cost:l=>50,
    effect:l=>'максимум энергии 2000',desc:'Больше аккумуляторов в сети.'}
};
const recipeLocked={beltPart:'logisticScience',inserterPart:'logisticScience',greenScience:'logisticScience'};
const toolTech={electricInserter:'electricInserter',longInserter:'longInserter',electricFurnace:'electricFurnace',electricMiner:'electricMiner',splitter:'logistics',undergroundBelt:'logistics',undergroundPipe:'undergroundPipe'};
