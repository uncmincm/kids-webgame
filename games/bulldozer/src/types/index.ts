export interface TreasureItem {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'super_rare';
  description: string;
  color: string;
}

export const TREASURE_LIST: TreasureItem[] = [
  // 1. 공룡 & 화석
  { id: 'trex_bone', name: '티라노사우루스 뼈', rarity: 'common', description: '거대한 공룡 뼈 화석이에요!', color: '#E0D8C3' },
  { id: 'tricera_horn', name: '트리케라톱스 뿔', rarity: 'common', description: '단단한 공룡의 뿔이에요!', color: '#D7C49E' },
  { id: 'ammonite', name: '암모나이트 화석', rarity: 'common', description: '돌돌 말린 옛날 조개 화석이에요!', color: '#C8A882' },
  { id: 'dino_foot', name: '공룡 발자국', rarity: 'common', description: '쿵쿵 거대한 공룡의 발자국 화석이에요!', color: '#A1887F' },
  { id: 'dino_egg', name: '황금 공룡알', rarity: 'rare', description: '황금빛으로 빛나는 아기 공룡의 알이에요!', color: '#FFD54F' },

  // 2. 아름다운 보석 & 장신구
  { id: 'red_gem', name: '빨간 보석', rarity: 'common', description: '반짝반짝 빛나는 루비예요!', color: '#FF1744' },
  { id: 'blue_gem', name: '파란 보석', rarity: 'common', description: '시원하고 푸른 사파이어예요!', color: '#00B0FF' },
  { id: 'green_gem', name: '초록 보석', rarity: 'common', description: '푸릇푸릇 빛나는 에메랄드예요!', color: '#00E676' },
  { id: 'purple_gem', name: '보라 보석', rarity: 'common', description: '신비로운 보랏빛 자수정이에요!', color: '#D500F9' },
  { id: 'yellow_gem', name: '노란 보석', rarity: 'common', description: '따뜻한 햇살 같은 토파즈 보석이에요!', color: '#FFEA00' },
  { id: 'pink_diamond', name: '핑크 다이아몬드', rarity: 'rare', description: '사랑스럽게 빛나는 전설의 핑크 보석이에요!', color: '#FF4081' },
  { id: 'rainbow_crystal', name: '무지개 크리스탈', rarity: 'super_rare', description: '일곱 빛깔로 영롱하게 빛나는 수정이에요!', color: '#00E5FF' },
  { id: 'gold_crown', name: '황금 왕관', rarity: 'rare', description: '임금님이 쓰는 멋진 왕관이에요!', color: '#FFC107' },
  { id: 'pearl', name: '반짝이는 진주', rarity: 'common', description: '바다 깊은 곳에서 온 하얀 보물 진주예요!', color: '#F5F5F5' },
  { id: 'gold_coin', name: '금화', rarity: 'common', description: '반짝이는 황금 동전이에요!', color: '#FFD700' },
  { id: 'gold_star', name: '황금 별', rarity: 'common', description: '밤하늘에서 떨어진 반짝이는 별이에요!', color: '#FFEE58' },

  // 3. 신비한 유물 & 장난감
  { id: 'old_key', name: '오래된 열쇠', rarity: 'common', description: '비밀 상자를 열 수 있는 열쇠예요!', color: '#FFA726' },
  { id: 'toy_robot', name: '장난감 로봇', rarity: 'common', description: '삐리삐리 귀여운 꼬마 로봇 친구예요!', color: '#42A5F5' },
  { id: 'magic_wand', name: '마법 요술봉', rarity: 'rare', description: '별빛 마법이 쏟아지는 신비한 요술봉이에요!', color: '#EA80FC' },
  { id: 'gold_bell', name: '황금 종', rarity: 'common', description: '딸랑딸랑 맑고 고운 소리가 나는 종이에요!', color: '#FFCA28' },
  { id: 'mini_spaceship', name: '우주 비행선', rarity: 'rare', description: '은하수를 날아다니는 멋진 우주선이에요!', color: '#7C4DFF' },
  { id: 'pirate_chest', name: '해적 보물상자', rarity: 'rare', description: '보물이 가득 든 신비한 상자예요!', color: '#8D6E63' },
  { id: 'golden_shovel', name: '황금 삽', rarity: 'rare', description: '번쩍번쩍 황금빛 전설의 삽이에요!', color: '#FFCA28' },
  { id: 'rainbow_egg', name: '무지개 달걀', rarity: 'super_rare', description: '신비로운 무지개 빛 알이에요!', color: '#AB47BC' },
];

export type ThemeType = 'desert' | 'snow' | 'beach';

export interface ThemeConfig {
  name: string;
  bgGroundColor: number;
  bgGroundAlt: number;
  sandTones: number[];
  borderDecorColor: number;
  dustColor: number;
  isWaterBorder?: boolean;
}

export const THEMES: Record<ThemeType, ThemeConfig> = {
  desert: {
    name: '모래밭',
    bgGroundColor: 0xF4E1B3,
    bgGroundAlt: 0xEAD29C,
    sandTones: [0xE5BA73, 0xD4A056, 0xC58E3F],
    borderDecorColor: 0x8BC34A,
    dustColor: 0xE5BA73,
  },
  snow: {
    name: '눈밭',
    bgGroundColor: 0xEDF6F9,
    bgGroundAlt: 0xDBE9EE,
    sandTones: [0xFFFFFF, 0xE2EAFC, 0xD7E3FC],
    borderDecorColor: 0x90E0EF,
    dustColor: 0xFFFFFF,
  },
  beach: {
    name: '바닷가',
    bgGroundColor: 0xFFF3B0,
    bgGroundAlt: 0xFDE08A,
    sandTones: [0xF4D06F, 0xE9B848, 0xDE9F2B],
    borderDecorColor: 0x48CAE4,
    dustColor: 0xF4D06F,
    isWaterBorder: true,
  },
};

export interface GameSettings {
  volume: number;
  voice: boolean;
}

export interface SaveData {
  version: number;
  collected: string[];
  settings: GameSettings;
  gamesPlayed: number;
}
