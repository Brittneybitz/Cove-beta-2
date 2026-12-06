export type WhaleSpecies = 'orca' | 'humpback' | 'beluga' | 'blueWhale' | 'narwhal';
export type AnimalSpecies = 'shark' | 'dolphin' | 'hammerhead' | 'manta' | 'turtle';
export type CreatureType = WhaleSpecies | AnimalSpecies;

export type PlacedObjectType = 'house' | 'kelp' | 'coral' | 'memorial' | 'shipwreck' | 'gem' | 'fish';

export interface PlacedWorldItem {
  id: string;
  type: PlacedObjectType;
  gridX: number;
  gridZ: number;
  worldX: number;
  worldY?: number;
  worldZ: number;
  rotationY?: number;
  scale?: number;
  subType?: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst';
  name: string;
  floatingShapeId?: string;
}

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'legendary' | 'mythic';
export type PersonalityType = 'frugal' | 'moderate' | 'lavish';
export type ProfessionType =
  | 'unemployed'
  | 'doctor'
  | 'shopkeeper'
  | 'miner'
  | 'banker'
  | 'forager'
  | 'fisherman'
  | 'architect';
export type HungerState = 'well_fed' | 'little_hungry' | 'starving' | 'famished';
export type CleanlinessState = 'clean' | 'normal' | 'dirty' | 'neglected';
export type SicknessState = 'healthy' | 'little_cold' | 'sick' | 'very_sick' | 'terminal';
export type TimeOfDay = 'morning' | 'midday' | 'sunset' | 'night';

export interface WhaleStatus {
  hp: number;
  maxHp: number;
  mood: number; // 0 - 100
  hunger: HungerState;
  cleanliness: CleanlinessState;
  sickness: SicknessState;
  sicknessDaysLeft?: number; // Days remaining when terminal (10 days before death)
  sickDaysCount?: number; // Days spent sick without medicine (admitted to infirmary at 5 days)
  infirmaryDaysLeft?: number; // Days remaining in infirmary to be healed (10 days before death)
  famishedDaysLeft?: number; // Days remaining when famished to be fed (10 days before death)
  isAddicted?: boolean;
  isAlcoholic?: boolean; // Depressed/alcoholic state (more aggressive, bites workers, reduces coins)
  inRehab?: boolean; // In rehabilitation program (boosts stats, clears negative conditions)
  inInfirmary?: boolean; // Under intensive medical treatment in the infirmary
  inJail?: boolean;
  jailDaysLeft?: number;
  jailCrime?: string;
  jailSeverity?: 'minor' | 'major';
  jailBailAmount?: number;
  inRehabInJail?: boolean;
  daysOnStreet?: number; // Days homeless on The Reef (10-day countdown before sleeping with the fishes)
  honor: number; // 0 - 100
  isDepressed?: boolean;
  depressionReason?: string;
  isAggressive?: boolean; // Whales only become aggressive if they get depressed and start drugs
  injuryState?: 'healthy' | 'injured' | 'dying'; // Injury status: healthy, injured (HP < 50%), dying (HP < 20%)
  isMilitaryEnlisted?: boolean; // Enlisted in Whale Navy to defend against shark raids & expeditions
  militaryRole?: 'vanguard' | 'guardian' | 'medic' | 'sniper' | string;
  militaryKills?: number;
  isDeceased?: boolean;
  causeOfDeath?: string;
}

export interface WhaleEconomy {
  wallet: number;
  debt: number;
  rentBill: number;
  electricBill: number;
  utilityBill: number;
  daysDelinquent: number;
  accumulatedInterest?: number; // Compounding interest that goes up and up
  interestRate?: number; // e.g. 0.15 (15% per cycle)
  isEvicted: boolean; // sent to The Reef
  isHomeless: boolean;
  lastGambleResult?: { won: boolean; amount: number; message: string; timestamp: number };
}

export interface WhaleSocial {
  marriedToId?: string;
  bondPoints: number; // 0 - 10
  feudingWithId?: string;
  feudReason?: string;
  isCheating?: boolean;
  childSupportOwed?: number;
}

export interface TycoonPayoutBasket {
  coins?: number;
  driftwood?: number;
  coral?: number;
  stone?: number;
  iron?: number;
  topaz?: number;
  quartz?: number;
  ruby?: number;
  sapphire?: number;
  amethyst?: number;
  fishTreats?: number;
  kelpSnacks?: number;
  whaleMeat?: number;
  sharkMeat?: number;
  standardFlutes?: number;
  silverFlutes?: number;
  goldenFlutes?: number;
}

