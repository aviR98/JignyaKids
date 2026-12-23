export const STITCH_IMAGES = {
  jiggyHappy: require('../../assets/images/stitch/jiggy_happy.jpg'),
  jiggyVictory: require('../../assets/images/stitch/jiggy_victory.jpg'),
  jiggySleepy: require('../../assets/images/stitch/jiggy_sleepy.jpg'),
  jiggyHint: require('../../assets/images/stitch/jiggy_hint.jpg'),
  jiggyCrayon: require('../../assets/images/stitch/jiggy_crayon.jpg'),
  jiggyGrad: require('../../assets/images/stitch/jiggy_grad.jpg'),
  jiggyHeadphones: require('../../assets/images/stitch/jiggy_headphones.jpg'),
  jiggyTreehouse: require('../../assets/images/stitch/jiggy_treehouse.jpg'),
  jiggyStorybookJungle: require('../../assets/images/stitch/jiggy_storybook_jungle.jpg'),
  rainbowEgg: require('../../assets/images/stitch/rainbow_egg.jpg'),
  mathApples: require('../../assets/images/stitch/math_apples.jpg'),
  apple3d: require('../../assets/images/stitch/apple_3d.jpg'),
  explorerLion: require('../../assets/images/stitch/explorer_lion.jpg'),
  explorerPanda: require('../../assets/images/stitch/explorer_panda.jpg'),
  animalBear: require('../../assets/images/stitch/animal_bear.jpg'),
  animalDuck: require('../../assets/images/stitch/animal_duck.jpg'),
  animalFrog: require('../../assets/images/stitch/animal_frog.jpg'),
} as const;

export type StitchImageKey = keyof typeof STITCH_IMAGES;