export interface WhaleCareer {
  profession: ProfessionType;
  level: number; // 1 - 5 (Tycoon ranks)
  workExp?: number; // Current work experience
  workExpNext?: number; // Experience needed to rank up
  isWorking?: boolean; // Currently stationed & working in overworld
  isSlacking?: boolean; // When lavish personality whale procrastinates, dances and spins around, halts work
  slackingStartedAt?: number;
  stamina?: number; // 0 - 100 (refilled by feeding)
  morale?: number; // 0 - 100 (boosted by petting)
  workBoostTimer?: number; // timestamp until 2x production buff expires
  assignedStationId?: string;
  accumulatedPayout?: TycoonPayoutBasket;
  totalResourcesEarned?: number;
  shiftsCompleted?: number;
  collegeEnrolled?: boolean;
  collegeTimeLeft?: number;
  collegeTimer?: number; // Active in-class countdown seconds (1 in-game day)
  collegeTotalTime?: number;
  targetProfession?: ProfessionType;
}

export interface CaughtCreature {
  id: string;
  name: string;
  type: CreatureType;
  caughtAt: string;
  level: number;
  nickname: string;
  rarity: RarityTier;
  personality: PersonalityType;
  speciesName: string;
  stats: {
    hp: number;
    speed: number;
    power: number;
    defense: number;
  };
  status: WhaleStatus;
  economy: WhaleEconomy;
  social: WhaleSocial;
  career: WhaleCareer;
  houseId?: string;
  exp?: number;
  expToNextLevel?: number;
  isDeceased?: boolean; // In Memorial
}

export interface ShellHouse {
  id: string;
  ownerId?: string;
  gridX: number;
  gridZ: number;
  level: number;
  name: string;
}

export interface Inventory {
  fishTreats: number;
  kelpSnacks: number;
  driftwood: number;
  coral: number;
  stone: number;
  iron: number;
  sand: number;
  topaz: number;
  quartz: number;
  ruby: number;
  sapphire: number;
  amethyst: number;
  bloom: number;
  seaAnemone: number;
  standardFlutes: number;
  silverFlutes: number;
  goldenFlutes: number;
  raveCandies: number;
  whaleMeat: number;
  sharkMeat: number;
  playerCoins: number;
  // Stat-raising items
  powerKelp: number; // 🌿 Levels up power stat
  ironShell: number; // 🛡️ Levels up defense stat
  swiftFin: number; // ⚡ Levels up speed stat in battles
  // Crafting items & marine foods
  glowKelp: number; // 💡 Glow Kelp for crafting
  fish: number; // 🐟 Fresh Fish from tapping in sanctuary or foraging
  minnow: number; // 🐟 Minnow schooling fish
  silverfish: number; // 🪱 Shimmering Silverfish
  shrimp: number; // 🦐 Shrimp found by buddies or bought from shop
  cake: number; // 🎂 Cake crafted or bought at shop
  gift: number; // 🎁 Mystery Gift found randomly while swimming
  medicine: number; // 💊 Ocean Medicine / Sea Kelp Balm to heal colds, sickness & terminal conditions
}

export interface WildCreatureData {
  id: string;
  name: string;
  speciesName: string;
  type: CreatureType;
  rarity: RarityTier;
  personality: PersonalityType;
  maxHp: number;
  hp: number;
  attackPower: number;
  defense: number;
  speed: number;
  catchDifficulty: number;
  color: number;
  accentColor: number;
  description: string;
  isSparkling?: boolean;
}

export type BattleStatus = 'intro' | 'player_turn' | 'enemy_turn' | 'catching' | 'victory' | 'fled' | 'defeated';

export interface BattleState {
  active: boolean;
  enemy: WildCreatureData | null;
  playerHp: number;
  playerMaxHp: number;
  status: BattleStatus;
  log: string[];
  lastDamagePlayer?: number;
  lastDamageEnemy?: number;
  animAction?: 'player_attack' | 'enemy_attack' | 'player_guard' | 'hit' | 'idle';
  expGained?: number;
  leveledUp?: boolean;
  bonusPower?: number; // Temporary attack boost from Power Kelp in battle
  bonusDefense?: number; // Temporary fortified defense from Iron Shell in battle
  bonusSpeed?: number; // Temporary speed boost from Swift Fin in battle
}

export type CameraViewMode = 'free' | 'follow' | 'panoramic';
export type ControlScheme = 'minecraft' | 'orbit';

export interface PostCatchData {
  creature: WildCreatureData;
  defaultName: string;
}

export type ViewportRenderMode = 'lit' | 'unlit' | 'wireframe';
export type GraphicsQualityPreset = 'cinematic' | 'high' | 'performance';

export interface ViewportStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  actorCount: number;
  cameraPos: { x: number; y: number; z: number };
  isSoftwareGl: boolean;
}
